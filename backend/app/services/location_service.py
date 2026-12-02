"""Monitoring location management service."""

from typing import List
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.location import MonitoringLocation
from app.schemas.location import LocationCreate, LocationUpdate


def list_locations(db: Session, active_only: bool = True) -> List[MonitoringLocation]:
    stmt = select(MonitoringLocation)
    if active_only:
        stmt = stmt.where(MonitoringLocation.is_active.is_(True))
    return list(db.scalars(stmt.order_by(MonitoringLocation.id.asc())).all())


def get_location_by_id(db: Session, location_id: int) -> MonitoringLocation:
    location = db.get(MonitoringLocation, location_id)
    if location is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Monitoring location {location_id} was not found.",
        )
    return location


def create_location(db: Session, payload: LocationCreate) -> MonitoringLocation:
    existing = db.scalar(
        select(MonitoringLocation).where(
            MonitoringLocation.location_name == payload.location_name
        )
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A monitoring location with this name already exists.",
        )

    location = MonitoringLocation(**payload.model_dump())
    db.add(location)
    db.commit()
    db.refresh(location)
    return location


def update_location(
    db: Session,
    location_id: int,
    payload: LocationUpdate,
) -> MonitoringLocation:
    location = get_location_by_id(db, location_id)
    updates = payload.model_dump(exclude_unset=True)

    if "location_name" in updates and updates["location_name"] != location.location_name:
        dup = db.scalar(
            select(MonitoringLocation).where(
                MonitoringLocation.location_name == updates["location_name"]
            )
        )
        if dup is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Another monitoring location already uses this name.",
            )

    for key, value in updates.items():
        setattr(location, key, value)

    db.commit()
    db.refresh(location)
    return location


def delete_location(db: Session, location_id: int) -> None:
    location = get_location_by_id(db, location_id)
    db.delete(location)
    db.commit()
