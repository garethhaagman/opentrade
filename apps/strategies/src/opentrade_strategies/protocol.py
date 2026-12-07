from typing import Protocol

from opentrade_strategies.context import StrategyContext
from opentrade_strategies.types import Bar, DataRequirements, Order, OrderIntent


class StrategyProtocol(Protocol):
    """Structural contract, not an ABC: a strategy is any object matching this
    shape. Both the backtest engine and the live/sandbox execution engine
    type-check against this Protocol. See plan/backtesting/strategy-interface.md
    and plan/standards/python-standards.md 'No abstract classes'.

    on_tick is deliberately not part of this Protocol: a tick-granularity
    strategy simply defines its own on_tick method and the execution engine
    calls it when present, rather than every bar-only strategy needing a
    no-op stub.
    """

    def declare_data_requirements(self) -> DataRequirements: ...

    def on_start(self, context: StrategyContext) -> None: ...

    def on_bar(self, bar: Bar, context: StrategyContext) -> list[OrderIntent]: ...

    def on_order_update(self, order: Order, context: StrategyContext) -> None: ...

    def on_stop(self, context: StrategyContext) -> None: ...
