"""Protected environmental report generation and retrieval routes."""

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.report import (
    ReportGenerateRequest,
    ReportListResponse,
    ReportResponse,
)
from app.services.report_service import (
    generate_environmental_report,
    get_report_by_id,
    list_reports,
    render_report_pdf,
)
from app.utils.security import require_roles

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.post(
    "/generate",
    response_model=ReportResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Generate and persist an environmental analysis report (analyst or admin)",
)
def create_report(
    payload: ReportGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "analyst")),
):
    report = generate_environmental_report(db, payload, user_id=current_user.id)
    return ReportResponse.model_validate(report)


@router.get(
    "",
    response_model=ReportListResponse,
    summary="List generated environmental reports (analyst or admin)",
)
def read_reports(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_roles("admin", "analyst")),
):
    total, items = list_reports(db, limit=limit, offset=offset)
    return ReportListResponse(
        total=total,
        items=[ReportResponse.model_validate(r) for r in items],
    )


@router.get(
    "/{report_id}",
    response_model=ReportResponse,
    summary="Retrieve a specific environmental report (analyst or admin)",
)
def read_report_detail(
    report_id: int,
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_roles("admin", "analyst")),
):
    report = get_report_by_id(db, report_id)
    return ReportResponse.model_validate(report)


@router.get(
    "/{report_id}/pdf",
    summary="Download a generated environmental report as PDF (analyst or admin)",
)
def download_report_pdf(
    report_id: int,
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_roles("admin", "analyst")),
):
    report = get_report_by_id(db, report_id)
    pdf_bytes = render_report_pdf(report)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="nexora-report-{report.id}.pdf"'
        },
    )
