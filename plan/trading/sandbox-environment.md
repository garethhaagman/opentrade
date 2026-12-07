# Sandbox trading environment

## Why this is mandatory, not optional

Every strategy, regardless of how strong its backtest looks, deploys to a broker's real sandbox/paper trading environment before it's ever eligible for live promotion (see [../backtesting/research-to-live.md](../backtesting/research-to-live.md)). A backtest, however carefully built, cannot observe real order-routing behavior, real (if simulated) latency, or real data-feed quirks the way an actual sandbox order submission can. This is the one gate in the entire system that should never be skippable, including by the owner's own impatience: the UI should make "deploy straight to live" structurally unavailable, not merely discouraged, for any strategy with zero sandbox history.

## What the sandbox environment is

A real deployment (see [../system_architecture/strategy-execution-model.md](../system_architecture/strategy-execution-model.md)), running the exact same strategy code, against the broker's own sandbox/paper account (fake balance, real order-routing simulation), reading the same real-time data a live deployment would. Not a second, separate simulation built by OpenTrade itself; the point is to exercise the real broker integration, not simulate it again.

## Divergence tracking

The sandbox deployment's actual performance is continuously compared against what the original backtest predicted for the equivalent period (same strategy, same parameters, replayed over the sandbox's live time window). A report surfaces:

- Fill price divergence (sandbox vs. backtest's fill simulation assumptions, see [../backtesting/fill-simulation.md](../backtesting/fill-simulation.md)): if these consistently diverge, the backtest's slippage/cost model needs recalibration.
- Signal timing divergence: did the sandbox deployment actually generate orders at the same points the backtest would have, given the same real data (catches, e.g., a data-feed latency or lookahead bug that a pure historical backtest wouldn't expose).
- Performance divergence: is the sandbox's realized (if fake) P&L trajectory broadly consistent with the backtest's predicted distribution, not just its single point estimate.

A strategy with sandbox performance diverging badly from backtest expectations should be flagged prominently in the promotion-to-live flow, not just logged somewhere the owner has to go looking for it.

## Minimum sandbox track record before live eligibility

Configurable (not hardcoded), but the system should default to a conservative minimum (e.g. a few weeks and a minimum trade count sufficient for the strategy's own trading frequency to have produced a statistically meaningful sample) before surfacing a "promote to live" action as available, consistent with [../backtesting/research-to-live.md](../backtesting/research-to-live.md)'s promotion gates.

## Multiple concurrent sandbox deployments

Because sandbox deployments carry no real financial risk, there's no reason to limit how many run concurrently; this is also the natural landing environment for every candidate the AI background search (see [../ai/background-strategy-search.md](../ai/background-strategy-search.md)) finds and wants to validate further before presenting it as a strong live candidate; see that doc for how automatic sandbox deployment of AI-found candidates is scoped and permissioned.
