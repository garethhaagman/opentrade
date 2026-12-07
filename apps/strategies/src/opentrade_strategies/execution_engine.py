from datetime import datetime
from decimal import Decimal

from opentrade_strategies.context import AccountState, StrategyContext
from opentrade_strategies.protocol import StrategyProtocol
from opentrade_strategies.types import Bar, OrderIntent


class FixedClock:
    """Backtest clock: advances only when fed a bar's timestamp, never the
    real wall clock. See plan/backtesting/strategy-interface.md."""

    def __init__(self, initial: datetime) -> None:
        self._now = initial

    def now(self) -> datetime:
        return self._now

    def advance_to(self, timestamp: datetime) -> None:
        self._now = timestamp


class MockExecutionEngine:
    """Backtest and live/sandbox share one strategy implementation; only this
    engine differs. This mock turns OrderIntents into no-op fills for
    scaffold purposes -- the real backtest engine does fill simulation (see
    plan/backtesting/fill-simulation.md), the real live/sandbox engine
    submits to a broker adapter. See
    plan/system_architecture/strategy-execution-model.md."""

    def __init__(self, strategy: StrategyProtocol, context: StrategyContext) -> None:
        self.strategy = strategy
        self.context = context
        self.submitted_intents: list[OrderIntent] = []

    def run_bar(self, bar: Bar) -> list[OrderIntent]:
        intents = self.strategy.on_bar(bar, self.context)
        self.submitted_intents.extend(intents)
        return intents


def build_mock_context(parameters: dict[str, object]) -> StrategyContext:
    return StrategyContext(
        clock=FixedClock(datetime.now()),
        account=AccountState(
            cash_balance=Decimal("100000"),
            buying_power=Decimal("100000"),
            positions={},
        ),
        parameters=parameters,
    )
