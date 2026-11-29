from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.agent import AgentTaskStatus


class AgentTaskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    agent: str
    task_type: str
    lead_id: int | None
    status: AgentTaskStatus
    output: dict | None
    model_used: str | None
    error: str | None
    created_at: datetime
    finished_at: datetime | None


# --- What the model must return for a research brief (validated before saving) ---


class SourcedPoint(BaseModel):
    point: str
    source_url: str | None = None  # None means "unverified"


class NewsItem(BaseModel):
    headline: str
    url: str | None = None


class ResearchBrief(BaseModel):
    summary: str = Field(min_length=1)
    pain_points: list[SourcedPoint] = []
    tech_stack: list[str] = []
    news: list[NewsItem] = []
    talking_points: list[str] = []
    fit_score: int = Field(ge=0, le=100)
    fit_reasons: list[str] = []


class WorkspaceSettings(BaseModel):
    name: str | None = None
    services: list[str] | None = None
    price_ranges_inr: dict | None = None
    ideal_client_profile: str | None = None
    tone_of_voice: str | None = None
