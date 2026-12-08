from collections.abc import Iterable
from datetime import UTC, datetime, timedelta

from book.calendar import Event
from book.rules import BUFFER, CALL, DAY_END, DAY_START, HOLIDAYS, HORIZON, NOTICE, WORKDAYS, ZONE


def bookable(now: datetime) -> tuple[datetime, datetime]:
    """The span slots may start in: from the notice period on until the horizon."""
    return now + NOTICE, now + HORIZON


def searched(now: datetime) -> tuple[datetime, datetime]:
    """The span of calendar events that can block a slot."""
    first, last = bookable(now)
    return first - BUFFER, last + CALL + BUFFER


def open_slots(now: datetime, events: Iterable[Event]) -> list[datetime]:
    """The starts (UTC) of every free call: on workdays that are no public holiday, within working hours, after the notice
    period, before the horizon, and at least BUFFER away from every busy event."""
    first, last = bookable(now)
    busy = [event for event in events if event.busy]
    slots: list[datetime] = []
    day = first.astimezone(ZONE).date()
    while day <= last.astimezone(ZONE).date():
        if day.weekday() in WORKDAYS and day not in HOLIDAYS:
            start = datetime.combine(day, DAY_START, ZONE)
            closing = datetime.combine(day, DAY_END, ZONE)
            while start + CALL <= closing:
                if first <= start <= last and free(start, busy):
                    slots.append(start.astimezone(UTC))
                start += CALL
        day += timedelta(days=1)
    return slots


def free(start: datetime, busy: list[Event]) -> bool:
    return all(event.end <= start - BUFFER or event.start >= start + CALL + BUFFER for event in busy)
