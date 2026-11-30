"""The company brain: read, search and edit what the agents can look up."""

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import Knowledge, Lead
from app.schemas.proposal import KnowledgeIn, KnowledgeKind, KnowledgeMatch, KnowledgeOut, KnowledgeUpdate
from app.services import knowledge_service, lead_service
from app.services.workspace_service import DEFAULT_WORKSPACE_ID

router = APIRouter(prefix="/knowledge", tags=["company brain"])


def _out(db: Session, rows: list[Knowledge]) -> list[KnowledgeOut]:
    names = dict(db.execute(select(Lead.id, Lead.company_name).where(Lead.workspace_id == DEFAULT_WORKSPACE_ID)).all())
    return [KnowledgeOut(id=r.id, kind=r.kind, title=r.title, content=r.content, lead_id=r.lead_id,
                         company_name=names.get(r.lead_id), created_at=r.created_at) for r in rows]


def _or_404(item_id: int, db: Session) -> Knowledge:
    row = knowledge_service.get(db, item_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Knowledge entry not found")
    return row


@router.get("", response_model=list[KnowledgeOut])
def list_entries(kind: KnowledgeKind | None = None, db: Session = Depends(get_db)):
    return _out(db, knowledge_service.listing(db, kind))


@router.get("/search", response_model=list[KnowledgeMatch])
def search_entries(q: str = Query(min_length=2, max_length=500), kind: KnowledgeKind | None = None,
                   db: Session = Depends(get_db)):
    """Closest first, by meaning when the local embedding model answers, otherwise by shared words."""
    kinds = (kind,) if kind else knowledge_service.KINDS
    found = knowledge_service.search(db, q, kinds, limit=10)
    entries = _out(db, [row for row, _, _ in found])
    return [KnowledgeMatch(**entry.model_dump(), score=round(score, 3), matched_by=method)
            for entry, (_, score, method) in zip(entries, found)]


@router.post("", response_model=KnowledgeOut, status_code=status.HTTP_201_CREATED)
def add_entry(data: KnowledgeIn, db: Session = Depends(get_db)):
    if data.lead_id is not None and lead_service.get_lead(db, data.lead_id) is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    row = knowledge_service.add(db, **data.model_dump())
    db.commit()
    db.refresh(row)
    return _out(db, [row])[0]


@router.patch("/{item_id}", response_model=KnowledgeOut)
def edit_entry(item_id: int, data: KnowledgeUpdate, db: Session = Depends(get_db)):
    row = knowledge_service.change(db, _or_404(item_id, db), data.model_dump(exclude_unset=True))
    return _out(db, [row])[0]


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_entry(item_id: int, db: Session = Depends(get_db)):
    knowledge_service.remove(db, _or_404(item_id, db))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
