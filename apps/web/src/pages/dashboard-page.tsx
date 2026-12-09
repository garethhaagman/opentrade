import type { MetricsSummary, PnlTimeseriesPoint, Strategy, TradeListItem } from "@opentrade/types";
import * as React from "react";
import { ChartTypeSwitcher } from "@/components/dashboard/chart-type-switcher";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { MetricsPanel } from "@/components/dashboard/metrics-panel";
import { PnlChart } from "@/components/dashboard/pnl-chart";
import { TradesTable } from "@/components/dashboard/trades-table";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { useDashboardFilters } from "@/hooks/use-dashboard-filters";
import { getMetricsSummary, getPnlTimeseries } from "@/lib/metrics";
import { listStrategies } from "@/lib/strategies";
import { listTrades } from "@/lib/trades";

export function DashboardPage() {
  const filters = useDashboardFilters();
  const [strategies, setStrategies] = React.useState<Strategy[]>([]);
  const [points, setPoints] = React.useState<PnlTimeseriesPoint[]>([]);
  const [summary, setSummary] = React.useState<MetricsSummary | null>(null);
  const [trades, setTrades] = React.useState<TradeListItem[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    listStrategies()
      .then(setStrategies)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)));
  }, []);

  const { start, end } = filters.dateRange;
  const { strategyIds, bucket, symbol } = filters;

  React.useEffect(() => {
    let cancelled = false;

    getPnlTimeseries({ start, end, bucket, "strategy_ids[]": strategyIds })
      .then((data) => {
        if (!cancelled) {
          setPoints(data);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      });

    getMetricsSummary({ start, end, "strategy_ids[]": strategyIds })
      .then((data) => {
        if (!cancelled) {
          setSummary(data);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      });

    listTrades({
      "filter[start]": start,
      "filter[end]": end,
      ...(strategyIds[0] ? { "filter[strategy_id]": strategyIds[0] } : {}),
      ...(symbol ? { "filter[symbol]": symbol } : {}),
    })
      .then((data) => {
        if (!cancelled) {
          setTrades(data);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [start, end, bucket, strategyIds, symbol]);

  return (
    <div className="mx-auto max-w-6xl p-6">
      <h1 className="mb-4 text-xl font-semibold">Strategies Dashboard</h1>

      {error ? <p className="text-live mb-4 text-sm">Failed to load: {error}</p> : null}

      <FilterBar
        dateRange={filters.dateRange}
        onCustomRangeChange={filters.setCustomRange}
        onPresetChange={filters.setPreset}
        onStrategyIdsChange={filters.setStrategyIds}
        onSymbolChange={filters.setSymbol}
        preset={filters.preset}
        selectedStrategyIds={filters.strategyIds}
        strategies={strategies}
        symbol={filters.symbol}
      />

      <div className="mt-4 flex flex-col gap-4">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>P&amp;L by strategy</CardTitle>
            <ChartTypeSwitcher onChange={filters.setChartType} value={filters.chartType} />
          </CardHeader>
          <PnlChart chartType={filters.chartType} points={points} strategies={strategies} />
        </Card>

        {summary ? <MetricsPanel summary={summary} /> : null}

        <div>
          <h2 className="mb-2 text-sm font-semibold">Trades</h2>
          <TradesTable trades={trades} />
        </div>
      </div>
    </div>
  );
}
