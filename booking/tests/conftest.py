from collections.abc import Iterator
from dataclasses import dataclass, field
from datetime import date, datetime
from email.message import EmailMessage

import icalendar
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from book.app import create_app
from book.calendar import CalendarUnavailable, Event, events_of, put, vevents
from book.rules import ZONE

# The step definitions of the feature files.
pytest_plugins = ["steps"]

MARTIN = "martin@example.org"
SENDER = "admin@example.org"
BOOKINGS = "Datenwissenschaften"
HOST_TOKEN = "test-host-token"
PROXY = "testclient"


class MemoryCalendar:
    """Martin's calendar account in memory: several calendars, searched together; bookings go into BOOKINGS."""

    def __init__(self) -> None:
        self.calendars: dict[str, list[icalendar.Calendar]] = {BOOKINGS: [], "Private": []}
        self.task_lists: set[str] = set()
        self.searched: set[str] = set()
        self.reachable = True

    def events(self, start: datetime, end: datetime) -> list[Event]:
        if not self.reachable:
            raise CalendarUnavailable("connection refused")
        found: list[Event] = []
        for name, objects in self.calendars.items():
            if name in self.task_lists:
                continue
            self.searched.add(name)
            found += [event for event in events_of(objects) if event.end > start and event.start < end]
        return found

    def add(self, ical: str) -> None:
        if not self.reachable:
            raise CalendarUnavailable("connection refused")
        self.calendars[BOOKINGS].append(icalendar.Calendar.from_ical(ical))

    def remove(self, uid: str) -> None:
        self.calendars[BOOKINGS] = [cal for cal in self.calendars[BOOKINGS] if all(str(event["UID"]) != uid for event in vevents(cal))]

    def add_event(self, start: date | datetime, end: date | datetime, calendar: str = BOOKINGS, **properties: str) -> None:
        ical = icalendar.Calendar()
        event = icalendar.Event()
        put(event, "UID", f"event-{sum(len(objects) for objects in self.calendars.values())}")
        put(event, "DTSTART", start)
        put(event, "DTEND", end)
        for name, value in properties.items():
            put(event, name, value)
        ical.add_component(event)
        self.calendars.setdefault(calendar, []).append(ical)

    def vevents(self, calendar: str = BOOKINGS) -> list[icalendar.Component]:
        return [component for ical in self.calendars[calendar] for component in vevents(ical)]


@dataclass
class Outbox:
    sent: list[EmailMessage] = field(default_factory=list[EmailMessage])
    refusing: bool = False

    def send(self, mail: EmailMessage) -> None:
        if self.refusing:
            raise OSError("550 relay refused")
        self.sent.append(mail)


@dataclass
class Clock:
    now: datetime = datetime(2026, 12, 7, 10, 15, tzinfo=ZONE)

    def __call__(self) -> datetime:
        return self.now


@pytest.fixture
def calendar() -> MemoryCalendar:
    return MemoryCalendar()


@pytest.fixture
def outbox() -> Outbox:
    return Outbox()


@pytest.fixture
def clock() -> Clock:
    return Clock()


@pytest.fixture
def app(calendar: MemoryCalendar, outbox: Outbox, clock: Clock) -> FastAPI:
    return create_app(
        calendar,
        outbox,
        clock,
        organizer=MARTIN,
        sender=SENDER,
        own=frozenset({MARTIN}),
        host_token=HOST_TOKEN,
        trusted_proxies=[PROXY],
    )


@pytest.fixture
def client(app: FastAPI) -> Iterator[TestClient]:
    with TestClient(app) as client:
        yield client
