"""Strip personal data the model doesn't need before any text leaves for it."""

import re

EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")

# Runs of digits joined by spaces, dots, dashes or brackets. Commas can't join them, so amounts like
# 5,00,000 are never touched. The guards skip decimals and numbers inside web addresses.
PHONE = re.compile(r"(?<![\w/=-])(?<!\d[.,])\+?\(?\d[\d ().-]{8,}\d(?![\w/=-])(?![.,]\d)")
DATE = re.compile(r"\d{4}-\d{2}-\d{2}|\d{1,2}[.-]\d{1,2}[.-]\d{4}")
YEAR_RANGE = re.compile(r"(?:19|20)\d{2}\s*-\s*(?:19|20)\d{2}")
DECIMAL = re.compile(r"\d+\.\d+")


def _phone(match: re.Match) -> str:
    found = match.group(0)
    digits = sum(c.isdigit() for c in found)
    if (not 10 <= digits <= 13 or DECIMAL.fullmatch(found) or DATE.search(found)
            or YEAR_RANGE.search(found)):
        return found
    return "[phone]"


def redact(text: str | None, names: list[str] | None = None, keep: str = "") -> str:
    """Replace email addresses, phone numbers and the given people's names.

    `keep` is text whose words must survive, normally the company name.
    """
    if not text:
        return ""
    text = PHONE.sub(_phone, EMAIL.sub("[email]", text))
    kept = {w.lower() for w in re.findall(r"\w+", keep)}
    for name in sorted({n.strip() for n in names or [] if n and n.strip()}, key=len, reverse=True):
        if name.lower() not in keep.lower():
            text = re.sub(rf"(?<!\w){re.escape(name)}(?!\w)", "[contact]", text, flags=re.IGNORECASE)
        first = name.split()[0]
        # Case-sensitive, so a contact called Will doesn't erase the word "will".
        if len(first) >= 3 and first.lower() not in kept:
            text = re.sub(rf"(?<!\w){re.escape(first)}(?!\w)", "[contact]", text)
    return text
