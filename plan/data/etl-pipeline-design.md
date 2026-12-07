# ETL pipeline design

## Goals

- Every pipeline is **idempotent**: re-running it for a time range it already covers produces the same result, not duplicates.
- Every pipeline **records its own run** (success/failure, rows written, time range covered) so staleness/failure is observable without reading logs (see [../standards/observability.md](../standards/observability.md) and [../trading/live-monitoring.md](../trading/live-monitoring.md)).
- Raw responses are **landed before parsing** (see [../system_architecture/data-flow.md](../system_architecture/data-flow.md)), so a parser bug is recoverable by reprocessing, not by re-fetching from a rate-limited API.
- Pipelines are **declared, not hand-wired**: adding a new data source or a new symbol universe should mean writing a config + a thin source-specific adapter, not duplicating scheduling/validation/storage plumbing.
- Long-running, multi-step, and scheduled execution is **durable by construction**: a pipeline mid-backfill must survive a worker crash/restart without losing progress or silently double-processing.

## Why Temporal

A naive Postgres-backed job table (claim a row, run to completion, mark done) is fine for short, single-step jobs, but ETL here has exactly the properties Temporal is built for: multi-step workflows (fetch → land → parse → validate → write, each independently retryable), long-running backfills that can span hours and must survive a worker restart without re-running completed steps, and scheduling (cron-equivalent triggers) that needs to be visible and queryable, not just "a cron entry exists somewhere." Temporal gives durable execution (a workflow's state survives worker crashes, picks up exactly where it left off), built-in retry/backoff per activity, and a UI for inspecting exactly which step a given pipeline run is on or why it failed, none of which a hand-rolled `SKIP LOCKED` table provides without rebuilding a worse version of Temporal's own feature set.

Temporal runs self-hosted (its own Postgres-backed persistence, consistent with [../infra/philosophy.md](../infra/philosophy.md)'s no-managed-services stance), as an additional container alongside Postgres/Redis/MinIO/ArcticDB (see [../infra/docker-topology.md](../infra/docker-topology.md)).

## Workflow and activity shape

A pipeline is a **Temporal workflow** (`DataPipelineWorkflow`, defined in `apps/etl/src/opentrade_etl/workflows.py`), with each stage a separate **activity** so failures/retries are scoped to the stage that actually failed, not the whole run. The workflow runs its stages strictly in sequence, each as its own activity with its own retry policy: fetch the raw payload from the source, land it to object storage, parse it into a DataFrame, validate it, write it to its destination store, then record the pipeline run's outcome. Every stage after fetch takes the previous stage's output as its input, and the workflow returns the final run result once all stages complete.

Each source adapter (`AlphaVantageEquitiesSource`, `BrokerOhlcvSource`, etc., defined in `apps/etl/src/opentrade_etl/pipelines/base.py`) implements a `PipelineSource` protocol (a `typing.Protocol`, no abstract base class, per [../standards/python-standards.md](../standards/python-standards.md)) exposing a `source_id` plus `fetch`, `parse`, `validate`, and `write` methods; the activities above are thin wrappers that look up the right `PipelineSource` by `source_id` and call its methods. `validate`/`write` are often shared helper functions (e.g. a common bar-validation helper) rather than fully bespoke per source.

## Scheduling

Temporal's native **Schedules** (cron-equivalent, but visible/queryable through Temporal's own UI/API, and itself durable) trigger `DataPipelineWorkflow` runs on a recurring basis (e.g. "daily bars refresh, 30 minutes after market close"), replacing a hand-rolled cron daemon or Postgres-polling scheduler. An explicit manual trigger (via `apps/etl`'s FastAPI surface, `POST /v1/pipelines/{source_id}/backfill`, called by `apps/api`) starts a one-off workflow execution for historical backfill or a re-run after fixing a parser bug, using the same workflow definition, just a different trigger path.

## Validation rules (minimum bar)

- Timestamps are timezone-aware and normalized to UTC on write; a pipeline that receives exchange-local timestamps converts explicitly, never assumes.
- OHLCV sanity: `low <= open, close <= high`, no negative prices/volumes, no exact-zero volume on a bar during active trading hours (flag, don't necessarily reject, since this can be legitimate for thin instruments).
- No duplicate `(symbol, timestamp)` rows written; a re-run overwrites/upserts the same key rather than appending a duplicate (this is what makes refresh idempotent, and what makes Temporal's at-least-once activity retries safe to re-run).
- Gaps are recorded, not silently skipped: a missing expected trading day/bar is logged as a known gap (useful later to distinguish "no data because market was closed" from "no data because the pipeline failed").

## Backfill vs. incremental refresh

Each pipeline config declares both a `backfill_window` (how far back to pull on first run or explicit re-backfill) and a `refresh_schedule` (a Temporal Schedule spec). The workflow looks up, per source, the last successfully covered timestamp (recorded in Postgres by `record_pipeline_run_activity`) at the start of each run, so incremental refresh always resumes from the right point rather than re-pulling the whole history on every scheduled run.

## Failure handling

Each activity has its own retry policy (exponential backoff, capped, consistent with [../standards/api/headers.md](../standards/api/headers.md)'s general retry guidance); Temporal handles the retry scheduling itself rather than application code implementing backoff loops. If an activity exhausts its retries, the workflow marks the `pipeline_runs` row failed and does **not** silently fall back to stale data being treated as fresh: see [../trading/live-monitoring.md](../trading/live-monitoring.md) for why a live strategy depending on a failed-to-refresh dataset must alert the owner, not trade on quietly stale data. A failed workflow run is fully inspectable in Temporal's UI (which activity failed, with what error, after how many attempts), which is strictly more debuggable than a failed row in a job table with only whatever was logged to stdout.

## Where pipeline code lives

`apps/etl/src/opentrade_etl/pipelines/<source_id>.py` for each `PipelineSource` implementation, registered in a source registry; `apps/etl/src/opentrade_etl/workflows.py` and `activities.py` for the Temporal definitions; `apps/etl/src/opentrade_etl/<domain>/` (e.g. `pipelines/`, `datasets/`) follows the same routes/models/db_models/service/repository structure as any other FastAPI app for its HTTP surface (triggering backfills, querying pipeline status), see [../standards/fastapi-service-structure.md](../standards/fastapi-service-structure.md). The AI background search loop (see [../ai/background-strategy-search.md](../ai/background-strategy-search.md)) and the LLM enrichment jobs (see [../ai/llm-enrichment-architecture.md](../ai/llm-enrichment-architecture.md)) are both Temporal workflows too, following this same pattern rather than inventing a second execution model for "jobs that aren't exactly ETL."
