# Data

Nothing else in this system (research, backtesting, AI signal search, live trading) works without reliable, queryable data landing somewhere. This directory specifies what data, from where, how it's ingested, and where it's stored.

| Doc | Contents |
| --- | --- |
| [market-data-sources.md](./market-data-sources.md) | UK-accessible public market data APIs: what's realistic at what cost/granularity |
| [etl-pipeline-design.md](./etl-pipeline-design.md) | Pipeline architecture: scheduling, idempotent refresh, validation, backfill |
| [arcticdb-schema.md](./arcticdb-schema.md) | Why ArcticDB, library/symbol organization, versioning |
| [object-storage-layout.md](./object-storage-layout.md) | MinIO bucket layout for raw landing data, alt-data, model/backtest artifacts |
| [alternative-data.md](./alternative-data.md) | Satellite imagery, social/news data: what's realistic, licensing caveats |
| [custom-datasets-and-enrichment.md](./custom-datasets-and-enrichment.md) | User-defined scheduled jobs that assemble and LLM-enrich datasets for strategy use |
| [reference-data.md](./reference-data.md) | Symbology, corporate actions, calendars: the unglamorous data a backtest silently depends on getting right |

## Storage decision at a glance

| Data shape | Store |
| --- | --- |
| OHLCV bars, ticks, computed numeric features, time-indexed | **ArcticDB** |
| Raw API responses (pre-parse), satellite imagery, scraped documents, model artifacts, backtest result blobs | **Object storage (MinIO)** |
| Strategy/deployment/order/account metadata, pipeline run logs, LLM enrichment job definitions and structured output rows | **Postgres** |

The rule of thumb: if it's a numeric time series a strategy will directly query by symbol and date range, it's ArcticDB. If it's a blob (image, raw JSON, PDF, zipped archive), it's object storage, with any extracted structure written to Postgres or back to ArcticDB. See each store's rationale in [arcticdb-schema.md](./arcticdb-schema.md) and [object-storage-layout.md](./object-storage-layout.md).
