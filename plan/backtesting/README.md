# Backtesting

The engine that turns a `Strategy` and a historical data range into an evaluated performance report, and the same engine's execution semantics that sandbox/live trading reuse unmodified (see [../system_architecture/strategy-execution-model.md](../system_architecture/strategy-execution-model.md)).

| Doc | Contents |
| --- | --- |
| [strategy-interface.md](./strategy-interface.md) | The `Strategy` base class contract every strategy, human- or AI-authored, implements |
| [fill-simulation.md](./fill-simulation.md) | How simulated order fills, slippage, and transaction costs work |
| [metrics-and-reporting.md](./metrics-and-reporting.md) | What a backtest report must show, and the biases it must flag |
| [strategy-catalogue.md](./strategy-catalogue.md) | How every strategy ever tried is tracked, compared, and organized |
| [research-to-live.md](./research-to-live.md) | Why backtest/sandbox/live share one code path, and exactly where they diverge |

## Point-in-time correctness is the top design constraint

A backtesting engine's entire value proposition collapses if it leaks future information into a strategy's decision (lookahead bias). Every doc in this directory treats that as the central constraint to design against, not an afterthought caught in review. See [../data/reference-data.md](../data/reference-data.md)'s point-in-time correctness section for the data-layer half of this.
