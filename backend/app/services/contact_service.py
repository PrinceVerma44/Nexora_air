"""Contact submission business logic."""

from typing import Optional, Tuple, List
from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.contact import ContactSubmission
from app.schemas.contact import ContactCreate
from app.utils.validators import is_likely_spam


def create_contact_submission(db: Session, payload: ContactCreate) -> ContactSubmission:
    spam_reason = is_likely_spam(payload.name, payload.message, payload.website)
    if spam_reason:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=spam_reason,
        )

    submission = ContactSubmission(
        name=payload.name,
        email=str(payload.email).strip().lower(),
        organisation=payload.organisation,
        message=payload.message,
        status="new",
    )
    db.add(submission)
    db.commit()
    db.refresh(submission)
    return submission


def list_contact_submissions(
    db: Session,
    status_filter: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
) -> Tuple[int, List[ContactSubmission]]:
    stmt = select(ContactSubmission)
    count_stmt = select(func.count(ContactSubmission.id))

    if status_filter:
        stmt = stmt.where(ContactSubmission.status == status_filter)
        count_stmt = count_stmt.where(ContactSubmission.status == status_filter)

    total = db.scalar(count_stmt) or 0
    items = list(
        db.scalars(
            stmt.order_by(ContactSubmission.created_at.desc())
            .offset(offset)
            .limit(limit)
        ).all()
    )
    return total, items


def get_contact_by_id(db: Session, contact_id: int) -> ContactSubmission:
    submission = db.get(ContactSubmission, contact_id)
    if submission is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Contact submission {contact_id} was not found.",
        )
    return submission


def update_contact_status(db: Session, contact_id: int, new_status: str) -> ContactSubmission:
    submission = get_contact_by_id(db, contact_id)
    submission.status = new_status
    db.commit()
    db.refresh(submission)
    return submission


def delete_contact_submission(db: Session, contact_id: int) -> None:
    submission = get_contact_by_id(db, contact_id)
    db.delete(submission)
    db.commit()
