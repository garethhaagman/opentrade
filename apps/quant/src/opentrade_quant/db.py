import os

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

"""Single SQLAlchemy engine/sessionmaker for the whole service; no domain
(pipelines/datasets/backtests) creates its own."""

_engine = create_engine(os.environ["DATABASE_URL"], pool_pre_ping=True)
SessionLocal = sessionmaker(bind=_engine, autoflush=False, autocommit=False)
