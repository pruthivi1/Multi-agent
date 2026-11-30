from datetime import datetime, timedelta, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.proposal import ApprovalStatus, EmailStatus, ProposalStatus, ReviewStatus
from app.schemas.common import UtcDatetime, to_utc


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
    recorded: bool = False

    @field_validator("recorded", mode="before")
    @classmethod
    def _older_rows(cls, value):
        return bool(value)


class PastProposalIn(BaseModel):
    """A proposal the founder sent before it was in the app."""

    title: str = Field(min_length=1, max_length=200)
    amount_inr: int | None = Field(default=None, ge=0)
    sent_at: datetime
    content: str = Field(default="", max_length=50_000)
    add_to_activity: bool = True  # also log it as an email on that date

    @field_validator("title")
    @classmethod
    def _not_blank(cls, value):
        if not value.strip():
            raise ValueError("cannot be empty")
        return value.strip()

    @field_validator("sent_at")
    @classmethod
    def _in_the_past(cls, value):
        value = to_utc(value)
        if value > datetime.now(timezone.utc) + timedelta(minutes=5):
            raise ValueError("cannot be in the future")
        return value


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
    item_type: Literal["proposal", "email", "review"]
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


class ReviewSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    outcome: Literal["won", "lost"]
    title: str
    status: ReviewStatus
    created_at: UtcDatetime
    approved_at: UtcDatetime | None


class ReviewOut(ReviewSummary):
    lead_id: int
    company_name: str
    reason: str | None
    draft_md: str
    content_md: str
    questions: list[str]
    revision: int
    model_used: str | None
    blockers: list[str]
    warnings: list[str]
    pending_approval_id: int | None
    last_decision_note: str | None
    newer_id: int | None


class ReviewUpdate(BaseModel):
    revision: int
    title: str | None = Field(default=None, max_length=200)
    content_md: str | None = Field(default=None, max_length=20_000)

    @field_validator("title", "content_md")
    @classmethod
    def _not_blank(cls, value):
        if value is None or not value.strip():
            raise ValueError("cannot be empty")
        return value


# --- Company brain ---

KnowledgeKind = Literal["win_loss", "objection", "case_study", "offer", "proposal"]


class KnowledgeIn(BaseModel):
    kind: KnowledgeKind
    title: str = Field(min_length=1, max_length=200)
    content: str = Field(min_length=10, max_length=50_000)
    lead_id: int | None = None

    @field_validator("title", "content")
    @classmethod
    def _not_blank(cls, value):
        if not value.strip():
            raise ValueError("cannot be empty")
        return value


class KnowledgeUpdate(BaseModel):
    kind: KnowledgeKind | None = None
    title: str | None = Field(default=None, max_length=200)
    content: str | None = Field(default=None, max_length=50_000)

    @field_validator("kind", "title", "content")
    @classmethod
    def _not_blank(cls, value):
        if value is None or not value.strip():
            raise ValueError("cannot be empty")
        return value


class KnowledgeOut(BaseModel):
    id: int
    kind: str
    title: str
    content: str
    lead_id: int | None
    company_name: str | None
    created_at: UtcDatetime


class KnowledgeMatch(KnowledgeOut):
    score: float
    matched_by: Literal["meaning", "words"]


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
    kind: Literal["lead", "research", "call", "proposal", "email", "review"]
    text: str
    link: str
    at: UtcDatetime
