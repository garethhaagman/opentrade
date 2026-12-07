from datetime import UTC, datetime

from opentrade_strategies.execution_engine import MockExecutionEngine, build_mock_context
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


def test_strategy_satisfies_protocol_structurally() -> None:
    strategy = MeanReversionStrategy(MeanReversionParameters(symbol="VOD.L"))
    context = build_mock_context({})
    strategy.on_start(context)
    engine = MockExecutionEngine(strategy, context)

    # No I/O, no inheritance: this just needs on_bar to behave per the contract.
    for i in range(25):
        engine.run_bar(_bar(100.0, i))

    assert engine.submitted_intents == []


def test_entry_signal_fires_on_sharp_drop() -> None:
    strategy = MeanReversionStrategy(MeanReversionParameters(symbol="VOD.L", lookback_bars=5))
    context = build_mock_context({})
    strategy.on_start(context)
    engine = MockExecutionEngine(strategy, context)

    for i, close in enumerate([100.0, 100.0, 100.0, 100.0, 100.0, 80.0]):
        engine.run_bar(_bar(close, i))

    assert len(engine.submitted_intents) == 1
    assert engine.submitted_intents[0].side == "buy"
