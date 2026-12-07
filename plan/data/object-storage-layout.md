# Object storage layout (MinIO)

Self-hosted, S3-compatible, per [../system_architecture/overview.md](../system_architecture/overview.md). Used for anything that isn't a queryable time series (that's ArcticDB's job) or relational metadata (that's Postgres's job).

## Bucket layout

```text
opentrade-raw/
├── {source_id}/{yyyy}/{mm}/{dd}/{request_id}.json(.gz)     # raw landed API responses, pre-parse
                                                               # (see ../system_architecture/data-flow.md)

opentrade-altdata/
├── satellite/{provider}/{yyyy}/{mm}/{dd}/...                # satellite imagery tiles/products
├── social/{provider}/{yyyy}/{mm}/{dd}/...                    # scraped/API-sourced social posts, pre-enrichment
├── news/{provider}/{yyyy}/{mm}/{dd}/...                       # scraped/API-sourced news/filings text
└── derived/{dataset_id}/{yyyy}/{mm}/{dd}/...                   # intermediate artifacts from custom-dataset
                                                                   # enrichment jobs that aren't a clean time
                                                                   # series (e.g. a per-document LLM extraction
                                                                   # result before it's rolled up and written
                                                                   # to Postgres/ArcticDB)

opentrade-backtests/
├── {backtest_id}/report.html                                 # rendered backtest report artifact
├── {backtest_id}/trades.parquet                                # full trade log, for deep-dive analysis
└── {backtest_id}/equity_curve.parquet

opentrade-models/
└── {model_id}/{version}/...                                   # any trained model artifacts (e.g. a fitted
                                                                   # pairs-trading cointegration model, an ML
                                                                   # signal model), versioned by training run

opentrade-backups/
└── postgres/{yyyy}/{mm}/{dd}/...                               # scheduled pg_dump/WAL archive targets
```

## Why landing raw data matters here specifically

Several candidate data sources (see [market-data-sources.md](./market-data-sources.md)) are free or cheap tiers with real rate limits. Losing a parsed/validated dataset to a bug and having to re-fetch from scratch could mean hours or days of rate-limit-constrained re-pulling. Landing the raw, unparsed response first means a parser fix only requires reprocessing what's already in `opentrade-raw/`, not re-hitting the external API.

## Retention and lifecycle

- `opentrade-raw/`: keep for a bounded window (e.g. 90 days) then expire via MinIO lifecycle rules, once the parsed/validated data has been successfully written to ArcticDB/Postgres and confirmed; the raw landing zone is a recovery buffer, not permanent storage.
- `opentrade-altdata/`: retention depends on licensing terms of the specific source (see [alternative-data.md](./alternative-data.md)); some providers' terms require deletion after a defined period, which must be enforced here, not just noted.
- `opentrade-backtests/` and `opentrade-models/`: versioned, kept indefinitely (cheap, and valuable for later comparison/audit of "why did I think this strategy was good").
- `opentrade-backups/`: standard backup retention policy (e.g. daily for 30 days, weekly for a year), see [../infra/self-hosting-tradeoffs.md](../infra/self-hosting-tradeoffs.md).

## Encryption

Server-side encryption at rest enabled on all buckets; this matters most for `opentrade-backups/` (contains, transitively, everything including auth data) and any alt-data source whose license requires confidentiality of raw scraped content.
