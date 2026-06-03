import uuid
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import Date, DateTime, Float, ForeignKey, Integer, Numeric, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class DailyPickBatch(Base):
    __tablename__ = "daily_pick_batches"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    pick_date: Mapped[date] = mapped_column(Date(), nullable=False, unique=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    picks: Mapped[list["DailyPick"]] = relationship(
        back_populates="batch", cascade="all, delete-orphan", order_by="DailyPick.rank"
    )


class DailyPick(Base):
    __tablename__ = "daily_picks"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    batch_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("daily_pick_batches.id", ondelete="CASCADE"), nullable=False
    )
    rank: Mapped[int] = mapped_column(Integer(), nullable=False)
    symbol: Mapped[str] = mapped_column(String(16), nullable=False)
    company_name: Mapped[str | None] = mapped_column(String(128), nullable=True)
    sector: Mapped[str | None] = mapped_column(String(64), nullable=True)
    score: Mapped[float] = mapped_column(Float(), nullable=False)
    price_at_pick: Mapped[Decimal | None] = mapped_column(Numeric(14, 4), nullable=True)
    pe_ratio: Mapped[float | None] = mapped_column(Float(), nullable=True)
    momentum_pct: Mapped[float | None] = mapped_column(Float(), nullable=True)
    why_summary: Mapped[str | None] = mapped_column(Text(), nullable=True)
    rationale: Mapped[str | None] = mapped_column(Text(), nullable=True)
    return_since_pick_pct: Mapped[float | None] = mapped_column(Float(), nullable=True)
    return_computed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    batch: Mapped["DailyPickBatch"] = relationship(back_populates="picks")
