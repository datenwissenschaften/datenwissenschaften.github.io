"""The CalDAV adapter against a real CalDAV server (Radicale, in process)."""

import tempfile
import threading
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from wsgiref.simple_server import WSGIRequestHandler, WSGIServer, make_server

import pytest
from caldav.davclient import DAVClient
from radicale import config  # pyright: ignore[reportMissingTypeStubs]
from radicale.app import Application  # pyright: ignore[reportMissingTypeStubs]

from book.calendar import CalDavCalendar, CalendarUnavailable
from book.invite import Booking, invitation, new_room, new_uid
from book.rules import ZONE

NAME = "Datenwissenschaften"
RECURRING = """BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//test//test//EN
BEGIN:VEVENT
UID:standup
DTSTAMP:20261201T000000Z
DTSTART;TZID=Africa/Johannesburg:20261207T110000
DTEND;TZID=Africa/Johannesburg:20261207T113000
RRULE:FREQ=DAILY;COUNT=5
SUMMARY:Stand-up
END:VEVENT
END:VCALENDAR
"""


class Quiet(WSGIRequestHandler):
    def log_message(self, format: str, *args: object) -> None:
        pass


@pytest.fixture
def server() -> Iterator[str]:
    with tempfile.TemporaryDirectory() as folder:
        settings = config.load([])  # pyright: ignore[reportUnknownMemberType]
        options = {"auth": {"type": "none"}, "storage": {"filesystem_folder": folder}, "logging": {"level": "warning"}}
        settings.update(options, "test", privileged=True)  # pyright: ignore[reportUnknownMemberType]
        httpd: WSGIServer = make_server("127.0.0.1", 0, Application(settings), handler_class=Quiet)  # pyright: ignore[reportUnknownArgumentType, reportUnknownMemberType]
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{httpd.server_port}/"
        principal = client(url).principal()  # pyright: ignore[reportUnknownMemberType]
        for name in (NAME, "Private"):
            principal.make_calendar(name=name)  # pyright: ignore[reportUnknownMemberType]
        principal.make_calendar(name="Tasks", supported_calendar_component_set=["VTODO"])  # pyright: ignore[reportUnknownMemberType]
        yield url
        httpd.shutdown()


def client(url: str) -> DAVClient:
    return DAVClient(url=url, username="martin", password="secret", require_tls=False)


def test_a_booking_written_over_caldav_is_found_again_as_a_meeting(server: str) -> None:
    calendar = CalDavCalendar(client(server), NAME)
    start = datetime(2026, 12, 9, 10, tzinfo=ZONE)
    room = new_room()
    booking = Booking(start, "Ada Lovelace", "ada@example.com", "Forecasting", "en", "Europe/London")

    calendar.add(invitation(booking, new_uid(), room, "martin@example.org", attendee=True))
    (event,) = calendar.events(start - timedelta(hours=1), start + timedelta(hours=1))

    assert (event.start, event.end, event.busy, event.location) == (start.astimezone(UTC), booking.end.astimezone(UTC), True, room)
    assert event.meeting


def test_recurring_events_come_back_one_per_occurrence_in_the_searched_span(server: str) -> None:
    calendar = CalDavCalendar(client(server), NAME)
    calendar.add(RECURRING)

    events = calendar.events(datetime(2026, 12, 8, tzinfo=ZONE), datetime(2026, 12, 10, tzinfo=ZONE))

    assert [event.start for event in events] == [datetime(2026, 12, day, 11, tzinfo=ZONE) for day in (8, 9)]
    assert not any(event.meeting for event in events)


def test_an_unreachable_server_is_reported_as_unavailable() -> None:
    calendar = CalDavCalendar(client("http://127.0.0.1:9/"), NAME)

    with pytest.raises(CalendarUnavailable):
        calendar.events(datetime(2026, 12, 8, tzinfo=UTC), datetime(2026, 12, 9, tzinfo=UTC))


def test_every_event_calendar_is_searched_and_task_lists_are_skipped(server: str) -> None:
    CalDavCalendar(client(server), "Private").add(RECURRING)
    calendar = CalDavCalendar(client(server), NAME)

    events = calendar.events(datetime(2026, 12, 8, tzinfo=ZONE), datetime(2026, 12, 9, tzinfo=ZONE))

    assert [event.start for event in events] == [datetime(2026, 12, 8, 11, tzinfo=ZONE)]
    assert sorted(str(found.get_display_name()) for found in calendar.event_calendars()) == [NAME, "Private"]  # pyright: ignore[reportUnknownMemberType]


def test_a_booking_can_be_removed_by_its_uid(server: str) -> None:
    calendar = CalDavCalendar(client(server), NAME)
    start = datetime(2026, 12, 9, 10, tzinfo=ZONE)
    uid = new_uid()
    calendar.add(
        invitation(Booking(start, "Ada", "ada@example.com", "", "en", "UTC"), uid, new_room(), "martin@example.org", attendee=True)
    )

    calendar.remove(uid)

    assert calendar.events(start - timedelta(hours=1), start + timedelta(hours=1)) == []


def test_a_missing_bookings_calendar_is_reported_as_unavailable(server: str) -> None:
    with pytest.raises(CalendarUnavailable):
        CalDavCalendar(client(server), "Nowhere").add(RECURRING)
