# Events, streaming, and realtime

Async/realtime integrations use a distinct envelope from the synchronous HTTP response envelope ([responses.md](./responses.md)): these describe an event that happened, not the result of a request/response call.

## Event envelope

```json
{
  "id": "evt_01H...",
  "type": "order.filled",
  "created_at": "2026-12-07T09:00:00Z",
  "data": {},
  "api_version": "2026-12-07"
}
```

## Core event types (v0.1)

| Type | When |
| --- | --- |
| `order.submitted` | Order sent to broker |
| `order.filled` | Full or partial fill |
| `order.rejected` | Broker rejected |
| `order.cancelled` | Cancellation confirmed |
| `position.updated` | Position size/P&L changed |
| `deployment.paused` | Live/sandbox strategy paused (manual or risk-limit triggered) |
| `deployment.stopped` | Deployment liquidated and stopped |
| `backtest.progress` | Incremental progress while a backtest runs |
| `backtest.completed` | Backtest finished, results available |
| `signal_search.candidate_found` | AI background search found a strategy worth reviewing |
| `data_ingest.failed` | An ETL pipeline run failed |
| `enrichment_job.completed` | An LLM dataset-enrichment job finished |

## Delivery

- **SSE** (`GET /v1/events/stream`, filterable by `types`): the primary mechanism for the web/mobile app to show live order fills, P&L updates, and backtest progress bars without polling. Reconnect with `Last-Event-ID` to resume without gaps.
- **Internal pub/sub** (Redis): how the API's own background workers (order-status poller, backtest runner, signal search) publish events that the SSE layer fans out. Not exposed externally.
- **Webhooks**: lower priority than SSE for a single-user system (there's no third-party integrator to notify), but useful for the owner's own external alerting (e.g. forwarding `signal_search.candidate_found` and `deployment.paused` to a personal Slack/Discord/email, see [../../trading/live-monitoring.md](../../trading/live-monitoring.md)). Same signature scheme as Wire-style systems (`OpenTrade-Signature: t=...,v1=...`) if/when built.
- **WebSocket**: not planned; SSE covers the one-way push use case, and nothing here needs bidirectional realtime.

### How delivery works

Every mutation that should produce an event writes it to an `events` outbox table in the same transaction as the change, so an event exists if and only if the change committed. A relay process moves committed events to Redis pub/sub for SSE fan-out. This matters most for order fills: a fill that's recorded in the database but never reaches the UI (because the realtime path dropped it silently) is a trust-breaking bug for a trading app in a way it would merely be an annoyance for a chat app.

## Ordering and idempotency

Events are ordered by a monotonic sequence number scoped to the relevant resource (e.g. per-deployment for order events). Consumers (including the web/mobile app's own state store) must dedupe on `id`, since delivery is at-least-once.
