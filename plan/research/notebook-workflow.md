# Notebook-to-strategy workflow

## The rule

**A strategy never ships as a notebook.** A notebook is where an idea is explored; the moment it's worth testing properly, it becomes a strategy object matching `StrategyProtocol` in `apps/strategies`, backtested through `apps/backtesting`'s engine, with the notebook itself kept (if useful) as exploratory history, not as the thing that gets scheduled or deployed. This mirrors [../standards/README.md](../standards/README.md)'s broader "pattern-match an existing one" philosophy: there is exactly one code path from idea to live trading, and a notebook is upstream of it, never a parallel path.

## Workflow stages

```text
1. Explore          notebook, ad hoc queries against ArcticDB/Postgres, plots
2. Prototype         notebook, hand-rolled signal/threshold logic, rough historical check
3. Formalize           apps/strategies/, a plain class implementing StrategyProtocol's on_bar/on_tick
4. Backtest              apps/backtesting/ engine run, via web app or CLI, full fill simulation
5. Review                 web app backtest report: metrics, equity curve, trade log (see
                            ../backtesting/metrics-and-reporting.md)
6. (AI-assisted path)        the same stages 3-5 can be driven automatically by the background
                               signal-search loop instead of manually; see ../ai/background-strategy-search.md
7. Sandbox deploy              POST /v1/backtests/{id}/promote, owner-approved
8. Live deploy                   after sufficient sandbox track record, owner-approved
```

## Registering a strategy from a notebook

A notebook that's found something worth formalizing calls a small scaffolding helper (`opentrade_research.scaffold.new_strategy`, taking a name and a template identifier, see [../backtesting/strategy-interface.md](../backtesting/strategy-interface.md) for available templates) rather than the owner copy-pasting boilerplate. This writes a starter file into `apps/strategies/src/opentrade_strategies/` copied from the chosen template (see [../backtesting/strategy-interface.md](../backtesting/strategy-interface.md), no base class, just a plain class matching `StrategyProtocol`) with its method bodies ready to fill in; the owner fills in the actual signal logic there, not in the notebook.

## Reproducibility expectation

Any notebook whose conclusion materially influenced a strategy that got deployed should be kept (committed, not just left on a local machine) alongside a note of which ArcticDB data version it used (see [../data/arcticdb-schema.md](../data/arcticdb-schema.md)), so "why did we build this strategy" has a durable answer independent of memory.
