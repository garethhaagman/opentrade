export type StrategyId = `strat_${string}`;

export type StrategyStatus = "draft" | "backtesting" | "ready" | "archived";

export interface Strategy {
  created_at: string;
  description: string | null;
  entry_point: string;
  id: StrategyId;
  name: string;
  parameters: Record<string, unknown>;
  status: StrategyStatus;
  updated_at: string;
}

export interface CreateStrategyRequest {
  description?: string;
  entry_point: string;
  name: string;
  parameters?: Record<string, unknown>;
}

export interface UpdateStrategyRequest {
  description?: string;
  name?: string;
  parameters?: Record<string, unknown>;
}
