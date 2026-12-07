# ArcticDB schema and organization

## Why ArcticDB

ArcticDB is a columnar, versioned time-series database designed for exactly this workload: large OHLCV/tick datasets queried by symbol and date range, with fast range reads and native DataFrame (pandas/polars-adjacent) integration, while storing its data on an S3-compatible backend. That last property is what makes it fit the self-hosted-first stance (see [../system_architecture/overview.md](../system_architecture/overview.md)): point it at the same self-hosted MinIO instance the rest of the system uses for object storage, rather than requiring a separate managed backend.

Alternatives considered: a plain Postgres `TIMESCALEDB`/partitioned-table approach (simpler ops, one fewer moving part, but weaker on the wide-column, versioned, bulk-columnar-read access pattern this system's backtesting workload needs) and a hosted time-series service (rejected per the no-managed-services stance). ArcticDB is the right specialized tool for this one job; it does not replace Postgres as the system of record for everything else.

## Library organization

ArcticDB organizes data into **libraries** (roughly: a namespace/schema) containing **symbols** (roughly: a table, versioned). Proposed top-level library layout:

```text
arcticdb/
├── bars_1d                 # daily OHLCV bars, one symbol per instrument (e.g. "LSE:VOD", "NASDAQ:AAPL")
├── bars_1h                 # hourly bars
├── bars_1m                 # 1-minute bars (largest volume; consider separate retention policy)
├── ticks                   # raw trade/quote ticks, where a source provides them (likely sparse/limited initially)
├── features                # computed/derived features (indicators, cross-sectional ranks, alt-data-derived
│                            # signals) keyed the same way as bars, so a strategy can join on (symbol, timestamp)
└── backtests_cache          # memoized intermediate computations for repeated backtest runs (optional,
                              # performance optimization once backtest iteration speed demands it, not day-one)
```

## Symbol naming

`{exchange}:{ticker}` (e.g. `LSE:VOD`, `LSE:BARC`, `NASDAQ:AAPL`), consistent with [reference-data.md](./reference-data.md)'s symbology mapping, so a symbol is unambiguous across data sources even when a provider uses a different ticker convention internally; the ETL layer maps provider-native symbols to this canonical form at write time, not at read time.

## Schema per bar

| Column | Type | Notes |
| --- | --- | --- |
| `timestamp` | datetime64, UTC, tz-aware | Index column |
| `open`, `high`, `low`, `close` | float64 | Raw price series; see [../standards/numeric-and-money-data.md](../standards/numeric-and-money-data.md) for why float is acceptable here specifically (market data, not money owed/owned) |
| `volume` | int64 | |
| `source` | string (categorical) | Which pipeline/provider wrote this row; needed when more than one source covers the same symbol, to resolve discrepancies |
| `adjusted` | bool | Whether this row has been split/dividend-adjusted; unadjusted and adjusted series should be distinguishable, not silently merged (see [reference-data.md](./reference-data.md)) |

## Versioning

ArcticDB's native versioning (every write creates a new, queryable-by-version snapshot rather than overwriting) is used deliberately, not just accepted as a side effect: it means a backtest result can record exactly which data version it ran against, so "why did re-running this backtest produce a different number" is answerable (a corrected/restated data source, not a bug) instead of a silent mystery. Pin a specific version in backtest run metadata; don't always read "latest."

## Retention and cost

1-minute bars across a meaningful symbol universe grow fast; define a retention/downsampling policy (e.g. keep full 1-minute resolution for N months, downsample older data to 1-hour) once real storage volume is observed, rather than guessing a policy up front. Record the actual chosen policy here once set.

## Access pattern

Only `python/research`, `python/backtesting`, and `python/strategies` (via the execution engine's data-access layer) read ArcticDB directly. The TypeScript `api` service never queries ArcticDB directly for anything beyond thin charting endpoints that proxy a narrow time-range query through a small Python-side read service; this keeps the heavy time-series query logic in one language/runtime rather than maintaining an ArcticDB client in two places.
