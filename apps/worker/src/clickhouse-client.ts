import { type ClickHouseClient, createClickHouseClient } from "@opentrade/db-clickhouse";

export function createWorkerClickHouseClient(url: string): ClickHouseClient {
  return createClickHouseClient(url);
}
