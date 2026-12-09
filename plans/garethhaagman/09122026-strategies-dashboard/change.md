# Strategies dashboard, with ClickHouse added for analytics

**Date:** 09 December 2026
**Author:** garethhaagman
**Type:** feature, architectural-decision

## Description of change

Added a dashboard showing trades, P&L, and risk metrics broken down by strategy over time.
Trades are attributed to the strategy that placed them. Charts support custom date ranges
and switchable types (line, area, bar). This required new database tables, a new
analytical store (ClickHouse), and a replication pipeline to keep it in sync.

## Implementation details

- `packages/db/migrations/0004_fills_equity_snapshots.sql`, `0005_replication_setup.sql`:
  new `fills` and `equity_snapshots` Postgres tables (source of truth), a
  `replication_checkpoints` table, and a logical-replication publication.
- `docker-compose.yml`: `postgres` service now runs with `wal_level=logical` for CDC.
  New `clickhouse` and `migrate-clickhouse` services.
- `packages/db-clickhouse/` (new package): ClickHouse DDL (`fills`, `equity_snapshots`
  MergeTree tables; `pnl_by_strategy_daily`/`hourly` materialized views) and a DDL
  migration runner, kept separate from `packages/db` since it's a different SQL dialect
  and not the cross-language Postgres schema contract.
- `apps/worker/src/replication/`: a WAL consumer (`ch-sync-consumer.ts`) using Postgres's
  built-in `pgoutput` logical-replication plugin to stream `fills`/`equity_snapshots`
  inserts into ClickHouse, denormalizing `strategy_id` onto each row via an in-memory
  `deployment_id -> strategy_id` cache (`deployment-strategy-cache.ts`). LSN checkpoints
  persist to Postgres so the consumer resumes correctly after a restart.
- `apps/api/src/trades/`, `apps/api/src/metrics/` (new modules): `GET /v1/trades`
  (Postgres join through `fills -> deployments -> strategies`, never ClickHouse, since
  it's a filterable row-level list) and `GET /v1/metrics/pnl-timeseries` /
  `GET /v1/metrics/summary` (currently computed from Postgres directly, marked
  `TODO(clickhouse-cutover)`, pending a soak-tested cutover to the ClickHouse pipeline).
- `packages/types/src/{fill,equity-snapshot,trade,metrics}.ts`: new shared types.
- `apps/web/src/pages/dashboard-page.tsx` and `apps/web/src/components/dashboard/*`: the
  dashboard itself, built with Recharts. Filter state lives in URL search params. Chart
  colors use a new validated categorical palette (`--chart-1` through `--chart-8` in
  `globals.css`), checked against this app's actual light/dark surfaces with the
  `dataviz` skill's palette validator.
- `apps/web/vite.config.ts`, `docker-compose.yml` (`web` service): fixed a pre-existing
  bug where the dev-server API proxy hardcoded `localhost:3000`, which never resolves to
  the `api` container under Docker. Now reads `API_PROXY_TARGET`, set to `http://api:3000`
  in compose.

## Trade-offs

- **Chosen:** ClickHouse as a new self-hosted analytical sink, fed via CDC from Postgres.
  This reverses a previously locked decision that the self-hosted stack would stay limited
  to Postgres/Redis/MinIO/ArcticDB. Chosen because fast strategy x time P&L aggregation
  over custom date ranges doesn't fit Postgres row-store access patterns well at the
  precision/flexibility level requested, and the user explicitly asked for ClickHouse by
  name after a recommendation to stay on Postgres materialized views was raised and
  rejected.
- **Rejected:** Postgres materialized views only. Simpler, no new service, stays inside
  the original locked architecture. Rejected because the user explicitly chose ClickHouse
  over this option when asked directly.
- **Chosen:** WAL-based CDC (logical replication) over application-level dual-writes to
  keep ClickHouse in sync. The user asked for "write ahead replication" specifically,
  having initially named `wal2json` as the plugin. Rejected `wal2json` in favor of
  Postgres's built-in `pgoutput` plugin after confirming with the user: `postgres:17-alpine`
  doesn't ship `wal2json` (would require switching to a `debezium/postgres` image or
  compiling the extension), while `pgoutput` is built into core Postgres and achieves the
  same CDC goal with no new image/extension dependency.
- **Chosen:** `strategy_id` denormalized onto ClickHouse rows by the worker consumer (an
  in-memory Postgres-backed cache), not via a ClickHouse dictionary joined against a
  separately-replicated `deployments` table. Rejected the dictionary approach, raised
  directly by the user ("surely we dont need to denormalise the data right if we are
  creating projections or materialised views"), because materialized views are
  insert-triggered and compute from whatever's already on the row — they don't remove the
  need for `strategy_id` to arrive from somewhere, they only move where the join happens.
  A dictionary would mean replicating `deployments` into ClickHouse too: a second sync
  mechanism alongside the CDC pipeline, for no actual reduction in moving parts.
- **Chosen:** Trades API joins through `deployment -> strategy` at query time rather than
  storing `strategy_id` directly on the `fills`/`orders` rows in Postgres. This differs
  from the ClickHouse decision above because the trades endpoint is a single Postgres join
  query per request (cheap), not a write-time enrichment problem.
- **Rejected:** Deeper quant metrics scope (execution latency from broker round-trip,
  live order-book-based slippage) was considered but deferred — `avg_fill_latency_ms`
  ships as `null` for now since no fill-latency source exists yet; flagged, not built.

## User input

The user drove every major architectural choice in this feature directly:

- Chose "Full stack (Recommended)" over frontend-only/mocked options when asked how deep
  the backend work should go.
- Chose "Recharts" as the charting library.
- Chose "Join through deployment" over denormalizing `strategy_id` onto trade rows, then
  immediately followed up: "can we utilise clickhouse projections or materialised views
  here" — which, after a push-back proposing Postgres materialized views instead, the user
  overrode explicitly: "Actually, add ClickHouse."
- When asked which quant metric categories to include, the user said "All three" (risk-
  adjusted, exposure/concentration, execution quality).
- Said "we may need to use the write ahead replication," which became the CDC design
  (with the user approving the `pgoutput`-over-`wal2json` substitution when it was flagged).
- Pushed back directly on the worker-side `strategy_id` enrichment approach ("surely we
  dont need to denormalise the data right..."), which was addressed by explaining the
  insert-triggered nature of materialized views before the user confirmed the original
  approach ("Keep worker-side enrichment (Recommended)").
