from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from opentrade_quant.backtests import service
from opentrade_quant.backtests.models import BacktestResponse, StartBacktestRequest
from opentrade_quant.deps import get_db

router = APIRouter(prefix="/backtests", tags=["backtests"])


@router.post("", response_model=BacktestResponse)
async def start_backtest(
    body: StartBacktestRequest, db: Session = Depends(get_db)
) -> BacktestResponse:
    try:
        return service.start_backtest(db, body)
    except service.InvalidBacktestRangeError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/{backtest_id}", response_model=BacktestResponse)
async def get_backtest(backtest_id: str, db: Session = Depends(get_db)) -> BacktestResponse:
    result = service.get_backtest(db, backtest_id)
    if result is None:
        raise HTTPException(status_code=404, detail=f"No backtest found with id {backtest_id}.")
    return result


@router.get("", response_model=list[BacktestResponse])
async def list_backtests(strategy_id: str, db: Session = Depends(get_db)) -> list[BacktestResponse]:
    return service.list_backtests_for_strategy(db, strategy_id)
