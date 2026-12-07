# Fill simulation

## Why this matters more than the signal logic, usually

A strategy's signal can be correct and still lose money live if the backtest's assumptions about *getting filled* were unrealistic. For the asset classes and frequencies in scope (intraday equities/ETFs, see [../trading/strategy-scope.md](../trading/strategy-scope.md)), fill simulation quality matters more to backtest trustworthiness than squeezing extra signal accuracy.

## Minimum model

| Concern | v1 approach |
| --- | --- |
| Fill price | Next bar's open (for signals generated on bar close) or the bar's VWAP approximation, never the same bar's close the signal was generated from (that's lookahead) |
| Slippage | A configurable fixed bps cost applied against the fill price by default; upgrade to a volume-participation-aware model (fill quality degrades if order size is large relative to the bar's volume) once position sizes are large enough for that to matter |
| Transaction costs | Explicit, configurable per broker: commission (flat or per-share) + any spread cost; UK stamp duty (0.5% on most UK equity purchases, see [../compliance/uk-retail-trading-rules.md](../compliance/uk-retail-trading-rules.md)) must be modeled for UK-listed instruments specifically, since it's a real, non-trivial cost that a US-centric backtest template would silently omit |
| Partial fills | Modeled as fully filled by default for v1, given realistic position sizes relative to liquid instrument volumes; revisit if strategies start sizing positions large enough relative to average volume for this assumption to matter |
| Market impact | Not modeled in v1 (position sizes relative to the intended liquid universe shouldn't move the market); explicitly flagged as an assumption in every backtest report (see [metrics-and-reporting.md](./metrics-and-reporting.md)) |

## Order types and their simulation

- **Market order**: fills next bar per the price model above, with slippage applied.
- **Limit order**: fills only if the subsequent bar's range actually crosses the limit price; a limit order that never would have filled historically must not be simulated as filled.
- **Stop order**: same cross-the-range check, triggering a market-order fill once crossed.

## What "realistic" means operationally

The fill simulator must be pessimistic by default, not optimistic: when a modeling choice is ambiguous (e.g. whether a limit order right at a bar's high/low would have filled), bias toward the assumption that produces a *worse* simulated outcome. A backtest that systematically flatters itself is worse than useless; it actively misleads the promotion decision in [research-to-live.md](./research-to-live.md).

## Where this lives

`python/backtesting/src/opentrade_backtesting/fills.py`; the same fill-cost model (commission, stamp duty, spread assumptions) is also surfaced in sandbox mode as a *comparison* against the sandbox broker's actual simulated fills, so divergence between "what the backtest assumed" and "what the sandbox broker actually did" is visible before a strategy ever reaches live (see [../trading/sandbox-environment.md](../trading/sandbox-environment.md)).
