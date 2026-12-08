from collections.abc import Iterable
from datetime import datetime, timedelta
from typing import Literal

from book.calendar import Event
from book.rules import ROOM_CLOSES, ROOM_OPENS

Action = Literal["start", "stop", "keep"]


def searched(now: datetime) -> tuple[datetime, datetime]:
    """A span that holds every meeting whose room is open now; CalDAV time ranges exclude an event that starts right at
    their end, so the span reaches an hour further on each side and action() decides exactly."""
    return now - ROOM_CLOSES - timedelta(hours=1), now + ROOM_OPENS + timedelta(hours=1)


def action(now: datetime, events: Iterable[Event], running: bool, participants: int | None) -> Action:
    """Starts Jitsi from ROOM_OPENS before a meeting; stops it only once no meeting is within its window and Jicofo
    counts no one in a room. An unknown participant count never stops it."""
    due = any(event.meeting and event.start - ROOM_OPENS <= now < event.end + ROOM_CLOSES for event in events)
    if due:
        return "keep" if running else "start"
    if running and participants == 0:
        return "stop"
    return "keep"
