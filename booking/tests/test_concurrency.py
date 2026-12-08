import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

from conftest import MemoryCalendar
from fastapi.testclient import TestClient

from book.calendar import Event
from book.rules import ZONE


class SlowCalendar(MemoryCalendar):
    """Answers searches slowly, so concurrent bookings overlap between their check and their write."""

    def events(self, start: datetime, end: datetime) -> list[Event]:
        found = super().events(start, end)
        time.sleep(0.05)
        return found


def test_three_visitors_booking_one_slot_at_once_get_it_once(client: TestClient, calendar: MemoryCalendar) -> None:
    calendar.__class__ = SlowCalendar
    start = datetime(2026, 12, 9, 10, tzinfo=ZONE).isoformat()

    def book(name: str) -> int:
        details = {"start": start, "name": name, "email": f"{name}@example.com", "locale": "en"}
        return client.post("/api/bookings", json=details).status_code

    with ThreadPoolExecutor(max_workers=3) as pool:
        codes = sorted(pool.map(book, ["ada", "grace", "hedy"]))

    assert codes == [201, 409, 409]
    assert len(calendar.vevents()) == 1
