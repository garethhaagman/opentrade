import type { DeploymentId } from "./deployment.js";

export type EquitySnapshotId = `eqs_${string}`;

export interface EquitySnapshot {
  deployment_id: DeploymentId;
  equity: string;
  id: EquitySnapshotId;
  realized_pnl: string;
  ts: string;
  unrealized_pnl: string;
}
