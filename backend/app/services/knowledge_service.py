"""The company brain: win/loss notes, objections and answers, case studies, offers, past proposals.

Searched by meaning when the local embedding model answers, otherwise by shared words.
"""

import re

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import DealReview, Knowledge, Lead
from app.services import embeddings
from app.services.privacy import redact
from app.services.proposal_checks import name_forms, strip_amounts
from app.services.workspace_service import DEFAULT_WORKSPACE_ID, audit

KINDS = ("win_loss", "objection", "case_study", "offer", "proposal")
# Past proposals are templates and reach the model separately, not as lessons.
LESSONS = ("win_loss", "objection", "case_study", "offer")
KIND_NAMES = {"win_loss": "Win/loss note", "objection": "Objection and answer", "case_study": "Case study",
              "offer": "Offer", "proposal": "Past proposal"}

# Measured with nomic-embed on a handful of notes: questions about an entry scored 0.58 or more (longer
# entries score lower than short ones), unrelated questions 0.56 or less. Check again as the brain grows.
CLOSE_ENOUGH = 0.57
_STOPWORDS = frozenset(
    "the and for with that this from they their them our your you are was were will have has had not but "
    "all any can about into than then when what which who how why would could should been being its his "
    "her she him out over more most some such only also very just want wants need needs".split())


def _words(text: str) -> set[str]:
    words = re.findall(r"[a-z0-9]{3,}", text.lower())
    return {w[:-1] if len(w) > 3 and w.endswith("s") else w for w in words if w not in _STOPWORDS}


def get(db: Session, item_id: int) -> Knowledge | None:
    row = db.get(Knowledge, item_id)
    return row if row and row.workspace_id == DEFAULT_WORKSPACE_ID else None


def listing(db: Session, kind: str | None = None) -> list[Knowledge]:
    q = select(Knowledge).where(Knowledge.workspace_id == DEFAULT_WORKSPACE_ID)
    if kind:
        q = q.where(Knowledge.kind == kind)
    return list(db.scalars(q.order_by(Knowledge.id.desc())))


def add(db: Session, *, kind: str, title: str, content: str, lead_id: int | None = None,
        actor: str = "founder") -> Knowledge:
    """Doesn't commit."""
    row = Knowledge(workspace_id=DEFAULT_WORKSPACE_ID, kind=kind, title=title.strip()[:200],
                    content=content.strip(), lead_id=lead_id)
    db.add(row)
    db.flush()
    audit(db, actor=actor, action="knowledge.added", entity_type="knowledge", entity_id=row.id,
          details={"kind": kind})
    return row


def change(db: Session, row: Knowledge, changes: dict) -> Knowledge:
    for field, value in changes.items():
        setattr(row, field, value.strip())
    row.embedding, row.embedding_model = None, None  # worked out again at the next search
    audit(db, actor="founder", action="knowledge.edited", entity_type="knowledge", entity_id=row.id)
    db.commit()
    db.refresh(row)
    return row


def remove(db: Session, row: Knowledge, actor: str = "founder") -> None:
    """Doesn't commit."""
    # SQLite reuses ids, so a review must not keep pointing at a removed entry.
    db.execute(update(DealReview).where(DealReview.knowledge_id == row.id).values(knowledge_id=None))
    audit(db, actor=actor, action="knowledge.deleted", entity_type="knowledge", entity_id=row.id)
    db.delete(row)


def _by_meaning(db: Session, query: str, rows: list[Knowledge]) -> list[tuple[Knowledge, float]] | None:
    asked = embeddings.embed([query], "query")
    if asked is None:
        return None
    model = get_settings().local_ai_embed_model
    missing = [r for r in rows if not r.embedding or r.embedding_model != model]
    if missing:
        vectors = embeddings.embed([f"{r.title}\n{r.content}" for r in missing])
        if vectors is None:
            return None
        for row, vector in zip(missing, vectors):
            row.embedding, row.embedding_model = vector, model
        db.commit()  # keep them even if the run that searched fails later
    scored = [(r, embeddings.similarity(asked[0], r.embedding)) for r in rows]
    return [pair for pair in scored if pair[1] >= CLOSE_ENOUGH]


def _by_words(query: str, rows: list[Knowledge]) -> list[tuple[Knowledge, float]]:
    wanted = _words(query)
    if not wanted:
        return []
    texts = {r.id: _words(f"{r.title} {r.content}") for r in rows}
    # A word found in few entries says more than one found in all of them.
    rarity = {w: 1 / max(1, sum(w in words for words in texts.values())) for w in wanted}
    needed = 1 if len(wanted) <= 3 else 2
    scored = []
    for row in rows:
        shared = wanted & texts[row.id]
        if len(shared) >= needed:
            scored.append((row, sum(rarity[w] for w in shared)))
    return scored


def search(db: Session, query: str, kinds: tuple[str, ...] = LESSONS,
           limit: int = 5) -> list[tuple[Knowledge, float, str]]:
    """The closest entries, best first, as (entry, score, "meaning" or "words")."""
    rows = [r for r in listing(db) if r.kind in kinds]
    if not rows or not query.strip():
        return []
    found, method = _by_meaning(db, query, rows), "meaning"
    if found is None:
        found, method = _by_words(query, rows), "words"
    found.sort(key=lambda pair: (-pair[1], -pair[0].id))
    return [(row, score, method) for row, score in found[:limit]]


def _people_and_companies(db: Session) -> tuple[list[str], list[str]]:
    leads = list(db.scalars(select(Lead).where(Lead.workspace_id == DEFAULT_WORKSPACE_ID)))
    names = [n for lead in leads for n in [lead.contact_name, *(c.name for c in lead.contacts)] if n]
    return names, sorted({lead.company_name for lead in leads}, key=len, reverse=True)


def without_contacts(db: Session, text: str) -> str:
    """For the founder's own chat: contact details go, company names stay."""
    names, companies = _people_and_companies(db)
    return redact(text, names, keep=" ".join(companies))


def anonymise(db: Session, text: str, keep_company: str = "", strip_prices: bool = False) -> str:
    """Remove contact details and other clients' names, for work on one particular lead."""
    names, companies = _people_and_companies(db)
    for company in companies:
        for form in name_forms(company):
            if form.lower() not in keep_company.lower():
                text = re.sub(rf"(?<!\w){re.escape(form)}(?!\w)", "another client", text, flags=re.IGNORECASE)
    text = redact(text, names, keep=keep_company)
    return strip_amounts(text)[0] if strip_prices else text


def memory_for(db: Session, query: str, company: str = "", strip_prices: bool = False,
               limit: int = 5) -> tuple[str, list[str]]:
    """The lessons to put in the system prompt, and their titles for the run log."""
    found = search(db, query, limit=limit)
    lines = []
    for row, _, _ in found:
        text = anonymise(db, f"{row.title}: {row.content}", company, strip_prices)
        lines.append(f"- [{KIND_NAMES.get(row.kind, row.kind)}] {' '.join(text.split())[:600]}")
    return "\n".join(lines), [row.title for row, _, _ in found]
