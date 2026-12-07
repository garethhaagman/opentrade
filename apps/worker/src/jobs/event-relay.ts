import type { Database } from "@opentrade/db";

/**
 * Moves committed rows from the `events` outbox table to Redis pub/sub for
 * SSE fan-out, per plan/standards/api/events-and-streaming.md "How delivery
 * works". An event exists if and only if the change that produced it
 * committed; this relay is what makes that guarantee observable downstream.
 */
export async function runEventRelay(_db: Database): Promise<void> {
  console.log("[event-relay] tick (mocked, no-op)");
}
