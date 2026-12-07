# Strategy execution model: one codepath, three environments

## The principle

A strategy object written and iterated on in a research notebook is the exact same code that runs in a backtest, in sandbox, and live. There is no "production rewrite" step, and there is no separate low-latency reimplementation (see [../backtesting/research-to-live.md](../backtesting/research-to-live.md) for the full rationale: at the frequencies this system targets, a rewrite would add risk without adding meaningful speed benefit).

```text
┌─────────────────────────────────────────────────────────────┐
│           Strategy (plain class matching StrategyProtocol)    │
│   on_bar(bar) / on_tick(tick) -> list[OrderIntent]            │
└───────────────┬───────────────────────┬───────────────────────┘
                │                       │
        ┌───────▼────────┐      ┌───────▼─────────┐
        │  Backtest       │      │  Live / Sandbox   │
        │  ExecutionEngine │      │  ExecutionEngine  │
        │  (simulated       │      │  (real broker API  │
        │   fills, from      │      │   calls, via an     │
        │   historical data)  │      │   adapter per broker) │
        └─────────────────┘      └───────────────────┘
```

What differs between environments is entirely contained in the `ExecutionEngine` implementation the strategy is handed, never in the strategy itself:

| Concern | Backtest | Sandbox | Live |
| --- | --- | --- | --- |
| Market data source | Historical, from ArcticDB | Real-time from broker/data API (sandbox feed if the broker provides one, else the same real feed as live) | Real-time from broker/data API |
| Order fills | Simulated (slippage/latency model, see [../backtesting/fill-simulation.md](../backtesting/fill-simulation.md)) | Real broker sandbox account | Real broker live account |
| Money at risk | None | None (sandbox account, fake balance) | Real |
| Speed | As fast as the data can be iterated (vectorized where possible) | Real-time, bar/tick-paced | Real-time, bar/tick-paced |

## Why not Rust for the execution engine

Considered and deliberately deferred. The frequencies this system targets (intraday bars, not sub-second HFT, see [../trading/strategy-scope.md](../trading/strategy-scope.md)) do not need microsecond-level execution latency; broker API round-trip time (tens to hundreds of milliseconds over the public internet to a retail broker) dominates total latency regardless of what language submits the HTTP request. Rewriting the execution engine in Rust would mean maintaining two implementations of order/fill logic (or a Python↔Rust FFI boundary) for a speed benefit that doesn't move the needle at this frequency. Revisit only if a specific future strategy class genuinely needs it (demonstrated, not assumed) and the Python implementation is a measured bottleneck, not a guessed one.

## Where the strategy interface lives

The `StrategyProtocol` (a `typing.Protocol`, not an abstract base class, per [../standards/python-standards.md](../standards/python-standards.md)'s no-abstract-classes rule) is defined once in `apps/strategies/src/opentrade_strategies/protocol.py`; the backtest engine lives in `apps/backtesting/src/opentrade_backtesting/engine.py`, and the live/sandbox execution engine in a sibling `opentrade_backtesting/execution.py` (or its own module if it grows large enough to warrant splitting out). See [../backtesting/strategy-interface.md](../backtesting/strategy-interface.md) for the exact interface contract.

## Deployment lifecycle

A `Deployment` (the running instance of a strategy against an account, in a given environment) moves through: `created → running → paused → stopped`, with `paused` being the safety-critical state the owner (or an automated risk-limit trigger) can always reach immediately regardless of what the strategy's own logic is doing, by killing the execution loop's ability to submit new orders while leaving existing positions alone until a deliberate liquidation decision. See [../trading/order-lifecycle.md](../trading/order-lifecycle.md) and [../trading/live-monitoring.md](../trading/live-monitoring.md).
