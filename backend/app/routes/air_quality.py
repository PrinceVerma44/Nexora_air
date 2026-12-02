"""Public NEXORA Air Intelligence data-retrieval routes."""

from datetime import datetime
from typing import Literal, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.air_quality import (
    AirOverviewResponse,
    AirQualityReadingListResponse,
    AirQualityReadingResponse,
)
from app.services.air_quality_service import (
    _serialize_reading,
    get_air_overview,
    get_reading_by_id,
    list_readings,
)

router = APIRouter(prefix="/air", tags=["NEXORA Air Intelligence"])


@router.get(
    "/overview",
    response_model=AirOverviewResponse,
    summary="Get high-level air-quality data availability and latest readings",
)
def read_air_overview(db: Session = Depends(get_db)):
    return get_air_overview(db)


@router.get(
    "/readings",
    response_model=AirQualityReadingListResponse,
    summary="Query air-quality readings with filters, pagination, and time sorting",
)
def read_air_readings(
    location_id: Optional[int] = Query(default=None, gt=0),
    date_from: Optional[datetime] = Query(default=None),
    date_to: Optional[datetime] = Query(default=None),
    pm25_min: Optional[float] = Query(default=None, ge=0),
    pm25_max: Optional[float] = Query(default=None, ge=0),
    pm10_min: Optional[float] = Query(default=None, ge=0),
    pm10_max: Optional[float] = Query(default=None, ge=0),
    is_demo: Optional[bool] = Query(default=None),
    sort: Literal["asc", "desc"] = Query(default="desc"),
    limit: int = Query(default=50, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    total, has_demo, has_real, items = list_readings(
        db,
        location_id=location_id,
        date_from=date_from,
        date_to=date_to,
        pm25_min=pm25_min,
        pm25_max=pm25_max,
        pm10_min=pm10_min,
        pm10_max=pm10_max,
        is_demo=is_demo,
        sort_order=sort,
        limit=limit,
        offset=offset,
    )
    return AirQualityReadingListResponse(
        total=total,
        limit=limit,
        offset=offset,
        has_demo_data=has_demo,
        has_real_data=has_real,
        items=items,
    )


@router.get(
    "/readings/{reading_id}",
    response_model=AirQualityReadingResponse,
    summary="Get an individual air-quality reading by ID",
)
def read_single_reading(reading_id: int, db: Session = Depends(get_db)):
    reading = get_reading_by_id(db, reading_id)
    return _serialize_reading(reading)
