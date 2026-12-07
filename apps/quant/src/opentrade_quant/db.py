import os

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

"""Single SQLAlchemy engine/sessionmaker for the whole service; no domain
(pipelines/datasets/backtests) creates its own."""


def _sqlalchemy_url(database_url: str) -> str:
    """DATABASE_URL is shared with the Node (`pg`) side, which accepts the
    common `postgres://` scheme; SQLAlchemy's dialect registry only
    recognizes `postgresql://`, so normalize here rather than changing the
    one shared env var everyone else already expects."""
    if database_url.startswith("postgres://"):
        return "postgresql://" + database_url[len("postgres://") :]
    return database_url


_engine = create_engine(_sqlalchemy_url(os.environ["DATABASE_URL"]), pool_pre_ping=True)
SessionLocal = sessionmaker(bind=_engine, autoflush=False, autocommit=False)
