"""What the agent knows about a lead, with personal details removed before it reaches a model."""

from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.models import AgentTask, Lead
from app.services import knowledge_service
from app.services.privacy import redact

MAX_INTERACTIONS = 10
MAX_NOTE_CHARS = 600


@dataclass
class LeadContext:
    notes: str  # "" if none
    activity: str  # one line per logged call, email, meeting or note, newest first
    research: str  # from web pages, so wrap it as untrusted
    deal_value: str
    interactions: int
    talked: bool  # has a call or meeting been logged?
    has_research: bool

    def sent(self, lead: Lead) -> dict:
        """For the run log."""
        return {"company_name": lead.company_name, "industry": lead.industry, "notes": self.notes or None,
                "interactions": self.interactions, "research_brief": self.has_research}


def load_lead(db: Session, task: AgentTask) -> Lead:
    lead = db.get(Lead, task.lead_id) if task.lead_id else None
    if lead is None:
        raise ValueError("Lead no longer exists")
    return lead


def contact_names(lead: Lead) -> list[str]:
    return [n for n in [lead.contact_name, *(c.name for c in lead.contacts)] if n]


def memory(db: Session, lead: Lead, context: LeadContext, trace: dict, strip_prices: bool = False) -> str:
    """The closest lessons from the company brain, for the system prompt. Logs which were used.

    `strip_prices` is for text a client will read: other deals' prices must not reach it.
    """
    query = " ".join(filter(None, [lead.industry, context.notes, context.activity[:600]])) or lead.company_name
    text, titles = knowledge_service.memory_for(db, query, lead.company_name, strip_prices)
    trace.setdefault("sent", {})["memory"] = titles
    return text


def lead_context(lead: Lead) -> LeadContext:
    names = contact_names(lead)

    def clean(text: str | None) -> str:
        return redact(text, names, keep=lead.company_name)

    recent = lead.interactions[:MAX_INTERACTIONS]
    activity = "\n".join(
        f"- {i.occurred_at:%d %b %Y} {i.type}: {clean(i.summary)[:MAX_NOTE_CHARS]}" for i in recent
    )
    brief = lead.research[0] if lead.research else None
    research = "No research yet."
    if brief:
        parts = [brief.summary]
        parts += [f"- Possible pain point: {p['point']}" for p in brief.pain_points or []]
        parts += [f"- Not yet known: {u}" for u in brief.unknowns or []]
        research = clean("\n".join(parts))
    return LeadContext(
        notes=clean(lead.notes),
        activity=activity,
        research=research,
        deal_value=f"INR {lead.deal_value_inr}" if lead.deal_value_inr is not None else "unknown",
        interactions=len(recent),
        talked=any(i.type in ("call", "meeting") for i in lead.interactions),
        has_research=bool(brief),
    )
