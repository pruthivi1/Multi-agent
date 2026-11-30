"""Checks made in code on proposal text, because a prompt rule is only a request."""

import re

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

PLACEHOLDER = re.compile(r"\[(?:price removed|contact|email|phone)\]", re.IGNORECASE)

# The client reads the proposal, so talk about who else they are considering rarely belongs in it.
RIVALS = re.compile(r"\b(?:competitors?|competing|agenc(?:y|ies)|freelancers?|other\s+(?:vendors?|providers?|quotes?))\b",
                    re.IGNORECASE)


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


def other_clients_named(text: str, other_company_names: list[str]) -> list[str]:
    """Company names of other leads that appear in the text, e.g. copied from a past proposal."""
    found = []
    for name in other_company_names:
        short = name.removeprefix("Sample: ").strip()
        if len(short) >= 4 and re.search(rf"(?<!\w){re.escape(short)}(?!\w)", text, re.IGNORECASE):
            found.append(short)
    return sorted(set(found))
