from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal
from typing import Protocol


class ClockProtocol(Protocol):
    """Simulated time in backtest, real time live. A strategy must call
    context.now(), never datetime.now() directly, or backtest and live
    diverge silently. See plan/backtesting/strategy-interface.md."""

    def now(self) -> datetime: ...


@dataclass(frozen=True)
class PositionState:
    symbol: str
    quantity: Decimal
    average_entry_price: Decimal


@dataclass(frozen=True)
class AccountState:
    cash_balance: Decimal
    buying_power: Decimal
    positions: dict[str, PositionState]


@dataclass(frozen=True)
class StrategyContext:
    """The one object through which a strategy reads positions/account state
    (read-only), its own configured parameters, and simulated/real time."""

    clock: ClockProtocol
    account: AccountState
    parameters: dict[str, object]

    def now(self) -> datetime:
        return self.clock.now()
