import uuid
from datetime import UTC, datetime

from sqlalchemy.orm import Session

from opentrade_quant.backtests import repository
from opentrade_quant.backtests.db_models import BacktestRow
from opentrade_quant.backtests.models import BacktestResponse, StartBacktestRequest


class InvalidBacktestRangeError(Exception):
    """Raised when end_date is not after start_date."""


def start_backtest(db: Session, body: StartBacktestRequest) -> BacktestResponse:
    if body.end_date <= body.start_date:
        raise InvalidBacktestRangeError("end_date must be after start_date.")

    row = BacktestRow(
        id=f"bt_{uuid.uuid4().hex}",
        strategy_id=body.strategy_id,
        status="queued",
        start_date=body.start_date,
        end_date=body.end_date,
        initial_capital=body.initial_capital,
        final_equity=None,
        sharpe_ratio=None,
        deflated_sharpe_ratio=None,
        max_drawdown_pct=None,
        variants_tried=1,
        created_at=datetime.now(UTC),
        completed_at=None,
    )
    # Mocked: real implementation starts the corresponding Temporal workflow
    # here (see plan/data/etl-pipeline-design.md) before returning.
    created = repository.create_backtest(db, row)
    return BacktestResponse.model_validate(created)


def get_backtest(db: Session, backtest_id: str) -> BacktestResponse | None:
    row = repository.get_backtest_by_id(db, backtest_id)
    return BacktestResponse.model_validate(row) if row else None


def list_backtests_for_strategy(db: Session, strategy_id: str) -> list[BacktestResponse]:
    rows = repository.list_backtests_for_strategy(db, strategy_id)
    return [BacktestResponse.model_validate(row) for row in rows]
