import type { StrategyId } from "./strategy.js";

export type MetricsBucket = "day" | "hour" | "week";

export interface PnlTimeseriesPoint {
  bucket_start: string;
  equity: string;
  pnl: string;
  /** null represents the aggregate series across all selected strategies. */
  strategy_id: StrategyId | null;
}

export interface PnlTimeseriesQuery {
  bucket: MetricsBucket;
  end: string;
  start: string;
  "strategy_ids[]"?: StrategyId[];
}

export interface RiskMetrics {
  avg_loss: string;
  avg_win: string;
  current_drawdown_pct: number;
  max_drawdown_pct: number;
  profit_factor: number | null;
  rolling_sharpe: number | null;
  rolling_sortino: number | null;
  win_rate: number;
}

export interface StrategyCorrelation {
  correlation: number;
  strategy_id_a: StrategyId;
  strategy_id_b: StrategyId;
}

export interface ExposureMetrics {
  exposure_by_strategy: Record<StrategyId, string>;
  exposure_by_symbol: Record<string, string>;
  gross_exposure: string;
  net_exposure: string;
  pct_capital_allocated_by_strategy: Record<StrategyId, number>;
  strategy_correlations: StrategyCorrelation[];
}

export interface ExecutionQualityMetrics {
  avg_fill_latency_ms: number | null;
  avg_slippage_bps: number | null;
  cancelled_order_rate: number;
  rejected_order_rate: number;
}

export interface MetricsSummary {
  execution: ExecutionQualityMetrics;
  exposure: ExposureMetrics;
  risk: RiskMetrics;
  /** "aggregate" when no strategy filter is applied. */
  strategy_id: StrategyId | "aggregate";
}

export interface MetricsSummaryQuery {
  end: string;
  start: string;
  "strategy_ids[]"?: StrategyId[];
}
