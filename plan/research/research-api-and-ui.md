# Research surface in the web app

The web app (`apps/web`) is the full research + monitoring + control UI (see [../system_architecture/overview.md](../system_architecture/overview.md)); this doc covers its research-specific surface, as distinct from the live-monitoring surface in [../trading/live-monitoring.md](../trading/live-monitoring.md).

## Screens

| Screen | Purpose |
| --- | --- |
| Data explorer | Browse available symbols/datasets, chart price series and overlaid features, inspect pipeline freshness/health (surfacing [../data/etl-pipeline-design.md](../data/etl-pipeline-design.md)'s `pipeline_runs` records) |
| Dataset builder | Define/edit custom datasets and LLM enrichment jobs (see [../data/custom-datasets-and-enrichment.md](../data/custom-datasets-and-enrichment.md)) without writing raw SQL |
| Strategy catalogue | Every strategy ever formalized, its backtest history, current deployment status (none/sandbox/live); see [../backtesting/strategy-catalogue.md](../backtesting/strategy-catalogue.md) |
| Backtest runner/report | Configure and launch a backtest run (date range, parameters, symbol universe), view the resulting report (equity curve, metrics, trade log) |
| AI suggestions inbox | Candidates found by the background signal-search loop, pending owner review (see [../ai/background-strategy-search.md](../ai/background-strategy-search.md)) |
| Live/sandbox dashboard | Covered in [../trading/live-monitoring.md](../trading/live-monitoring.md), not this doc |

## Why the research UI isn't "just a notebook viewer"

A notebook viewer (like Wire's internal docs viewer pattern) would be the minimal option, but research here needs structured actions a plain notebook-render can't give: triggering a backtest run against the real engine (not a notebook's ad hoc approximation), browsing a strategy's deployment history, and reviewing AI-suggested candidates with a clear approve/reject action. The data explorer and dataset builder are closer to a lightweight BI tool than a notebook viewer; the strategy catalogue and backtest report are closer to a CI dashboard. Jupyter itself remains the tool for true open-ended exploration (see [python-stack.md](./python-stack.md)), accessed separately (`uv run jupyter lab`, or a hosted JupyterHub-style container later if remote notebook access is wanted), not reimplemented inside the web app.

## API surface this screen set implies

Mostly covered by [../standards/api/README.md](../standards/api/README.md)'s general conventions; the research-specific endpoints are things like `GET /v1/market-data/{symbol}/bars`, `GET /v1/data-sources`, `GET /v1/datasets`, `POST /v1/datasets`, `GET /v1/strategies`, `POST /v1/strategies/{id}/backtests`. Full resource list belongs in the generated `openapi.yaml` once `apps/api` exists, not duplicated here.
