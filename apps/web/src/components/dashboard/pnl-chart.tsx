import type { PnlTimeseriesPoint, Strategy, StrategyId } from "@opentrade/types";
import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ChartType } from "@/hooks/use-dashboard-filters";

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
  "var(--chart-7)",
  "var(--chart-8)",
];

interface ChartRow {
  bucket_start: string;
  [strategyId: string]: number | string;
}

function toWideFormat(points: PnlTimeseriesPoint[]): ChartRow[] {
  const byBucket = new Map<string, ChartRow>();
  for (const point of points) {
    if (!point.strategy_id) {
      continue;
    }
    const row = byBucket.get(point.bucket_start) ?? { bucket_start: point.bucket_start };
    row[point.strategy_id] = Number(point.pnl);
    byBucket.set(point.bucket_start, row);
  }
  return [...byBucket.values()].sort((a, b) => a.bucket_start.localeCompare(b.bucket_start));
}

function formatBucketLabel(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

interface TooltipPayloadItem {
  dataKey?: string | number | undefined;
  value?: number | string | (string | number)[] | undefined;
}

function PnlTooltipContent({
  active,
  payload,
  label,
  strategyNameById,
}: {
  active?: boolean | undefined;
  payload?: TooltipPayloadItem[] | undefined;
  label?: string | undefined;
  strategyNameById: Map<StrategyId, string>;
}) {
  if (!(active && payload && payload.length > 0 && label)) {
    return null;
  }
  return (
    <div className="border-border bg-background rounded-md border p-2 text-xs shadow-md">
      <div className="text-muted-foreground mb-1">{formatBucketLabel(label)}</div>
      {payload.map((item) => {
        const strategyId = String(item.dataKey ?? "");
        const name = strategyNameById.get(strategyId as StrategyId) ?? strategyId;
        const value = Array.isArray(item.value) ? 0 : Number(item.value ?? 0);
        return (
          <div className="flex items-center justify-between gap-3" key={strategyId}>
            <span className="text-muted-foreground">{name}</span>
            <span className="font-semibold tabular-nums">
              {value >= 0 ? "+" : ""}
              {value.toFixed(2)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

interface PnlChartProps {
  chartType: ChartType;
  points: PnlTimeseriesPoint[];
  strategies: Strategy[];
}

/**
 * P&L by strategy over time. Categorical palette (fixed order, validated via
 * the dataviz skill against this app's light/dark surfaces), legend always
 * present for >= 2 series, crosshair tooltip listing every series at that X.
 */
export function PnlChart({ points, strategies, chartType }: PnlChartProps) {
  const data = React.useMemo(() => toWideFormat(points), [points]);
  const strategyNameById = React.useMemo(
    () => new Map(strategies.map((s) => [s.id, s.name] as const)),
    [strategies]
  );
  const seriesIds = React.useMemo(
    () => [...new Set(points.filter((p) => p.strategy_id).map((p) => p.strategy_id as StrategyId))],
    [points]
  );

  const renderTooltip = React.useCallback(
    (props: {
      active?: boolean | undefined;
      payload?: TooltipPayloadItem[] | undefined;
      label?: string | undefined;
    }) => <PnlTooltipContent {...props} strategyNameById={strategyNameById} />,
    [strategyNameById]
  );

  if (data.length === 0) {
    return (
      <div className="text-muted-foreground flex h-72 items-center justify-center text-sm">
        No P&amp;L data for this range.
      </div>
    );
  }

  const sharedAxes = (
    <>
      <CartesianGrid stroke="hsl(var(--chart-grid))" strokeDasharray="0" vertical={false} />
      <XAxis
        axisLine={{ stroke: "hsl(var(--chart-axis))" }}
        dataKey="bucket_start"
        tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
        tickFormatter={formatBucketLabel}
        tickLine={false}
      />
      <YAxis
        axisLine={false}
        tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
        tickLine={false}
        width={56}
      />
      <Tooltip content={renderTooltip} />
      {seriesIds.length >= 2 ? <Legend wrapperStyle={{ fontSize: 12 }} /> : null}
    </>
  );

  if (chartType === "area") {
    return (
      <ResponsiveContainer height={288} width="100%">
        <AreaChart data={data}>
          {sharedAxes}
          {seriesIds.map((id, i) => (
            <Area
              dataKey={id}
              fill={CHART_COLORS[i % CHART_COLORS.length]}
              fillOpacity={0.1}
              key={id}
              name={strategyNameById.get(id) ?? id}
              stroke={CHART_COLORS[i % CHART_COLORS.length]}
              strokeWidth={2}
              type="monotone"
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    );
  }

  if (chartType === "bar") {
    return (
      <ResponsiveContainer height={288} width="100%">
        <BarChart data={data}>
          {sharedAxes}
          {seriesIds.map((id, i) => (
            <Bar
              dataKey={id}
              fill={CHART_COLORS[i % CHART_COLORS.length]}
              key={id}
              name={strategyNameById.get(id) ?? id}
              radius={[4, 4, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    );
  }

  return (
    <ResponsiveContainer height={288} width="100%">
      <LineChart data={data}>
        {sharedAxes}
        {seriesIds.map((id, i) => (
          <Line
            dataKey={id}
            dot={{ r: 4, strokeWidth: 2, stroke: "var(--background)" }}
            key={id}
            name={strategyNameById.get(id) ?? id}
            stroke={CHART_COLORS[i % CHART_COLORS.length]}
            strokeWidth={2}
            type="monotone"
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
