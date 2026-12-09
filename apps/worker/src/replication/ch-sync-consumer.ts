import type { Database } from "@opentrade/db";
import type { ClickHouseClient } from "@opentrade/db-clickhouse";
import { Client } from "pg";
import type { Pgoutput } from "pg-logical-replication";
import { LogicalReplicationService, PgoutputPlugin } from "pg-logical-replication";
import { DeploymentStrategyCache } from "./deployment-strategy-cache.js";

const SLOT_NAME = "opentrade_ch_sync";
const PUBLICATION_NAME = "opentrade_ch_sync";
const CONSUMER_NAME = "ch_sync";
const RECONNECT_DELAY_MS = 5000;

interface FillInsert {
  deployment_id: string;
  executed_at: Date;
  expected_price: string | null;
  fee: string;
  id: string;
  order_id: string;
  price: string;
  quantity: number;
  side: string;
  symbol: string;
}

interface EquitySnapshotInsert {
  deployment_id: string;
  equity: string;
  id: string;
  realized_pnl: string;
  ts: Date;
  unrealized_pnl: string;
}

/** ClickHouse DateTime64 expects "YYYY-MM-DD HH:MM:SS.fff", not ISO-8601's "Z" suffix. */
function toClickHouseDateTime(date: Date): string {
  return date.toISOString().replace("T", " ").replace("Z", "");
}

function toSlippageBps(price: string, expectedPrice: string | null): number | null {
  if (!expectedPrice) {
    return null;
  }
  const expected = Number(expectedPrice);
  if (expected === 0) {
    return null;
  }
  return ((Number(price) - expected) / expected) * 10_000;
}

/**
 * Idempotent: a second call against an already-configured server is a no-op.
 * Required because the replication slot is server state, not schema, so it
 * can't live in a migration (see packages/db/migrations/0005_*.sql).
 */
async function ensureReplicationSlot(connectionString: string): Promise<void> {
  const client = new Client({ connectionString });
  await client.connect();
  try {
    const { rows } = await client.query("SELECT 1 FROM pg_replication_slots WHERE slot_name = $1", [
      SLOT_NAME,
    ]);
    if (rows.length === 0) {
      await client.query("SELECT pg_create_logical_replication_slot($1, 'pgoutput')", [SLOT_NAME]);
      console.log(`[ch-sync] created replication slot ${SLOT_NAME}`);
    }
  } finally {
    await client.end();
  }
}

async function loadCheckpoint(db: Database): Promise<string | undefined> {
  const [row] = await db.query<{ last_lsn: string }>(
    "SELECT last_lsn FROM replication_checkpoints WHERE consumer_name = $1",
    [CONSUMER_NAME]
  );
  return row?.last_lsn;
}

async function saveCheckpoint(db: Database, lsn: string): Promise<void> {
  await db.query(
    `INSERT INTO replication_checkpoints (consumer_name, last_lsn)
     VALUES ($1, $2)
     ON CONFLICT (consumer_name) DO UPDATE SET last_lsn = $2, updated_at = now()`,
    [CONSUMER_NAME, lsn]
  );
}

/**
 * Streams fills/equity_snapshots inserts from Postgres (via pgoutput logical
 * replication) into ClickHouse, denormalizing strategy_id at write time.
 * At-least-once delivery: safe because fills/equity_snapshots are
 * append-only and this consumer is their only writer into ClickHouse, so a
 * resent row after a crash-before-checkpoint is a harmless duplicate insert
 * at this volume (see plan note on ReplacingMergeTree as a future option).
 */
export async function startChSyncConsumer(
  databaseUrl: string,
  db: Database,
  ch: ClickHouseClient
): Promise<() => Promise<void>> {
  const cache = new DeploymentStrategyCache(db);
  await cache.start();

  let stopped = false;

  const connectAndSubscribe = async (): Promise<void> => {
    await ensureReplicationSlot(databaseUrl);
    const startLsn = await loadCheckpoint(db);

    const service = new LogicalReplicationService(
      { connectionString: databaseUrl },
      { acknowledge: { auto: false, timeoutSeconds: 10 } }
    );

    service.on("data", (lsn: string, message: Pgoutput.Message) => {
      void handleMessage(message, cache, ch)
        .then(() => saveCheckpoint(db, lsn))
        .then(() => service.acknowledge(lsn))
        .catch((err: unknown) => {
          console.error("[ch-sync] failed to process message, skipping ack:", err);
        });
    });

    service.on("error", (err: Error) => {
      console.error("[ch-sync] replication service error:", err);
    });

    const plugin = new PgoutputPlugin({ protoVersion: 1, publicationNames: [PUBLICATION_NAME] });

    try {
      if (startLsn) {
        await service.subscribe(plugin, SLOT_NAME, startLsn);
      } else {
        await service.subscribe(plugin, SLOT_NAME);
      }
    } catch (err) {
      console.error("[ch-sync] subscription dropped, reconnecting:", err);
    }

    if (!stopped) {
      setTimeout(() => {
        void connectAndSubscribe();
      }, RECONNECT_DELAY_MS);
    }
  };

  void connectAndSubscribe();

  return () => {
    stopped = true;
    cache.stop();
    return Promise.resolve();
  };
}

async function handleMessage(
  message: Pgoutput.Message,
  cache: DeploymentStrategyCache,
  ch: ClickHouseClient
): Promise<void> {
  if (message.tag !== "insert") {
    return;
  }

  if (message.relation.name === "fills") {
    await insertFill(message.new as unknown as FillInsert, cache, ch);
  } else if (message.relation.name === "equity_snapshots") {
    await insertEquitySnapshot(message.new as unknown as EquitySnapshotInsert, cache, ch);
  }
}

async function insertFill(
  row: FillInsert,
  cache: DeploymentStrategyCache,
  ch: ClickHouseClient
): Promise<void> {
  const strategyId = await cache.resolve(row.deployment_id as Parameters<typeof cache.resolve>[0]);
  if (!strategyId) {
    // Thrown, not swallowed: the caller only advances the replication
    // checkpoint on success, so throwing here retries this fill on the next
    // reconnect instead of silently dropping it from ClickHouse forever.
    throw new Error(`no strategy found for deployment ${row.deployment_id}, fill ${row.id}`);
  }

  await ch.insert({
    table: "fills",
    values: [
      {
        id: row.id,
        order_id: row.order_id,
        deployment_id: row.deployment_id,
        strategy_id: strategyId,
        symbol: row.symbol,
        side: row.side,
        quantity: row.quantity,
        price: Number(row.price),
        fee: Number(row.fee),
        expected_price: row.expected_price ? Number(row.expected_price) : null,
        slippage_bps: toSlippageBps(row.price, row.expected_price),
        executed_at: toClickHouseDateTime(row.executed_at),
      },
    ],
    format: "JSONEachRow",
  });
}

async function insertEquitySnapshot(
  row: EquitySnapshotInsert,
  cache: DeploymentStrategyCache,
  ch: ClickHouseClient
): Promise<void> {
  const strategyId = await cache.resolve(row.deployment_id as Parameters<typeof cache.resolve>[0]);
  if (!strategyId) {
    // See insertFill: throw so the checkpoint doesn't advance past this row.
    throw new Error(
      `no strategy found for deployment ${row.deployment_id}, equity snapshot ${row.id}`
    );
  }

  await ch.insert({
    table: "equity_snapshots",
    values: [
      {
        id: row.id,
        deployment_id: row.deployment_id,
        strategy_id: strategyId,
        equity: Number(row.equity),
        unrealized_pnl: Number(row.unrealized_pnl),
        realized_pnl: Number(row.realized_pnl),
        ts: toClickHouseDateTime(row.ts),
      },
    ],
    format: "JSONEachRow",
  });
}
