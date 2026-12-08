from collections.abc import Iterator
from dataclasses import dataclass, field
from datetime import datetime
from email.message import EmailMessage

import icalendar
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from book.app import create_app
from book.calendar import CalendarUnavailable, Event, events_of, put, vevents
from book.environment import Invites
from book.rules import ZONE

# The step definitions of the feature files.
pytest_plugins = ["steps"]

MARTIN = "martin@example.org"
HOST_TOKEN = "test-host-token"
PROXY = "testclient"


class MemoryCalendar:
    """A calendar server in memory: it keeps the objects the service writes and answers time-range searches."""

    def __init__(self) -> None:
        self.objects: list[icalendar.Calendar] = []
        self.reachable = True

    def events(self, start: datetime, end: datetime) -> list[Event]:
        if not self.reachable:
            raise CalendarUnavailable("connection refused")
        return [event for event in events_of(self.objects) if event.end > start and event.start < end]

    def add(self, ical: str) -> None:
        if not self.reachable:
            raise CalendarUnavailable("connection refused")
        self.objects.append(icalendar.Calendar.from_ical(ical))

    def add_event(self, start: datetime, end: datetime, **properties: str) -> None:
        calendar = icalendar.Calendar()
        event = icalendar.Event()
        put(event, "UID", f"event-{len(self.objects)}")
        put(event, "DTSTART", start)
        put(event, "DTEND", end)
        for name, value in properties.items():
            put(event, name, value)
        calendar.add_component(event)
        self.objects.append(calendar)

    def vevents(self) -> list[icalendar.Component]:
        return [component for calendar in self.objects for component in vevents(calendar)]


@dataclass
class Outbox:
    sent: list[EmailMessage] = field(default_factory=list[EmailMessage])

    def send(self, mail: EmailMessage) -> None:
        self.sent.append(mail)


@dataclass
class Clock:
    now: datetime = datetime(2026, 12, 7, 10, 15, tzinfo=ZONE)

    def __call__(self) -> datetime:
        return self.now


@dataclass
class Setup:
    invites: Invites = "caldav"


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
def setup() -> Setup:
    return Setup()


@pytest.fixture
def app(calendar: MemoryCalendar, outbox: Outbox, clock: Clock, setup: Setup) -> FastAPI:
    return create_app(
        calendar,
        outbox,
        clock,
        organizer=MARTIN,
        own=frozenset({MARTIN}),
        invites=setup.invites,
        host_token=HOST_TOKEN,
        trusted_proxies=[PROXY],
    )


@pytest.fixture
def client(app: FastAPI) -> Iterator[TestClient]:
    with TestClient(app) as client:
        yield client
