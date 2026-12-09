import { type ClickHouseClient as Client, createClient } from "@clickhouse/client";

export type { ClickHouseClient } from "@clickhouse/client";

export function createClickHouseClient(url: string): Client {
  return createClient({ url });
}
