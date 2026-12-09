import { Inject, Injectable } from "@nestjs/common";
import type { Database, OrdersRepository } from "@opentrade/db";
import type {
  ExecutionQualityMetrics,
  ExposureMetrics,
  MetricsSummary,
  PnlTimeseriesPoint,
  RiskMetrics,
  StrategyCorrelation,
  StrategyId,
} from "@opentrade/types";
import { DATABASE } from "../database.providers.js";
import { METRICS_ORDERS_REPOSITORY } from "./metrics.tokens.js";

const TRADING_PERIODS_PER_YEAR = 252;

interface EquityPointRow {
  bucket_start: Date;
  equity: string;
  strategy_id: string | null;
  unrealized_pnl: string;
}

interface FillStatRow {
  avg_loss: string | null;
  avg_slippage_bps: number | null;
  avg_win: string | null;
  gross_exposure: string | null;
  loss_count: number;
  net_exposure: string | null;
  win_count: number;
}

interface ExposureByDimensionRow {
  exposure: string;
  key: string;
}

function dateTruncFor(bucket: "hour" | "day" | "week"): string {
  switch (bucket) {
    case "hour":
      return "hour";
    case "week":
      return "week";
    default:
      return "day";
  }
}

function stdDev(values: number[]): number {
  if (values.length < 2) {
    return 0;
  }
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

function downsideStdDev(values: number[]): number {
  const downside = values.filter((v) => v < 0);
  if (downside.length < 2) {
    return 0;
  }
  const mean = downside.reduce((a, b) => a + b, 0) / downside.length;
  const variance = downside.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (downside.length - 1);
  return Math.sqrt(variance);
}

function toReturns(equityPoints: number[]): number[] {
  const returns: number[] = [];
  for (let i = 1; i < equityPoints.length; i += 1) {
    const prev = equityPoints[i - 1];
    const curr = equityPoints[i];
    if (prev !== undefined && curr !== undefined && prev !== 0) {
      returns.push((curr - prev) / prev);
    }
  }
  return returns;
}

function maxDrawdownPct(equityPoints: number[]): { current: number; max: number } {
  let peak = Number.NEGATIVE_INFINITY;
  let maxDd = 0;
  for (const equity of equityPoints) {
    peak = Math.max(peak, equity);
    const dd = peak > 0 ? ((peak - equity) / peak) * 100 : 0;
    maxDd = Math.max(maxDd, dd);
  }
  const lastPoint = equityPoints.at(-1);
  const current = peak > 0 && lastPoint !== undefined ? ((peak - lastPoint) / peak) * 100 : 0;
  return { current, max: maxDd };
}

function computeRiskMetrics(
  equityPoints: number[],
  fillStats: FillStatRow | undefined
): RiskMetrics {
  const returns = toReturns(equityPoints);
  const meanReturn = returns.length > 0 ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
  const sd = stdDev(returns);
  const downsideSd = downsideStdDev(returns);
  const { current, max } = maxDrawdownPct(equityPoints);

  const winCount = fillStats?.win_count ?? 0;
  const lossCount = fillStats?.loss_count ?? 0;
  const avgWin = Number(fillStats?.avg_win ?? 0);
  const avgLoss = Number(fillStats?.avg_loss ?? 0);
  const totalTrades = winCount + lossCount;

  return {
    rolling_sharpe: sd > 0 ? (meanReturn / sd) * Math.sqrt(TRADING_PERIODS_PER_YEAR) : null,
    rolling_sortino:
      downsideSd > 0 ? (meanReturn / downsideSd) * Math.sqrt(TRADING_PERIODS_PER_YEAR) : null,
    max_drawdown_pct: max,
    current_drawdown_pct: current,
    win_rate: totalTrades > 0 ? winCount / totalTrades : 0,
    avg_win: avgWin.toFixed(2),
    avg_loss: avgLoss.toFixed(2),
    profit_factor:
      avgLoss !== 0 && lossCount > 0 ? (avgWin * winCount) / Math.abs(avgLoss * lossCount) : null,
  };
}

/**
 * Computes pnl-timeseries/summary directly from Postgres (fills,
 * equity_snapshots, orders) as an initial implementation while the
 * ClickHouse CDC pipeline (apps/worker) and its materialized views are
 * built/verified in parallel. Swap to ClickHouse queries here once the
 * consumer is verified over a soak period; controller/DTOs are unaffected.
 * TODO(clickhouse-cutover): replace these Postgres aggregations.
 */
@Injectable()
export class MetricsService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(METRICS_ORDERS_REPOSITORY) private readonly ordersRepository: OrdersRepository
  ) {}

  async pnlTimeseries(filter: {
    strategyIds?: StrategyId[];
    start: string;
    end: string;
    bucket: "hour" | "day" | "week";
  }): Promise<PnlTimeseriesPoint[]> {
    const trunc = dateTruncFor(filter.bucket);
    const conditions = ["es.ts >= $1", "es.ts <= $2"];
    const params: unknown[] = [filter.start, filter.end];

    if (filter.strategyIds && filter.strategyIds.length > 0) {
      params.push(filter.strategyIds);
      conditions.push(`d.strategy_id = ANY($${params.length})`);
    }

    const rows = await this.db.query<EquityPointRow>(
      `SELECT
         date_trunc('${trunc}', es.ts) AS bucket_start,
         d.strategy_id,
         avg(es.equity) AS equity,
         avg(es.unrealized_pnl) AS unrealized_pnl
       FROM equity_snapshots es
       JOIN deployments d ON es.deployment_id = d.id
       WHERE ${conditions.join(" AND ")}
       GROUP BY bucket_start, d.strategy_id
       ORDER BY bucket_start ASC`,
      params
    );

    return rows.map((row) => ({
      bucket_start: row.bucket_start.toISOString(),
      strategy_id: row.strategy_id as StrategyId,
      equity: row.equity,
      pnl: row.unrealized_pnl,
    }));
  }

  async summary(filter: {
    strategyIds?: StrategyId[];
    start: string;
    end: string;
  }): Promise<MetricsSummary> {
    const params: unknown[] = [filter.start, filter.end];
    let strategyCondition = "";
    if (filter.strategyIds && filter.strategyIds.length > 0) {
      params.push(filter.strategyIds);
      strategyCondition = `AND d.strategy_id = ANY($${params.length})`;
    }

    const equityRows = await this.db.query<{ equity: string }>(
      `SELECT es.equity
       FROM equity_snapshots es
       JOIN deployments d ON es.deployment_id = d.id
       WHERE es.ts >= $1 AND es.ts <= $2 ${strategyCondition}
       ORDER BY es.ts ASC`,
      params
    );
    const equityPoints = equityRows.map((r) => Number(r.equity));

    const [fillStats] = await this.db.query<FillStatRow>(
      `SELECT
         avg(CASE WHEN (f.price - COALESCE(f.expected_price, f.price)) * (CASE WHEN f.side = 'buy' THEN -1 ELSE 1 END) > 0
             THEN (f.price - f.expected_price) * 100 ELSE NULL END) AS avg_win,
         avg(CASE WHEN f.expected_price IS NOT NULL
             THEN ((f.price - f.expected_price) / f.expected_price) * 10000 ELSE NULL END) AS avg_slippage_bps,
         count(*) FILTER (WHERE f.price > COALESCE(f.expected_price, f.price)) AS win_count,
         count(*) FILTER (WHERE f.price <= COALESCE(f.expected_price, f.price)) AS loss_count,
         sum(f.price * f.quantity) FILTER (WHERE f.side = 'buy') AS gross_exposure,
         (sum(f.price * f.quantity) FILTER (WHERE f.side = 'buy')
           - sum(f.price * f.quantity) FILTER (WHERE f.side = 'sell')) AS net_exposure
       FROM fills f
       JOIN deployments d ON f.deployment_id = d.id
       WHERE f.executed_at >= $1 AND f.executed_at <= $2 ${strategyCondition}`,
      params
    );

    const exposureBySymbolRows = await this.db.query<ExposureByDimensionRow>(
      `SELECT f.symbol AS key, sum(f.price * f.quantity * (CASE WHEN f.side = 'buy' THEN 1 ELSE -1 END)) AS exposure
       FROM fills f
       JOIN deployments d ON f.deployment_id = d.id
       WHERE f.executed_at >= $1 AND f.executed_at <= $2 ${strategyCondition}
       GROUP BY f.symbol`,
      params
    );

    const exposureByStrategyRows = await this.db.query<ExposureByDimensionRow>(
      `SELECT d.strategy_id AS key, sum(f.price * f.quantity * (CASE WHEN f.side = 'buy' THEN 1 ELSE -1 END)) AS exposure
       FROM fills f
       JOIN deployments d ON f.deployment_id = d.id
       WHERE f.executed_at >= $1 AND f.executed_at <= $2 ${strategyCondition}
       GROUP BY d.strategy_id`,
      params
    );

    const totalCapital = await this.db.query<{ total: string }>(
      "SELECT COALESCE(sum(current_equity), 0) AS total FROM deployments"
    );
    const totalEquity = Number(totalCapital[0]?.total ?? 0);

    const exposureBySymbol = Object.fromEntries(
      exposureBySymbolRows.map((r) => [r.key, r.exposure])
    );
    const exposureByStrategy = Object.fromEntries(
      exposureByStrategyRows.map((r) => [r.key as StrategyId, r.exposure])
    ) as Record<StrategyId, string>;
    const pctCapitalAllocatedByStrategy = Object.fromEntries(
      exposureByStrategyRows.map((r) => [
        r.key as StrategyId,
        totalEquity > 0 ? (Math.abs(Number(r.exposure)) / totalEquity) * 100 : 0,
      ])
    ) as Record<StrategyId, number>;

    const exposure: ExposureMetrics = {
      gross_exposure: fillStats?.gross_exposure ?? "0",
      net_exposure: fillStats?.net_exposure ?? "0",
      exposure_by_symbol: exposureBySymbol,
      exposure_by_strategy: exposureByStrategy,
      pct_capital_allocated_by_strategy: pctCapitalAllocatedByStrategy,
      strategy_correlations: await this.strategyCorrelations(filter),
    };

    const orderCounts = await this.ordersRepository.listByStatus([
      "rejected",
      "cancelled",
      "filled",
      "partially_filled",
    ]);
    const totalOrders = orderCounts.length;
    const rejected = orderCounts.filter((o) => o.status === "rejected").length;
    const cancelled = orderCounts.filter((o) => o.status === "cancelled").length;

    const execution: ExecutionQualityMetrics = {
      avg_slippage_bps: fillStats?.avg_slippage_bps ?? null,
      avg_fill_latency_ms: null,
      rejected_order_rate: totalOrders > 0 ? rejected / totalOrders : 0,
      cancelled_order_rate: totalOrders > 0 ? cancelled / totalOrders : 0,
    };

    return {
      strategy_id:
        filter.strategyIds && filter.strategyIds.length === 1
          ? (filter.strategyIds[0] as StrategyId)
          : "aggregate",
      risk: computeRiskMetrics(equityPoints, fillStats),
      exposure,
      execution,
    };
  }

  private async strategyCorrelations(filter: {
    strategyIds?: StrategyId[];
    start: string;
    end: string;
  }): Promise<StrategyCorrelation[]> {
    const rows = await this.db.query<{ strategy_id: string; ts: Date; equity: string }>(
      `SELECT d.strategy_id, es.ts, es.equity
       FROM equity_snapshots es
       JOIN deployments d ON es.deployment_id = d.id
       WHERE es.ts >= $1 AND es.ts <= $2
       ORDER BY d.strategy_id, es.ts ASC`,
      [filter.start, filter.end]
    );

    const byStrategy = new Map<string, number[]>();
    for (const row of rows) {
      const series = byStrategy.get(row.strategy_id) ?? [];
      series.push(Number(row.equity));
      byStrategy.set(row.strategy_id, series);
    }

    const strategyIds = [...byStrategy.keys()];
    const correlations: StrategyCorrelation[] = [];
    for (let i = 0; i < strategyIds.length; i += 1) {
      for (let j = i + 1; j < strategyIds.length; j += 1) {
        const idA = strategyIds[i];
        const idB = strategyIds[j];
        if (!(idA && idB)) {
          continue;
        }
        const seriesA = toReturns(byStrategy.get(idA) ?? []);
        const seriesB = toReturns(byStrategy.get(idB) ?? []);
        const correlation = pearsonCorrelation(seriesA, seriesB);
        if (correlation !== null) {
          correlations.push({
            strategy_id_a: idA as StrategyId,
            strategy_id_b: idB as StrategyId,
            correlation,
          });
        }
      }
    }
    return correlations;
  }
}

function pearsonCorrelation(a: number[], b: number[]): number | null {
  const n = Math.min(a.length, b.length);
  if (n < 2) {
    return null;
  }
  const aSlice = a.slice(0, n);
  const bSlice = b.slice(0, n);
  const meanA = aSlice.reduce((sum, v) => sum + v, 0) / n;
  const meanB = bSlice.reduce((sum, v) => sum + v, 0) / n;

  let cov = 0;
  let varA = 0;
  let varB = 0;
  for (let i = 0; i < n; i += 1) {
    const da = (aSlice[i] ?? 0) - meanA;
    const db = (bSlice[i] ?? 0) - meanB;
    cov += da * db;
    varA += da * da;
    varB += db * db;
  }
  if (varA === 0 || varB === 0) {
    return null;
  }
  return cov / Math.sqrt(varA * varB);
}
