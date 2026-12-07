# Research Python stack

See [../standards/python-standards.md](../standards/python-standards.md) for the full toolchain decision (Python 3.13, uv, ruff). This doc covers what's specific to the research workflow rather than the general Python standard.

## Environment

`python/research/pyproject.toml` depends on `opentrade_shared` (generated types, see [../standards/monorepo.md](../standards/monorepo.md)), `opentrade_etl` (to read pipeline metadata/trigger backfills from a notebook), direct ArcticDB and Postgres clients, `polars`/`pandas`, plotting libraries (see [visualization.md](./visualization.md)), and Jupyter itself. It does **not** depend on `opentrade_backtesting` or `opentrade_strategies` as runtime dependencies of the research environment broadly, those are imported explicitly inside a notebook only once an idea is far enough along to backtest, keeping the base research environment lighter.

```sh
cd python/research
uv sync
uv run jupyter lab
```

## Data access from a notebook

```python
from opentrade_research.data import bars, features

df = bars("LSE:VOD", granularity="1d", start="2020-01-01", end="2026-12-01")
sentiment = features("news_sentiment", symbols=["LSE:VOD", "LSE:BARC"])
```

`opentrade_research.data` is a thin, read-oriented convenience layer over the same ArcticDB/Postgres access code `opentrade_backtesting` uses internally (not a reimplementation), so a query written in a notebook behaves identically once the same data access happens inside a strategy's backtest run.

## What a research environment is for

- Exploring a new data source or feature for obvious signal (correlation with forward returns, visual inspection of regime behavior).
- Prototyping an idea's core logic (a pairs-trading spread calculation, a mean-reversion threshold) against historical data without the ceremony of a full `Strategy` class.
- Comparing candidate parameterizations before committing to a specific set to actually backtest formally.

## What it's explicitly not for

Running anything resembling a real backtest (with realistic fill simulation, transaction costs, position sizing) belongs in `python/backtesting` via a proper `Strategy` class (see [notebook-workflow.md](./notebook-workflow.md) and [../backtesting/strategy-interface.md](../backtesting/strategy-interface.md)), not a hand-rolled notebook loop that approximates one. The moment a notebook starts computing something that looks like an equity curve, that's the signal to graduate it.
