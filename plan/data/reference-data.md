# Reference data

The unglamorous data a backtest silently depends on getting right. A strategy backtest can look profitable purely because of a reference-data bug (an unadjusted split inflating a return, a survivorship-biased symbol universe excluding delisted losers); this doc exists so those failure modes are designed against explicitly rather than discovered after going live.

## Symbology

A canonical `{exchange}:{ticker}` form (see [arcticdb-schema.md](./arcticdb-schema.md)) that every data source's native symbol format maps into at ETL write time. Maintain a `symbology` table in Postgres: canonical symbol, exchange, each provider's native identifier for that instrument, instrument type (equity/ETF/FX pair), currency, and active/delisted status with date ranges.

## Corporate actions

Splits, dividends, mergers, ticker changes. Get this from a dedicated reference-data feed (several providers offer this, often alongside fundamentals data) rather than inferring splits from sudden price discontinuities, which is unreliable and a classic source of silent backtest corruption. Store both **adjusted** and **unadjusted** price series distinguishably (see [arcticdb-schema.md](./arcticdb-schema.md)'s `adjusted` column): a backtest must be explicit about which it's using, since mixing them mid-series is a common, hard-to-notice bug.

## Survivorship bias

The symbol universe used for backtesting must include delisted/defunct companies for the historical periods they were listed, not just today's live universe. Building or buying a survivorship-bias-free universe is a real task, not a checkbox; until it's solved, every backtest report should explicitly flag whether its universe is survivorship-bias-free or not, so a result is never presented with false confidence. See [../backtesting/metrics-and-reporting.md](../backtesting/metrics-and-reporting.md).

## Trading calendars

Exchange-specific trading days/hours (LSE, NYSE/NASDAQ, etc.), including half-days and holidays, needed for: distinguishing "no data because market closed" from "no data because pipeline failed" (see [etl-pipeline-design.md](./etl-pipeline-design.md)), and for a backtest to correctly simulate when orders would actually have been fillable. Source from a maintained calendar library/dataset rather than hand-maintaining holiday lists.

## Point-in-time correctness

Fundamentals and reference data must be usable **point-in-time**: a backtest evaluating a strategy's decision on a given date must only see data that would have actually been available on that date (e.g. not a since-restated earnings figure, not a sector classification assigned after the fact). This is a harder property to guarantee than it sounds and is a common source of lookahead bias; flag explicitly in [../backtesting/README.md](../backtesting/README.md) as a design requirement for however fundamentals data ends up stored (likely requiring an "as-of" / revision-tracked schema rather than a single current-value table).
