"""Keep web search results for 7 days, so repeat research doesn't spend search credits again."""

from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import SearchCache
from app.schemas.common import to_utc
from app.services import web_research

KEEP_FOR = timedelta(days=7)


def search(db: Session, query: str, max_results: int = 4) -> tuple[list[dict], str]:
    """Return (results, how they were obtained). Commits, so a later failure can't waste the credit."""
    row = db.scalar(select(SearchCache).where(SearchCache.query == query))
    now = datetime.now(timezone.utc)
    if row and now - to_utc(row.fetched_at) < KEEP_FOR:
        return row.results, f"{len(row.results)} results saved on {to_utc(row.fetched_at):%d %b}"
    if not get_settings().tavily_api_key:
        return [], "skipped: no Tavily key"
    results = web_research.search_web(query, max_results=max_results)
    if results is None:
        return [], "failed"
    if results:  # an empty answer is worth asking again later
        if row is None:
            row = SearchCache(query=query)
            db.add(row)
        row.results, row.fetched_at = results, now
        try:
            db.commit()
        except IntegrityError:  # another run saved the same search a moment ago
            db.rollback()
    return results, f"{len(results)} results"
