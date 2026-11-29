"""Free web research: the lead's own website (always) + Tavily search (if a key is set)."""

import logging
import re
from urllib.parse import urldefrag, urljoin, urlsplit

import httpx
from bs4 import BeautifulSoup

from app.core.config import get_settings

log = logging.getLogger(__name__)

MAX_SITE_CHARS = 4000
MAX_SUBPAGE_CHARS = 2500
MAX_SUBPAGES = 2
USER_AGENT = "Mozilla/5.0 (FounderOS research bot; personal use)"
# Pages that tend to name the team and say how big the company is, best first. A part of the address
# has to be one of these exactly: "company" counts, a blog post about a "company-retreat" doesn't.
USEFUL_PAGES = (
    ("about", "about-us", "aboutus", "who-we-are", "our-story"),
    ("team", "our-team", "the-team"),
    ("leadership", "management", "founders"),
    ("people", "our-people"),
    ("company", "our-company"),
    ("careers",),
)


def _host(url: str) -> str:
    return (urlsplit(url).hostname or "").removeprefix("www.")


def _rank(path: str) -> int | None:
    parts = [p.rsplit(".", 1)[0].replace("_", "-") for p in path.lower().split("/") if p]
    if not parts or len(parts) > 3:  # deep addresses are articles, not the company's own pages
        return None
    return next((i for i, names in enumerate(USEFUL_PAGES) if parts[-1] in names), None)


def _useful_links(soup: BeautifulSoup, page_url: str) -> list[str]:
    ranked = {}
    for a in soup.find_all("a", href=True):
        try:
            url = urldefrag(urljoin(page_url, a["href"])).url
            parts = urlsplit(url)
            if parts.scheme not in ("http", "https") or _host(url) != _host(page_url):
                continue
        except ValueError:  # a malformed href on someone's page
            continue
        if url.rstrip("/") == page_url.rstrip("/"):
            continue
        rank = _rank(parts.path)
        if rank is not None:
            # Prefer the shortest address for each kind: /about over /about/press/2019.
            if rank not in ranked or len(url) < len(ranked[rank]):
                ranked[rank] = url
    return list(dict.fromkeys(ranked[r] for r in sorted(ranked)))


def read_website(url: str, max_chars: int = MAX_SITE_CHARS) -> dict | None:
    """Return {"url", "title", "text", "links"} for a public web page, or None if it can't be read."""
    if not url:
        return None
    url = url.strip()
    if not re.match(r"^https?://", url, flags=re.IGNORECASE):
        url = "https://" + url
    try:
        r = httpx.get(url, timeout=15, follow_redirects=True, headers={"User-Agent": USER_AGENT})
        r.raise_for_status()
    except (httpx.HTTPError, httpx.InvalidURL, ValueError) as e:  # ValueError: unreadable host name
        log.info("Could not read %s: %s", url, e)
        return None
    kind = r.headers.get("content-type", "text/html").lower()
    if not any(t in kind for t in ("html", "text/plain")):
        log.info("Skipping %s: not a web page (%s)", url, kind)
        return None
    soup = BeautifulSoup(r.text, "html.parser")
    final_url = str(r.url)
    links = _useful_links(soup, final_url)  # before menus and footers are removed
    for tag in soup(["script", "style", "noscript", "svg", "nav", "footer"]):
        tag.decompose()
    title = soup.title.get_text(strip=True) if soup.title else ""
    text = re.sub(r"\s+", " ", soup.get_text(" ", strip=True))
    return {"url": final_url, "title": title, "text": text[:max_chars], "links": links}


def read_site(url: str) -> list[dict]:
    """The home page plus a couple of about/team pages from the same site. [] if unreadable."""
    home = read_website(url)
    if not home:
        return []
    pages = [home]
    for link in home.get("links", []):
        if len(pages) > MAX_SUBPAGES:
            break
        page = read_website(link, max_chars=MAX_SUBPAGE_CHARS)
        # A redirect may leave the site or land on a page we already have.
        if page and _host(page["url"]) == _host(home["url"]) and all(
            page["url"].rstrip("/") != p["url"].rstrip("/") for p in pages
        ):
            pages.append(page)
    return pages


def search_web(query: str, max_results: int = 5) -> list[dict] | None:
    """Tavily basic search (1 credit). [] when no key is set, None when the search failed."""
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
        return [
            {"title": x.get("title") or "", "url": x.get("url") or "", "content": (x.get("content") or "")[:800]}
            for x in r.json().get("results", [])
        ]
    except (httpx.HTTPError, ValueError, AttributeError) as e:
        log.warning("Tavily search failed: %s", e)
        return None
