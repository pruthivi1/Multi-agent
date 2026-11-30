"""Checks made in code on text drafted for clients, because a prompt rule is only a request."""

import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Lead

_NUMBER = r"\d(?:[\d,]*\d)?(?:\.\d+)?"  # never ends on a comma
# "5 lakh students" counts people, not money.
_COUNTED = r"(?!\s+(?:users|students|people|customers|visitors|downloads|records|orders|rows|members)\b)"
AMOUNT = re.compile(
    rf"(?:₹|\bINR\b|\bRs\b\.?|\bUSD\b|\$)\s*{_NUMBER}(?:\s*(?:lakhs?|lacs?|crores?|thousand|million|k|L)\b)?(?:\s*/-)?"
    rf"|\b{_NUMBER}\s*(?:rupees|INR|USD)\b"
    rf"|\b{_NUMBER}\s*(?:lakhs?|lacs?|crores?)\b{_COUNTED}",
    re.IGNORECASE,
)

_MONTH = (r"(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|"
          r"Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)")
_COUNT = r"(?:\d+(?:\s*(?:-|–|to)\s*\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|twelve)"
TIMELINE = re.compile(
    rf"(?i:\b{_COUNT}[\s-]+(?:business\s+|working\s+)?(?:days?|weeks?|months?)\b)"
    rf"|(?i:\bby\s+(?:next|the\s+end\s+of(?:\s+the)?|end\s+of)\s+(?:week|month|quarter|year)\b)"
    rf"|\b\d{{1,2}}(?:st|nd|rd|th)?\s+{_MONTH}\b|\b{_MONTH}\s+\d{{1,4}}\b|\bQ[1-4]\b"
    rf"|\b\d{{4}}-\d{{2}}-\d{{2}}\b|\b\d{{1,2}}/\d{{1,2}}/\d{{2,4}}\b"
)

PLACEHOLDER = re.compile(
    r"\[(?:price removed|contact|email|phone|name|date|time|link|your [^\]\n]{1,30}|company[^\]\n]{0,20}|"
    r"insert [^\]\n]{1,30})\](?!\()",  # "[name](url)" is a Markdown link, not a gap
    re.IGNORECASE,
)

# The client reads the proposal, so talk about who else they are considering rarely belongs in it.
RIVALS = re.compile(r"\b(?:competitors?|competing|agenc(?:y|ies)|freelancers?|other\s+(?:vendors?|providers?|quotes?))\b",
                    re.IGNORECASE)


def words_of(text: str) -> str:
    """The words alone, lower case, padded with spaces: for asking whether one text really quotes
    another, ignoring punctuation, case and line breaks."""
    return f" {' '.join(re.findall(r'\w+', text.casefold()))} "


def rupees(amount: int) -> str:
    """Indian digit grouping: 1234567 -> ₹12,34,567."""
    digits = str(amount)
    head, tail = digits[:-3], digits[-3:]
    groups = []
    while head:
        groups.insert(0, head[-2:])
        head = head[:-2]
    return "₹" + ",".join([*groups, tail])


def strip_amounts(text: str) -> tuple[str, list[str]]:
    """Replace every money amount in the text. Returns the new text and what was removed."""
    found: list[str] = []

    def replace(match: re.Match) -> str:
        found.append(match.group(0).strip())
        return "[price removed]"

    return AMOUNT.sub(replace, text), found


def price_problem(amount: int, settings: dict) -> str | None:
    """Why this price breaks the range in settings, or None if it is inside it."""
    limits = settings.get("price_ranges_inr") or {}
    low, high = limits.get("min"), limits.get("max")
    if low is None and high is None:
        return "no price range is set in Settings"
    if low is not None and amount < low:
        return f"{rupees(amount)} is below your lowest price of {rupees(low)}"
    if high is not None and amount > high:
        return f"{rupees(amount)} is above your highest price of {rupees(high)}"
    return None


def text_findings(db: Session, lead: Lead, text: str, money_note: str = "") -> tuple[list[str], list[str]]:
    """(blockers, warnings) for any text that will go to a client."""
    blockers, warnings = [], []
    if left := sorted(set(PLACEHOLDER.findall(text))):
        blockers.append(f"Replace the placeholder text: {', '.join(left)}.")
    if stated := [m.group(0).strip() for m in AMOUNT.finditer(text)]:
        warnings.append(f"The text mentions money ({', '.join(stated[:5])}).{money_note}")
    if promised := list(dict.fromkeys(m.group(0) for m in TIMELINE.finditer(text))):
        warnings.append(f"The text mentions timing ({', '.join(promised[:5])}). Only promise dates you can keep.")
    if rivals := list(dict.fromkeys(m.group(0).lower() for m in RIVALS.finditer(text))):
        warnings.append(f"The text talks about others the client may be considering ({', '.join(rivals)}). "
                        "The client reads this.")
    others = db.scalars(select(Lead.company_name).where(
        Lead.workspace_id == lead.workspace_id, Lead.id != lead.id, Lead.company_name != lead.company_name))
    if named := other_clients_named(text, list(others)):
        warnings.append(f"The text names another lead: {', '.join(named)}.")
    return blockers, warnings


# First words too ordinary to identify a company on their own.
_COMMON_FIRST_WORDS = frozenset(
    "about alpha apex bharat blue bright care city clear cloud creative digital eastern first future global "
    "green home india indian info metro modern national north prime royal smart south star super swift "
    "system tech urban western world".split())


def name_forms(company: str) -> list[str]:
    """How a company gets written: in full, and by a distinctive first word ("Nimbus Logistics" is
    often just "Nimbus"). Longest first."""
    short = company.removeprefix("Sample: ").strip()
    forms = [company, short]
    first = short.split()[0] if short.split() else ""
    if len(first) >= 5 and first.lower() not in _COMMON_FIRST_WORDS:
        forms.append(first)
    return list(dict.fromkeys(f for f in forms if len(f) >= 4))


def names_company(text: str, company: str) -> bool:
    return any(re.search(rf"(?<!\w){re.escape(f)}(?!\w)", text, re.IGNORECASE) for f in name_forms(company))


def other_clients_named(text: str, other_company_names: list[str]) -> list[str]:
    """Company names of other leads that appear in the text, e.g. copied from a past proposal."""
    return sorted({name.removeprefix("Sample: ").strip() for name in other_company_names
                   if names_company(text, name)})
