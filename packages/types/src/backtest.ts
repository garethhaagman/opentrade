import type { StrategyId } from "./strategy.js";

export type BacktestId = `bt_${string}`;

export type BacktestStatus = "queued" | "running" | "completed" | "failed";

export interface Backtest {
  completed_at: string | null;
  created_at: string;
  deflated_sharpe_ratio: number | null;
  end_date: string;
  final_equity: string | null;
  id: BacktestId;
  initial_capital: string;
  max_drawdown_pct: number | null;
  sharpe_ratio: number | null;
  start_date: string;
  status: BacktestStatus;
  strategy_id: StrategyId;
  variants_tried: number;
}

export interface CreateBacktestRequest {
  end_date: string;
  initial_capital: string;
  start_date: string;
}

export type PromoteBacktestTarget = "sandbox";

export interface PromoteBacktestRequest {
  target: PromoteBacktestTarget;
}
