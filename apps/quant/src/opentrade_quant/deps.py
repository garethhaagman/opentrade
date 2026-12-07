import os
from collections.abc import Generator

from fastapi import Header, HTTPException
from sqlalchemy.orm import Session

from opentrade_quant.db import SessionLocal


def get_db() -> Generator[Session]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_service_token(authorization: str = Header(...)) -> str:
    """Validates the internal service-to-service bearer token. See
    plan/standards/api/permissions.md's scoped-key pattern, applied to
    internal calls between this repo's own services (api/worker -> quant)."""
    expected = f"Bearer {os.environ['INTERNAL_SERVICE_TOKEN']}"
    if authorization != expected:
        raise HTTPException(status_code=401, detail="Invalid internal service token.")
    return authorization
