import { SandboxBrokerAdapter } from "@opentrade/brokers";
import { Database } from "@opentrade/db";
import { runEventRelay } from "./jobs/event-relay.js";
import { runOrderStatusPoller } from "./jobs/order-status-poller.js";
import { createTemporalClient } from "./temporal-client.js";

const POLL_INTERVAL_MS = 5000;

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }

  const db = new Database(databaseUrl);
  const broker = new SandboxBrokerAdapter();

  const temporalHost = process.env.TEMPORAL_HOST ?? "localhost:7233";
  const temporalNamespace = process.env.TEMPORAL_NAMESPACE ?? "opentrade-dev";
  try {
    await createTemporalClient({ host: temporalHost, namespace: temporalNamespace });
    console.log(
      `[worker] connected to Temporal at ${temporalHost} (namespace: ${temporalNamespace})`
    );
  } catch (err) {
    console.warn(
      "[worker] Temporal connection failed (continuing with Postgres-backed jobs only):",
      err
    );
  }

  console.log("[worker] starting job loop");
  setInterval(() => {
    void runOrderStatusPoller(db, broker);
    void runEventRelay(db);
  }, POLL_INTERVAL_MS);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
