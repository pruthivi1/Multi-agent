from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.models.sales import LeadStage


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
    last_contact_at: datetime | None
    days_since_contact: int | None = None
    is_stale: bool = False
    created_at: datetime
    updated_at: datetime


class InteractionIn(BaseModel):
    type: Literal["call", "email", "meeting", "note"]
    summary: str = Field(min_length=1)
    occurred_at: datetime | None = None


class InteractionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    type: str
    summary: str
    occurred_at: datetime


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
    model_used: str | None
    created_at: datetime


class LeadDetail(LeadOut):
    contacts: list[ContactOut] = []
    interactions: list[InteractionOut] = []
    latest_research: ResearchOut | None = None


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
