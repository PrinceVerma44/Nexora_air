"""Pydantic schemas for contact form submissions."""

from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.utils.validators import sanitize_text


ContactStatus = Literal["new", "reviewed", "resolved", "archived"]


class ContactCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    organisation: Optional[str] = Field(default=None, max_length=180)
    message: str = Field(..., min_length=10, max_length=2500)
    # Optional hidden honeypot field; legitimate users leave this empty
    website: Optional[str] = Field(default=None, max_length=100)

    @field_validator("name", mode="before")
    @classmethod
    def clean_name(cls, v: str) -> str:
        return sanitize_text(v)

    @field_validator("organisation", mode="before")
    @classmethod
    def clean_org(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = sanitize_text(v)
        return cleaned or None

    @field_validator("message", mode="before")
    @classmethod
    def clean_message(cls, v: str) -> str:
        return sanitize_text(v, preserve_newlines=True)


class ContactSubmissionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    organisation: Optional[str]
    message: str
    status: ContactStatus
    created_at: datetime


class ContactPublicConfirmation(BaseModel):
    id: int
    status: str
    message: str
    email_notification_sent: bool = False
    email_notice: str
    created_at: datetime


class ContactStatusUpdate(BaseModel):
    status: ContactStatus


class ContactListResponse(BaseModel):
    total: int
    items: List[ContactSubmissionResponse]
