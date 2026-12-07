from dataclasses import dataclass, field
from datetime import datetime
from decimal import Decimal
from typing import Literal

OrderSide = Literal["buy", "sell"]
OrderType = Literal["market", "limit"]


@dataclass(frozen=True)
class Bar:
    symbol: str
    timestamp: datetime
    open: float
    high: float
    low: float
    close: float
    volume: float


@dataclass(frozen=True)
class Tick:
    symbol: str
    timestamp: datetime
    price: float
    size: float


@dataclass(frozen=True)
class OrderIntent:
    """What on_bar/on_tick returns: a signal, not a fully-formed broker order.
    The execution engine applies position sizing and broker submission. See
    plan/backtesting/strategy-interface.md 'OrderIntent, not Order'."""

    symbol: str
    side: OrderSide
    order_type: OrderType
    quantity: Decimal | None = None  # None until the position sizer fills it in
    limit_price: Decimal | None = None


@dataclass(frozen=True)
class Order:
    id: str
    symbol: str
    side: OrderSide
    quantity: Decimal
    status: Literal["pending", "submitted", "filled", "partially_filled", "rejected", "cancelled"]
    filled_quantity: Decimal
    average_fill_price: Decimal | None


@dataclass(frozen=True)
class DataRequirements:
    symbols: list[str]
    granularity: Literal["tick", "1m", "5m", "1h", "1d"]
    features: list[str]
    custom_datasets: list[str] = field(default_factory=list)
