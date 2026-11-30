"""CRO agent: what to ask, what to probe and who else the lead may be talking to, before a call.

Built from notes and logged calls, which are confidential, so it uses the local model first.
"""

import re

from sqlalchemy.orm import Session

from app.agent.context import lead_context, load_lead, memory
from app.agent.prompts import CALL_PREP_TASK, build_system, untrusted
from app.agent.runs import AGENT, check_lead_still_there, complete_validated, finish
from app.models import AgentTask
from app.schemas.agent import CallPrep
from app.services.model_provider import get_model_chain
from app.services.workspace_service import audit, get_workspace


def run_call_prep(db: Session, task: AgentTask, trace: dict) -> None:
    lead = load_lead(db, task)
    ws = get_workspace(db)
    context = lead_context(lead)
    trace["sent"] = context.sent(lead)

    user = CALL_PREP_TASK.format(
        company_name=lead.company_name, industry=lead.industry or "unknown", stage=lead.stage.value,
        deal_value=context.deal_value, notes=context.notes or "none", activity=context.activity or "none",
        research=untrusted(context.research),
    )
    system = build_system(ws.settings or {}, ws.name, memory(db, lead, context, trace))
    prep, model_used = complete_validated(get_model_chain(heavy=False), system, user, CallPrep, trace)

    # A rival named out of thin air is a guess. Say which names actually appear in what we sent.
    known = " ".join([context.notes, context.activity, context.research]).casefold()
    for rival in prep.competitors:
        rival.mentioned = bool(re.search(rf"(?<!\w){re.escape(rival.name.casefold())}(?!\w)", known))

    check_lead_still_there(db, task)
    finish(task, model_used, prep.model_dump())
    audit(db, actor=AGENT, action="lead.call_prep", entity_type="lead", entity_id=lead.id,
          details={"agent_task_id": task.id, "model": model_used})
