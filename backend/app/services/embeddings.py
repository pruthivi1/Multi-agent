"""Turn text into vectors with the local server, so knowledge can be searched by meaning.

Only the local server is used: the company's notes are not sent to a cloud service for this.
Every failure returns None and the caller falls back to matching words.
"""

import logging
import math

import httpx

from app.core.config import get_settings

log = logging.getLogger(__name__)

# The first request may have to load the model; a server that is off fails at once.
TIMEOUT = httpx.Timeout(60.0, connect=2.0)
BATCH = 32
MAX_CHARS = 4000  # the embedding model reads about 2,000 tokens


def embed(texts: list[str], purpose: str = "document") -> list[list[float]] | None:
    """One vector per text. `purpose` is "document" for stored notes or "query" for a search."""
    s = get_settings()
    model = s.local_ai_embed_model
    if not model or not s.local_ai_url or not texts:
        return None
    # Nomic's models are trained with these prefixes and match noticeably worse without them.
    prefix = f"search_{purpose}: " if "nomic" in model.lower() else ""
    headers = {"Authorization": f"Bearer {s.local_ai_api_key}"} if s.local_ai_api_key else {}
    vectors: list[list[float]] = []
    try:
        for start in range(0, len(texts), BATCH):
            batch = [prefix + t[:MAX_CHARS] for t in texts[start : start + BATCH]]
            r = httpx.post(f"{s.local_ai_url.rstrip('/')}/embeddings", json={"model": model, "input": batch},
                           headers=headers, timeout=TIMEOUT)
            r.raise_for_status()
            rows = sorted(r.json()["data"], key=lambda row: row.get("index", 0))
            if len(rows) != len(batch):
                raise ValueError("wrong number of vectors")
            vectors += [row["embedding"] for row in rows]
    except (httpx.HTTPError, ValueError, KeyError, TypeError) as e:
        log.info("No embeddings, matching words instead: %s", e)
        return None
    return vectors


def similarity(a: list[float], b: list[float]) -> float:
    """Cosine similarity; 0 for vectors that can't be compared."""
    if len(a) != len(b):
        return 0.0
    length = math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b))
    return sum(x * y for x, y in zip(a, b)) / length if length else 0.0
