import uuid
from datetime import UTC, datetime

from sqlalchemy.orm import Session

from opentrade_quant.datasets import repository
from opentrade_quant.datasets.db_models import DatasetRow
from opentrade_quant.datasets.models import CreateDatasetRequest, DatasetResponse


def create_dataset(db: Session, body: CreateDatasetRequest) -> DatasetResponse:
    row = DatasetRow(
        id=f"ds_{uuid.uuid4().hex}",
        name=body.name,
        source=body.source,
        schema_def=body.schema_def,
        created_at=datetime.now(UTC),
    )
    created = repository.create_dataset(db, row)
    return DatasetResponse.model_validate(created)


def list_datasets(db: Session) -> list[DatasetResponse]:
    rows = repository.list_datasets(db)
    return [DatasetResponse.model_validate(row) for row in rows]
