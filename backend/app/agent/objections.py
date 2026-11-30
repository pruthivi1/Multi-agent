"""CRO agent: answers to likely objections and a comparison with who else the lead may be considering.

For the founder's use in a negotiation. Built from confidential notes, so the local model goes first.
"""

import re

from sqlalchemy.orm import Session

from app.agent.context import lead_context, load_lead, memory
from app.agent.prompts import OBJECTION_TASK, build_system, untrusted
from app.agent.runs import AGENT, check_lead_still_there, complete_validated, finish
from app.models import AgentTask
from app.schemas.agent import Negotiation
from app.services.model_provider import get_model_chain
from app.services.proposal_checks import TIMELINE, strip_amounts
from app.services.workspace_service import audit, get_workspace


def run_objections(db: Session, task: AgentTask, trace: dict) -> None:
    lead = load_lead(db, task)
    ws = get_workspace(db)
    context = lead_context(lead)
    trace["sent"] = context.sent(lead)

    quoted = next((p for p in lead.proposals if p.sent_at), None)
    user = OBJECTION_TASK.format(
        company_name=lead.company_name, stage=lead.stage.value.replace("_", " "), deal_value=context.deal_value,
        proposal=f"version {quoted.version}, sent" if quoted else "none sent yet",
        notes=context.notes or "none", activity=context.activity or "none", research=untrusted(context.research),
        our_company=ws.name,
    )
    system = build_system(ws.settings or {}, ws.name, memory(db, lead, context, trace))
    result, model_used = complete_validated(get_model_chain(heavy=False), system, user, Negotiation, trace)

    known = " ".join([context.notes, context.activity, context.research]).casefold()
    for item in result.objections:
        # A price said on a call is a quote. Quotes come from the proposal, inside the range.
        item.answer = strip_amounts(item.answer)[0]
        item.check_timing = bool(TIMELINE.search(item.answer))
    for rival in result.competitors:
        rival.our_answer = strip_amounts(rival.our_answer or "")[0] or None
        rival.mentioned = bool(re.search(rf"(?<!\w){re.escape(rival.name.casefold())}(?!\w)", known))

    check_lead_still_there(db, task)
    finish(task, model_used, result.model_dump())
    audit(db, actor=AGENT, action="lead.objections", entity_type="lead", entity_id=lead.id,
          details={"agent_task_id": task.id, "model": model_used})
