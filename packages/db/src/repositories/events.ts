import type { ApiEventType } from "@opentrade/types";
import type { Database } from "../database.js";

/** Outbox writer: a row here is the durable "this happened" record the relay fans out to Redis. */
export function createEventsRepository(db: Database) {
  return {
    async record(input: { id: string; type: ApiEventType; data: unknown }): Promise<void> {
      await db.query("INSERT INTO events (id, type, data) VALUES ($1, $2, $3)", [
        input.id,
        input.type,
        input.data,
      ]);
    },
  };
}

export type EventsRepository = ReturnType<typeof createEventsRepository>;
