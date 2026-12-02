"""Pydantic schemas for monitoring locations."""

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.utils.validators import sanitize_text


class LocationBase(BaseModel):
    location_name: str = Field(..., min_length=2, max_length=160)
    city: str = Field(..., min_length=2, max_length=100)
    state: str = Field(..., min_length=2, max_length=100)
    country: str = Field(default="India", min_length=2, max_length=100)
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    description: Optional[str] = Field(default=None, max_length=1000)
    is_active: bool = True

    @field_validator("location_name", "city", "state", "country", mode="before")
    @classmethod
    def clean_text_fields(cls, v: str) -> str:
        return sanitize_text(v)

    @field_validator("description", mode="before")
    @classmethod
    def clean_description(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = sanitize_text(v, preserve_newlines=True)
        return cleaned or None


class LocationCreate(LocationBase):
    pass


class LocationUpdate(BaseModel):
    location_name: Optional[str] = Field(default=None, min_length=2, max_length=160)
    city: Optional[str] = Field(default=None, min_length=2, max_length=100)
    state: Optional[str] = Field(default=None, min_length=2, max_length=100)
    country: Optional[str] = Field(default=None, min_length=2, max_length=100)
    latitude: Optional[float] = Field(default=None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(default=None, ge=-180.0, le=180.0)
    description: Optional[str] = Field(default=None, max_length=1000)
    is_active: Optional[bool] = None


class LocationResponse(LocationBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime


class LocationListResponse(BaseModel):
    total: int
    items: List[LocationResponse]
