from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.sales import LeadStage
from app.schemas.agent import AgentTaskOut, CallQuestion, Competitor
from app.schemas.common import UtcDatetime
from app.schemas.proposal import ProposalSummary


class ContactIn(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    role: str | None = None
    email: str | None = None
    linkedin_url: str | None = None
    is_decision_maker: bool = False


class ContactOut(ContactIn):
    model_config = ConfigDict(from_attributes=True)
    id: int


class LeadCreate(BaseModel):
    company_name: str = Field(min_length=1, max_length=200)
    contact_name: str | None = None
    email: str | None = None
    website: str | None = None
    industry: str | None = None
    source: str | None = None
    deal_value_inr: int | None = Field(default=None, ge=0)
    notes: str | None = None
    contacts: list[ContactIn] = []


class LeadUpdate(BaseModel):
    company_name: str | None = Field(default=None, min_length=1, max_length=200)
    contact_name: str | None = None
    email: str | None = None
    website: str | None = None
    industry: str | None = None
    source: str | None = None
    stage: LeadStage | None = None
    deal_value_inr: int | None = Field(default=None, ge=0)
    notes: str | None = None
    lost_reason: str | None = None

    @field_validator("company_name", "stage")
    @classmethod
    def _not_null(cls, value):
        # Runs only for fields that were sent: leaving one out is fine, sending null is not.
        if value is None:
            raise ValueError("cannot be null")
        return value


class LeadOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    company_name: str
    contact_name: str | None
    email: str | None
    website: str | None
    industry: str | None
    source: str | None
    stage: LeadStage
    deal_value_inr: int | None
    fit_score: int | None
    notes: str | None
    lost_reason: str | None
    last_contact_at: UtcDatetime | None
    days_since_contact: int | None = None
    is_stale: bool = False
    created_at: UtcDatetime
    updated_at: UtcDatetime


class InteractionIn(BaseModel):
    type: Literal["call", "email", "meeting", "note"]
    summary: str = Field(min_length=1)
    occurred_at: datetime | None = None


class InteractionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    type: str
    summary: str
    occurred_at: UtcDatetime


class ResearchOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    summary: str
    pain_points: list
    tech_stack: list
    news: list
    talking_points: list
    fit_score: int | None
    fit_reasons: list
    sources: list
    summary_sources: list = []
    company_size: dict | None = None
    decision_makers: list = []
    unknowns: list = []
    model_used: str | None
    created_at: UtcDatetime

    @field_validator("summary_sources", "decision_makers", "unknowns", mode="before")
    @classmethod
    def _older_rows(cls, value):
        return value or []

    @field_validator("tech_stack", mode="before")
    @classmethod
    def _tech_items(cls, value):
        # Older briefs stored plain names.
        return [{"name": t, "source_url": None} if isinstance(t, str) else t for t in value or []]


class FitAssessment(BaseModel):
    """The newest fit score with its reasons, from a research run or a re-score."""

    score: int
    reasons: list[str]
    unknowns: list[str] = []
    model_used: str | None
    assessed_at: UtcDatetime
    from_task: Literal["research", "score"]


class CallPrepOut(BaseModel):
    questions: list[CallQuestion]
    risks: list[str]
    competitors: list[Competitor]
    model_used: str | None
    created_at: UtcDatetime


class LeadDetail(LeadOut):
    contacts: list[ContactOut] = []
    interactions: list[InteractionOut] = []
    latest_research: ResearchOut | None = None
    fit: FitAssessment | None = None
    latest_call_prep: CallPrepOut | None = None
    proposals: list[ProposalSummary] = []  # newest version first
    # The newest runs, so the UI can resume a running one or show why it failed.
    latest_research_task: AgentTaskOut | None = None
    latest_score_task: AgentTaskOut | None = None
    latest_call_prep_task: AgentTaskOut | None = None
    latest_proposal_task: AgentTaskOut | None = None


class StageSummary(BaseModel):
    stage: LeadStage
    count: int
    value_inr: int


class PipelineSummary(BaseModel):
    stages: list[StageSummary]
    open_pipeline_value_inr: int
    open_leads: int
    stale_leads: int
    won_count: int
    lost_count: int
    win_rate: float | None
    pending_approvals: int = 0
