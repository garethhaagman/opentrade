import type { TradeListItem, TradeListQuery } from "@opentrade/types";
import { apiFetch, toSearchParams } from "./api-client.js";

export function listTrades(query: TradeListQuery): Promise<TradeListItem[]> {
  const search = toSearchParams(query);
  return apiFetch<TradeListItem[]>(`/trades${search ? `?${search}` : ""}`);
}
