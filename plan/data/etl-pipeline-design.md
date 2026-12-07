# ETL pipeline design

## Goals

- Every pipeline is **idempotent**: re-running it for a time range it already covers produces the same result, not duplicates.
- Every pipeline **records its own run** (success/failure, rows written, time range covered) so staleness/failure is observable without reading logs (see [../standards/observability.md](../standards/observability.md) and [../trading/live-monitoring.md](../trading/live-monitoring.md)).
- Raw responses are **landed before parsing** (see [../system_architecture/data-flow.md](../system_architecture/data-flow.md)), so a parser bug is recoverable by reprocessing, not by re-fetching from a rate-limited API.
- Pipelines are **declared, not hand-wired**: adding a new data source or a new symbol universe should mean writing a config + a thin source-specific adapter, not duplicating scheduling/validation/storage plumbing.

## Pipeline shape

```python
class DataPipeline(Protocol):
    source_id: str
    def fetch(self, window: TimeWindow) -> RawPayload: ...
    def parse(self, raw: RawPayload) -> pl.DataFrame: ...
    def validate(self, df: pl.DataFrame) -> ValidationResult: ...
    def write(self, df: pl.DataFrame) -> WriteResult: ...
```

A generic `PipelineRunner` (in `python/etl/src/opentrade_etl/runner.py`) owns: landing the raw payload to object storage before calling `parse`, calling `validate` and quarantining failing rows rather than halting the whole run on one bad row, calling `write`, and recording the `pipeline_runs` row in Postgres, success or failure, on every run. Individual source adapters (`AlphaVantageEquitiesPipeline`, `BrokerOhlcvPipeline`, etc.) implement only `fetch`/`parse`/`validate`/`write`'s source-specific parts; `validate` and `write` are often shared helpers (e.g. a common `validate_ohlcv_bars()`) rather than fully bespoke per source.

## Scheduling

Pipelines are scheduled jobs in `worker`, triggered either by:

- A cron-like schedule (e.g. "daily bars refresh, 30 minutes after market close"), for ongoing incremental refresh.
- An explicit manual trigger (via `api`'s `POST /v1/data-sources/{id}/backfill`), for one-off/occasional historical backfill or a re-run after fixing a parser bug.

The scheduler itself is a Postgres-backed job table (consistent with [../standards/monorepo.md](../standards/monorepo.md)'s "no third stateful system for execution" stance), not a separate cron daemon or managed scheduler service.

## Validation rules (minimum bar)

- Timestamps are timezone-aware and normalized to UTC on write; a pipeline that receives exchange-local timestamps converts explicitly, never assumes.
- OHLCV sanity: `low <= open, close <= high`, no negative prices/volumes, no exact-zero volume on a bar during active trading hours (flag, don't necessarily reject, since this can be legitimate for thin instruments).
- No duplicate `(symbol, timestamp)` rows written; a re-run overwrites/upserts the same key rather than appending a duplicate (this is what makes refresh idempotent).
- Gaps are recorded, not silently skipped: a missing expected trading day/bar is logged as a known gap (useful later to distinguish "no data because market was closed" from "no data because the pipeline failed").

## Backfill vs. incremental refresh

Each pipeline config declares both a `backfill_window` (how far back to pull on first run or explicit re-backfill) and a `refresh_schedule` (ongoing cadence). The runner tracks, per source, the last successfully covered timestamp in Postgres, so incremental refresh always resumes from the right point rather than re-pulling the whole history on every scheduled run.

## Failure handling

A pipeline failure (API error, validation failure rate above threshold, timeout) marks the `pipeline_runs` row failed and does **not** silently fall back to stale data being treated as fresh: see [../trading/live-monitoring.md](../trading/live-monitoring.md) for why a live strategy depending on a failed-to-refresh dataset must alert the owner, not trade on quietly stale data. Retries use exponential backoff, capped, consistent with [../standards/api/headers.md](../standards/api/headers.md)'s general retry guidance.

## Where pipeline code lives

`python/etl/src/opentrade_etl/pipelines/<source_id>.py`, one module per source, registered in a pipeline registry that `worker`'s scheduler reads to know what exists and how to run it. See [../standards/python-standards.md](../standards/python-standards.md) for the Python package layout this sits inside.
