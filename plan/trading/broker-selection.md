# Broker selection

## Requirements

A broker is a hard dependency on: having a real, usable API (not just a web/mobile app); offering a **sandbox/paper trading environment** callable via that same API (see [sandbox-environment.md](./sandbox-environment.md), this is non-negotiable, not a nice-to-have); being accessible to a UK resident as an individual (not requiring a UK or EU entity, professional/institutional status, or minimum deposits incompatible with a personal account); and covering the instrument universe in [strategy-scope.md](./strategy-scope.md) (UK + major US listed equities/ETFs).

## Evaluation checklist (apply to any specific broker before committing)

- [ ] API documentation is public and complete enough to build against without a sales call.
- [ ] Sandbox/paper environment exists, is callable via the same API shape as live (not a separate, divergent sandbox-only API), and has no meaningfully different rate limits that would make sandbox testing an inaccurate preview of live behavior.
- [ ] Order types needed (market, limit, stop) are supported via the API, not just the broker's own UI.
- [ ] Market data available via the API is sufficient for at least order-status/fill confirmation (separate from the primary market data source in [../data/market-data-sources.md](../data/market-data-sources.md), which may or may not be the same provider).
- [ ] Commission structure and any API usage fees are understood and cheap enough not to erode the strategy classes in scope (intraday, moderate turnover).
- [ ] Rate limits are documented and compatible with the polling/order-submission patterns [order-lifecycle.md](./order-lifecycle.md) needs.
- [ ] Account opening is realistically achievable as an individual UK resident without professional/institutional status, and the broker is properly UK/FCA-regulated or operating legally in the UK for retail clients (see [../compliance/uk-retail-trading-rules.md](../compliance/uk-retail-trading-rules.md); using an unregulated or improperly-operating broker is a real risk to flag, not a detail to skip).
- [ ] Terms of service permit algorithmic/automated order submission via API for a retail account (some brokers restrict this, or treat it differently for pricing/liability purposes; read the actual ToS, don't assume).

**Action item before building the broker adapter**: run this checklist against specific candidate brokers with a real account, and record the chosen broker, its actual API shape, and any caveats discovered in [../compliance/broker-and-data-api-terms.md](../compliance/broker-and-data-api-terms.md), before writing adapter code against assumed API behavior.

## Broker adapter architecture

One `BrokerAdapter` interface (submit order, cancel order, get positions, get account balance, stream/poll order status), implemented once per broker, used identically by sandbox and live execution (same adapter class, different base URL/credentials per [../system_architecture/strategy-execution-model.md](../system_architecture/strategy-execution-model.md)). Strategy code and the execution engine never call a broker's SDK directly; everything broker-specific is contained in `python/strategies` (no, actually in a dedicated `opentrade_execution`/broker-adapters package, see [../system_architecture/strategy-execution-model.md](../system_architecture/strategy-execution-model.md)) behind this interface, so adding a second broker later, or switching, doesn't touch strategy code.

## Multi-broker as a later possibility, not a day-one requirement

Supporting more than one broker (e.g. for redundancy, or because UK equities and US equities end up better served by different brokers) is architecturally supported by the adapter pattern above but not required for v1. Don't build a broker-abstraction-of-an-abstraction speculatively; build the one real adapter well, and generalize only when a second real broker is actually being integrated.
