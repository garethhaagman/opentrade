import uuid
from datetime import datetime
from decimal import Decimal

from opentrade_strategies.broker_adapter import BrokerAdapter, BrokerOrderRequest
from opentrade_strategies.context import AccountState, StrategyContext
from opentrade_strategies.protocol import StrategyProtocol
from opentrade_strategies.types import Bar, Order, OrderIntent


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


class LiveExecutionEngine:
    """Shared by sandbox and live deployments (same strategy code, see
    plan/system_architecture/strategy-execution-model.md); only the
    BrokerAdapter instance passed in differs. Applies risk limits before
    calling the broker, never trusting strategy code to self-limit, per
    plan/trading/order-lifecycle.md's 'Risk limits' table. Deliberately
    minimal here: max-position-size is the only limit enforced; daily-loss
    circuit breaker and order-rate limiting are deployment-level concerns
    layered on by the caller (apps/worker), not this engine.
    """

    def __init__(
        self,
        strategy: StrategyProtocol,
        context: StrategyContext,
        broker: BrokerAdapter,
        max_position_size: Decimal | None = None,
    ) -> None:
        self.strategy = strategy
        self.context = context
        self.broker = broker
        self.max_position_size = max_position_size
        self.submitted_intents: list[OrderIntent] = []

    def run_bar(self, bar: Bar) -> list[Order]:
        intents = self.strategy.on_bar(bar, self.context)
        self.submitted_intents.extend(intents)
        return [order for intent in intents if (order := self._submit(intent)) is not None]

    def _submit(self, intent: OrderIntent) -> Order | None:
        if intent.quantity is None or intent.quantity <= 0:
            return None
        quantity = intent.quantity
        if self.max_position_size is not None and quantity > self.max_position_size:
            quantity = self.max_position_size

        client_order_id = uuid.uuid4().hex
        state = self.broker.submit_order(
            BrokerOrderRequest(
                client_order_id=client_order_id,
                symbol=intent.symbol,
                side=intent.side,
                order_type=intent.order_type,
                quantity=quantity,
                limit_price=intent.limit_price,
            )
        )
        order = Order(
            id=state.broker_order_id,
            symbol=intent.symbol,
            side=intent.side,
            quantity=quantity,
            status=state.status,
            filled_quantity=state.filled_quantity,
            average_fill_price=state.average_fill_price,
        )
        self.strategy.on_order_update(order, self.context)
        return order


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
