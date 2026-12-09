import type {
  MetricsSummary,
  MetricsSummaryQuery,
  PnlTimeseriesPoint,
  PnlTimeseriesQuery,
} from "@opentrade/types";
import { apiFetch, toSearchParams } from "./api-client.js";

export function getPnlTimeseries(query: PnlTimeseriesQuery): Promise<PnlTimeseriesPoint[]> {
  const search = toSearchParams(query);
  return apiFetch<PnlTimeseriesPoint[]>(`/metrics/pnl-timeseries${search ? `?${search}` : ""}`);
}

export function getMetricsSummary(query: MetricsSummaryQuery): Promise<MetricsSummary> {
  const search = toSearchParams(query);
  return apiFetch<MetricsSummary>(`/metrics/summary${search ? `?${search}` : ""}`);
}
