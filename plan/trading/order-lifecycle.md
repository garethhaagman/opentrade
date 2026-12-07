# Order lifecycle

## States

```text
intent → submitted → (partially_filled) → filled
                   ↘ rejected
                   ↘ cancelled
```

An `OrderIntent` (from `Strategy.on_bar`, see [../backtesting/strategy-interface.md](../backtesting/strategy-interface.md)) becomes a persisted `Order` row the moment the execution engine accepts it (applies position sizing/risk checks), before the broker API call is even made; this is what makes the idempotency story in [../standards/api/headers.md](../standards/api/headers.md) work, there's a durable record of intent-to-submit independent of whether the broker call itself succeeds, times out, or is retried.

## Idempotency end to end

1. The execution engine generates a client order ID (UUID) for every `OrderIntent` it accepts.
2. That ID is sent to the broker as the broker's own client-order-id field (every realistic broker API supports this), and is also the `Idempotency-Key` if the order additionally goes through `api`'s HTTP layer (e.g. for a manually-placed order from the web app).
3. If the broker call times out, the engine queries order status by client order ID before ever resubmitting, rather than assuming failure and submitting again. **An order must never be submitted twice because of a retried network call.**

## Risk limits (enforced by the execution engine, not trusted to strategy code)

| Limit | Enforced at |
| --- | --- |
| Max position size per instrument | Position sizer / pre-trade check |
| Max total capital at risk per strategy | Pre-trade check against current account equity |
| Max daily loss per strategy (circuit breaker) | Post-fill, continuously evaluated; breaching it auto-pauses the deployment (see below) |
| Max order rate (orders per minute) | Pre-trade check, also protects against a buggy strategy looping |

These are deployment-level configuration, set by the owner at promotion time (see [../backtesting/research-to-live.md](../backtesting/research-to-live.md)), not something a strategy's own code can raise. A strategy requesting a position beyond the configured limit gets that intent silently capped or rejected (configurable which), logged, and alerted (see [live-monitoring.md](./live-monitoring.md)), never silently expanded.

## Deployment control actions

| Action | Effect |
| --- | --- |
| **Pause** | Stop evaluating new bars/ticks for order generation; existing positions untouched, existing open orders left to resolve naturally (fill or broker-side expiry) unless explicitly cancelled too. The fastest, safest "make it stop deciding things" action; always available, always fast. |
| **Resume** | Reverses pause; re-subscribes to data and resumes `on_bar`/`on_tick` calls. |
| **Stop** | Pause, plus cancel all open orders. Positions remain open (stop is not the same as liquidate). |
| **Liquidate** | Explicit, separate, owner-confirmed action: submit closing orders for every open position held by this deployment. Never implied by stop/pause, since forcing an exit at a bad moment can itself be a costly decision the owner should make deliberately, not have made for them by a "stop" click. |

Pause must be reachable in one action from both the web and mobile app's live dashboard (see [live-monitoring.md](./live-monitoring.md)), with no confirmation dialog friction, since it's the safety action that matters most to execute fast when something looks wrong.

## Where this lives

`python` package (see [../system_architecture/strategy-execution-model.md](../system_architecture/strategy-execution-model.md)'s proposed `opentrade_execution`) for the engine logic; `apps/api` for the HTTP endpoints and permission checks (`POST /v1/deployments/{id}/pause`, etc., see [../standards/api/naming-and-verbs.md](../standards/api/naming-and-verbs.md)); Postgres for `orders`, `fills`, and `deployments` tables as the system of record.
