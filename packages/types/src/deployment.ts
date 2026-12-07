import type { StrategyId } from "./strategy.js";

export type DeploymentId = `dep_${string}`;

export type DeploymentEnvironment = "sandbox" | "live";

export type DeploymentStatus = "active" | "paused" | "stopped";

export interface Deployment {
  broker_account_id: string;
  created_at: string;
  current_equity: string;
  environment: DeploymentEnvironment;
  id: DeploymentId;
  status: DeploymentStatus;
  strategy_id: StrategyId;
  unrealized_pnl: string;
  updated_at: string;
}

export interface PauseDeploymentRequest {
  reason?: string;
}

export interface PromoteToLiveRequest {
  acknowledged_risk: true;
}
