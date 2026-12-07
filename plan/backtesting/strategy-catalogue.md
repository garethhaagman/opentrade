# Strategy catalogue

## The idea

Every strategy ever formalized (human-authored or AI-suggested, tested or abandoned) is a row in a durable catalogue, not a file that exists only if someone remembers to keep it. This is both a practical need (comparing many candidates, especially once the AI background search is running) and the mechanism that makes the AI signal-finding loop's output legible rather than a black box (see [../ai/background-strategy-search.md](../ai/background-strategy-search.md)).

## Catalogue entry fields

| Field | Notes |
| --- | --- |
| `id`, `name`, `description` | |
| `strategy_class` | Which `Strategy` subclass/template it's based on |
| `parameters` | The specific typed parameter values for this entry (see [strategy-interface.md](./strategy-interface.md)) |
| `origin` | `manual` or `ai_search` (see [../ai/background-strategy-search.md](../ai/background-strategy-search.md)); if `ai_search`, which search run produced it |
| `status` | `idea → backtested → sandbox → live → retired` |
| `backtest_runs[]` | Every backtest ever run against this entry, each with its own report (see [metrics-and-reporting.md](./metrics-and-reporting.md)) |
| `deployments[]` | Every sandbox/live deployment of this entry (see [../trading/order-lifecycle.md](../trading/order-lifecycle.md)) |
| `tags` | Free-form (e.g. `pairs`, `mean-reversion`, `uk-equities`), for browsing/filtering the catalogue as it grows |

## Why "retired" is a status, not a delete

A strategy that stopped working (or never worked) stays in the catalogue, retired rather than deleted. The catalogue's value compounds over time specifically because it also records what *didn't* work and why, which is exactly the kind of institutional memory a solo operator has no other durable place to keep, and exactly the kind of data that should feed back into the AI search loop's priors (don't re-suggest a close variant of something already tried and retired, see [../ai/background-strategy-search.md](../ai/background-strategy-search.md)).

## Browsing and comparison

The web app's strategy catalogue screen (see [../research/research-api-and-ui.md](../research/research-api-and-ui.md)) supports filtering by status/tag/origin and comparing multiple entries' metrics side by side, since the main use of this catalogue day to day is "what have I already tried before I spend time on this new idea."
