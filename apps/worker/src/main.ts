import { SandboxBrokerAdapter } from "@opentrade/brokers";
import { Database } from "@opentrade/db";
import { createWorkerClickHouseClient } from "./clickhouse-client.js";
import { runEventRelay } from "./jobs/event-relay.js";
import { runOrderStatusPoller } from "./jobs/order-status-poller.js";
import { startChSyncConsumer } from "./replication/ch-sync-consumer.js";
import { createTemporalClient } from "./temporal-client.js";

const POLL_INTERVAL_MS = 5000;

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }

  const db = new Database(databaseUrl);
  const broker = new SandboxBrokerAdapter();

  const temporalHost = process.env.TEMPORAL_HOST ?? "localhost:7233";
  const temporalNamespace = process.env.TEMPORAL_NAMESPACE ?? "opentrade-dev";
  try {
    await createTemporalClient({ host: temporalHost, namespace: temporalNamespace });
    console.log(
      `[worker] connected to Temporal at ${temporalHost} (namespace: ${temporalNamespace})`
    );
  } catch (err) {
    console.warn(
      "[worker] Temporal connection failed (continuing with Postgres-backed jobs only):",
      err
    );
  }

  const clickhouseUrl = process.env.CLICKHOUSE_URL;
  if (clickhouseUrl) {
    const ch = createWorkerClickHouseClient(clickhouseUrl);
    // Long-lived streaming connection, not a poll-interval job: it manages
    // its own reconnect loop rather than joining the setInterval tick below.
    await startChSyncConsumer(databaseUrl, db, ch);
    console.log("[worker] CDC consumer started (fills/equity_snapshots -> ClickHouse)");
  } else {
    console.warn("[worker] CLICKHOUSE_URL not set, skipping CDC consumer");
  }

  console.log("[worker] starting job loop");
  setInterval(() => {
    void runOrderStatusPoller(db, broker);
    void runEventRelay(db);
  }, POLL_INTERVAL_MS);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
