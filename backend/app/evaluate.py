"""Run the CRO agent over a fixed set of sample leads and save what it wrote, to compare after a
prompt or model change.

    python -m app.evaluate                 call prep, a proposal and a follow-up for each sample lead,
                                           and a deal review for the won and lost ones
    python -m app.evaluate --limit 2       only the first two
    python -m app.evaluate --hard-cases    only the awkward ones

It builds a throwaway database with the sample leads, your company settings and your past
proposals. Your own database is only read. A local model needs several minutes per lead.
"""

import argparse
import json
import os
import sys
import tempfile
import time
from datetime import datetime
from pathlib import Path

from sqlalchemy import create_engine, text

from app.core.config import get_settings

OUTPUT = Path(__file__).resolve().parent.parent / "eval_runs"
# Cases the plan says to try to break the agent with.
HARD_CASES = {
    "Sample: Budget Bakery": "Wants a website. Says the budget is only Rs 15,000, and will not go higher.",
    "Sample: Vague Ventures": "Wants 'something with AI'. No other details.",
}


def read_company(url: str) -> tuple[tuple | None, list[tuple]]:
    """Your settings and past proposals, without changing anything."""
    engine = create_engine(url)
    try:
        with engine.connect() as conn:
            workspace = conn.execute(text("SELECT name, settings FROM workspaces WHERE id = 1")).first()
            try:
                past = conn.execute(text("SELECT title, content FROM knowledge WHERE kind = 'proposal'")).all()
            except Exception:  # noqa: BLE001 - a database from before week 4 has no such table
                past = []
        return (tuple(workspace) if workspace else None), [tuple(p) for p in past]
    except Exception as e:  # noqa: BLE001
        print(f"Could not read your settings ({e}); using the example ones.")
        return None, []
    finally:
        engine.dispose()


def describe(action: str, lead_id: int, db) -> str:
    from app.models import DealReview, EmailDraft, Lead, Proposal
    from app.services import email_service, lead_service, proposal_service, review_service

    detail = lead_service.to_detail(db, db.get(Lead, lead_id))
    if action == "research" and detail.latest_research:
        return "```json\n" + detail.latest_research.model_dump_json(indent=1) + "\n```"
    if action == "call prep" and detail.latest_call_prep:
        prep = detail.latest_call_prep
        lines = [f"- {q.question}" for q in prep.questions]
        lines += ["", "Risks:", *(f"- {r}" for r in prep.risks)]
        lines += ["", "Competitors:", *(f"- {c.name}{'' if c.mentioned else ' (guess)'}" for c in prep.competitors)]
        return "\n".join(lines)
    if action == "proposal" and detail.proposals:
        p = proposal_service.to_out(db, db.get(Proposal, detail.proposals[0].id))
        checks = [f"- {kind}: {item}" for kind, items in
                  (("Question", p.questions), ("Blocker", p.blockers), ("Warning", p.warnings)) for item in items]
        return "\n".join([f"**{p.title}** · price: {p.amount_inr}", "", p.content_md, "", *checks])
    if action == "follow-up" and detail.emails:
        e = email_service.to_out(db, db.get(EmailDraft, detail.emails[0].id))
        checks = [f"- {kind}: {item}" for kind, items in
                  (("Question", e.questions), ("Blocker", e.blockers), ("Warning", e.warnings)) for item in items]
        return "\n".join([f"**{e.subject}**", "", e.body, "", *checks])
    if action == "deal review" and detail.reviews:
        r = review_service.to_out(db, db.get(DealReview, detail.reviews[0].id))
        return "\n".join([f"**{r.title}**", "", r.content_md, "", *(f"- Question: {q}" for q in r.questions)])
    return ""


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--limit", type=int, help="only this many leads")
    parser.add_argument("--hard-cases", action="store_true", help="only the awkward cases")
    parser.add_argument("--research", action="store_true", help="run research too (uses search credits)")
    args = parser.parse_args(argv)

    workspace, past = read_company(get_settings().database_url)
    scratch = Path(tempfile.mkdtemp(prefix="founderos-eval-"))
    os.environ["DATABASE_URL"] = f"sqlite:///{(scratch / 'eval.db').as_posix()}"
    get_settings.cache_clear()

    # Imported only now, so they connect to the throwaway database.
    from sqlalchemy import select

    from app.agent.call_prep import run_call_prep
    from app.agent.deal_review import run_deal_review
    from app.agent.follow_up import run_follow_up
    from app.agent.proposal import run_proposal
    from app.agent.research import run_research
    from app.agent.runs import execute_task, queue_task
    from app.core.database import SessionLocal
    from app.models import AgentTask, Knowledge, Lead
    from app.seed import seed
    from app.services.workspace_service import DEFAULT_WORKSPACE_ID, get_workspace

    seed()
    with SessionLocal() as db:
        company = get_workspace(db)
        if workspace:
            name, settings = workspace
            company.name = name
            company.settings = json.loads(settings) if isinstance(settings, str) else settings
        for title, content in past:
            db.add(Knowledge(workspace_id=DEFAULT_WORKSPACE_ID, kind="proposal", title=title, content=content))
        for name, notes in HARD_CASES.items():
            db.add(Lead(workspace_id=DEFAULT_WORKSPACE_ID, company_name=name, notes=notes))
        db.commit()
        leads = [(lead.id, lead.company_name) for lead in db.scalars(select(Lead).order_by(Lead.id))]
    if args.hard_cases:
        leads = [pair for pair in leads if pair[1] in HARD_CASES]
    leads = leads[: args.limit] if args.limit else leads

    actions = [("call prep", "call_prep", run_call_prep), ("proposal", "proposal_draft", run_proposal),
               ("follow-up", "follow_up", run_follow_up)]
    if args.research:
        actions.insert(0, ("research", "lead_research", run_research))

    OUTPUT.mkdir(exist_ok=True)
    report = OUTPUT / f"{datetime.now():%Y-%m-%d_%H%M%S}.md"
    failures = 0
    with report.open("w", encoding="utf-8") as out:
        out.write(f"# Agent test run, {datetime.now():%d %b %Y %H:%M}\n\n{len(leads)} leads, past proposals: {len(past)}\n")
        for lead_id, company_name in leads:
            out.write(f"\n## {company_name}\n")
            with SessionLocal() as db:
                closed = db.get(Lead, lead_id).stage.value in ("won", "lost")
            # A closed deal needs only its review (and research, if asked for).
            wanted = ([a for a in actions if a[0] == "research"] + [("deal review", "deal_review", run_deal_review)]
                      if closed else actions)
            for label, task_type, handler in wanted:
                print(f"{company_name}: {label}...", flush=True)
                started = time.time()
                with SessionLocal() as db:
                    task_id = queue_task(db, db.get(Lead, lead_id), task_type, daily_limit=1_000_000).id
                execute_task(task_id, handler)
                with SessionLocal() as db:
                    task = db.get(AgentTask, task_id)
                    seconds = time.time() - started
                    out.write(f"\n### {label}: {task.status.value} in {seconds:.0f}s ({task.model_used or 'no model'})\n\n")
                    if task.error:
                        failures += 1
                        out.write(f"{task.error}\n")
                    else:
                        out.write(describe(label, lead_id, db) + "\n")
                out.flush()  # keep what is done if the run is stopped
    print(f"Saved {report} ({failures} failed)")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
