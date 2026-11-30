"""CRO agent: re-score a lead's fit from what is already known, without searching the web again.

Useful after a call, after editing notes, or after changing the ideal client profile. Call notes
are confidential, so this uses the light model order (local first).
"""

from sqlalchemy.orm import Session

from app.agent.context import lead_context, load_lead, memory
from app.agent.prompts import SCORE_TASK, build_system, untrusted
from app.agent.runs import AGENT, check_lead_still_there, complete_validated, finish
from app.models import AgentTask
from app.schemas.agent import ScoreResult
from app.services.model_provider import get_model_chain
from app.services.workspace_service import audit, get_workspace


def run_score(db: Session, task: AgentTask, trace: dict) -> None:
    lead = load_lead(db, task)
    ws = get_workspace(db)
    context = lead_context(lead)
    trace["sent"] = context.sent(lead)

    user = SCORE_TASK.format(
        company_name=lead.company_name, industry=lead.industry or "unknown", deal_value=context.deal_value,
        notes=context.notes or "none", activity=context.activity or "none",
        research=untrusted(context.research),
    )
    system = build_system(ws.settings or {}, ws.name, memory(db, lead, context, trace))
    result, model_used = complete_validated(get_model_chain(heavy=False), system, user, ScoreResult, trace)

    check_lead_still_there(db, task)
    previous, lead.fit_score = lead.fit_score, result.fit_score
    finish(task, model_used, result.model_dump())
    audit(db, actor=AGENT, action="lead.scored", entity_type="lead", entity_id=lead.id,
          details={"agent_task_id": task.id, "model": model_used, "fit_score": result.fit_score, "was": previous})
