# Python tooling and standards

Covers every Python app under `apps/`: `apps/etl`, `apps/research`, `apps/backtesting`, `apps/strategies`. See [monorepo.md](./monorepo.md) for why these live in `apps/` rather than a separate top-level `python/` directory, and [fastapi-service-structure.md](./fastapi-service-structure.md) for the internal-API structure each FastAPI-fronted app follows.

## Toolchain

| Concern | Tool | Notes |
| --- | --- | --- |
| Interpreter | **Python 3.13** | Latest version with full ecosystem support across numpy, polars, pandas, arcticdb, and ML/quant libraries as of this writing. Python 3.14 is the newest stable CPython release but is deliberately not used yet: C-extension-heavy libraries this project depends on (arcticdb in particular) lag new CPython releases by a few months for compiled wheel support. Revisit this choice when ArcticDB and polars both publish 3.14 wheels. |
| Env/dependency management | **uv** | One `pyproject.toml` + `uv.lock` per app under `apps/*/`; `uv run`, `uv sync`. No `pip`/`poetry`/`conda` mixed in. |
| Web framework (where an HTTP surface exists) | **FastAPI** | `apps/etl`, `apps/research`, `apps/backtesting`; see [fastapi-service-structure.md](./fastapi-service-structure.md) |
| ORM | **SQLAlchemy** | Explicit `Session` passed into repository functions, never a global/implicit session; see [fastapi-service-structure.md](./fastapi-service-structure.md) |
| Validation / schemas | **Pydantic** | Request/response models, strategy parameters, LLM structured-output schemas |
| Durable workflows / scheduling | **Temporal** | ETL pipeline runs, backtest runs, the AI background search loop; see [../data/etl-pipeline-design.md](../data/etl-pipeline-design.md) |
| Lint + format | **ruff** | Replaces flake8/isort/black/pyupgrade. Config in root `pyproject.toml` `[tool.ruff]`, inherited by every app. See [linting-and-hooks.md](./linting-and-hooks.md) |
| Type checking | **pyright** | Run in CI on every `apps/*` Python package; strategy code especially benefits from this given how easy an off-by-one on a `shift()`/lookahead bug is to introduce silently |
| Testing | **pytest** | `pytest-asyncio` for anything hitting async broker/data APIs; property-based tests (`hypothesis`) encouraged for backtest engine invariants (e.g. "equity curve never goes negative without a matching drawdown event") |
| Notebooks | **Jupyter**, via `uv run jupyter lab` | Notebooks are for exploration only; see [../research/notebook-workflow.md](../research/notebook-workflow.md) for the rule that a strategy never ships as a notebook |

## Package layout

```text
apps/
├── etl/
│   ├── pyproject.toml
│   ├── src/opentrade_etl/        # FastAPI app + Temporal workflows/activities, see
│   │                               # ../data/etl-pipeline-design.md and fastapi-service-structure.md
│   └── tests/
├── research/
│   ├── pyproject.toml
│   ├── src/opentrade_research/   # FastAPI app: data queries, dataset/enrichment job definitions
│   └── tests/
├── backtesting/
│   ├── pyproject.toml
│   ├── src/opentrade_backtesting/  # FastAPI app + Temporal workflows for backtest execution,
│   │                                 # plus the fill-simulation engine itself
│   └── tests/
└── strategies/
    ├── pyproject.toml
    ├── src/opentrade_strategies/   # no HTTP surface: strategy definitions + the live/sandbox
    │                                # execution engine, imported directly by backtesting/worker
    └── tests/
```

`packages/py-shared/src/opentrade_shared/` (generated Pydantic models + small hand-written cross-cutting utils, see [monorepo.md](./monorepo.md)) is a dependency of all four. Each app is independently `uv`-managed with its own `pyproject.toml`/`uv.lock`, part of a `uv` workspace rooted at the repo root, so a single `uv sync` installs everything for local dev, while production containers (see [../infra/docker-topology.md](../infra/docker-topology.md)) install only the one app they run, keeping, say, the backtesting worker image free of Jupyter.

## Style rules

- Type hints on every public function signature; `ruff`'s `ANN` rules enabled.
- **No abstract classes.** No `ABC`/`abstractmethod` anywhere in this codebase. Where a shared contract across interchangeable implementations is needed, use `typing.Protocol` (structural typing, no inheritance required) or plain functions/dataclasses. See [../backtesting/strategy-interface.md](../backtesting/strategy-interface.md) (strategies) and [../data/etl-pipeline-design.md](../data/etl-pipeline-design.md) (pipeline sources) for the two places this is applied concretely.
- `Decimal` for anything representing money or a tradeable quantity that crosses into order/account logic, never `float` (see [numeric-and-money-data.md](./numeric-and-money-data.md)). `float`/`numpy.float64` remains correct and expected for raw market data series (OHLCV, indicators) inside ArcticDB and inside backtest vectorized math; the boundary is where a float-based price series turns into an actual order or balance.
- No bare `except:`; catch specific exceptions, especially around broker API calls, where a timeout, a rate limit, and an actual rejection are different cases the caller needs to distinguish.
- Prefer `polars` over `pandas` for new ETL/research code touching large time-series data (meaningfully faster, lower memory, better multi-core use); `pandas` remains acceptable for strategy code where a specific library (e.g. a TA indicator library) only accepts a `pandas.DataFrame`, and for small in-memory research sketches where the performance difference is irrelevant.
- No network calls inside a strategy's `on_bar`/`on_tick` hot path (see [../backtesting/strategy-interface.md](../backtesting/strategy-interface.md)): data a strategy needs must be precomputed/prefetched, so backtest and live behave identically and a live strategy never blocks on a slow external call mid-decision.

## CI

Each `apps/*` Python package runs `uv run ruff check`, `uv run ruff format --check`, `uv run pyright`, `uv run pytest` independently in CI, matrixed, so a change to `backtesting` doesn't wait on `etl`'s (potentially slower, data-dependent) test suite. See [linting-and-hooks.md](./linting-and-hooks.md) for the local pre-commit/pre-push mirror of this.
