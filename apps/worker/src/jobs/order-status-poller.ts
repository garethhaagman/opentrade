import type { Database } from "@opentrade/db";

/**
 * Lighter-weight jobs not modeled as Temporal workflows claim rows from a
 * Postgres `SKIP LOCKED` queue table, per plan/system_architecture/overview.md
 * and plan/trading/order-lifecycle.md. Mocked here: real implementation polls
 * the broker API for submitted orders' fill status and writes `order.filled`/
 * `order.rejected` outbox events in the same transaction as the status update.
 */
export async function runOrderStatusPoller(_db: Database): Promise<void> {
  console.log("[order-status-poller] tick (mocked, no-op)");
}
