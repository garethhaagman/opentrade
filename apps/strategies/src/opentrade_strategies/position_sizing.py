from decimal import Decimal
from typing import Literal, Protocol

from opentrade_strategies.context import AccountState

Signal = Literal["long", "short", "flat"]


class PositionSizer(Protocol):
    def __call__(
        self, signal: Signal, account_state: AccountState, config: dict[str, object]
    ) -> Decimal: ...


def fixed_size(signal: Signal, account_state: AccountState, config: dict[str, object]) -> Decimal:
    """Simplest sizer: a constant share quantity regardless of account state.
    Centralized and swappable per deployment, per
    plan/backtesting/strategy-interface.md 'Position sizing is not the
    strategy's job by default'."""
    if signal == "flat":
        return Decimal("0")
    quantity = Decimal(str(config.get("fixed_quantity", 100)))
    return quantity


def percent_of_equity(
    signal: Signal, account_state: AccountState, config: dict[str, object]
) -> Decimal:
    if signal == "flat":
        return Decimal("0")
    pct = Decimal(str(config.get("equity_pct", "0.05")))
    reference_price = Decimal(str(config.get("reference_price", "1")))
    if reference_price <= 0:
        return Decimal("0")
    return (account_state.buying_power * pct / reference_price).to_integral_value()
