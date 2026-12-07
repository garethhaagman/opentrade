# Observability (logging + tracing)

Request logging and tracing are **framework defaults** for the TypeScript services (`apps/api`, `apps/worker`): new endpoints and job types get both with zero per-handler code, following the same pattern as Wire's `@wire/observability` package (here, `@opentrade/observability`): a Pino logger + OpenTelemetry SDK wired once at bootstrap, auto-instrumenting HTTP, Postgres, and Redis clients.

For the Python side (`apps/etl`, `apps/research`, `apps/backtesting`, `apps/strategies`), the equivalent is `opentrade_shared.observability`: a `structlog` (or stdlib `logging` with a JSON formatter) setup plus `opentelemetry-sdk` auto-instrumentation for `httpx`/`psycopg`/FastAPI, so a trace started in `apps/api` (e.g. "run this backtest") continues through the Temporal workflow/activities that actually execute it (Temporal's own context propagation carries the trace across activity boundaries), correlated by the same `request_id`/trace context throughout.

## What you get automatically

| Signal | Where | What |
| --- | --- | --- |
| Access log | stdout | One line per HTTP request: `METHOD path status durationMs request_id` |
| Job log | stdout | One line per background job (backtest run, ETL pipeline run, enrichment job): `job_type job_id status durationMs` |
| Levels | `LOG_LEVEL` | `fatal` \| `error` \| `warn` \| `info` \| `debug` \| `trace` (default `info`) |
| Traces | OTEL SDK | Auto-instrumented HTTP, Postgres, Redis, and (Python side) broker/data API HTTP calls |
| Correlation | span + log | `X-Request-ID` / `meta.request_id` stamped on the active span, propagated into job metadata |

## Local observability stack

Self-hosted Grafana + Loki + Tempo, same as Wire's pattern, provisioned via a Docker Compose profile, with one addition specific to this project: a **trading-specific dashboard** (order fill latency, broker API error rate, strategy P&L over time, data pipeline freshness/staleness per source) alongside the generic request-latency dashboards. See [../trading/live-monitoring.md](../trading/live-monitoring.md) for what that dashboard needs to show and [../infra/docker-topology.md](../infra/docker-topology.md) for where it runs.

## What to do in new code

- **Controllers / services / strategy code:** nothing for request/job lifecycle; it's automatic.
- **Never** use `console.log`/`print()` for anything that should be a structured log line in `apps/api`, `apps/worker`, or any Python app's production code paths. `print()` remains fine inside a research notebook, which is explicitly exploratory and not production code.
- Custom spans only when auto-instrumentation can't see the work (e.g. a pure CPU-bound backtest vectorized computation worth timing on its own).

## Alerting (the one thing that must not be optional)

Three alert classes are non-negotiable from day one of live trading, routed to the owner directly (email/SMS/push, not just a dashboard someone has to remember to check):

1. A live deployment's realized loss crosses a configured threshold.
2. A broker API call fails repeatedly (possible connectivity loss while a strategy is live).
3. A scheduled data ETL pipeline fails to refresh (a strategy silently trading on stale data is worse than a strategy that stops).

See [../trading/live-monitoring.md](../trading/live-monitoring.md) for the full alerting design.
