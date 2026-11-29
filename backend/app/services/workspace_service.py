from sqlalchemy.orm import Session

from app.models import AuditLog, Workspace
from app.models.workspace import DEFAULT_SETTINGS

DEFAULT_WORKSPACE_ID = 1  # Personal mode: one founder, one workspace.


def get_workspace(db: Session) -> Workspace:
    ws = db.get(Workspace, DEFAULT_WORKSPACE_ID)
    if ws is None:
        ws = Workspace(id=DEFAULT_WORKSPACE_ID, name="My Company", settings=dict(DEFAULT_SETTINGS))
        db.add(ws)
        db.commit()
        db.refresh(ws)
    return ws


def audit(
    db: Session,
    *,
    actor: str,
    action: str,
    entity_type: str,
    entity_id: int | None = None,
    details: dict | None = None,
) -> None:
    db.add(
        AuditLog(
            workspace_id=DEFAULT_WORKSPACE_ID,
            actor=actor,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            details=details,
        )
    )
