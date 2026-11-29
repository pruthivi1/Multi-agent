"""CRO agent: lead research + fit scoring.

Runs as a background task: the API returns an agent task id at once, the UI polls
GET /api/v1/sales/agent-tasks/{id} until it finishes (a local 4B model can take a minute).
"""

import logging
from datetime import datetime, timedelta, timezone

from pydantic import ValidationError
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.agent.prompts import RESEARCH_TASK, build_system
from app.core import database
from app.models import AgentTask, AgentTaskStatus, Lead, LeadResearch, LeadStage
from app.schemas.agent import ResearchBrief
from app.services import web_research
from app.services.model_provider import AllProvidersFailed, ModelChain, get_model_chain
from app.services.workspace_service import DEFAULT_WORKSPACE_ID, audit, get_workspace

log = logging.getLogger(__name__)

AGENT = "cro_agent"


class DailyLimitReached(Exception):
    pass


def runs_today(db: Session) -> int:
    since = datetime.now(timezone.utc) - timedelta(days=1)
    return db.scalar(
        select(func.count()).select_from(AgentTask).where(
            AgentTask.workspace_id == DEFAULT_WORKSPACE_ID, AgentTask.created_at >= since
        )
    ) or 0


def queue_research(db: Session, lead: Lead, daily_limit: int) -> AgentTask:
    if runs_today(db) >= daily_limit:
        raise DailyLimitReached(f"Daily agent run limit ({daily_limit}) reached. Raise DAILY_AGENT_RUN_LIMIT in .env if needed.")
    task = AgentTask(workspace_id=DEFAULT_WORKSPACE_ID, agent=AGENT, task_type="lead_research",
                     lead_id=lead.id, input={"lead_id": lead.id})
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


def gather_sources(lead: Lead) -> tuple[str, list[dict]]:
    """Collect external text for the prompt, plus the list of sources used."""
    blocks, sources = [], []
    site = web_research.read_website(lead.website) if lead.website else None
    if site:
        blocks.append(f"[Website: {site['url']}]\n{site['title']}\n{site['text']}")
        sources.append({"title": site["title"] or "Company website", "url": site["url"]})
    for query in (f"{lead.company_name} company news", f"{lead.company_name} hiring OR funding OR launch"):
        for hit in web_research.search_web(query, max_results=4):
            if hit["url"] and all(s["url"] != hit["url"] for s in sources):
                blocks.append(f"[Search result: {hit['url']}]\n{hit['title']}\n{hit['content']}")
                sources.append({"title": hit["title"], "url": hit["url"]})
    external = "\n\n".join(blocks) if blocks else "No external data found. Base the brief on the founder's notes only and say what is unknown."
    return external, sources


def _clean_brief(brief: ResearchBrief, sources: list[dict]) -> ResearchBrief:
    """Drop source URLs the model made up: only URLs we actually fetched count as sources."""
    known = {s["url"] for s in sources}
    for p in brief.pain_points:
        if p.source_url and p.source_url not in known:
            p.source_url = None
    for n in brief.news:
        if n.url and n.url not in known:
            n.url = None
    return brief


def run_research(db: Session, task: AgentTask, chain: ModelChain) -> None:
    lead = db.get(Lead, task.lead_id) if task.lead_id else None
    if lead is None:
        raise ValueError("Lead no longer exists")
    ws = get_workspace(db)

    external, sources = gather_sources(lead)
    system = build_system(ws.settings or {}, ws.name)
    user = RESEARCH_TASK.format(
        company_name=lead.company_name, website=lead.website or "unknown", industry=lead.industry or "unknown",
        contact_name=lead.contact_name or "unknown", notes=lead.notes or "none",
        external=external, our_company=ws.name,
    )

    brief, model_used, last_error = None, None, None
    for attempt in range(2):  # one retry if the model returns malformed JSON
        prompt = user if attempt == 0 else user + f"\n\nYour previous reply was invalid ({last_error}). Return only valid JSON in the exact format."
        result = chain.complete_json(system, prompt)
        try:
            brief, model_used = ResearchBrief.model_validate(result.data), result.model
            break
        except ValidationError as e:
            last_error = str(e.errors()[0]["msg"]) if e.errors() else "validation error"
    if brief is None:
        raise ValueError(f"Model output failed validation twice: {last_error}")

    brief = _clean_brief(brief, sources)
    db.add(LeadResearch(
        lead_id=lead.id, summary=brief.summary,
        pain_points=[p.model_dump() for p in brief.pain_points], tech_stack=brief.tech_stack,
        news=[n.model_dump() for n in brief.news], talking_points=brief.talking_points,
        fit_score=brief.fit_score, fit_reasons=brief.fit_reasons, sources=sources, model_used=model_used,
    ))
    lead.fit_score = brief.fit_score
    if lead.stage == LeadStage.new:
        lead.stage = LeadStage.researched

    task.status, task.model_used = AgentTaskStatus.succeeded, model_used
    task.output = {"fit_score": brief.fit_score, "summary": brief.summary, "sources": len(sources)}
    task.finished_at = datetime.now(timezone.utc)
    audit(db, actor=AGENT, action="lead.researched", entity_type="lead", entity_id=lead.id,
          details={"agent_task_id": task.id, "model": model_used, "fit_score": brief.fit_score})
    db.commit()


def execute_research_task(task_id: int) -> None:
    """Background entry point: own DB session, never raises."""
    db = database.SessionLocal()
    try:
        task = db.get(AgentTask, task_id)
        if task is None:
            return
        task.status = AgentTaskStatus.running
        db.commit()
        try:
            run_research(db, task, get_model_chain(heavy=True))
        except (AllProvidersFailed, ValueError) as e:
            db.rollback()
            task = db.get(AgentTask, task_id)
            task.status, task.error = AgentTaskStatus.failed, str(e)
            task.finished_at = datetime.now(timezone.utc)
            db.commit()
        except Exception as e:  # noqa: BLE001 - record any unexpected failure instead of losing it
            log.exception("Research task %s crashed", task_id)
            db.rollback()
            task = db.get(AgentTask, task_id)
            task.status, task.error = AgentTaskStatus.failed, f"Unexpected error: {e}"
            task.finished_at = datetime.now(timezone.utc)
            db.commit()
    finally:
        db.close()
