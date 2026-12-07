# Research Python stack

See [../standards/python-standards.md](../standards/python-standards.md) for the full toolchain decision (Python 3.13, uv, ruff). This doc covers what's specific to the research workflow rather than the general Python standard.

## Environment

`apps/research/pyproject.toml` depends on `opentrade_shared` (generated types, see [../standards/monorepo.md](../standards/monorepo.md)), `opentrade_etl` (to read pipeline metadata/trigger backfills from a notebook), direct ArcticDB and Postgres clients, `polars`/`pandas`, plotting libraries (see [visualization.md](./visualization.md)), and Jupyter itself. It does **not** depend on `opentrade_backtesting` or `opentrade_strategies` as runtime dependencies of the research environment broadly, those are imported explicitly inside a notebook only once an idea is far enough along to backtest, keeping the base research environment lighter. Jupyter Lab is launched from within the `apps/research` package directory via `uv run` after `uv sync`, consistent with every other app's `uv`-managed environment (see [../standards/python-standards.md](../standards/python-standards.md)).

## Data access from a notebook

`opentrade_research.data` exposes a small set of read-oriented helper functions, most notably `bars(symbol, granularity, start, end)` for pulling an OHLCV series and `features(dataset_name, symbols)` for pulling a custom dataset's enriched output (see [../data/custom-datasets-and-enrichment.md](../data/custom-datasets-and-enrichment.md)), both returning a `polars.DataFrame`. These are a thin, read-oriented convenience layer over the same ArcticDB/Postgres access code `opentrade_backtesting` uses internally (not a reimplementation), so a query written in a notebook behaves identically once the same data access happens inside a strategy's backtest run.

## What a research environment is for

- Exploring a new data source or feature for obvious signal (correlation with forward returns, visual inspection of regime behavior).
- Prototyping an idea's core logic (a pairs-trading spread calculation, a mean-reversion threshold) against historical data without the ceremony of a full `Strategy` class.
- Comparing candidate parameterizations before committing to a specific set to actually backtest formally.

## What it's explicitly not for

Running anything resembling a real backtest (with realistic fill simulation, transaction costs, position sizing) belongs in `apps/backtesting` via a proper strategy object matching `StrategyProtocol` (see [notebook-workflow.md](./notebook-workflow.md) and [../backtesting/strategy-interface.md](../backtesting/strategy-interface.md)), not a hand-rolled notebook loop that approximates one. The moment a notebook starts computing something that looks like an equity curve, that's the signal to graduate it.
