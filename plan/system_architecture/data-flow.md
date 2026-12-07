# Data flow: source API to strategy decision

This traces one concrete path end to end, since it's the path every other feature (backtesting, AI signal search, live trading) ultimately depends on.

```text
external API            ETL pipeline              storage                research/backtest/live
(market data,     ──▶   (scheduled job,     ──▶   (ArcticDB or     ──▶   (reads from storage,
 alt-data, news)         worker, Python)           object storage)        never calls external
                                                                           APIs directly)
```

## Steps

1. **Source API call.** A scheduled or triggered job in `worker` calls a market data or alt-data provider's public API (see [../data/market-data-sources.md](../data/market-data-sources.md)). Credentials and rate-limit handling live entirely inside the relevant pipeline module; no other part of the system talks to external data APIs directly.
2. **Landing.** The raw response is written, unmodified, to object storage (MinIO) under a path keyed by source/date/request, before any parsing. This is the "did we actually receive this data" audit trail, and lets a parsing bug be fixed and replayed against the original payload instead of needing to re-fetch (useful when a provider's free/cheap tier has tight rate limits).
3. **Parse and validate.** The pipeline parses the raw payload into a typed, schema-checked structure (symbol, timestamp in UTC, OHLCV fields, etc.), rejecting or quarantining rows that fail validation (e.g. a negative price, a timestamp outside expected range) rather than silently writing bad data into the time-series store. See [../data/etl-pipeline-design.md](../data/etl-pipeline-design.md).
4. **Write to the appropriate store.**
   - Structured time-series (bars, ticks, computed features) → **ArcticDB**, organized per [../data/arcticdb-schema.md](../data/arcticdb-schema.md).
   - Unstructured or semi-structured alt-data (satellite imagery, scraped social posts, filings text) → **object storage**, with any LLM-derived structured enrichment written back to Postgres or a dedicated ArcticDB library once enriched (see [../data/llm-enrichment-jobs.md](../data/llm-enrichment-jobs.md)).
5. **Pipeline run is recorded.** Every pipeline run writes a row to a `pipeline_runs` table in Postgres (source, time range covered, row counts, success/failure, duration), which is both how [../trading/live-monitoring.md](../trading/live-monitoring.md) alerts on stale data and how the research stack can check "is this dataset actually up to date" before trusting a backtest.
6. **Consumption.** Research notebooks, the backtesting engine, and live strategy execution all read from ArcticDB/Postgres only, never from a live API call mid-strategy-logic. This is deliberate: it keeps backtest and live execution symmetric (see [../backtesting/research-to-live.md](../backtesting/research-to-live.md)) and keeps a strategy's hot path free of network latency/rate-limit risk.

## Refresh cadence

Different data types refresh on different schedules, all defined declaratively per source (see [../data/etl-pipeline-design.md](../data/etl-pipeline-design.md)):

| Data type | Typical cadence |
| --- | --- |
| EOD daily bars | Once per day, after market close |
| Intraday bars (1min/5min) | Every few minutes during market hours, or end-of-day backfill depending on provider tier |
| Fundamentals/reference data | Daily or weekly |
| Alt-data (satellite, social) | Provider-dependent; often daily batch |
| Live/sandbox trading data | Near-real-time, driven by the broker API's own streaming or polling interface, a separate path from the ETL pipelines described above (see [../trading/order-lifecycle.md](../trading/order-lifecycle.md)) |

## Custom datasets (temporal jobs + LLM enrichment)

A separate, user-definable flow layers on top of the above: the owner can define a **custom dataset** (e.g. "daily sentiment score per FTSE 100 constituent from scraped news headlines, extracted via LLM structured output") as a scheduled job with its own source query, LLM prompt/schema, and output table. These run on the same `worker` job infrastructure and write into Postgres (for structured, queryable enrichment output) or ArcticDB (if the output is itself a time series suitable for direct strategy consumption). See [../data/custom-datasets-and-enrichment.md](../data/custom-datasets-and-enrichment.md) and [../ai/llm-enrichment-architecture.md](../ai/llm-enrichment-architecture.md).
