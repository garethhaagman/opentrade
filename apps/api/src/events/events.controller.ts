import type { MessageEvent } from "@nestjs/common";
import { Controller, Query, Sse } from "@nestjs/common";
import { ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import type { ApiEvent } from "@opentrade/types";
import { interval, map, type Observable } from "rxjs";
import { RequirePermission } from "../common/decorators/require-permission.decorator.js";

/**
 * SSE fan-out for order fills, P&L updates, backtest progress. Real
 * implementation subscribes to the Redis pub/sub channel the outbox relay
 * publishes to (see plan/standards/api/events-and-streaming.md); this mock
 * emits a heartbeat so the wiring/reconnect behavior can be exercised.
 */
@ApiTags("events")
@Controller("v1/events")
export class EventsController {
  @Sse("stream")
  @RequirePermission("read", "Order")
  @ApiOperation({ summary: "Server-Sent Events stream of realtime platform events" })
  @ApiQuery({ name: "types", required: false, example: "order.filled,deployment.paused" })
  stream(@Query("types") types?: string): Observable<MessageEvent> {
    const filter = types?.split(",").map((t) => t.trim());

    return interval(15_000).pipe(
      map((tick) => {
        const event: ApiEvent<{ tick: number }> = {
          id: `evt_${crypto.randomUUID().replace(/-/gu, "")}`,
          type: "deployment.paused",
          created_at: new Date().toISOString(),
          data: { tick },
          api_version: "2026-12-07",
        };
        if (filter && !filter.includes(event.type)) {
          return { data: { heartbeat: true } };
        }
        return { data: event, id: event.id, type: event.type };
      })
    );
  }
}
