from sqlalchemy.orm import Session

from opentrade_quant.pipelines.db_models import PipelineRunRow


def create_pipeline_run(db: Session, row: PipelineRunRow) -> PipelineRunRow:
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def get_pipeline_run_by_id(db: Session, run_id: str) -> PipelineRunRow | None:
    return db.get(PipelineRunRow, run_id)
