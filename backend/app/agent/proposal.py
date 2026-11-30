"""CRO agent: draft a proposal from the call notes, company settings and past proposals.

The draft goes to Approvals. The model writes the words; code assembles the document, keeps money
out of the text and refuses a price outside the range in Settings.
"""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.agent.context import lead_context, load_lead, memory
from app.agent.prompts import PROPOSAL_TASK, build_system, untrusted
from app.agent.runs import AGENT, check_lead_still_there, complete_validated, finish
from app.models import AgentTask, Approval, Knowledge, Proposal
from app.schemas.agent import ProposalDraft
from app.services import proposal_service
from app.services.model_provider import get_model_chain
from app.services.privacy import redact
from app.services.proposal_checks import PLACEHOLDER, price_problem, rupees, strip_amounts
from app.services.workspace_service import DEFAULT_WORKSPACE_ID, audit, get_workspace

MAX_TEMPLATES = 2
MAX_TEMPLATE_CHARS = 3000


def past_proposals(db: Session) -> list[str]:
    """The newest saved proposals, without prices or contact details, to copy structure and tone from."""
    rows = db.scalars(
        select(Knowledge)
        .where(Knowledge.workspace_id == DEFAULT_WORKSPACE_ID, Knowledge.kind == "proposal")
        .order_by(Knowledge.id.desc())
        .limit(MAX_TEMPLATES)
    )
    # Placeholders are blanked so the model doesn't copy them into a new draft.
    return [PLACEHOLDER.sub("…", strip_amounts(redact(row.content))[0])[:MAX_TEMPLATE_CHARS] for row in rows]


def assemble(draft: ProposalDraft) -> str:
    def section(heading: str, body: str | list[str]) -> str:
        if isinstance(body, list):
            body = "\n".join(f"- {line.strip()}" for line in body if line.strip())
        return f"## {heading}\n\n{body.strip()}" if body.strip() else ""

    parts = [
        section("What you need", draft.overview),
        section("What we propose", draft.approach),
        section("What you get", draft.deliverables),
        section("Not included", draft.out_of_scope),
        section("Assumptions", draft.assumptions),
        section("Next steps", draft.next_steps),
    ]
    return "\n\n".join(p for p in parts if p)


def run_proposal(db: Session, task: AgentTask, trace: dict) -> None:
    lead = load_lead(db, task)
    ws = get_workspace(db)
    settings = ws.settings or {}
    context = lead_context(lead)
    templates = past_proposals(db)
    trace["sent"] = {**context.sent(lead), "past_proposals": len(templates)}

    examples = "\n\n---\n\n".join(templates)
    user = PROPOSAL_TASK.format(
        company_name=lead.company_name, industry=lead.industry or "unknown", deal_value=context.deal_value,
        notes=context.notes or "none", activity=context.activity or "none",
        research=untrusted(context.research), our_company=ws.name,
        examples=examples or "None saved yet. Use a clear, simple structure.",
    )
    # Other deals' prices stay out of a document the client will read.
    system = build_system(settings, ws.name, memory(db, lead, context, trace, strip_prices=True))
    draft, model_used = complete_validated(get_model_chain(heavy=True), system, user, ProposalDraft, trace)
    check_lead_still_there(db, task)

    questions = [q.strip() for q in draft.questions if q.strip()]
    if not context.talked:
        questions.insert(0, "No call or meeting is logged, so this draft rests on your notes and research. "
                            "What did the client actually ask for?")

    content, removed = strip_amounts(assemble(draft))
    title, removed_from_title = strip_amounts(draft.title.strip())
    removed += removed_from_title
    if removed:
        questions.append(f"Amounts were removed from the text ({', '.join(removed)}). "
                         "Rewrite those sentences; the price belongs in the price field.")

    price = draft.price_inr
    problem = price_problem(price, settings) if price is not None else None
    if price is None:
        questions.append("The agent did not suggest a price. Set it before approving.")
    elif problem:
        why = (f"the agent's suggestion of {problem}" if problem.startswith(rupees(price))
               else f"{problem} (the agent suggested {rupees(price)})")
        questions.append(f"No price is filled in: {why}. Set the price yourself.")
        price = None

    version = 1 + (db.scalar(select(func.max(Proposal.version)).where(Proposal.lead_id == lead.id)) or 0)
    proposal_service.withdraw_pending(db, lead, f"Replaced by version {version}")
    proposal = Proposal(
        lead_id=lead.id, version=version, title=title[:200], draft_md=content, content_md=content,
        draft_amount_inr=price, amount_inr=price, price_reason=draft.price_reason if price else None,
        questions=questions, model_used=model_used,
    )
    db.add(proposal)
    db.flush()
    db.add(Approval(workspace_id=DEFAULT_WORKSPACE_ID, source_task_id=task.id, item_type="proposal",
                    item_id=proposal.id))
    trace["checks"] = {"amounts_removed": removed, "price_suggested": draft.price_inr, "price_kept": price}

    finish(task, model_used, {"proposal_id": proposal.id, "version": version})
    audit(db, actor=AGENT, action="proposal.drafted", entity_type="lead", entity_id=lead.id,
          details={"agent_task_id": task.id, "model": model_used, "proposal_id": proposal.id, "version": version})
