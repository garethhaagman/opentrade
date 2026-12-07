from collections import deque
from decimal import Decimal

from pydantic import BaseModel

from opentrade_strategies.context import StrategyContext
from opentrade_strategies.position_sizing import fixed_size
from opentrade_strategies.types import Bar, DataRequirements, Order, OrderIntent


class MeanReversionParameters(BaseModel):
    """Typed per-strategy parameters, not scattered constructor arguments, so
    a backtest run's exact parameterization is recorded and reproducible.
    See plan/backtesting/strategy-interface.md 'Parameters'."""

    symbol: str
    lookback_bars: int = 20
    entry_zscore: float = 2.0
    exit_zscore: float = 0.5
    fixed_quantity: int = 100


class MeanReversionStrategy:
    """Starter template: single-instrument mean-reversion on a rolling
    z-score. A plain class matching StrategyProtocol structurally; nothing
    here references the Protocol by inheritance. See
    plan/backtesting/strategy-interface.md 'Strategy templates'."""

    def __init__(self, parameters: MeanReversionParameters) -> None:
        self.parameters = parameters
        self._closes: deque[float] = deque(maxlen=parameters.lookback_bars)
        self._position_open = False

    def declare_data_requirements(self) -> DataRequirements:
        return DataRequirements(
            symbols=[self.parameters.symbol],
            granularity="1d",
            features=[],
        )

    def on_start(self, context: StrategyContext) -> None:
        self._closes.clear()
        self._position_open = False

    def on_bar(self, bar: Bar, context: StrategyContext) -> list[OrderIntent]:
        self._closes.append(bar.close)
        if len(self._closes) < self.parameters.lookback_bars:
            return []

        mean = sum(self._closes) / len(self._closes)
        variance = sum((c - mean) ** 2 for c in self._closes) / len(self._closes)
        stdev = variance**0.5
        if stdev == 0:
            return []

        zscore = (bar.close - mean) / stdev

        if not self._position_open and zscore <= -self.parameters.entry_zscore:
            self._position_open = True
            quantity = fixed_size(
                "long", context.account, {"fixed_quantity": self.parameters.fixed_quantity}
            )
            return [
                OrderIntent(symbol=bar.symbol, side="buy", order_type="market", quantity=quantity)
            ]

        if self._position_open and abs(zscore) <= self.parameters.exit_zscore:
            self._position_open = False
            quantity = Decimal(str(self.parameters.fixed_quantity))
            return [
                OrderIntent(symbol=bar.symbol, side="sell", order_type="market", quantity=quantity)
            ]

        return []

    def on_order_update(self, order: Order, context: StrategyContext) -> None:
        pass

    def on_stop(self, context: StrategyContext) -> None:
        pass
