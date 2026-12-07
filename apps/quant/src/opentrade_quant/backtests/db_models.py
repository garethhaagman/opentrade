from datetime import date, datetime

from sqlalchemy import Date, DateTime, Numeric, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class BacktestRow(Base):
    __tablename__ = "backtests"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    strategy_id: Mapped[str] = mapped_column(String)
    status: Mapped[str] = mapped_column(String)
    start_date: Mapped[date] = mapped_column(Date)
    end_date: Mapped[date] = mapped_column(Date)
    initial_capital: Mapped[str] = mapped_column(Numeric(18, 2))
    final_equity: Mapped[str | None] = mapped_column(Numeric(18, 2), nullable=True)
    sharpe_ratio: Mapped[float | None] = mapped_column(nullable=True)
    deflated_sharpe_ratio: Mapped[float | None] = mapped_column(nullable=True)
    max_drawdown_pct: Mapped[float | None] = mapped_column(nullable=True)
    variants_tried: Mapped[int] = mapped_column(default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
