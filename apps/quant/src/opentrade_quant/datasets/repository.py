from sqlalchemy import select
from sqlalchemy.orm import Session

from opentrade_quant.datasets.db_models import DatasetRow


def create_dataset(db: Session, row: DatasetRow) -> DatasetRow:
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def list_datasets(db: Session) -> list[DatasetRow]:
    return list(db.execute(select(DatasetRow)).scalars().all())
