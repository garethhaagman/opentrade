from dataclasses import dataclass
from decimal import Decimal
from typing import Literal, Protocol

from opentrade_strategies.types import OrderSide, OrderType

BrokerOrderStatus = Literal[
    "pending", "submitted", "filled", "partially_filled", "rejected", "cancelled"
]


@dataclass(frozen=True)
class BrokerOrderRequest:
    client_order_id: str
    symbol: str
    side: OrderSide
    order_type: OrderType
    quantity: Decimal
    limit_price: Decimal | None


@dataclass(frozen=True)
class BrokerOrderState:
    broker_order_id: str
    client_order_id: str
    status: BrokerOrderStatus
    filled_quantity: Decimal
    average_fill_price: Decimal | None


@dataclass(frozen=True)
class BrokerPosition:
    symbol: str
    quantity: Decimal
    average_price: Decimal


@dataclass(frozen=True)
class BrokerAccountBalance:
    cash_balance: Decimal
    buying_power: Decimal


class BrokerAdapter(Protocol):
    """Structural contract, not an ABC, per
    plan/standards/python-standards.md 'No abstract classes'. One adapter per
    broker, used identically for sandbox and live (same object, different
    base URL/credentials, see
    plan/system_architecture/strategy-execution-model.md). Strategy code
    never calls a broker SDK directly, only this. See
    plan/trading/broker-selection.md 'Broker adapter architecture'.
    """

    def submit_order(self, request: BrokerOrderRequest) -> BrokerOrderState: ...

    def cancel_order(self, broker_order_id: str) -> BrokerOrderState: ...

    def get_order_status(self, broker_order_id: str) -> BrokerOrderState: ...

    def get_positions(self) -> list[BrokerPosition]: ...

    def get_account_balance(self) -> BrokerAccountBalance: ...
