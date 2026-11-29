from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.services.model_provider import LocalOpenAIProvider, ModelChain, OllamaProvider

router = APIRouter(tags=["health"])


@router.get("/health")
def health(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:  # noqa: BLE001
        db_ok = False
    s = get_settings()
    return {
        "status": "ok" if db_ok else "degraded",
        "database": db_ok,
        "local_ai_server": LocalOpenAIProvider(s).ping() if LocalOpenAIProvider(s).configured() else None,
        "ollama": OllamaProvider(s).ping() if OllamaProvider(s).configured() else None,
        "ai_order_light": ModelChain(s).available(),
        "ai_order_heavy": ModelChain(s, heavy=True).available(),
        "web_search": bool(s.tavily_api_key),
    }
