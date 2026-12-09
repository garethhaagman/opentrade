import type { MetricsBucket, StrategyId } from "@opentrade/types";
import * as React from "react";
import { useSearchParams } from "react-router-dom";

export type ChartType = "line" | "area" | "bar";

export interface DateRange {
  end: string;
  start: string;
}

const PRESETS = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
} as const;

export type DatePreset = keyof typeof PRESETS | "custom";

function presetToRange(preset: keyof typeof PRESETS): DateRange {
  const end = new Date();
  const start = new Date(end.getTime() - PRESETS[preset] * 24 * 60 * 60 * 1000);
  return { start: start.toISOString(), end: end.toISOString() };
}

/** Filter state lives in URL search params so the dashboard view is shareable/bookmarkable. */
export function useDashboardFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const strategyIds = React.useMemo<StrategyId[]>(() => {
    const raw = searchParams.get("strategy_ids");
    return raw ? (raw.split(",").filter(Boolean) as StrategyId[]) : [];
  }, [searchParams]);

  const symbol = searchParams.get("symbol") ?? "";
  const bucket = (searchParams.get("bucket") as MetricsBucket | null) ?? "day";
  const chartType = (searchParams.get("chart") as ChartType | null) ?? "line";
  const preset = (searchParams.get("preset") as DatePreset | null) ?? "30d";

  const dateRange = React.useMemo<DateRange>(() => {
    if (preset !== "custom") {
      return presetToRange(preset);
    }
    const start = searchParams.get("start");
    const end = searchParams.get("end");
    return start && end ? { start, end } : presetToRange("30d");
  }, [preset, searchParams]);

  const setParam = React.useCallback(
    (key: string, value: string | null) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value === null || value === "") {
            next.delete(key);
          } else {
            next.set(key, value);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  return {
    strategyIds,
    symbol,
    bucket,
    chartType,
    preset,
    dateRange,
    setStrategyIds: (ids: StrategyId[]) => setParam("strategy_ids", ids.join(",") || null),
    setSymbol: (value: string) => setParam("symbol", value),
    setBucket: (value: MetricsBucket) => setParam("bucket", value),
    setChartType: (value: ChartType) => setParam("chart", value),
    setPreset: (value: DatePreset) => setParam("preset", value),
    setCustomRange: (range: DateRange) => {
      setParam("preset", "custom");
      setParam("start", range.start);
      setParam("end", range.end);
    },
  };
}
