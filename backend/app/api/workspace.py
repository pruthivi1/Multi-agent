from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.agent import WorkspaceSettings
from app.services.workspace_service import audit, get_workspace

router = APIRouter(prefix="/workspace", tags=["workspace"])


@router.get("/settings")
def read_settings(db: Session = Depends(get_db)):
    ws = get_workspace(db)
    return {"name": ws.name, "currency": ws.currency, **(ws.settings or {})}


@router.put("/settings")
def update_settings(data: WorkspaceSettings, db: Session = Depends(get_db)):
    """Your services, price range, ideal client and tone. The CRO agent reads these on every run."""
    ws = get_workspace(db)
    changes = data.model_dump(exclude_unset=True)
    if "name" in changes:
        ws.name = changes.pop("name")
    ws.settings = {**(ws.settings or {}), **changes}
    audit(db, actor="founder", action="workspace.settings_updated", entity_type="workspace", entity_id=ws.id,
          details={"fields": sorted(data.model_dump(exclude_unset=True))})
    db.commit()
    return {"name": ws.name, "currency": ws.currency, **ws.settings}
