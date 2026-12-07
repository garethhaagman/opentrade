from datetime import datetime

from pydantic import BaseModel, ConfigDict


class CreateDatasetRequest(BaseModel):
    name: str
    source: str
    schema_def: dict[str, str]


class DatasetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    source: str
    schema_def: dict[str, str]
    created_at: datetime
