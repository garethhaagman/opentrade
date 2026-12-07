# Research to live: one code path

See [../system_architecture/strategy-execution-model.md](../system_architecture/strategy-execution-model.md) for the architectural statement of this; this doc covers the practical promotion flow and exactly what changes at each stage.

## The three environments, restated

| Stage | Data | Fills | Risk |
| --- | --- | --- | --- |
| Backtest | Historical, from ArcticDB | Simulated (see [fill-simulation.md](./fill-simulation.md)) | None |
| Sandbox | Real-time | Real broker sandbox/paper account | None (fake balance) |
| Live | Real-time | Real broker live account | Real money |

## Promotion gates

Moving from one stage to the next is always an explicit, owner-authenticated action (see [../standards/api/permissions.md](../standards/api/permissions.md)), never automatic, regardless of how the candidate was sourced (manual research or AI search):

1. **Backtest → sandbox**: requires a backtest report meeting the owner's own configured quality bar (not hardcoded; configurable thresholds on, e.g., minimum Sharpe, minimum trade count, maximum drawdown) to even surface as a promotable candidate, but the actual promotion click is always manual.
2. **Sandbox → live**: requires a minimum sandbox track record (configurable, e.g. N weeks or N trades of sandbox performance that didn't diverge meaningfully from backtest expectations, see [../trading/sandbox-environment.md](../trading/sandbox-environment.md)'s divergence-tracking). A strategy that performs meaningfully worse in sandbox than its backtest predicted should be flagged as a warning blocking easy promotion, not hidden.

## What must not silently change between stages

- Strategy code itself: identical `Strategy` subclass, no stage-specific branches inside strategy logic.
- Parameters: the exact parameterization that was backtested/sandboxed is what gets promoted; changing a parameter is implicitly a new, unvalidated variant and should reset the promotion gate's "track record," not inherit it.
- Position sizing logic (see [strategy-interface.md](./strategy-interface.md)): the same `PositionSizer` configuration, scaled only by the account size difference between sandbox and live, not reconfigured ad hoc at promotion time.

## What's allowed to change

- The `ExecutionEngine`/broker adapter (simulated fills → sandbox broker API → live broker API).
- Position size *scale* (same relative sizing logic, applied to a different account equity).
- Alerting thresholds (live deployments get stricter, more urgent alerting than sandbox; see [../trading/live-monitoring.md](../trading/live-monitoring.md)).

## Rollback

Demoting a live deployment back to paused/stopped is always available (see [../trading/order-lifecycle.md](../trading/order-lifecycle.md)); demoting from live back to sandbox (keeping the strategy running but with fake money again) is a reasonable response to live performance diverging badly from sandbox/backtest expectations, and should be a first-class, low-friction action in the UI, not something that requires deleting and recreating the deployment.
