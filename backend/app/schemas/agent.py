from typing import Annotated, Any

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, field_validator, model_validator

from app.models.agent import AgentTaskStatus
from app.schemas.common import UtcDatetime


class AgentTaskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    agent: str
    task_type: str
    lead_id: int | None
    status: AgentTaskStatus
    output: dict | None
    trace: dict | None = None
    model_used: str | None
    error: str | None
    created_at: UtcDatetime
    finished_at: UtcDatetime | None


# --- What the model must return (validated before saving) ---

# Small models write "null" or "unknown" where they mean nothing, and null for an empty list.
_BLANKS = {"", "null", "none", "unknown", "n/a", "not known", "not available", "not found"}


def _blank_to_none(value: Any) -> Any:
    return None if isinstance(value, str) and value.strip().lower() in _BLANKS else value


def _none_to_list(value: Any) -> Any:
    return [] if value is None else value


OptionalText = Annotated[str | None, BeforeValidator(_blank_to_none)]
TextList = Annotated[list[str], BeforeValidator(_none_to_list)]


class SourcedPoint(BaseModel):
    point: str
    source_url: OptionalText = None  # None means "unverified"


class NewsItem(BaseModel):
    headline: str
    url: OptionalText = None


class TechItem(BaseModel):
    name: str
    source_url: OptionalText = None

    @model_validator(mode="before")
    @classmethod
    def _from_text(cls, value):
        return {"name": value} if isinstance(value, str) else value


class CompanySize(BaseModel):
    text: str
    source_url: OptionalText = None


def _company_size(value: Any) -> Any:
    value = _blank_to_none(value)
    if isinstance(value, str):
        return {"text": value}
    if isinstance(value, dict) and _blank_to_none(value.get("text") or "") is None:
        return None
    return value


class DecisionMaker(BaseModel):
    name: str = Field(min_length=1)
    role: OptionalText = None
    source_url: OptionalText = None


class ResearchBrief(BaseModel):
    summary: str = Field(min_length=1)
    summary_sources: TextList = []
    company_size: Annotated[CompanySize | None, BeforeValidator(_company_size)] = None
    decision_makers: Annotated[list[DecisionMaker], BeforeValidator(_none_to_list)] = []
    pain_points: Annotated[list[SourcedPoint], BeforeValidator(_none_to_list)] = []
    tech_stack: Annotated[list[TechItem], BeforeValidator(_none_to_list)] = []
    news: Annotated[list[NewsItem], BeforeValidator(_none_to_list)] = []
    talking_points: TextList = []
    unknowns: TextList = []
    fit_score: int = Field(ge=0, le=100)
    fit_reasons: TextList = []


class ScoreResult(BaseModel):
    fit_score: int = Field(ge=0, le=100)
    fit_reasons: Annotated[list[str], BeforeValidator(_none_to_list)] = Field(min_length=1)
    unknowns: TextList = []


# --- Company context the agent reads on every run ---


class PriceRange(BaseModel):
    min: int | None = Field(default=None, ge=0)
    max: int | None = Field(default=None, ge=0)

    @model_validator(mode="after")
    def _ordered(self):
        if self.min is not None and self.max is not None and self.min > self.max:
            raise ValueError("the lowest price is above the highest")
        return self


class WorkspaceSettings(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    services: list[str] | None = None
    price_ranges_inr: PriceRange | None = None
    ideal_client_profile: str | None = None
    tone_of_voice: str | None = None

    @field_validator("name")
    @classmethod
    def _name_not_null(cls, value):
        if value is None or not value.strip():
            raise ValueError("cannot be empty")
        return value.strip()
