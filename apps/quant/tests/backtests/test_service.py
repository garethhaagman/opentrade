from datetime import date
from decimal import Decimal

import pytest
from opentrade_quant.backtests.models import StartBacktestRequest
from opentrade_quant.backtests.service import InvalidBacktestRangeError, start_backtest


def test_start_backtest_rejects_end_before_start() -> None:
    body = StartBacktestRequest(
        strategy_id="strat_test",
        start_date=date(2025, 1, 1),
        end_date=date(2024, 1, 1),
        initial_capital=Decimal("100000.00"),
    )
    with pytest.raises(InvalidBacktestRangeError):
        start_backtest(db=None, body=body)  # type: ignore[arg-type]
