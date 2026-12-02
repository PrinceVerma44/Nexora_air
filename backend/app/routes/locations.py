"""Public monitoring location endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.location import LocationListResponse, LocationResponse
from app.services.location_service import get_location_by_id, list_locations

router = APIRouter(prefix="/air/locations", tags=["Monitoring Locations"])


@router.get(
    "",
    response_model=LocationListResponse,
    summary="List all active monitoring locations",
)
def get_active_locations(db: Session = Depends(get_db)):
    items = list_locations(db, active_only=True)
    return LocationListResponse(
        total=len(items),
        items=[LocationResponse.model_validate(loc) for loc in items],
    )


@router.get(
    "/{location_id}",
    response_model=LocationResponse,
    summary="Get details for a specific monitoring location",
)
def get_location_detail(location_id: int, db: Session = Depends(get_db)):
    location = get_location_by_id(db, location_id)
    return LocationResponse.model_validate(location)
