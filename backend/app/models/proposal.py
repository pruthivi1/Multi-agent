"""Proposals, the founder's approval of them, and the first piece of the company brain."""

import enum
from datetime import datetime

from sqlalchemy import JSON, Boolean, DateTime, Enum, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.workspace import utcnow


class ProposalStatus(str, enum.Enum):
    draft = "draft"
    approved = "approved"  # ready for the founder to send
    sent = "sent"
    accepted = "accepted"  # the client's answer; set when deals are closed (week 6)
    rejected = "rejected"


class Proposal(Base):
    """One version of a proposal. Nothing here is ever sent by FounderOS."""

    __tablename__ = "proposals"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    lead_id: Mapped[int] = mapped_column(ForeignKey("leads.id", ondelete="CASCADE"), index=True)
    version: Mapped[int] = mapped_column(Integer)
    title: Mapped[str] = mapped_column(String(200))
    # As the agent wrote it. Never edited, so the two can be compared.
    draft_md: Mapped[str] = mapped_column(Text)
    draft_amount_inr: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # As the founder edits it. The price lives only here, never inside the text.
    content_md: Mapped[str] = mapped_column(Text)
    amount_inr: Mapped[int | None] = mapped_column(Integer, nullable=True)
    price_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    questions: Mapped[list] = mapped_column(JSON, default=list)  # what the agent needs from the founder
    status: Mapped[ProposalStatus] = mapped_column(Enum(ProposalStatus), default=ProposalStatus.draft)
    # Goes up with every edit, so an approval can't apply to text the founder hasn't seen.
    revision: Mapped[int] = mapped_column(Integer, default=1)
    model_used: Mapped[str | None] = mapped_column(String(100), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
    approved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Entered by the founder from their own records: sent before it was in the app, not drafted here.
    recorded: Mapped[bool | None] = mapped_column(Boolean, nullable=True)

    lead: Mapped["Lead"] = relationship(back_populates="proposals")  # noqa: F821


class EmailStatus(str, enum.Enum):
    draft = "draft"
    approved = "approved"
    sent = "sent"


class EmailDraft(Base):
    """A follow-up email written for the founder. Nothing here is ever sent by FounderOS."""

    __tablename__ = "email_drafts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    lead_id: Mapped[int] = mapped_column(ForeignKey("leads.id", ondelete="CASCADE"), index=True)
    purpose: Mapped[str] = mapped_column(String(300))
    # As the agent wrote it. Never edited.
    draft_subject: Mapped[str] = mapped_column(String(200))
    draft_body: Mapped[str] = mapped_column(Text)
    subject: Mapped[str] = mapped_column(String(200))
    body: Mapped[str] = mapped_column(Text)
    questions: Mapped[list] = mapped_column(JSON, default=list)
    status: Mapped[EmailStatus] = mapped_column(Enum(EmailStatus), default=EmailStatus.draft)
    revision: Mapped[int] = mapped_column(Integer, default=1)
    automatic: Mapped[bool] = mapped_column(Boolean, default=False)  # written by the daily check
    model_used: Mapped[str | None] = mapped_column(String(100), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
    approved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    lead: Mapped["Lead"] = relationship(back_populates="emails")  # noqa: F821


class ReviewStatus(str, enum.Enum):
    draft = "draft"
    approved = "approved"  # saved to the company brain


class DealReview(Base):
    """What the agent made of a won or lost deal. Joins the knowledge base once the founder approves."""

    __tablename__ = "deal_reviews"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    lead_id: Mapped[int] = mapped_column(ForeignKey("leads.id", ondelete="CASCADE"), index=True)
    outcome: Mapped[str] = mapped_column(String(10))  # "won" or "lost"
    reason: Mapped[str | None] = mapped_column(Text, nullable=True)  # the founder's, if given
    title: Mapped[str] = mapped_column(String(200))
    draft_md: Mapped[str] = mapped_column(Text)
    content_md: Mapped[str] = mapped_column(Text)
    questions: Mapped[list] = mapped_column(JSON, default=list)
    status: Mapped[ReviewStatus] = mapped_column(Enum(ReviewStatus), default=ReviewStatus.draft)
    revision: Mapped[int] = mapped_column(Integer, default=1)
    model_used: Mapped[str | None] = mapped_column(String(100), nullable=True)
    knowledge_id: Mapped[int | None] = mapped_column(Integer, nullable=True)  # the entry made on approval
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
    approved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    lead: Mapped["Lead"] = relationship(back_populates="reviews")  # noqa: F821


class ApprovalStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"
    withdrawn = "withdrawn"  # a newer version replaced it


class Approval(Base):
    """A decision the founder has to make, or made, about something an agent drafted."""

    __tablename__ = "approvals"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    workspace_id: Mapped[int] = mapped_column(ForeignKey("workspaces.id"), index=True)
    source_task_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    item_type: Mapped[str] = mapped_column(String(50))  # "proposal", "email" or "review"
    item_id: Mapped[int] = mapped_column(Integer, index=True)
    status: Mapped[ApprovalStatus] = mapped_column(Enum(ApprovalStatus), default=ApprovalStatus.pending)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class Knowledge(Base):
    """The company brain: what the agents can look up about earlier deals."""

    __tablename__ = "knowledge"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    workspace_id: Mapped[int] = mapped_column(ForeignKey("workspaces.id"), index=True)
    kind: Mapped[str] = mapped_column(String(30))  # win_loss, objection, case_study, offer or proposal
    title: Mapped[str] = mapped_column(String(200))
    content: Mapped[str] = mapped_column(Text)
    lead_id: Mapped[int | None] = mapped_column(ForeignKey("leads.id", ondelete="SET NULL"), nullable=True)
    # For searching by meaning. NULL until worked out (see services/knowledge_service.py).
    embedding: Mapped[list | None] = mapped_column(JSON, nullable=True)
    embedding_model: Mapped[str | None] = mapped_column(String(100), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
