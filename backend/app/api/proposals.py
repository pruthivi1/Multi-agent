"""Proposals, follow-up emails, deal reviews, the approval queue and saved past proposals."""

import re

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import Approval, ApprovalStatus, EmailDraft, Knowledge, Proposal, ProposalStatus
from app.schemas.proposal import (
    ApprovalOut,
    Decision,
    EmailOut,
    EmailUpdate,
    ProposalOut,
    ProposalUpdate,
    ReviewOut,
    ReviewUpdate,
    TemplateIn,
    TemplateOut,
)
from app.services import approval_service, email_service, knowledge_service, proposal_service, review_service
from app.services.pdf import render_proposal
from app.services.workspace_service import DEFAULT_WORKSPACE_ID, get_workspace

proposals = APIRouter(prefix="/sales/proposals", tags=["proposals"])
emails = APIRouter(prefix="/sales/emails", tags=["follow-up emails"])
reviews = APIRouter(prefix="/sales/reviews", tags=["deal reviews"])
approvals = APIRouter(prefix="/approvals", tags=["approvals"])
templates = APIRouter(prefix="/knowledge/proposals", tags=["past proposals"])


def _proposal_or_404(proposal_id: int, db: Session) -> Proposal:
    proposal = proposal_service.get(db, proposal_id)
    if proposal is None:
        raise HTTPException(status_code=404, detail="Proposal not found")
    return proposal


def _apply(action):
    try:
        return action()
    except approval_service.Conflict as e:
        raise HTTPException(status_code=409, detail=str(e)) from e


@proposals.get("/{proposal_id}", response_model=ProposalOut)
def get_proposal(proposal_id: int, db: Session = Depends(get_db)):
    return proposal_service.to_out(db, _proposal_or_404(proposal_id, db))


@proposals.patch("/{proposal_id}", response_model=ProposalOut)
def edit_proposal(proposal_id: int, data: ProposalUpdate, db: Session = Depends(get_db)):
    """Editing an approved proposal puts it back in the approval queue."""
    proposal = _proposal_or_404(proposal_id, db)
    return proposal_service.to_out(db, _apply(lambda: proposal_service.update(db, proposal, data)))


@proposals.delete("/{proposal_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_proposal(proposal_id: int, db: Session = Depends(get_db)):
    """Only for a past proposal you recorded yourself, in case of a mistake."""
    proposal = _proposal_or_404(proposal_id, db)
    _apply(lambda: proposal_service.remove_recorded(db, proposal))
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@proposals.post("/{proposal_id}/pdf")
def proposal_pdf(proposal_id: int, db: Session = Depends(get_db)):
    """Built from the current text each time. Unapproved proposals are stamped DRAFT."""
    proposal = _proposal_or_404(proposal_id, db)
    lead = proposal.lead
    content = render_proposal(
        seller=get_workspace(db).name, client=lead.company_name.removeprefix("Sample: "),
        contact=lead.contact_name, title=proposal.title, version=proposal.version,
        content_md=proposal.content_md, amount_inr=proposal.amount_inr,
        draft=proposal.status == ProposalStatus.draft,
    )
    company = re.sub(r"[^A-Za-z0-9]+", "-", lead.company_name).strip("-") or "client"
    name = f"Proposal-{company}-v{proposal.version}{'-DRAFT' if proposal.status == ProposalStatus.draft else ''}.pdf"
    return Response(content, media_type="application/pdf",
                    headers={"Content-Disposition": f'attachment; filename="{name}"'})


@proposals.post("/{proposal_id}/sent", response_model=ProposalOut)
def mark_sent(proposal_id: int, db: Session = Depends(get_db)):
    """Record that you sent it yourself. FounderOS sends nothing."""
    proposal = _proposal_or_404(proposal_id, db)
    return proposal_service.to_out(db, _apply(lambda: proposal_service.mark_sent(db, proposal)))


@proposals.post("/{proposal_id}/template", response_model=TemplateOut, status_code=status.HTTP_201_CREATED)
def save_template(proposal_id: int, db: Session = Depends(get_db)):
    proposal = _proposal_or_404(proposal_id, db)
    return _apply(lambda: proposal_service.save_as_template(db, proposal))


# ---------- Follow-up emails ----------


def _email_or_404(email_id: int, db: Session) -> EmailDraft:
    email = email_service.get(db, email_id)
    if email is None:
        raise HTTPException(status_code=404, detail="Email draft not found")
    return email


@emails.get("/{email_id}", response_model=EmailOut)
def get_email(email_id: int, db: Session = Depends(get_db)):
    return email_service.to_out(db, _email_or_404(email_id, db))


@emails.patch("/{email_id}", response_model=EmailOut)
def edit_email(email_id: int, data: EmailUpdate, db: Session = Depends(get_db)):
    """Editing an approved email puts it back in the approval queue."""
    email = _email_or_404(email_id, db)
    return email_service.to_out(db, _apply(lambda: email_service.update(db, email, data)))


@emails.post("/{email_id}/sent", response_model=EmailOut)
def email_sent(email_id: int, db: Session = Depends(get_db)):
    """Record that you sent it yourself. This restarts the lead's follow-up clock."""
    email = _email_or_404(email_id, db)
    return email_service.to_out(db, _apply(lambda: email_service.mark_sent(db, email)))


# ---------- Deal reviews ----------


def _review_or_404(review_id: int, db: Session):
    review = review_service.get(db, review_id)
    if review is None:
        raise HTTPException(status_code=404, detail="Review not found")
    return review


@reviews.get("/{review_id}", response_model=ReviewOut)
def get_review(review_id: int, db: Session = Depends(get_db)):
    return review_service.to_out(db, _review_or_404(review_id, db))


@reviews.patch("/{review_id}", response_model=ReviewOut)
def edit_review(review_id: int, data: ReviewUpdate, db: Session = Depends(get_db)):
    """Editing an approved review takes it out of the company brain until it is approved again."""
    review = _review_or_404(review_id, db)
    return review_service.to_out(db, _apply(lambda: review_service.update(db, review, data)))


# ---------- Approvals ----------


@approvals.get("", response_model=list[ApprovalOut])
def list_approvals(status_filter: ApprovalStatus | None = Query(default=None, alias="status"),
                   db: Session = Depends(get_db)):
    q = select(Approval).where(Approval.workspace_id == DEFAULT_WORKSPACE_ID)
    if status_filter:
        q = q.where(Approval.status == status_filter)
    found = (approval_service.to_out(db, a) for a in db.scalars(q.order_by(Approval.id.desc()).limit(100)))
    return [a for a in found if a]


def _decide(approval_id: int, approve: bool, data: Decision, db: Session) -> ApprovalOut:
    approval = db.get(Approval, approval_id)
    if approval is None or approval.workspace_id != DEFAULT_WORKSPACE_ID:
        raise HTTPException(status_code=404, detail="Approval not found")
    _apply(lambda: approval_service.decide(db, approval, approve, data.revision, data.note))
    return approval_service.to_out(db, approval)


@approvals.post("/{approval_id}/approve", response_model=ApprovalOut)
def approve(approval_id: int, data: Decision, db: Session = Depends(get_db)):
    """Marks the draft ready. It is not sent: you send it and then press "Mark as sent"."""
    return _decide(approval_id, True, data, db)


@approvals.post("/{approval_id}/reject", response_model=ApprovalOut)
def reject(approval_id: int, data: Decision, db: Session = Depends(get_db)):
    return _decide(approval_id, False, data, db)


# ---------- Past proposals ----------


@templates.get("", response_model=list[TemplateOut])
def list_templates(db: Session = Depends(get_db)):
    return list(db.scalars(
        select(Knowledge)
        .where(Knowledge.workspace_id == DEFAULT_WORKSPACE_ID, Knowledge.kind == "proposal")
        .order_by(Knowledge.id.desc())
    ))


@templates.post("", response_model=TemplateOut, status_code=status.HTTP_201_CREATED)
def add_template(data: TemplateIn, db: Session = Depends(get_db)):
    """The two newest are shown to the agent, with prices, emails and phone numbers removed."""
    row = knowledge_service.add(db, kind="proposal", **data.model_dump())
    db.commit()
    db.refresh(row)
    return row


@templates.delete("/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_template(template_id: int, db: Session = Depends(get_db)):
    row = db.get(Knowledge, template_id)
    if row is None or row.workspace_id != DEFAULT_WORKSPACE_ID or row.kind != "proposal":
        raise HTTPException(status_code=404, detail="Past proposal not found")
    knowledge_service.remove(db, row)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
