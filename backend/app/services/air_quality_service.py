"""Air quality readings storage, filtering, and overview service."""

from datetime import datetime
from typing import List, Optional, Tuple
from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.models.air_quality import AirQualityReading
from app.models.location import MonitoringLocation
from app.schemas.air_quality import (
    AirOverviewResponse,
    AirQualityReadingCreate,
    AirQualityReadingResponse,
    AirQualityReadingUpdate,
    LatestLocationReading,
)
from app.services.location_service import get_location_by_id


def _serialize_reading(reading: AirQualityReading) -> AirQualityReadingResponse:
    return AirQualityReadingResponse(
        id=reading.id,
        location_id=reading.location_id,
        location_name=reading.location.location_name if reading.location else None,
        pm25=reading.pm25,
        pm10=reading.pm10,
        temperature=reading.temperature,
        humidity=reading.humidity,
        recorded_at=reading.recorded_at,
        data_source=reading.data_source,
        is_demo=reading.is_demo,
        created_at=reading.created_at,
    )


def get_air_overview(db: Session) -> AirOverviewResponse:
    total_locations = db.scalar(select(func.count(MonitoringLocation.id))) or 0
    active_locations = (
        db.scalar(
            select(func.count(MonitoringLocation.id)).where(
                MonitoringLocation.is_active.is_(True)
            )
        )
        or 0
    )

    total_readings = db.scalar(select(func.count(AirQualityReading.id))) or 0
    demo_count = (
        db.scalar(
            select(func.count(AirQualityReading.id)).where(
                AirQualityReading.is_demo.is_(True)
            )
        )
        or 0
    )
    real_count = total_readings - demo_count
    latest_recorded_at = db.scalar(select(func.max(AirQualityReading.recorded_at)))

    if total_readings == 0:
        availability_status = "no_data_available"
        mode_label = "NO DATA AVAILABLE"
    elif demo_count > 0 and real_count == 0:
        availability_status = "demonstration_data_only"
        mode_label = "DEMONSTRATION DATA — SIMULATED READINGS"
    elif demo_count > 0 and real_count > 0:
        availability_status = "mixed_demo_and_verified"
        mode_label = "MIXED DATASET (CONTAINS DEMONSTRATION & VERIFIED RECORDS)"
    else:
        availability_status = "verified_data_only"
        mode_label = "VERIFIED ENVIRONMENTAL DATA"

    active_locs = list(
        db.scalars(
            select(MonitoringLocation)
            .where(MonitoringLocation.is_active.is_(True))
            .order_by(MonitoringLocation.id.asc())
        ).all()
    )

    latest_by_location: List[LatestLocationReading] = []
    for loc in active_locs:
        latest = db.scalar(
            select(AirQualityReading)
            .where(AirQualityReading.location_id == loc.id)
            .order_by(AirQualityReading.recorded_at.desc())
            .limit(1)
        )
        if latest is not None:
            latest_by_location.append(
                LatestLocationReading(
                    location_id=loc.id,
                    location_name=loc.location_name,
                    pm25=latest.pm25,
                    pm10=latest.pm10,
                    recorded_at=latest.recorded_at,
                    data_source=latest.data_source,
                    is_demo=latest.is_demo,
                )
            )

    return AirOverviewResponse(
        total_monitoring_locations=total_locations,
        active_monitoring_locations=active_locations,
        available_readings_count=total_readings,
        demo_readings_count=demo_count,
        real_readings_count=real_count,
        data_availability_status=availability_status,
        data_mode_label=mode_label,
        latest_recorded_at=latest_recorded_at,
        latest_readings_by_location=latest_by_location,
    )


def list_readings(
    db: Session,
    location_id: Optional[int] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    pm25_min: Optional[float] = None,
    pm25_max: Optional[float] = None,
    pm10_min: Optional[float] = None,
    pm10_max: Optional[float] = None,
    is_demo: Optional[bool] = None,
    sort_order: str = "desc",
    limit: int = 50,
    offset: int = 0,
) -> Tuple[int, bool, bool, List[AirQualityReadingResponse]]:
    filters = []
    if location_id is not None:
        filters.append(AirQualityReading.location_id == location_id)
    if date_from is not None:
        filters.append(AirQualityReading.recorded_at >= date_from)
    if date_to is not None:
        filters.append(AirQualityReading.recorded_at <= date_to)
    if pm25_min is not None:
        filters.append(AirQualityReading.pm25 >= pm25_min)
    if pm25_max is not None:
        filters.append(AirQualityReading.pm25 <= pm25_max)
    if pm10_min is not None:
        filters.append(AirQualityReading.pm10 >= pm10_min)
    if pm10_max is not None:
        filters.append(AirQualityReading.pm10 <= pm10_max)
    if is_demo is not None:
        filters.append(AirQualityReading.is_demo.is_(is_demo))

    count_stmt = select(func.count(AirQualityReading.id)).where(*filters)
    total = db.scalar(count_stmt) or 0

    demo_count = (
        db.scalar(
            select(func.count(AirQualityReading.id)).where(
                *filters, AirQualityReading.is_demo.is_(True)
            )
        )
        or 0
    )
    has_demo = demo_count > 0
    has_real = (total - demo_count) > 0

    order_col = (
        AirQualityReading.recorded_at.asc()
        if sort_order.lower() == "asc"
        else AirQualityReading.recorded_at.desc()
    )

    stmt = (
        select(AirQualityReading)
        .options(joinedload(AirQualityReading.location))
        .where(*filters)
        .order_by(order_col, AirQualityReading.id.desc())
        .offset(offset)
        .limit(limit)
    )
    rows = list(db.scalars(stmt).all())
    return total, has_demo, has_real, [_serialize_reading(r) for r in rows]


def get_reading_by_id(db: Session, reading_id: int) -> AirQualityReading:
    reading = db.scalar(
        select(AirQualityReading)
        .options(joinedload(AirQualityReading.location))
        .where(AirQualityReading.id == reading_id)
    )
    if reading is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Air quality reading {reading_id} was not found.",
        )
    return reading


def create_reading(db: Session, payload: AirQualityReadingCreate) -> AirQualityReadingResponse:
    # Ensure target monitoring location exists before recording reading
    get_location_by_id(db, payload.location_id)

    reading = AirQualityReading(**payload.model_dump())
    db.add(reading)
    db.commit()
    db.refresh(reading)
    return _serialize_reading(get_reading_by_id(db, reading.id))


def update_reading(
    db: Session,
    reading_id: int,
    payload: AirQualityReadingUpdate,
) -> AirQualityReadingResponse:
    reading = get_reading_by_id(db, reading_id)
    updates = payload.model_dump(exclude_unset=True)
    for key, value in updates.items():
        setattr(reading, key, value)
    db.commit()
    return _serialize_reading(get_reading_by_id(db, reading_id))


def delete_reading(db: Session, reading_id: int) -> None:
    reading = get_reading_by_id(db, reading_id)
    db.delete(reading)
    db.commit()
