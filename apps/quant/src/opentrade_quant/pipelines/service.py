import uuid
from datetime import UTC, datetime

from sqlalchemy.orm import Session

from opentrade_quant.pipelines import repository
from opentrade_quant.pipelines.db_models import PipelineRunRow
from opentrade_quant.pipelines.models import PipelineRunResponse, TriggerPipelineRequest


def trigger_pipeline(db: Session, body: TriggerPipelineRequest) -> PipelineRunResponse:
    row = PipelineRunRow(
        id=f"run_{uuid.uuid4().hex}",
        source=body.source,
        status="queued",
        started_at=datetime.now(UTC),
        completed_at=None,
        error=None,
    )
    # Mocked: real implementation starts a Temporal workflow that resolves the
    # named PipelineSource and writes bars/ticks to ArcticDB. See
    # plan/data/etl-pipeline-design.md.
    created = repository.create_pipeline_run(db, row)
    return PipelineRunResponse.model_validate(created)


def get_pipeline_run(db: Session, run_id: str) -> PipelineRunResponse | None:
    row = repository.get_pipeline_run_by_id(db, run_id)
    return PipelineRunResponse.model_validate(row) if row else None
