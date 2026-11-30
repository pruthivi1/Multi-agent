from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.proposal import ApprovalStatus, EmailStatus, ProposalStatus
from app.schemas.common import UtcDatetime


class ProposalSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    version: int
    title: str
    status: ProposalStatus
    amount_inr: int | None
    created_at: UtcDatetime
    approved_at: UtcDatetime | None
    sent_at: UtcDatetime | None


class ProposalOut(ProposalSummary):
    lead_id: int
    company_name: str
    draft_md: str
    draft_amount_inr: int | None
    content_md: str
    price_reason: str | None
    questions: list[str]
    revision: int
    model_used: str | None
    updated_at: UtcDatetime
    blockers: list[str]  # must be fixed before approval
    warnings: list[str]  # check these yourself
    pending_approval_id: int | None
    last_decision_note: str | None
    newer_version_id: int | None
    saved_as_template: bool


class ProposalUpdate(BaseModel):
    revision: int
    title: str | None = Field(default=None, max_length=200)
    content_md: str | None = Field(default=None, max_length=50_000)
    amount_inr: int | None = Field(default=None, ge=0)

    @field_validator("title", "content_md")
    @classmethod
    def _not_blank(cls, value):
        # Runs only for fields that were sent.
        if value is None or not value.strip():
            raise ValueError("cannot be empty")
        return value


class Decision(BaseModel):
    revision: int  # the version of the text the founder was looking at
    note: str | None = Field(default=None, max_length=1000)


class ApprovalOut(BaseModel):
    id: int
    item_type: Literal["proposal", "email"]
    item_id: int
    status: ApprovalStatus
    note: str | None
    created_at: UtcDatetime
    decided_at: UtcDatetime | None
    lead_id: int
    company_name: str
    version: int | None  # proposals only
    revision: int
    title: str  # an email's subject
    amount_inr: int | None
    preview: str
    blockers: list[str]
    warnings: list[str]


class EmailSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    subject: str
    purpose: str
    status: EmailStatus
    automatic: bool
    created_at: UtcDatetime
    approved_at: UtcDatetime | None
    sent_at: UtcDatetime | None


class EmailOut(EmailSummary):
    lead_id: int
    company_name: str
    recipient: str | None
    draft_subject: str
    draft_body: str
    body: str
    questions: list[str]
    revision: int
    model_used: str | None
    blockers: list[str]
    warnings: list[str]
    pending_approval_id: int | None
    last_decision_note: str | None
    newer_id: int | None


class EmailUpdate(BaseModel):
    revision: int
    subject: str | None = Field(default=None, max_length=200)
    body: str | None = Field(default=None, max_length=20_000)

    @field_validator("subject", "body")
    @classmethod
    def _not_blank(cls, value):
        if value is None or not value.strip():
            raise ValueError("cannot be empty")
        return value


class TemplateIn(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    content: str = Field(min_length=20, max_length=50_000)


class TemplateOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    content: str
    created_at: UtcDatetime


class ActivityItem(BaseModel):
    id: int
    kind: Literal["lead", "research", "call", "proposal", "email"]
    text: str
    link: str
    at: UtcDatetime
