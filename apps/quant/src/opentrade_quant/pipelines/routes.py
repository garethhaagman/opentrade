from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from opentrade_quant.deps import get_db
from opentrade_quant.pipelines import service
from opentrade_quant.pipelines.models import PipelineRunResponse, TriggerPipelineRequest

router = APIRouter(prefix="/pipelines", tags=["pipelines"])


@router.post("/runs", response_model=PipelineRunResponse)
async def trigger_pipeline(
    body: TriggerPipelineRequest, db: Session = Depends(get_db)
) -> PipelineRunResponse:
    return service.trigger_pipeline(db, body)


@router.get("/runs/{run_id}", response_model=PipelineRunResponse)
async def get_pipeline_run(run_id: str, db: Session = Depends(get_db)) -> PipelineRunResponse:
    result = service.get_pipeline_run(db, run_id)
    if result is None:
        raise HTTPException(status_code=404, detail=f"No pipeline run found with id {run_id}.")
    return result
