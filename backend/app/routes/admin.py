"""Protected administrator endpoints for contacts, locations, readings, users, and status."""

from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.air_quality import AirQualityReading
from app.models.contact import ContactSubmission
from app.models.location import MonitoringLocation
from app.models.report import Report
from app.models.user import User
from app.schemas.air_quality import (
    AirQualityReadingCreate,
    AirQualityReadingResponse,
    AirQualityReadingUpdate,
)
from app.schemas.auth import UserCreate, UserResponse
from app.schemas.contact import (
    ContactListResponse,
    ContactStatusUpdate,
    ContactSubmissionResponse,
)
from app.schemas.location import (
    LocationCreate,
    LocationListResponse,
    LocationResponse,
    LocationUpdate,
)
from app.services.air_quality_service import (
    create_reading,
    delete_reading,
    update_reading,
)
from app.services.auth_service import create_user
from app.services.contact_service import (
    delete_contact_submission,
    get_contact_by_id,
    list_contact_submissions,
    update_contact_status,
)
from app.services.location_service import (
    create_location,
    delete_location,
    list_locations,
    update_location,
)
from app.utils.security import require_roles

router = APIRouter(
    prefix="/admin",
    tags=["Administration"],
    dependencies=[Depends(require_roles("admin"))],
)


# ---------------------------------------------------------------------------
# Contact Submissions Management
# ---------------------------------------------------------------------------
@router.get(
    "/contacts",
    response_model=ContactListResponse,
    summary="List contact submissions (admin only)",
)
def admin_list_contacts(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    total, items = list_contact_submissions(
        db, status_filter=status_filter, limit=limit, offset=offset
    )
    return ContactListResponse(
        total=total,
        items=[ContactSubmissionResponse.model_validate(c) for c in items],
    )


@router.get(
    "/contacts/{contact_id}",
    response_model=ContactSubmissionResponse,
    summary="Get a single contact submission (admin only)",
)
def admin_get_contact(contact_id: int, db: Session = Depends(get_db)):
    return ContactSubmissionResponse.model_validate(get_contact_by_id(db, contact_id))


@router.patch(
    "/contacts/{contact_id}",
    response_model=ContactSubmissionResponse,
    summary="Update contact submission status (admin only)",
)
def admin_update_contact(
    contact_id: int,
    payload: ContactStatusUpdate,
    db: Session = Depends(get_db),
):
    updated = update_contact_status(db, contact_id, payload.status)
    return ContactSubmissionResponse.model_validate(updated)


@router.delete(
    "/contacts/{contact_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a contact submission (admin only)",
)
def admin_delete_contact(contact_id: int, db: Session = Depends(get_db)):
    delete_contact_submission(db, contact_id)


# ---------------------------------------------------------------------------
# Monitoring Locations Management
# ---------------------------------------------------------------------------
@router.get(
    "/locations",
    response_model=LocationListResponse,
    summary="List all monitoring locations including inactive ones (admin only)",
)
def admin_list_locations(db: Session = Depends(get_db)):
    items = list_locations(db, active_only=False)
    return LocationListResponse(
        total=len(items),
        items=[LocationResponse.model_validate(loc) for loc in items],
    )


@router.post(
    "/locations",
    response_model=LocationResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new monitoring location (admin only)",
)
def admin_create_location(payload: LocationCreate, db: Session = Depends(get_db)):
    loc = create_location(db, payload)
    return LocationResponse.model_validate(loc)


@router.patch(
    "/locations/{location_id}",
    response_model=LocationResponse,
    summary="Update a monitoring location (admin only)",
)
def admin_update_location(
    location_id: int,
    payload: LocationUpdate,
    db: Session = Depends(get_db),
):
    loc = update_location(db, location_id, payload)
    return LocationResponse.model_validate(loc)


@router.delete(
    "/locations/{location_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a monitoring location and its readings (admin only)",
)
def admin_delete_location(location_id: int, db: Session = Depends(get_db)):
    delete_location(db, location_id)


# ---------------------------------------------------------------------------
# Air Quality Readings Management
# ---------------------------------------------------------------------------
@router.post(
    "/air/readings",
    response_model=AirQualityReadingResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add an air-quality reading (admin only)",
)
def admin_create_reading(
    payload: AirQualityReadingCreate,
    db: Session = Depends(get_db),
):
    return create_reading(db, payload)


@router.patch(
    "/air/readings/{reading_id}",
    response_model=AirQualityReadingResponse,
    summary="Update an air-quality reading (admin only)",
)
def admin_update_reading(
    reading_id: int,
    payload: AirQualityReadingUpdate,
    db: Session = Depends(get_db),
):
    return update_reading(db, reading_id, payload)


@router.delete(
    "/air/readings/{reading_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete an incorrect air-quality reading (admin only)",
)
def admin_delete_reading(reading_id: int, db: Session = Depends(get_db)):
    delete_reading(db, reading_id)


# ---------------------------------------------------------------------------
# Users & System Status
# ---------------------------------------------------------------------------
@router.post(
    "/users",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new analyst or admin user (admin only)",
)
def admin_create_user(payload: UserCreate, db: Session = Depends(get_db)):
    user = create_user(db, payload)
    return UserResponse.model_validate(user)


@router.get(
    "/status",
    summary="Get overall system data and record counts (admin only)",
)
def admin_system_status(db: Session = Depends(get_db)):
    total_users = db.scalar(select(func.count(User.id))) or 0
    total_contacts = db.scalar(select(func.count(ContactSubmission.id))) or 0
    new_contacts = (
        db.scalar(
            select(func.count(ContactSubmission.id)).where(
                ContactSubmission.status == "new"
            )
        )
        or 0
    )
    total_locations = db.scalar(select(func.count(MonitoringLocation.id))) or 0
    total_readings = db.scalar(select(func.count(AirQualityReading.id))) or 0
    demo_readings = (
        db.scalar(
            select(func.count(AirQualityReading.id)).where(
                AirQualityReading.is_demo.is_(True)
            )
        )
        or 0
    )
    total_reports = db.scalar(select(func.count(Report.id))) or 0

    return {
        "status": "operational",
        "users_count": total_users,
        "contacts_total": total_contacts,
        "contacts_new": new_contacts,
        "monitoring_locations_total": total_locations,
        "air_readings_total": total_readings,
        "air_readings_demo": demo_readings,
        "air_readings_verified": total_readings - demo_readings,
        "reports_total": total_reports,
    }
