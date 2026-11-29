"""Free web research: the lead's own website (always) + Tavily search (if a key is set)."""

import logging
import re

import httpx
from bs4 import BeautifulSoup

from app.core.config import get_settings

log = logging.getLogger(__name__)

MAX_SITE_CHARS = 4000
USER_AGENT = "Mozilla/5.0 (FounderOS research bot; personal use)"


def read_website(url: str) -> dict | None:
    """Return {"url", "title", "text"} for a public web page, or None if it can't be read."""
    if not url:
        return None
    if not re.match(r"^https?://", url):
        url = "https://" + url
    try:
        r = httpx.get(url, timeout=15, follow_redirects=True, headers={"User-Agent": USER_AGENT})
        r.raise_for_status()
    except httpx.HTTPError as e:
        log.info("Could not read %s: %s", url, e)
        return None
    soup = BeautifulSoup(r.text, "html.parser")
    for tag in soup(["script", "style", "noscript", "svg", "nav", "footer"]):
        tag.decompose()
    title = soup.title.get_text(strip=True) if soup.title else ""
    text = re.sub(r"\s+", " ", soup.get_text(" ", strip=True))
    return {"url": str(r.url), "title": title, "text": text[:MAX_SITE_CHARS]}


def search_web(query: str, max_results: int = 5) -> list[dict]:
    """Tavily basic search (1 credit). Returns [] when no key is set or the call fails."""
    key = get_settings().tavily_api_key
    if not key:
        return []
    try:
        r = httpx.post(
            "https://api.tavily.com/search",
            json={"query": query, "max_results": max_results, "search_depth": "basic"},
            headers={"Authorization": f"Bearer {key}"},
            timeout=20,
        )
        r.raise_for_status()
    except httpx.HTTPError as e:
        log.warning("Tavily search failed: %s", e)
        return []
    return [
        {"title": x.get("title", ""), "url": x.get("url", ""), "content": (x.get("content") or "")[:800]}
        for x in r.json().get("results", [])
    ]
