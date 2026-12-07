import uuid
from dataclasses import dataclass
from decimal import Decimal

from opentrade_strategies.broker_adapter import (
    BrokerAccountBalance,
    BrokerOrderRequest,
    BrokerOrderState,
    BrokerOrderStatus,
    BrokerPosition,
)

STARTING_CASH_BALANCE = Decimal("100000")


class BrokerRejected(Exception):
    """Raised for any broker-side rejection: bad quantity, insufficient
    funds, unknown order id. Mirrors apps/api's BrokerRejectedException."""


@dataclass
class _SandboxOrderRecord:
    client_order_id: str
    symbol: str
    quantity: Decimal
    limit_price: Decimal | None
    filled_quantity: Decimal
    average_fill_price: Decimal | None
    status: BrokerOrderStatus


class SandboxBrokerAdapter:
    """The only broker currently wired up (per
    plan/trading/broker-selection.md, no real vendor is chosen yet pending
    plan/compliance/broker-and-data-api-terms.md). Simulates immediate fills
    at the limit price (or a flat mid price for market orders), structurally
    satisfying BrokerAdapter without inheriting from it. A real broker
    adapter replaces only this file, never the Protocol its callers (the
    live/sandbox ExecutionEngine) depend on.
    """

    broker = "sandbox_broker"

    def __init__(self) -> None:
        self._orders: dict[str, _SandboxOrderRecord] = {}
        self._broker_order_ids: dict[str, str] = {}
        self._cash_balance = STARTING_CASH_BALANCE

    def submit_order(self, request: BrokerOrderRequest) -> BrokerOrderState:
        if request.quantity <= 0:
            raise BrokerRejected("Sandbox broker rejected order: quantity must be positive.")

        fill_price = request.limit_price if request.limit_price is not None else Decimal("100.00")
        cost = fill_price * request.quantity
        signed_cost = cost if request.side == "buy" else -cost
        if request.side == "buy" and signed_cost > self._cash_balance:
            raise BrokerRejected("Sandbox broker rejected order: insufficient buying power.")
        self._cash_balance -= signed_cost

        broker_order_id = f"sbx_{uuid.uuid4().hex}"
        record = _SandboxOrderRecord(
            client_order_id=request.client_order_id,
            symbol=request.symbol,
            quantity=request.quantity,
            limit_price=request.limit_price,
            filled_quantity=request.quantity,
            average_fill_price=fill_price,
            status="filled",
        )
        self._orders[broker_order_id] = record
        self._broker_order_ids[request.client_order_id] = broker_order_id
        return self._to_state(broker_order_id, record)

    def cancel_order(self, broker_order_id: str) -> BrokerOrderState:
        record = self._require_order(broker_order_id)
        if record.status == "filled":
            raise BrokerRejected(
                f"Sandbox broker rejected cancel: order {broker_order_id} is already filled."
            )
        record.status = "cancelled"
        return self._to_state(broker_order_id, record)

    def get_order_status(self, broker_order_id: str) -> BrokerOrderState:
        record = self._require_order(broker_order_id)
        return self._to_state(broker_order_id, record)

    def get_positions(self) -> list[BrokerPosition]:
        positions: dict[str, BrokerPosition] = {}
        for record in self._orders.values():
            if record.status != "filled":
                continue
            existing = positions.get(record.symbol)
            quantity = (existing.quantity if existing else Decimal("0")) + record.filled_quantity
            positions[record.symbol] = BrokerPosition(
                symbol=record.symbol,
                quantity=quantity,
                average_price=record.average_fill_price or Decimal("0"),
            )
        return list(positions.values())

    def get_account_balance(self) -> BrokerAccountBalance:
        return BrokerAccountBalance(
            cash_balance=self._cash_balance, buying_power=self._cash_balance
        )

    def _require_order(self, broker_order_id: str) -> _SandboxOrderRecord:
        record = self._orders.get(broker_order_id)
        if record is None:
            raise BrokerRejected(f"Sandbox broker has no order with id {broker_order_id}.")
        return record

    def _to_state(self, broker_order_id: str, record: _SandboxOrderRecord) -> BrokerOrderState:
        return BrokerOrderState(
            broker_order_id=broker_order_id,
            client_order_id=record.client_order_id,
            status=record.status,
            filled_quantity=record.filled_quantity,
            average_fill_price=record.average_fill_price,
        )
