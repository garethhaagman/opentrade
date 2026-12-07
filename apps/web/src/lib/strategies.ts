import type { CreateStrategyRequest, Strategy } from "@opentrade/types";
import { apiFetch } from "./api-client.js";

export function listStrategies(): Promise<Strategy[]> {
  return apiFetch<Strategy[]>("/strategies");
}

export function createStrategy(body: CreateStrategyRequest): Promise<Strategy> {
  return apiFetch<Strategy>("/strategies", { method: "POST", body: JSON.stringify(body) });
}
