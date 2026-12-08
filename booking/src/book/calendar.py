import time
from collections.abc import Callable, Iterable
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from typing import Protocol, cast

import icalendar
import niquests
from caldav.calendarobjectresource import CalendarObjectResource
from caldav.collection import Calendar as DavCalendar
from caldav.davclient import DAVClient
from caldav.lib.error import DAVError

from book.rules import MEET_URL, ZONE


class CalendarUnavailable(Exception):
    """The calendar server could not be reached or refused the request."""


@dataclass(frozen=True, slots=True)
class Event:
    start: datetime
    end: datetime
    # Transparent ("free") and cancelled events leave the time free.
    busy: bool
    location: str

    @property
    def meeting(self) -> bool:
        return self.location.startswith(MEET_URL)


class Calendar(Protocol):
    def events(self, start: datetime, end: datetime) -> list[Event]:
        """The events of all calendars, recurrences expanded, that overlap the time from start to end."""
        ...

    def add(self, ical: str) -> None:
        """Stores one calendar object resource (a VCALENDAR with one VEVENT) in the bookings calendar."""
        ...

    def remove(self, uid: str) -> None:
        """Deletes the booking with this UID from the bookings calendar."""
        ...


def put(component: icalendar.Component, name: str, value: object, parameters: dict[str, str] | None = None) -> None:
    # icalendar leaves the value of add() untyped.
    component.add(name, value, parameters=parameters or {})  # pyright: ignore[reportUnknownMemberType]


def vevents(calendar: icalendar.Component) -> list[icalendar.Component]:
    return calendar.walk("VEVENT")  # pyright: ignore[reportUnknownMemberType]


def instant(value: date | datetime) -> datetime:
    """An aware UTC time; dates and floating times are read in Martin's time zone."""
    if not isinstance(value, datetime):
        value = datetime(value.year, value.month, value.day)
    if value.tzinfo is None:
        value = value.replace(tzinfo=ZONE)
    return value.astimezone(UTC)


def event_of(component: icalendar.Component) -> Event:
    begins = component.decoded("DTSTART")
    if "DTEND" in component:
        ends = component.decoded("DTEND")
    elif "DURATION" in component:
        ends = begins + component.decoded("DURATION")
    else:
        # RFC 5545: without an end, a date lasts the day and a time is an instant.
        ends = begins if isinstance(begins, datetime) else begins + timedelta(days=1)
    free = str(component.get("TRANSP", "OPAQUE")).upper() == "TRANSPARENT"
    cancelled = str(component.get("STATUS", "")).upper() == "CANCELLED"
    return Event(instant(begins), instant(ends), busy=not (free or cancelled), location=str(component.get("LOCATION", "")))


def events_of(calendars: Iterable[icalendar.Calendar]) -> list[Event]:
    return [event_of(component) for calendar in calendars for component in vevents(calendar)]


class CalDavCalendar:
    """Martin's calendar account: every event calendar blocks slots and can hold meetings; bookings go into the calendar
    with the given display name. The list of calendars is read again after LISTED, so new calendars count soon."""

    LISTED = 600.0

    def __init__(self, client: DAVClient, bookings: str, clock: Callable[[], float] = time.monotonic):
        self.client = client
        self.bookings = bookings
        self.clock = clock
        self.listed: tuple[float, list[DavCalendar]] | None = None

    # caldav types its results for its sync and async clients alike; this client is the sync one.
    def all(self) -> list[DavCalendar]:
        if self.listed is None or self.clock() - self.listed[0] > self.LISTED:
            principal = self.client.principal()  # pyright: ignore[reportUnknownMemberType]
            found = cast(list[DavCalendar], principal.calendars())  # pyright: ignore[reportUnknownMemberType]
            self.listed = (self.clock(), found)
        return self.listed[1]

    def event_calendars(self) -> list[DavCalendar]:
        """The calendars that can hold events; task lists and journals are skipped."""
        return [calendar for calendar in self.all() if "VEVENT" in cast(list[str], calendar.get_supported_components())]

    def target(self) -> DavCalendar:
        for calendar in self.all():
            if calendar.get_display_name() == self.bookings:  # pyright: ignore[reportUnknownMemberType]
                return calendar
        raise CalendarUnavailable(f"There is no calendar named {self.bookings}")

    def events(self, start: datetime, end: datetime) -> list[Event]:
        try:
            found: list[Event] = []
            for calendar in self.event_calendars():
                items = cast(list[CalendarObjectResource], calendar.search(event=True, start=start, end=end, expand=True))  # pyright: ignore[reportUnknownMemberType]
                found += events_of(cast(icalendar.Calendar, item.icalendar_instance) for item in items)
            return [event for event in found if event.end > start and event.start < end]
        except (DAVError, niquests.RequestException, OSError) as error:
            raise CalendarUnavailable(str(error)) from error

    def add(self, ical: str) -> None:
        try:
            self.target().add_event(ical)  # pyright: ignore[reportUnknownMemberType]
        except (DAVError, niquests.RequestException, OSError) as error:
            raise CalendarUnavailable(str(error)) from error

    def remove(self, uid: str) -> None:
        try:
            cast(CalendarObjectResource, self.target().event_by_uid(uid)).delete()  # pyright: ignore[reportUnknownMemberType]
        except (DAVError, niquests.RequestException, OSError) as error:
            raise CalendarUnavailable(str(error)) from error
