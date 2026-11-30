"""CRO agent: draft a follow-up email for a lead. The draft goes to Approvals.

Built from notes and logged calls, which are confidential, so it uses the local model first.
"""

from sqlalchemy.orm import Session

from app.agent.context import lead_context, load_lead, memory
from app.agent.prompts import FOLLOW_UP_TASK, build_system
from app.agent.runs import AGENT, check_lead_still_there, complete_validated, finish
from app.models import AgentTask, EmailDraft
from app.schemas.agent import FollowUpDraft
from app.services import approval_service, email_service
from app.services.lead_service import days_without_contact
from app.services.model_provider import get_model_chain
from app.services.privacy import redact
from app.services.proposal_checks import strip_amounts
from app.services.workspace_service import audit, get_workspace

DEFAULT_PURPOSE = "Follow up and move the conversation forward"
FIRST_CONTACT = "First contact after they showed interest"


def run_follow_up(db: Session, task: AgentTask, trace: dict) -> None:
    lead = load_lead(db, task)
    ws = get_workspace(db)
    context = lead_context(lead)
    asked = (task.input or {}).get("instruction")
    automatic = bool((task.input or {}).get("automatic"))
    contacted = lead.last_contact_at is not None
    purpose = (asked or (DEFAULT_PURPOSE if contacted else FIRST_CONTACT)).strip()[:300]
    trace["sent"] = {**context.sent(lead), "purpose": purpose}

    sent = next((p for p in lead.proposals if p.sent_at), None)
    proposal = f'"{sent.title}", sent on {sent.sent_at:%d %b %Y}' if sent else "none sent yet"
    days = days_without_contact(lead)
    names = [n for n in [lead.contact_name, *(c.name for c in lead.contacts)] if n]
    user = FOLLOW_UP_TASK.format(
        company_name=lead.company_name, stage=lead.stage.value.replace("_", " "),
        last_contact=f"{days} days ago" if contacted else "never contacted",
        proposal=proposal, purpose=redact(purpose, names, keep=lead.company_name),
        notes=context.notes or "none", activity=context.activity or "none", our_company=ws.name,
    )
    system = build_system(ws.settings or {}, ws.name, memory(db, lead, context, trace, strip_prices=True))
    draft, model_used = complete_validated(get_model_chain(heavy=False), system, user, FollowUpDraft, trace)
    check_lead_still_there(db, task)

    questions = [q.strip() for q in draft.questions if q.strip()]
    subject, from_subject = strip_amounts(draft.subject.strip())
    body, from_body = strip_amounts(draft.body)
    if removed := from_subject + from_body:
        questions.append(f"Amounts were removed from the email ({', '.join(removed)}). Rewrite those sentences.")
    body = email_service.assemble(lead, body, ws.name)

    approval_service.withdraw(db, email_service.ITEM, [e.id for e in lead.emails], "Replaced by a newer draft")
    email = EmailDraft(
        lead_id=lead.id, purpose=purpose, draft_subject=subject[:200], draft_body=body, subject=subject[:200],
        body=body, questions=questions, automatic=automatic, model_used=model_used,
    )
    db.add(email)
    db.flush()
    approval_service.submit(db, email_service.ITEM, email.id, task.id)

    finish(task, model_used, {"email_id": email.id})
    audit(db, actor=AGENT, action="email.drafted", entity_type="lead", entity_id=lead.id,
          details={"agent_task_id": task.id, "model": model_used, "email_id": email.id, "automatic": automatic})
