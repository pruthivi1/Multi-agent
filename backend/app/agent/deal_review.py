"""CRO agent: a short note on why a deal was won or lost. The founder approves it into the company brain.

The timeline facts are computed from the records, not by the model. A reason is marked as coming
from the records only if the words it quotes are really there; otherwise it is labelled a guess.
Past reviews are deliberately left out, so each deal is judged on its own records.
"""

from sqlalchemy.orm import Session

from app.agent.context import contact_names, load_lead
from app.agent.prompts import DEAL_REVIEW_TASK, build_system, untrusted
from app.agent.runs import AGENT, check_lead_still_there, complete_validated, finish
from app.models import AgentTask, DealReview, Lead
from app.schemas.agent import DealReviewDraft
from app.schemas.common import to_utc
from app.services import approval_service, review_service
from app.services.model_provider import get_model_chain
from app.services.privacy import redact
from app.services.proposal_checks import rupees, words_of
from app.services.workspace_service import audit, get_workspace

MAX_ACTIVITY = 30
CONTACT = ("call", "email", "meeting")
GUESS = "(the agent's guess)"


def _span(seconds: float) -> str:
    hours = seconds / 3600
    if hours < 48:
        count = max(0, round(hours))
        return f"{count} hour{'s' if count != 1 else ''}"
    return f"{round(hours / 24)} days"


def timeline_facts(lead: Lead) -> list[str]:
    """What the records show about pace and follow-through."""
    contacts = sorted((i for i in lead.interactions if i.type in CONTACT), key=lambda i: to_utc(i.occurred_at))
    times = [to_utc(i.occurred_at) for i in contacts]
    facts = []
    if not contacts:
        facts.append("No call, email or meeting is logged.")
    else:
        counts = [(kind, sum(i.type == kind for i in contacts)) for kind in CONTACT]
        listed = ", ".join(f"{n} {kind}{'s' if n != 1 else ''}" for kind, n in counts if n)
        facts.append(f"Logged contact: {listed}.")
        gaps = [(later - earlier).total_seconds() for earlier, later in zip(times, times[1:])]
        if gaps:
            facts.append(f"Longest gap between two contacts: {_span(max(gaps))}.")
    talks = [to_utc(i.occurred_at) for i in contacts if i.type in ("call", "meeting")]
    sent = sorted((p for p in lead.proposals if p.sent_at), key=lambda p: to_utc(p.sent_at))
    if sent:
        first = to_utc(sent[0].sent_at)
        before = [t for t in talks if t <= first]
        if before:
            facts.append(f"The first proposal went out {_span((first - before[0]).total_seconds())} after the "
                         "first logged call or meeting.")
        final = sent[-1]
        price = rupees(final.amount_inr) if final.amount_inr is not None else "no price"
        facts.append(f"Proposals sent: {len(sent)}. The last was version {final.version} at {price}.")
        after = [t for t in times if t > to_utc(final.sent_at)]
        # Marking a proposal sent logs that email at the same moment, so it isn't a follow-up.
        followed = [t for t in after if (t - to_utc(final.sent_at)).total_seconds() > 60]
        facts.append(f"Contacts logged after the last proposal: {len(followed)}."
                     if followed else "No contact is logged after the last proposal.")
    else:
        facts.append("No proposal was recorded as sent.")
    if lead.deal_value_inr is not None:
        facts.append(f"Deal value on the lead: {rupees(lead.deal_value_inr)}.")
    return facts


def assemble(draft: DealReviewDraft, outcome: str, reason: str | None, facts: list[str], records: str) -> str:
    """The note as Markdown, with each reason marked by where it comes from."""
    known = words_of(records)
    reasons = []
    for item in draft.reasons:
        quote = (item.evidence or "").strip().strip('"“”')
        found = words_of(quote)
        backed = len(found.strip()) >= 8 and found in known
        reasons.append(f'- {item.reason.strip()} (your records: "{quote}")' if backed
                       else f"- {item.reason.strip()} {GUESS}")

    def section(heading: str, lines: list[str]) -> str:
        return f"## {heading}\n\n" + "\n".join(lines) if lines else ""

    why = ([f"Your reason: {reason}", ""] if reason else []) + reasons
    parts = [
        f"## Summary\n\n{draft.summary.strip()}",
        section("Why we won" if outcome == "won" else "Why we lost", why),
        section("What the records show", [f"- {f}" for f in facts]),
        section("Next time", [f"- {line.strip()}" for line in draft.next_time if line.strip()]),
    ]
    return "\n\n".join(p for p in parts if p)


def run_deal_review(db: Session, task: AgentTask, trace: dict) -> None:
    lead = load_lead(db, task)
    if lead.stage.value not in ("won", "lost"):
        raise ValueError("The lead is open. A review is written when a deal is won or lost.")
    outcome = lead.stage.value
    ws = get_workspace(db)
    names = contact_names(lead)

    def clean(text: str | None) -> str:
        return redact(text, names, keep=lead.company_name).replace("[contact]", "the contact")

    reason = (task.input or {}).get("reason") or lead.lost_reason
    reason = reason.strip() if reason else None
    facts = timeline_facts(lead)
    oldest_first = sorted(lead.interactions, key=lambda i: to_utc(i.occurred_at))[-MAX_ACTIVITY:]
    activity = "\n".join(f"- {i.occurred_at:%d %b %Y} {i.type}: {clean(i.summary)[:600]}" for i in oldest_first)
    notes = clean(lead.notes)
    proposals = "\n".join(
        f"- Version {p.version}: {clean(p.title)}, "
        f"{rupees(p.amount_inr) if p.amount_inr is not None else 'no price'}, {p.status.value}"
        for p in lead.proposals) or "none"
    brief = lead.research[0] if lead.research else None
    research = clean(brief.summary) if brief else "No research."
    given = clean(reason) if reason else None
    trace["sent"] = {"company_name": lead.company_name, "outcome": outcome, "reason": given,
                     "notes": notes or None, "interactions": len(oldest_first)}

    user = DEAL_REVIEW_TASK.format(
        company_name=lead.company_name, outcome=outcome.upper(),
        reason=given or "not given. Work it out from the records and do not assume one",
        facts="\n".join(f"- {f}" for f in facts), notes=notes or "none", activity=activity or "none",
        proposals=proposals, research=untrusted(research),
    )
    system = build_system(ws.settings or {}, ws.name)
    draft, model_used = complete_validated(get_model_chain(heavy=False), system, user, DealReviewDraft, trace)
    check_lead_still_there(db, task)
    db.refresh(lead)
    if lead.stage.value != outcome:
        raise ValueError("The deal's outcome changed while the review was being written. Draft it again.")

    # Evidence has to come from what the founder recorded, not from web research.
    records = "\n".join([notes, activity, given or "", "\n".join(facts)])
    content = assemble(draft, outcome, given, facts, records).replace("[contact]", "the contact")
    approval_service.withdraw(db, review_service.ITEM, [r.id for r in lead.reviews], "Replaced by a newer review")
    review = DealReview(
        lead_id=lead.id, outcome=outcome, reason=reason,
        title=f"{outcome.title()}: {lead.company_name}"[:200], draft_md=content, content_md=content,
        questions=[q.strip() for q in draft.questions if q.strip()], model_used=model_used,
    )
    db.add(review)
    db.flush()
    approval_service.submit(db, review_service.ITEM, review.id, task.id)

    finish(task, model_used, {"review_id": review.id})
    audit(db, actor=AGENT, action="review.drafted", entity_type="lead", entity_id=lead.id,
          details={"agent_task_id": task.id, "model": model_used, "review_id": review.id})
