"""Pydantic schemas for environmental analysis report generation."""

from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field


class ReportGenerateRequest(BaseModel):
    report_title: Optional[str] = Field(default=None, min_length=3, max_length=220)
    location_id: Optional[int] = Field(default=None, gt=0)
    date_from: datetime
    date_to: datetime
    report_type: str = Field(default="air_quality_summary", min_length=2, max_length=64)
    include_demo: bool = True


class ReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    report_title: str
    location_id: Optional[int]
    date_from: datetime
    date_to: datetime
    report_type: str
    report_data: Dict[str, Any]
    generated_by: Optional[int]
    created_at: datetime


class ReportListResponse(BaseModel):
    total: int
    items: List[ReportResponse]
