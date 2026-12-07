from datetime import datetime
from typing import Literal, Protocol

import polars as pl
from pydantic import BaseModel, ConfigDict

PipelineRunStatus = Literal["queued", "running", "completed", "failed"]


class TriggerPipelineRequest(BaseModel):
    source: str


class PipelineRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    source: str
    status: PipelineRunStatus
    started_at: datetime
    completed_at: datetime | None
    error: str | None


class PipelineSource(Protocol):
    """Structural contract every data source satisfies, in place of an ABC
    base class. See plan/standards/python-standards.md 'No abstract classes'
    and plan/data/etl-pipeline-design.md."""

    name: str

    def fetch(self) -> pl.DataFrame: ...
