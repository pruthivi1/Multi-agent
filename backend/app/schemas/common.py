from datetime import datetime, timezone
from typing import Annotated

from pydantic import AfterValidator


def to_utc(dt: datetime) -> datetime:
    """SQLite drops time zones, so everything is stored as UTC and a naive value means UTC."""
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


# Use for every datetime in a response, so the browser doesn't read it as local time.
UtcDatetime = Annotated[datetime, AfterValidator(to_utc)]
