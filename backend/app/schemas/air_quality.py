"""Pydantic schemas for air quality readings and overview responses."""

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.utils.validators import sanitize_text, validate_finite_number


class AirQualityReadingCreate(BaseModel):
    location_id: int = Field(..., gt=0)
    pm25: float = Field(..., ge=0.0, le=5000.0)
    pm10: float = Field(..., ge=0.0, le=5000.0)
    temperature: Optional[float] = Field(default=None, ge=-50.0, le=70.0)
    humidity: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    recorded_at: datetime
    data_source: str = Field(..., min_length=2, max_length=160)
    is_demo: bool = False

    @field_validator("pm25", "pm10", mode="before")
    @classmethod
    def check_required_finite(cls, v):
        return validate_finite_number(v)

    @field_validator("temperature", "humidity", mode="before")
    @classmethod
    def check_optional_finite(cls, v):
        if v is None:
            return None
        return validate_finite_number(v)

    @field_validator("data_source", mode="before")
    @classmethod
    def clean_source(cls, v: str) -> str:
        return sanitize_text(v)


class AirQualityReadingUpdate(BaseModel):
    pm25: Optional[float] = Field(default=None, ge=0.0, le=5000.0)
    pm10: Optional[float] = Field(default=None, ge=0.0, le=5000.0)
    temperature: Optional[float] = Field(default=None, ge=-50.0, le=70.0)
    humidity: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    recorded_at: Optional[datetime] = None
    data_source: Optional[str] = Field(default=None, min_length=2, max_length=160)
    is_demo: Optional[bool] = None

    @field_validator("pm25", "pm10", "temperature", "humidity", mode="before")
    @classmethod
    def check_finite_optional(cls, v):
        if v is None:
            return None
        return validate_finite_number(v)


class AirQualityReadingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    location_id: int
    location_name: Optional[str] = None
    pm25: float
    pm10: float
    temperature: Optional[float]
    humidity: Optional[float]
    recorded_at: datetime
    data_source: str
    is_demo: bool
    created_at: datetime
    units: str = "µg/m³"


class AirQualityReadingListResponse(BaseModel):
    total: int
    limit: int
    offset: int
    has_demo_data: bool
    has_real_data: bool
    items: List[AirQualityReadingResponse]


class LatestLocationReading(BaseModel):
    location_id: int
    location_name: str
    pm25: float
    pm10: float
    recorded_at: datetime
    data_source: str
    is_demo: bool
    units: str = "µg/m³"


class AirOverviewResponse(BaseModel):
    total_monitoring_locations: int
    active_monitoring_locations: int
    available_readings_count: int
    demo_readings_count: int
    real_readings_count: int
    data_availability_status: str
    data_mode_label: str
    latest_recorded_at: Optional[datetime]
    latest_readings_by_location: List[LatestLocationReading]
