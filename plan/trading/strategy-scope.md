# Strategy scope

## What's in scope for v1

- **UK and major US listed equities and ETFs.** The most liquid, most accessible, best-documented asset class for a public-API-only individual system; also the asset class every realistic UK broker API actually supports well.
- **Intraday trading, not high-frequency.** Decisions made on bar granularities from a few minutes up to end-of-day, holding periods from intraday to multi-day. Not sub-second, not requiring colocation or a direct exchange feed. See "why not higher frequency" below.
- **Pairs/relative-value trading.** Two (or a small basket of) correlated/cointegrated instruments traded against each other's spread; a natural second strategy class once single-instrument momentum/mean-reversion strategies are working, and a good fit for the data/compute this system already has (no new asset class, no new broker capability needed, just a different signal shape).

## What's explicitly out of scope for v1

| Excluded | Why |
| --- | --- |
| High-frequency / sub-second execution | Public retail broker APIs have latency (tens to hundreds of ms over the public internet) that makes HFT structurally infeasible regardless of system design; see [../system_architecture/strategy-execution-model.md](../system_architecture/strategy-execution-model.md)'s "why not Rust" section for the related execution-speed reasoning |
| Options/derivatives | Materially more complex risk model (greeks, margin, assignment) for a first version; revisit once the equities/pairs path is proven |
| Futures | Different broker API landscape, different margin/rollover mechanics; same "revisit later" reasoning as options |
| Crypto | Not excluded on principle, genuinely deferred: different regulatory treatment in the UK (see [../compliance/uk-retail-trading-rules.md](../compliance/uk-retail-trading-rules.md)) and a different data/broker API landscape worth evaluating on its own once the core system works for equities |
| Market making / liquidity provision | Requires a different relationship with the broker/exchange (typically not accessible via a standard retail API at all) |

## Why this scope, concretely

The constraint set from the top of this plan (publicly available APIs, UK-based individual, cloud-deployed, no prime brokerage) points at exactly this asset class and frequency: liquid listed equities/ETFs are the one place data and execution APIs are both genuinely accessible to an individual at reasonable cost (see [../data/market-data-sources.md](../data/market-data-sources.md) and [broker-selection.md](./broker-selection.md)), and intraday-not-HFT is the frequency band where that same API's latency and rate limits stop being a structural blocker.

## Revisiting scope

This doc should be updated (not silently ignored) the moment a specific, demonstrated reason exists to expand scope, e.g. "pairs trading is working well and a specific options overlay would meaningfully improve risk-adjusted return, here's the backtest evidence." Scope expansion driven by ambition without that evidence is exactly the kind of complexity creep this document exists to push back against.
