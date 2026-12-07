# Notebook-to-strategy workflow

## The rule

**A strategy never ships as a notebook.** A notebook is where an idea is explored; the moment it's worth testing properly, it becomes a `Strategy` subclass in `python/strategies`, backtested through `python/backtesting`'s engine, with the notebook itself kept (if useful) as exploratory history, not as the thing that gets scheduled or deployed. This mirrors [../standards/README.md](../standards/README.md)'s broader "pattern-match an existing one" philosophy: there is exactly one code path from idea to live trading, and a notebook is upstream of it, never a parallel path.

## Workflow stages

```text
1. Explore          notebook, ad hoc queries against ArcticDB/Postgres, plots
2. Prototype         notebook, hand-rolled signal/threshold logic, rough historical check
3. Formalize           python/strategies/, a real Strategy subclass implementing on_bar/on_tick
4. Backtest              python/backtesting/ engine run, via web app or CLI, full fill simulation
5. Review                 web app backtest report: metrics, equity curve, trade log (see
                            ../backtesting/metrics-and-reporting.md)
6. (AI-assisted path)        the same stages 3-5 can be driven automatically by the background
                               signal-search loop instead of manually; see ../ai/background-strategy-search.md
7. Sandbox deploy              POST /v1/backtests/{id}/promote, owner-approved
8. Live deploy                   after sufficient sandbox track record, owner-approved
```

## Registering a strategy from a notebook

A notebook that's found something worth formalizing calls a small helper to scaffold the `Strategy` subclass file, rather than the owner copy-pasting boilerplate:

```python
from opentrade_research.scaffold import new_strategy

new_strategy(
    name="gbp_pairs_mean_reversion",
    template="pairs_trading",   # see ../backtesting/strategy-interface.md for available templates
)
```

This writes a starter file into `python/strategies/src/opentrade_strategies/` with the right base class and method stubs; the owner fills in the actual signal logic there, not in the notebook.

## Reproducibility expectation

Any notebook whose conclusion materially influenced a strategy that got deployed should be kept (committed, not just left on a local machine) alongside a note of which ArcticDB data version it used (see [../data/arcticdb-schema.md](../data/arcticdb-schema.md)), so "why did we build this strategy" has a durable answer independent of memory.
