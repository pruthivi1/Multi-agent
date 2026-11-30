"""CRO agent: lead research + fit scoring."""

import re

from sqlalchemy.orm import Session

from app.agent.context import lead_context, memory
from app.agent.prompts import RESEARCH_TASK, build_system, untrusted
from app.agent.runs import AGENT, check_lead_still_there, complete_validated, finish
from app.models import AgentTask, Lead, LeadResearch
from app.schemas.agent import ResearchBrief
from app.services import search_cache, web_research
from app.services.model_provider import get_model_chain
from app.services.privacy import redact
from app.services.workspace_service import audit, get_workspace


def gather_sources(db: Session, lead: Lead, trace: dict) -> list[dict]:
    """Read the lead's site and search the web. Each source is {"kind", "url", "title", "text"}."""
    tools = trace.setdefault("tools", [])
    sources: list[dict] = []

    def add(kind: str, url: str, title: str, content: str) -> None:
        if url and all(s["url"].rstrip("/") != url.rstrip("/") for s in sources):
            sources.append({"kind": kind, "url": url, "title": title, "text": redact(content)})

    if lead.website:
        pages = web_research.read_site(lead.website)
        for page in pages:
            tools.append({"tool": "readWebsite", "input": page["url"], "result": "read"})
            add("Website", page["url"], page["title"] or "Company website", page["text"])
        if not pages:
            tools.append({"tool": "readWebsite", "input": lead.website, "result": "could not be read"})
    for query in (f"{lead.company_name} company news", f"{lead.company_name} hiring OR funding OR launch"):
        hits, outcome = search_cache.search(db, query)
        tools.append({"tool": "searchWeb", "input": query, "result": outcome})
        for hit in hits:
            add("Search result", hit["url"], hit["title"], hit["content"])
    return sources


def _flat(text: str) -> str:
    return " ".join(text.split()).casefold()


def verify_brief(brief: ResearchBrief, sources: list[dict]) -> ResearchBrief:
    """Check the model's claims in code: only pages actually fetched count as sources."""
    by_url = {s["url"].rstrip("/"): s for s in sources}

    def known(url: str | None) -> str | None:
        source = by_url.get((url or "").strip().rstrip("/"))
        return source["url"] if source else None

    for p in brief.pain_points:
        p.source_url = known(p.source_url)
    for n in brief.news:
        n.url = known(n.url)
    for t in brief.tech_stack:
        t.source_url = known(t.source_url)
    brief.summary_sources = list(dict.fromkeys(u for u in map(known, brief.summary_sources) if u))
    if brief.company_size:
        brief.company_size.source_url = known(brief.company_size.source_url)

    # An invented person is the worst mistake to carry into a call, so a name has to appear on a
    # page we read. The source becomes that page, whatever the model claimed.
    people, seen = [], set()
    for person in brief.decision_makers:
        name = _flat(person.name)
        if not name or name in seen:
            continue
        whole = re.compile(rf"(?<!\w){re.escape(name)}(?!\w)")  # "Ann" is not in "announcement"
        pages = [s for s in sources if whole.search(_flat(f"{s['title']} {s['text']}"))]
        if not pages:
            continue
        cited = known(person.source_url)
        person.source_url = cited if any(s["url"] == cited for s in pages) else pages[0]["url"]
        people.append(person)
        seen.add(name)
    brief.decision_makers = people
    return brief


def run_research(db: Session, task: AgentTask, trace: dict) -> None:
    lead = db.get(Lead, task.lead_id) if task.lead_id else None
    if lead is None:
        raise ValueError("Lead no longer exists")
    ws = get_workspace(db)
    names = [lead.contact_name, *(c.name for c in lead.contacts)]
    notes = redact(lead.notes, names, keep=lead.company_name)
    trace["sent"] = {"company_name": lead.company_name, "website": lead.website, "industry": lead.industry,
                     "notes": notes or None}

    sources = gather_sources(db, lead, trace)
    external = "\n\n".join(f"[{s['kind']}: {s['url']}]\n{s['title']}\n{s['text']}" for s in sources)
    user = RESEARCH_TASK.format(
        company_name=lead.company_name, website=lead.website or "unknown", industry=lead.industry or "unknown",
        notes=notes or "none", our_company=ws.name,
        external=untrusted(external or "No external data found. Base the brief on the founder's notes only and say what is unknown."),
    )

    system = build_system(ws.settings or {}, ws.name, memory(db, lead, lead_context(lead), trace))
    brief, model_used = complete_validated(get_model_chain(heavy=True), system, user, ResearchBrief, trace)
    brief = verify_brief(brief, sources)
    check_lead_still_there(db, task)

    listed = [{"title": s["title"], "url": s["url"]} for s in sources]
    db.add(LeadResearch(lead_id=lead.id, sources=listed, model_used=model_used, **brief.model_dump()))
    lead.fit_score = brief.fit_score  # the stage stays put: qualifying a lead is the founder's call

    finish(task, model_used, {"fit_score": brief.fit_score, "summary": brief.summary, "sources": len(listed)})
    audit(db, actor=AGENT, action="lead.researched", entity_type="lead", entity_id=lead.id,
          details={"agent_task_id": task.id, "model": model_used, "fit_score": brief.fit_score})
