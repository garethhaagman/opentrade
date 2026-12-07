# Python tooling and standards

Covers everything under `python/`: ETL pipelines, the research stack, the backtesting engine, and strategy code.

## Toolchain

| Concern | Tool | Notes |
| --- | --- | --- |
| Interpreter | **Python 3.13** | Latest version with full ecosystem support across numpy, polars, pandas, arcticdb, and ML/quant libraries as of this writing. Python 3.14 is the newest stable CPython release but is deliberately not used yet: C-extension-heavy libraries this project depends on (arcticdb in particular) lag new CPython releases by a few months for compiled wheel support. Revisit this choice when ArcticDB and polars both publish 3.14 wheels. |
| Env/dependency management | **uv** | One `pyproject.toml` + `uv.lock` per Python package under `python/*/`; `uv run`, `uv sync`. No `pip`/`poetry`/`conda` mixed in. |
| Lint + format | **ruff** | Replaces flake8/isort/black/pyupgrade. Config in root `pyproject.toml` `[tool.ruff]`, inherited by each subpackage. |
| Type checking | **pyright** (or mypy, pick one and standardize) | Run in CI on every `python/*/` package; strategy code especially benefits from this given how easy an off-by-one on a `shift()`/lookahead bug is to introduce silently. |
| Testing | **pytest** | `pytest-asyncio` for anything hitting async broker/data APIs; property-based tests (`hypothesis`) encouraged for backtest engine invariants (e.g. "equity curve never goes negative without a matching drawdown event"). |
| Notebooks | **Jupyter**, via `uv run jupyter lab` | Notebooks are for exploration only; see [../research/notebook-workflow.md](../research/notebook-workflow.md) for the rule that a strategy never ships as a notebook. |

## Package layout

```text
python/
├── pyproject.toml          # workspace root (uv workspace), shared ruff/pyright config
├── etl/
│   ├── pyproject.toml
│   └── src/opentrade_etl/
├── research/
│   ├── pyproject.toml
│   └── src/opentrade_research/
├── backtesting/
│   ├── pyproject.toml
│   └── src/opentrade_backtesting/
├── strategies/
│   ├── pyproject.toml
│   └── src/opentrade_strategies/
└── shared/
    ├── pyproject.toml
    └── src/opentrade_shared/      # generated models + small hand-written cross-cutting utils
```

Each subpackage is independently `uv`-managed but part of a `uv` workspace at `python/pyproject.toml`, so a single `uv sync` at the root installs everything for local dev, while production containers (`infra/`) install only the subpackage(s) they need, keeping the backtesting worker image free of, say, Jupyter.

## Style rules

- Type hints on every public function signature; `ruff`'s `ANN` rules enabled.
- `Decimal` for anything representing money or a tradeable quantity that crosses into order/account logic, never `float` (see [numeric-and-money-data.md](./numeric-and-money-data.md)). `float`/`numpy.float64` remains correct and expected for raw market data series (OHLCV, indicators) inside ArcticDB and inside backtest vectorized math; the boundary is where a float-based price series turns into an actual order or balance.
- No bare `except:`; catch specific exceptions, especially around broker API calls, where a timeout, a rate limit, and an actual rejection are different cases the caller needs to distinguish.
- Prefer `polars` over `pandas` for new ETL/research code touching large time-series data (meaningfully faster, lower memory, better multi-core use); `pandas` remains acceptable for strategy code where a specific library (e.g. a TA indicator library) only accepts a `pandas.DataFrame`, and for small in-memory research sketches where the performance difference is irrelevant.
- No network calls inside a `Strategy.on_bar()`/`on_tick()` hot path (see [../backtesting/strategy-interface.md](../backtesting/strategy-interface.md)): data a strategy needs must be precomputed/prefetched, so backtest and live behave identically and a live strategy never blocks on a slow external call mid-decision.

## CI

Each `python/*/` package runs `uv run ruff check`, `uv run ruff format --check`, `uv run pyright`, `uv run pytest` independently in CI, matrixed, so a change to `backtesting/` doesn't wait on `etl/`'s (potentially slower, data-dependent) test suite.
