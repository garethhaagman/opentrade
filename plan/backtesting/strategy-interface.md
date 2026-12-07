# Strategy interface

## The contract

```python
class Strategy(ABC):
    def declare_data_requirements(self) -> DataRequirements:
        """Which symbols, granularities, and features (including custom datasets, see
        ../data/custom-datasets-and-enrichment.md) this strategy needs available before it can run.
        Checked by both the backtest engine and the live/sandbox execution engine before start."""

    def on_start(self, context: StrategyContext) -> None:
        """Called once, before the first bar/tick. Initialize indicator state here, never in __init__,
        so a strategy can be safely re-instantiated against a different data window."""

    def on_bar(self, bar: Bar, context: StrategyContext) -> list[OrderIntent]:
        """Called once per bar for each subscribed symbol, in strictly increasing timestamp order.
        Returns zero or more order intents. Must not perform I/O (see ../standards/python-standards.md)."""

    def on_tick(self, tick: Tick, context: StrategyContext) -> list[OrderIntent]:
        """Optional; only implemented by strategies operating at tick granularity."""

    def on_order_update(self, order: Order, context: StrategyContext) -> None:
        """Called when an order's status changes (filled, partially filled, rejected, cancelled).
        This is how a strategy learns its own orders' outcomes; it must not infer fills from bars."""

    def on_stop(self, context: StrategyContext) -> None:
        """Called on deliberate stop (owner action or risk-limit trigger). Strategies should not
        assume they get to flatten positions here: liquidation is a separate, explicit action
        (see ../trading/order-lifecycle.md), not implied by on_stop."""
```

`StrategyContext` is the one object through which a strategy accesses: its current positions and account state (read-only), its own parameters (as configured for this run/deployment), and a `now()` that returns simulated time in backtest and real time live, never `datetime.now()` called directly (a strategy calling the real wall clock inside backtest logic is a classic subtle bug this interface is designed to make structurally impossible).

## `OrderIntent`, not `Order`

A strategy returns an **intent** (symbol, side, quantity, order type, optional limit/stop price), not a fully-formed broker order. The execution engine (backtest's simulator or the live/sandbox broker adapter, see [../system_architecture/strategy-execution-model.md](../system_architecture/strategy-execution-model.md)) is responsible for turning that into an actual order, applying position sizing/risk limits, and handling the broker-specific submission. This is the seam that keeps strategy code broker-agnostic: a strategy written against one broker's sandbox should run against a different broker's live account without modification, only a different `ExecutionEngine`/adapter configuration.

## Position sizing is not the strategy's job by default

A strategy's `on_bar` returns a *signal* (direction and relative conviction), and a separate, shared `PositionSizer` (configurable per deployment: fixed size, % of equity, volatility-targeted, etc.) turns that into an actual `OrderIntent` quantity. This keeps position-sizing logic (and its risk implications) centralized and auditable rather than duplicated and subtly inconsistent across every strategy's own ad hoc sizing code. A strategy that genuinely needs bespoke sizing logic can override the default sizer, but that should be a deliberate, reviewed choice.

## Strategy templates

Common patterns (single-instrument momentum/mean-reversion, pairs trading, cross-sectional ranking) ship as base templates in `python/strategies/src/opentrade_strategies/templates/`, each a partial `Strategy` implementation with the boilerplate (e.g. a pairs-trading template's spread calculation and hedge-ratio estimation) done, leaving only the actual signal threshold/logic to fill in. This is what [../research/notebook-workflow.md](../research/notebook-workflow.md)'s `new_strategy(template=...)` scaffolding generates from.

## Parameters

Strategy parameters (lookback window, entry/exit thresholds, position sizing config) are declared as a typed `Pydantic` model per strategy, not scattered constructor arguments, so: a backtest run's exact parameterization is recorded and reproducible, a parameter sweep (trying many values) is a mechanical loop over the model's fields, and the AI background search (see [../ai/background-strategy-search.md](../ai/background-strategy-search.md)) has a well-typed space to search over rather than parsing free-form config.
