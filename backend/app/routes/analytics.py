"""Environmental analytics endpoints powered by Pandas and NumPy."""

from datetime import datetime
from typing import Literal, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.analytics import (
    AnalyticsAnomaliesResponse,
    AnalyticsCompareResponse,
    AnalyticsHotspotsResponse,
    AnalyticsSummaryResponse,
    AnalyticsTrendsResponse,
)
from app.services.analytics_service import (
    compute_anomalies,
    compute_hotspots,
    compute_location_comparison,
    compute_summary,
    compute_trends,
)

router = APIRouter(prefix="/analytics", tags=["Environmental Analytics"])


@router.get(
    "/summary",
    response_model=AnalyticsSummaryResponse,
    summary="Compute PM2.5/PM10 statistical summary and missing-data diagnostics",
)
def get_summary(
    location_id: Optional[int] = Query(default=None, gt=0),
    date_from: Optional[datetime] = Query(default=None),
    date_to: Optional[datetime] = Query(default=None),
    include_demo: bool = Query(default=True),
    db: Session = Depends(get_db),
):
    return compute_summary(
        db,
        location_id=location_id,
        date_from=date_from,
        date_to=date_to,
        include_demo=include_demo,
    )


@router.get(
    "/trends",
    response_model=AnalyticsTrendsResponse,
    summary="Compute hourly, daily, weekly, or monthly particulate trends",
)
def get_trends(
    granularity: Literal["hourly", "daily", "weekly", "monthly"] = Query(default="daily"),
    location_id: Optional[int] = Query(default=None, gt=0),
    date_from: Optional[datetime] = Query(default=None),
    date_to: Optional[datetime] = Query(default=None),
    include_demo: bool = Query(default=True),
    db: Session = Depends(get_db),
):
    return compute_trends(
        db,
        granularity=granularity,
        location_id=location_id,
        date_from=date_from,
        date_to=date_to,
        include_demo=include_demo,
    )


@router.get(
    "/compare",
    response_model=AnalyticsCompareResponse,
    summary="Compare PM2.5 and PM10 statistics across monitoring locations",
)
def get_comparison(
    date_from: Optional[datetime] = Query(default=None),
    date_to: Optional[datetime] = Query(default=None),
    include_demo: bool = Query(default=True),
    db: Session = Depends(get_db),
):
    return compute_location_comparison(
        db,
        date_from=date_from,
        date_to=date_to,
        include_demo=include_demo,
    )


@router.get(
    "/anomalies",
    response_model=AnalyticsAnomaliesResponse,
    summary="Identify statistical outliers using transparent Modified Z-score rules",
)
def get_anomalies(
    location_id: Optional[int] = Query(default=None, gt=0),
    date_from: Optional[datetime] = Query(default=None),
    date_to: Optional[datetime] = Query(default=None),
    threshold: float = Query(default=2.5, ge=1.5, le=6.0),
    include_demo: bool = Query(default=True),
    db: Session = Depends(get_db),
):
    return compute_anomalies(
        db,
        location_id=location_id,
        date_from=date_from,
        date_to=date_to,
        threshold=threshold,
        include_demo=include_demo,
    )


@router.get(
    "/hotspots",
    response_model=AnalyticsHotspotsResponse,
    summary="Get spatial hotspot summary across active monitoring locations",
)
def get_hotspots(
    include_demo: bool = Query(default=True),
    db: Session = Depends(get_db),
):
    return compute_hotspots(db, include_demo=include_demo)
