# Trading

Everything about actually putting a strategy's decisions into the market: what's realistic to trade, how broker integration works, the sandbox safety net, and how a live deployment is monitored and controlled.

| Doc | Contents |
| --- | --- |
| [strategy-scope.md](./strategy-scope.md) | What's actually in scope (intraday equities, pairs) and why, explicitly ruling out HFT/derivatives for now |
| [broker-selection.md](./broker-selection.md) | UK-accessible broker APIs for an individual, what to evaluate before committing |
| [order-lifecycle.md](./order-lifecycle.md) | Order states, idempotency, risk limits, deployment pause/stop/liquidate |
| [sandbox-environment.md](./sandbox-environment.md) | Paper trading as a mandatory gate before any live deployment |
| [live-vs-sandbox-mode.md](./live-vs-sandbox-mode.md) | The app-wide live/sandbox mode switch: why it's a full modal context, not a filter, and the step-up re-auth it requires |
| [live-monitoring.md](./live-monitoring.md) | Dashboards, alerting, and what must never fail silently |
