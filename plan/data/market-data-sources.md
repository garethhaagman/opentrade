# Market data sources

OpenTrade is constrained to **publicly available APIs** a UK-based individual can actually sign up for, no institutional data agreements, no prime brokerage feeds. This doc inventories realistic sources per asset class and granularity. Treat the specific vendors as a starting shortlist to validate (pricing, ToS, UK accessibility all change), not a locked-in commitment: [../compliance/broker-and-data-api-terms.md](../compliance/broker-and-data-api-terms.md) is where ToS compliance for whichever is actually chosen gets tracked.

## What's realistic by granularity

| Granularity | Realistic for a public/retail API? | Notes |
| --- | --- | --- |
| EOD (daily) bars | Yes, often free or near-free | Multiple providers, long history commonly available |
| Intraday bars (1min-1hr) | Yes, with limits | Usually rate-limited or capped lookback on free/cheap tiers; paid tiers needed for serious intraday backtesting depth |
| Tick-level / Level 1 quotes | Sometimes, expensive at real depth | Often only via the broker's own execution-linked feed, not a separate data vendor, at retail-accessible pricing |
| Level 2 / order book depth | Rarely at retail-accessible pricing | Generally out of scope for v1; revisit only if a specific strategy class demonstrably needs it |
| Fundamentals (earnings, financials) | Yes | Several free/freemium providers; coverage and history length vary |
| Corporate actions (splits, dividends) | Yes, but quality varies | Get this from a dedicated reference-data source, not inferred from price jumps; see [reference-data.md](./reference-data.md) |

## Candidate sources to evaluate (not final)

| Source | Asset classes | Granularity | UK-accessibility notes |
| --- | --- | --- | --- |
| Broker's own market data API (whichever broker is chosen, see [../trading/broker-selection.md](../trading/broker-selection.md)) | UK/US listed equities, ETFs | EOD + intraday, sometimes streaming | Usually free once a brokerage account exists; tied to that broker's instrument universe |
| A general equities/ETF data API (e.g. a Polygon.io/Twelve Data/Alpha Vantage-class provider) | Global equities, ETFs, FX | EOD + intraday on paid tiers | Evaluate each for UK/LSE coverage specifically: many US-centric providers have thin UK-listing coverage; verify before committing |
| London Stock Exchange or UK-focused data provider | UK equities | Varies by provider/tier | Worth checking specifically for FTSE 100/250 coverage depth, since US-centric vendors are often weak here |
| FX data API | Major/minor FX pairs | EOD + intraday | Several free tiers exist; useful for cross-asset signals even if FX itself isn't traded initially |
| Macro/economic data (e.g. a central bank or statistics agency API) | Macro indicators | Low frequency (daily/monthly) | Typically free, public-sector APIs (Bank of England, ONS); useful context features rather than tradeable instruments themselves |

**Action item before building the first ETL pipeline**: pick one equities data source and one FX/macro source, verify their UK-listing coverage and rate limits against a real free-tier account, and record the actual chosen provider + plan tier + rate limits in this doc (replacing this placeholder table) before writing pipeline code against it. Don't let the pipeline code assume a vendor's API shape that was never actually verified against a real account.

## Why not higher frequency

Tick-level/HFT-grade data and the infrastructure to act on it (colocation, direct exchange feeds) are both expensive and unnecessary for the strategy classes in scope; see [../trading/strategy-scope.md](../trading/strategy-scope.md). Public retail APIs also typically rate-limit or throttle in ways that make sub-minute systematic trading impractical regardless of ambition.

## Historical backfill vs. ongoing refresh

Each source needs two pipeline modes, not one (see [etl-pipeline-design.md](./etl-pipeline-design.md)):

- **Backfill**: a one-time (or occasionally re-run) job that pulls as much history as the API/plan tier allows, for building out a research dataset.
- **Incremental refresh**: a scheduled job that pulls only new data since the last successful run, for keeping the dataset current for live/sandbox strategies.
