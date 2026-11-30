"""Deal reviews: edited and approved by the founder, then saved to the company brain."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import DealReview, ReviewStatus
from app.schemas.proposal import ReviewOut, ReviewSummary, ReviewUpdate
from app.services import approval_service, knowledge_service
from app.services.proposal_checks import PLACEHOLDER
from app.services.workspace_service import DEFAULT_WORKSPACE_ID

ITEM = "review"


def get(db: Session, review_id: int) -> DealReview | None:
    row = db.get(DealReview, review_id)
    if row is None or row.lead.workspace_id != DEFAULT_WORKSPACE_ID:
        return None
    return row


def check(db: Session, review: DealReview) -> tuple[list[str], list[str]]:
    """(blockers, warnings). The note stays inside the company, so only gaps block it."""
    left = sorted(set(PLACEHOLDER.findall(f"{review.title}\n{review.content_md}")))
    blockers = [f"Replace the placeholder text: {', '.join(left)}."] if left else []
    warnings = []
    if "(your records:" in review.content_md:
        warnings.append("A quote shows the words are in your records, not that they prove the reason.")
    if "(the agent's guess)" in review.content_md:
        warnings.append("Agent guesses are marked. Delete any that are wrong: approved notes shape later drafts.")
    return blockers, warnings


def to_out(db: Session, review: DealReview) -> ReviewOut:
    blockers, warnings = check(db, review)
    waiting = approval_service.pending(db, ITEM, review.id)
    newer = db.scalar(select(DealReview.id).where(DealReview.lead_id == review.lead_id, DealReview.id > review.id)
                      .order_by(DealReview.id.desc()).limit(1))
    return ReviewOut(
        **ReviewSummary.model_validate(review).model_dump(),
        lead_id=review.lead_id, company_name=review.lead.company_name, reason=review.reason,
        draft_md=review.draft_md, content_md=review.content_md, questions=review.questions or [],
        revision=review.revision, model_used=review.model_used, blockers=blockers, warnings=warnings,
        pending_approval_id=waiting.id if waiting else None,
        last_decision_note=approval_service.rejection_note(db, ITEM, review), newer_id=newer,
    )


def update(db: Session, review: DealReview, data: ReviewUpdate) -> DealReview:
    approval_service.edit(db, ITEM, review, data.revision,
                          data.model_dump(exclude_unset=True, exclude={"revision"}))
    return review


def _remove_entry(db: Session, review: DealReview) -> None:
    entry = knowledge_service.get(db, review.knowledge_id) if review.knowledge_id else None
    if entry:
        knowledge_service.remove(db, entry)
    review.knowledge_id = None


def _save_to_brain(db: Session, review: DealReview) -> None:
    # One note per lead: a newer approved review replaces the earlier one.
    for other in db.scalars(select(DealReview).where(DealReview.lead_id == review.lead_id)):
        _remove_entry(db, other)
    db.flush()
    entry = knowledge_service.add(db, kind="win_loss", title=review.title, content=review.content_md,
                                  lead_id=review.lead_id)
    review.knowledge_id = entry.id


approval_service.ITEM_TYPES[ITEM] = approval_service.ItemType(
    model=DealReview,
    review=check,
    describe=lambda r: {"title": r.title, "version": None, "amount_inr": None,
                        "preview": approval_service.preview(r.content_md)},
    version_of=lambda r: None,
    on_approve=_save_to_brain,
    on_revoke=_remove_entry,
)

__all__ = ["ITEM", "ReviewStatus", "check", "get", "to_out", "update"]
