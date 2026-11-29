"""CRO agent: re-score a lead's fit from what is already known, without searching the web again.

Useful after a call, after editing notes, or after changing the ideal client profile. Call notes
are confidential, so this uses the light model order (local first).
"""

from sqlalchemy.orm import Session

from app.agent.prompts import SCORE_TASK, build_system, untrusted
from app.agent.runs import AGENT, check_lead_still_there, complete_validated, finish
from app.models import AgentTask, Lead
from app.schemas.agent import ScoreResult
from app.services.model_provider import get_model_chain
from app.services.privacy import redact
from app.services.workspace_service import audit, get_workspace

MAX_INTERACTIONS = 10
MAX_NOTE_CHARS = 600


def run_score(db: Session, task: AgentTask, trace: dict) -> None:
    lead = db.get(Lead, task.lead_id) if task.lead_id else None
    if lead is None:
        raise ValueError("Lead no longer exists")
    ws = get_workspace(db)
    names = [lead.contact_name, *(c.name for c in lead.contacts)]

    def clean(text: str | None) -> str:
        return redact(text, names, keep=lead.company_name)

    notes = clean(lead.notes)
    activity = "\n".join(
        f"- {i.occurred_at:%d %b %Y} {i.type}: {clean(i.summary)[:MAX_NOTE_CHARS]}"
        for i in lead.interactions[:MAX_INTERACTIONS]
    )
    brief = lead.research[0] if lead.research else None
    research = "No research yet."
    if brief:
        points = "\n".join(f"- {p['point']}" for p in brief.pain_points or [])
        research = f"{brief.summary}\n{points}"
    trace["sent"] = {"company_name": lead.company_name, "industry": lead.industry, "notes": notes or None,
                     "interactions": min(len(lead.interactions), MAX_INTERACTIONS), "research_brief": bool(brief)}

    user = SCORE_TASK.format(
        company_name=lead.company_name, industry=lead.industry or "unknown",
        deal_value=f"INR {lead.deal_value_inr}" if lead.deal_value_inr is not None else "unknown",
        notes=notes or "none", activity=activity or "none", research=untrusted(research),
    )
    system = build_system(ws.settings or {}, ws.name)
    result, model_used = complete_validated(get_model_chain(heavy=False), system, user, ScoreResult, trace)

    check_lead_still_there(db, task)
    previous, lead.fit_score = lead.fit_score, result.fit_score
    finish(task, model_used, result.model_dump())
    audit(db, actor=AGENT, action="lead.scored", entity_type="lead", entity_id=lead.id,
          details={"agent_task_id": task.id, "model": model_used, "fit_score": result.fit_score, "was": previous})
