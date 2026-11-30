import enum
from datetime import datetime

from sqlalchemy import JSON, Boolean, DateTime, Enum, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.workspace import utcnow


class LeadStage(str, enum.Enum):
    new = "new"
    qualified = "qualified"
    discovery = "discovery"
    proposal_sent = "proposal_sent"
    negotiation = "negotiation"
    won = "won"
    lost = "lost"


OPEN_STAGES = [s for s in LeadStage if s not in (LeadStage.won, LeadStage.lost)]


class Lead(Base):
    __tablename__ = "leads"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    workspace_id: Mapped[int] = mapped_column(ForeignKey("workspaces.id"), index=True)
    company_name: Mapped[str] = mapped_column(String(200))
    contact_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    email: Mapped[str | None] = mapped_column(String(200), nullable=True)
    website: Mapped[str | None] = mapped_column(String(500), nullable=True)
    industry: Mapped[str | None] = mapped_column(String(100), nullable=True)
    source: Mapped[str | None] = mapped_column(String(100), nullable=True)
    stage: Mapped[LeadStage] = mapped_column(Enum(LeadStage), default=LeadStage.new, index=True)
    deal_value_inr: Mapped[int | None] = mapped_column(Integer, nullable=True)
    fit_score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    lost_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    last_contact_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # A reminder set by the founder. Added after the first version (see core/database.py).
    next_follow_up_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    contacts: Mapped[list["LeadContact"]] = relationship(back_populates="lead", cascade="all, delete-orphan")
    interactions: Mapped[list["Interaction"]] = relationship(
        back_populates="lead", cascade="all, delete-orphan", order_by="Interaction.occurred_at.desc()"
    )
    research: Mapped[list["LeadResearch"]] = relationship(
        back_populates="lead", cascade="all, delete-orphan", order_by="LeadResearch.created_at.desc()"
    )
    proposals: Mapped[list["Proposal"]] = relationship(  # noqa: F821 - defined in models/proposal.py
        back_populates="lead", cascade="all, delete-orphan", order_by="Proposal.version.desc()"
    )
    emails: Mapped[list["EmailDraft"]] = relationship(  # noqa: F821 - defined in models/proposal.py
        back_populates="lead", cascade="all, delete-orphan", order_by="EmailDraft.id.desc()"
    )
    reviews: Mapped[list["DealReview"]] = relationship(  # noqa: F821 - defined in models/proposal.py
        back_populates="lead", cascade="all, delete-orphan", order_by="DealReview.id.desc()"
    )


class LeadContact(Base):
    __tablename__ = "lead_contacts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    lead_id: Mapped[int] = mapped_column(ForeignKey("leads.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(200))
    role: Mapped[str | None] = mapped_column(String(200), nullable=True)
    email: Mapped[str | None] = mapped_column(String(200), nullable=True)
    linkedin_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    is_decision_maker: Mapped[bool] = mapped_column(Boolean, default=False)

    lead: Mapped[Lead] = relationship(back_populates="contacts")


class Interaction(Base):
    __tablename__ = "interactions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    lead_id: Mapped[int] = mapped_column(ForeignKey("leads.id", ondelete="CASCADE"), index=True)
    type: Mapped[str] = mapped_column(String(20))  # call, email, meeting, note
    summary: Mapped[str] = mapped_column(Text)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    lead: Mapped[Lead] = relationship(back_populates="interactions")


class LeadResearch(Base):
    """The agent's research brief for a lead. Every claim should carry a source URL."""

    __tablename__ = "lead_research"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    lead_id: Mapped[int] = mapped_column(ForeignKey("leads.id", ondelete="CASCADE"), index=True)
    summary: Mapped[str] = mapped_column(Text)
    pain_points: Mapped[list] = mapped_column(JSON, default=list)
    tech_stack: Mapped[list] = mapped_column(JSON, default=list)
    news: Mapped[list] = mapped_column(JSON, default=list)
    talking_points: Mapped[list] = mapped_column(JSON, default=list)
    fit_score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    fit_reasons: Mapped[list] = mapped_column(JSON, default=list)
    sources: Mapped[list] = mapped_column(JSON, default=list)
    # Added after the first version, so older rows hold NULL here (see core/database.py).
    summary_sources: Mapped[list | None] = mapped_column(JSON, nullable=True)
    company_size: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    decision_makers: Mapped[list | None] = mapped_column(JSON, nullable=True)
    unknowns: Mapped[list | None] = mapped_column(JSON, nullable=True)
    model_used: Mapped[str | None] = mapped_column(String(100), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    lead: Mapped[Lead] = relationship(back_populates="research")
