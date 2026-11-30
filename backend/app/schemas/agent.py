import re
from typing import Annotated, Any, Literal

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


def _as_text(item: Any) -> Any:
    """A model asked for plain strings sometimes wraps each one, as in {"question": "..."}."""
    if not isinstance(item, dict):
        return item
    for key in ("text", "question", "point", "item", "name", "description", "title"):
        if isinstance(item.get(key), str):
            return item[key]
    return " – ".join(v for v in item.values() if isinstance(v, str)) or item


def _text_list(value: Any) -> Any:
    value = _none_to_list(value)
    return [_as_text(v) for v in value] if isinstance(value, list) else value


OptionalText = Annotated[str | None, BeforeValidator(_blank_to_none)]
TextList = Annotated[list[str], BeforeValidator(_text_list)]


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
    fit_reasons: TextList = Field(min_length=1)
    unknowns: TextList = []


# --- Call prep and proposal drafts ---


class CallQuestion(BaseModel):
    question: str = Field(min_length=1)
    why: OptionalText = None

    @model_validator(mode="before")
    @classmethod
    def _from_text(cls, value):
        return {"question": value} if isinstance(value, str) else value


class Competitor(BaseModel):
    name: str = Field(min_length=1)
    why: OptionalText = None
    mentioned: bool = False  # set in code: is the name in anything the founder or a source wrote?

    @model_validator(mode="before")
    @classmethod
    def _from_text(cls, value):
        return {"name": value} if isinstance(value, str) else value


class CallPrep(BaseModel):
    questions: Annotated[list[CallQuestion], BeforeValidator(_none_to_list)] = Field(min_length=1)
    risks: TextList = []
    competitors: Annotated[list[Competitor], BeforeValidator(_none_to_list)] = []


def _whole_rupees(value: Any) -> Any:
    """Accept 150000, "1,50,000", "₹150000" or "INR 1.5 lakh"; anything unclear becomes no price."""
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return round(value) if value > 0 else None
    match = re.fullmatch(r"\s*(?:₹|inr|rs\.?)?\s*(\d[\d,]*(?:\.\d+)?)\s*(lakhs?|lacs?|k)?\s*(?:/-|inr|rupees)?\s*",
                         str(value), flags=re.IGNORECASE)
    if not match:
        return None
    number = float(match[1].replace(",", ""))
    unit = (match[2] or "").lower()
    number *= 1000 if unit == "k" else 100_000 if unit else 1
    return round(number) or None


class ProposalDraft(BaseModel):
    title: str = Field(min_length=1)
    overview: str = Field(min_length=1)
    approach: str = Field(min_length=1)
    deliverables: TextList = Field(min_length=1)
    out_of_scope: TextList = []
    assumptions: TextList = []
    next_steps: TextList = []
    price_inr: Annotated[int | None, BeforeValidator(_whole_rupees)] = None
    price_reason: OptionalText = None
    questions: TextList = []


class FollowUpDraft(BaseModel):
    subject: str = Field(min_length=1)
    body: str = Field(min_length=1)
    questions: TextList = []


class FollowUpRequest(BaseModel):
    instruction: str | None = Field(default=None, max_length=300)  # what the founder wants it to say


# --- Deal reviews and negotiation help ---


class ReviewReason(BaseModel):
    reason: str = Field(min_length=1)
    evidence: OptionalText = None  # words quoted from the records, checked in code

    @model_validator(mode="before")
    @classmethod
    def _from_text(cls, value):
        return {"reason": value} if isinstance(value, str) else value


class DealReviewDraft(BaseModel):
    summary: str = Field(min_length=1)
    reasons: Annotated[list[ReviewReason], BeforeValidator(_none_to_list)] = Field(min_length=1)
    next_time: TextList = []
    questions: TextList = []


def _topic(value: Any) -> str:
    text = str(value or "").lower()
    for topic, words in (("price", ("price", "cost", "budget", "expensive")),
                         ("team size", ("team", "size", "capacity", "small")),
                         ("timeline", ("time", "deadline", "delivery", "schedule"))):
        if any(w in text for w in words):
            return topic
    return "other"


class Objection(BaseModel):
    topic: Annotated[str, BeforeValidator(_topic)] = "other"
    objection: str = Field(min_length=1)
    answer: str = Field(min_length=1)
    check_timing: bool = False  # set in code: the answer mentions dates or durations


class Rival(BaseModel):
    name: str = Field(min_length=1)
    their_edge: OptionalText = None
    our_answer: OptionalText = None
    mentioned: bool = False  # set in code, as for call prep

    @model_validator(mode="before")
    @classmethod
    def _from_text(cls, value):
        return {"name": value} if isinstance(value, str) else value


class Negotiation(BaseModel):
    objections: Annotated[list[Objection], BeforeValidator(_none_to_list)] = Field(min_length=1)
    competitors: Annotated[list[Rival], BeforeValidator(_none_to_list)] = []


class CloseRequest(BaseModel):
    outcome: Literal["won", "lost"]
    reason: str | None = Field(default=None, max_length=1000)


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
    auto_follow_ups: bool | None = None  # draft follow-ups once a day; off until the founder turns it on

    @field_validator("name")
    @classmethod
    def _name_not_null(cls, value):
        if value is None or not value.strip():
            raise ValueError("cannot be empty")
        return value.strip()
