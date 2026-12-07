from sqlalchemy import select
from sqlalchemy.orm import Session

from opentrade_quant.backtests.db_models import BacktestRow


def create_backtest(db: Session, row: BacktestRow) -> BacktestRow:
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def get_backtest_by_id(db: Session, backtest_id: str) -> BacktestRow | None:
    return db.get(BacktestRow, backtest_id)


def list_backtests_for_strategy(db: Session, strategy_id: str) -> list[BacktestRow]:
    stmt = select(BacktestRow).where(BacktestRow.strategy_id == strategy_id)
    return list(db.execute(stmt).scalars().all())
