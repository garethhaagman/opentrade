from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from opentrade_quant.datasets import service
from opentrade_quant.datasets.models import CreateDatasetRequest, DatasetResponse
from opentrade_quant.deps import get_db

router = APIRouter(prefix="/datasets", tags=["datasets"])


@router.post("", response_model=DatasetResponse)
async def create_dataset(
    body: CreateDatasetRequest, db: Session = Depends(get_db)
) -> DatasetResponse:
    return service.create_dataset(db, body)


@router.get("", response_model=list[DatasetResponse])
async def list_datasets(db: Session = Depends(get_db)) -> list[DatasetResponse]:
    return service.list_datasets(db)
