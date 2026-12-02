"""Public contact submission route."""

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.schemas.contact import ContactCreate, ContactPublicConfirmation
from app.services.contact_service import create_contact_submission
from app.utils.security import get_client_ip, rate_limiter

router = APIRouter(prefix="/contact", tags=["Contact"])


@router.post(
    "",
    response_model=ContactPublicConfirmation,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a public inquiry to NEXORA",
)
def submit_contact_form(
    payload: ContactCreate,
    request: Request,
    db: Session = Depends(get_db),
):
    settings = get_settings()
    rate_limiter.check(
        scope="contact_submit",
        key=get_client_ip(request),
        max_requests=settings.CONTACT_RATE_LIMIT_MAX,
        window_seconds=settings.CONTACT_RATE_LIMIT_WINDOW_SECONDS,
    )
    submission = create_contact_submission(db, payload)
    return ContactPublicConfirmation(
        id=submission.id,
        status=submission.status,
        message="Your inquiry has been recorded in the NEXORA database for review.",
        email_notification_sent=False,
        email_notice=(
            "Saved to database. Automated outbound email notifications are not configured "
            "in this deployment."
        ),
        created_at=submission.created_at,
    )
