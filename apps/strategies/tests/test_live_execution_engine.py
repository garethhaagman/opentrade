from datetime import UTC, datetime
from decimal import Decimal

from opentrade_strategies.brokers.sandbox_broker import SandboxBrokerAdapter
from opentrade_strategies.execution_engine import LiveExecutionEngine, build_mock_context
from opentrade_strategies.templates.mean_reversion import (
    MeanReversionParameters,
    MeanReversionStrategy,
)
from opentrade_strategies.types import Bar


def _bar(close: float, i: int) -> Bar:
    return Bar(
        symbol="VOD.L",
        timestamp=datetime(2026, 1, i + 1, tzinfo=UTC),
        open=close,
        high=close,
        low=close,
        close=close,
        volume=1000,
    )


def test_live_engine_submits_fill_through_broker() -> None:
    strategy = MeanReversionStrategy(MeanReversionParameters(symbol="VOD.L", lookback_bars=5))
    context = build_mock_context({})
    strategy.on_start(context)
    broker = SandboxBrokerAdapter()
    engine = LiveExecutionEngine(strategy, context, broker)

    orders: list = []
    for i, close in enumerate([100.0, 100.0, 100.0, 100.0, 100.0, 80.0]):
        orders.extend(engine.run_bar(_bar(close, i)))

    assert len(orders) == 1
    assert orders[0].status == "filled"
    assert orders[0].side == "buy"

    positions = broker.get_positions()
    assert len(positions) == 1
    assert positions[0].symbol == "VOD.L"


def test_live_engine_caps_quantity_at_max_position_size() -> None:
    strategy = MeanReversionStrategy(
        MeanReversionParameters(symbol="VOD.L", lookback_bars=5, fixed_quantity=100)
    )
    context = build_mock_context({})
    strategy.on_start(context)
    broker = SandboxBrokerAdapter()
    engine = LiveExecutionEngine(strategy, context, broker, max_position_size=Decimal("10"))

    orders: list = []
    for i, close in enumerate([100.0, 100.0, 100.0, 100.0, 100.0, 80.0]):
        orders.extend(engine.run_bar(_bar(close, i)))

    assert len(orders) == 1
    assert orders[0].quantity == Decimal("10")
