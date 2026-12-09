import type { DeploymentId, EquitySnapshot, EquitySnapshotId } from "@opentrade/types";
import type { Database } from "../database.js";

interface EquitySnapshotRow {
  deployment_id: string;
  equity: string;
  id: string;
  realized_pnl: string;
  ts: Date;
  unrealized_pnl: string;
}

function toEquitySnapshot(row: EquitySnapshotRow): EquitySnapshot {
  return {
    id: row.id as EquitySnapshotId,
    deployment_id: row.deployment_id as DeploymentId,
    equity: row.equity,
    unrealized_pnl: row.unrealized_pnl,
    realized_pnl: row.realized_pnl,
    ts: row.ts.toISOString(),
  };
}

export function createEquitySnapshotsRepository(db: Database) {
  return {
    async listForDeployment(
      deploymentId: DeploymentId,
      range: { start?: string; end?: string } = {}
    ): Promise<EquitySnapshot[]> {
      const conditions = ["deployment_id = $1"];
      const params: unknown[] = [deploymentId];

      if (range.start) {
        params.push(range.start);
        conditions.push(`ts >= $${params.length}`);
      }
      if (range.end) {
        params.push(range.end);
        conditions.push(`ts <= $${params.length}`);
      }

      const rows = await db.query<EquitySnapshotRow>(
        `SELECT * FROM equity_snapshots WHERE ${conditions.join(" AND ")} ORDER BY ts ASC`,
        params
      );
      return rows.map(toEquitySnapshot);
    },

    async create(input: {
      id: EquitySnapshotId;
      deploymentId: DeploymentId;
      equity: string;
      unrealizedPnl: string;
      realizedPnl: string;
    }): Promise<EquitySnapshot> {
      const [row] = await db.query<EquitySnapshotRow>(
        `INSERT INTO equity_snapshots (id, deployment_id, equity, unrealized_pnl, realized_pnl)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [input.id, input.deploymentId, input.equity, input.unrealizedPnl, input.realizedPnl]
      );
      if (!row) {
        throw new Error("insert returned no row");
      }
      return toEquitySnapshot(row);
    },
  };
}

export type EquitySnapshotsRepository = ReturnType<typeof createEquitySnapshotsRepository>;
