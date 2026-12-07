# Broker and data API terms of service: living log

This file exists to be filled in, not to be read as already-complete. Every external API this system depends on (broker, market data, alt-data, LLM provider) should have an entry here before a pipeline/adapter is built against it, recording what was actually verified, not assumed, from the provider's current terms. See [../data/market-data-sources.md](../data/market-data-sources.md), [../trading/broker-selection.md](../trading/broker-selection.md), and [../data/alternative-data.md](../data/alternative-data.md) for the selection criteria that should drive what ends up here.

## Entry template

```markdown
### <Provider name>

- **Role**: broker / market data / alt-data / LLM provider
- **Date reviewed**: <date>
- **UK retail accessibility**: confirmed how?
- **Automated/algorithmic order submission permitted** (brokers only): yes/no, citation/quote from ToS
- **Commercial/trading-decision use permitted** (data providers only): yes/no, citation from ToS
  (some free/cheap tiers explicitly exclude trading use even for personal accounts)
- **Redistribution/display restrictions**: any limits on showing this data in OpenTrade's own UI
- **Rate limits**: as documented, as actually observed
- **Data retention/deletion obligations**: any requirement to delete after a period
- **Pricing tier in use**: which plan, cost
- **Caveats discovered in practice**: anything the docs didn't make clear
```

## Entries

_(No providers have been evaluated and committed to yet. This section should be populated as part of [../data/market-data-sources.md](../data/market-data-sources.md)'s and [../trading/broker-selection.md](../trading/broker-selection.md)'s respective "action item before building" steps, before, not after, the corresponding pipeline or adapter is written.)_

## Why this file matters more than it might seem

A pipeline or broker adapter built against assumed API behavior or unverified terms is a liability that surfaces at the worst possible time, an account suspension mid-live-trade, a data feed cutoff mid-backtest-development, a legal letter over scraped data use. This log is cheap to maintain and expensive to have skipped.
