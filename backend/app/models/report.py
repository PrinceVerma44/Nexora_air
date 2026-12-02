"""Report ORM model for stored environmental analysis reports."""

from datetime import datetime, timezone
from typing import Any, Dict, Optional
from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Report(Base):
    __tablename__ = "reports"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    report_title: Mapped[str] = mapped_column(String(220), nullable=False)
    location_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("monitoring_locations.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    date_from: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    date_to: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    report_type: Mapped[str] = mapped_column(String(64), nullable=False, default="air_quality_summary")
    report_data: Mapped[Dict[str, Any]] = mapped_column(JSON, nullable=False)
    generated_by: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
