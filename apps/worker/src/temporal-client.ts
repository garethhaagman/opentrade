import { Client, Connection } from "@temporalio/client";

/**
 * Shared Temporal client: starts/signals workflows that apps/quant executes
 * (see plan/data/etl-pipeline-design.md). The worker process itself never
 * runs workflow/activity code, only talks to the Temporal server.
 */
export async function createTemporalClient(options: {
  host: string;
  namespace: string;
}): Promise<Client> {
  const connection = await Connection.connect({ address: options.host });
  return new Client({ connection, namespace: options.namespace });
}
