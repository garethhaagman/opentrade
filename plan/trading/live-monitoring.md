# Live monitoring and alerting

## The dashboard

Available on both web and mobile (mobile is explicitly a monitoring+control surface, not a full research environment, see [../system_architecture/overview.md](../system_architecture/overview.md)), and always viewed through the app's current Live/Sandbox mode (see [live-vs-sandbox-mode.md](./live-vs-sandbox-mode.md)): the dashboard shows live deployments only while in Live mode, sandbox deployments only while in Sandbox mode, never a merged view by default.

- Per-deployment: current positions, today's and cumulative P&L, open orders, recent fills, a live-updating equity curve (same charting conventions as backtest reports, see [../research/visualization.md](../research/visualization.md), so a live chart and a backtest chart are visually comparable).
- Aggregate: total account exposure across all live deployments, total realized/unrealized P&L, broker connectivity status, data pipeline freshness status (surfacing [../data/etl-pipeline-design.md](../data/etl-pipeline-design.md)'s pipeline health, since a strategy silently trading on stale data is a live-trading risk, not just a data-quality nuisance).
- One-tap pause, reachable from the per-deployment view with no confirmation friction (see [order-lifecycle.md](./order-lifecycle.md)).

Realtime updates via SSE (see [../standards/api/events-and-streaming.md](../standards/api/events-and-streaming.md)), not polling, so a fill or a pause-triggering event is reflected within seconds, not on the next refresh.

## Alerting (non-negotiable, from day one of live trading)

| Alert | Trigger | Channel |
| --- | --- | --- |
| Daily/cumulative loss limit breached | Post-fill risk check (see [order-lifecycle.md](./order-lifecycle.md)) | Push + email/SMS, immediate, and the deployment auto-pauses simultaneously, not just notifies |
| Broker API unreachable/erroring repeatedly | Health check on the broker adapter | Push + email, immediate |
| Data pipeline failed to refresh for a live-traded symbol/dataset | `pipeline_runs` failure or staleness beyond the data's expected refresh interval (see [../data/etl-pipeline-design.md](../data/etl-pipeline-design.md)) | Push + email; the affected deployment should pause automatically if it cannot get fresh-enough data to make a safe decision, rather than trade on stale input |
| Order rejected by broker | Any rejection | Push, same-session (not necessarily SMS-urgent unless rejections repeat) |
| Sandbox/backtest divergence beyond threshold | See [sandbox-environment.md](./sandbox-environment.md) | In-app notification, not necessarily push-urgent |
| AI search found a candidate | See [../ai/background-strategy-search.md](../ai/background-strategy-search.md) | In-app notification, optionally email digest, not urgent |

The first three rows are the ones that must never be silently missed: they're the difference between "a strategy had a bad day" and "a strategy had a bad week because nobody noticed it was broken." Delivery for these should be redundant (push notification AND email, not either/or) given this is a single-person system with no on-call team to catch a missed notification.

## Fail-safe default: pause on uncertainty

Whenever the system cannot confirm a safe state (data feed unclear, broker connectivity flaky, an unexpected exception inside strategy code), the default behavior is to pause the affected deployment and alert, not to keep trading optimistically and alert only if something visibly breaks. A false-positive pause costs a missed trade; a false-negative "keep going" costs real money on bad information. See [order-lifecycle.md](./order-lifecycle.md)'s pause semantics.

## What this implies for observability

This is the primary consumer of [../standards/observability.md](../standards/observability.md)'s alerting section and the main reason a trading-specific Grafana dashboard (order fill latency, broker error rate, strategy P&L, data freshness) is listed as a concrete requirement there rather than a generic "nice to have."
