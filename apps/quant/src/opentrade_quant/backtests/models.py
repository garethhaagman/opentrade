from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict

BacktestStatus = Literal["queued", "running", "completed", "failed"]


class StartBacktestRequest(BaseModel):
    strategy_id: str
    start_date: date
    end_date: date
    initial_capital: Decimal


class BacktestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    strategy_id: str
    status: BacktestStatus
    start_date: date
    end_date: date
    initial_capital: Decimal
    final_equity: Decimal | None
    sharpe_ratio: float | None
    deflated_sharpe_ratio: float | None
    max_drawdown_pct: float | None
    variants_tried: int
    created_at: datetime
    completed_at: datetime | None
