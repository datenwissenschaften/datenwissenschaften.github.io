"""Step definitions shared by the feature files."""

import re
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from typing import Any

import httpx2 as httpx
from conftest import BOOKINGS, HOST_TOKEN, MARTIN, SENDER, Clock, MemoryCalendar, Outbox
from fastapi.testclient import TestClient
from pytest_bdd import given, parsers, then, when

from book.calendar import event_of
from book.rules import MEET_URL, ZONE


@dataclass
class Answer:
    response: httpx.Response | None = None

    @property
    def json(self) -> Any:
        assert self.response is not None
        return self.response.json()


def moment(text: str) -> datetime:
    return datetime.strptime(text, "%Y-%m-%d %H:%M").replace(tzinfo=ZONE)


def on(day: str, at: str) -> datetime:
    return datetime.combine(date.fromisoformat(day), time.fromisoformat(at), ZONE)


def local(starts: list[str]) -> list[datetime]:
    return [datetime.fromisoformat(start).astimezone(ZONE) for start in starts]


def request(name: str, email: str, start: datetime, **extra: str) -> dict[str, str]:
    return {"start": start.isoformat(), "name": name, "email": email, "message": "", "locale": "en", "zone": "Europe/Berlin", **extra}


def book(client: TestClient, details: dict[str, str]) -> httpx.Response:
    return client.post("/api/bookings", json=details)


# Given


@given(parsers.re(r'it is (?:\w+ )?"(?P<text>[^"]+)" in Johannesburg'))
def it_is(clock: Clock, text: str) -> None:
    clock.now = moment(text)


@given("the calendar is empty")
def empty(calendar: MemoryCalendar) -> None:
    assert all(objects == [] for objects in calendar.calendars.values())


@given("the calendar cannot be reached")
def unreachable(calendar: MemoryCalendar) -> None:
    calendar.reachable = False


@given(parsers.parse('an event on "{day}" from "{start}" to "{end}"'))
def an_event(calendar: MemoryCalendar, day: str, start: str, end: str) -> None:
    calendar.add_event(on(day, start), on(day, end), SUMMARY="Dentist")


@given(parsers.parse('an event in the calendar "{name}" on "{day}" from "{start}" to "{end}"'))
def an_event_in(calendar: MemoryCalendar, name: str, day: str, start: str, end: str) -> None:
    calendar.add_event(on(day, start), on(day, end), calendar=name, SUMMARY="Dentist")


@given(parsers.parse('a meeting in the calendar "{name}" on "{day}" from "{start}" to "{end}"'))
def a_meeting_in(calendar: MemoryCalendar, name: str, day: str, start: str, end: str) -> None:
    calendar.add_event(on(day, start), on(day, end), calendar=name, LOCATION=f"{MEET_URL}call-private")


@given(parsers.parse('a calendar "{name}" that holds tasks only'))
def a_task_list(calendar: MemoryCalendar, name: str) -> None:
    calendar.calendars[name] = []
    calendar.task_lists.add(name)


@given("the mail server refuses mail")
def refusing(outbox: Outbox) -> None:
    outbox.refusing = True


@given(parsers.parse('a free event on "{day}" from "{start}" to "{end}"'))
def a_free_event(calendar: MemoryCalendar, day: str, start: str, end: str) -> None:
    calendar.add_event(on(day, start), on(day, end), TRANSP="TRANSPARENT")


@given(parsers.parse('a cancelled event on "{day}" from "{start}" to "{end}"'))
def a_cancelled_event(calendar: MemoryCalendar, day: str, start: str, end: str) -> None:
    calendar.add_event(on(day, start), on(day, end), STATUS="CANCELLED")


@given(parsers.parse('an all-day event on "{day}"'))
def an_all_day_event(calendar: MemoryCalendar, day: str) -> None:
    first = date.fromisoformat(day)
    calendar.add_event(first, first + timedelta(days=1))


@given(parsers.parse('a meeting on "{day}" from "{start}" to "{end}"'))
def a_meeting(calendar: MemoryCalendar, day: str, start: str, end: str) -> None:
    calendar.add_event(on(day, start), on(day, end), LOCATION=f"{MEET_URL}call-test")


@given(parsers.parse('"{name}" with "{email}" booked "{start}"'))
def booked(client: TestClient, name: str, email: str, start: str) -> None:
    assert book(client, request(name, email, moment(start))).status_code == 201


@given(parsers.parse('a visitor saw the slot "{start}"'))
def saw(client: TestClient, start: str) -> None:
    assert moment(start) in local(client.get("/api/slots").json()["slots"])


# When


@when("a visitor asks for the free slots", target_fixture="answer")
def ask_for_slots(client: TestClient) -> Answer:
    return Answer(client.get("/api/slots"))


@when(parsers.parse('"{name}" with "{email}" books "{start}" with the message "{message}"'), target_fixture="answer")
def books_with_message(client: TestClient, name: str, email: str, start: str, message: str) -> Answer:
    return Answer(book(client, request(name, email, moment(start), message=message)))


@when(parsers.parse('"{name}" with "{email}" books "{start}" in German'), target_fixture="answer")
def books_in_german(client: TestClient, name: str, email: str, start: str) -> Answer:
    return Answer(book(client, request(name, email, moment(start), locale="de")))


@when(parsers.re(r'"(?P<name>[^"]+)" with "(?P<email>[^"]+)" books "(?P<start>[^"]+)"$'), target_fixture="answer")
def books(client: TestClient, name: str, email: str, start: str) -> Answer:
    return Answer(book(client, request(name, email, moment(start))))


@when(parsers.re(r'a visitor books "(?P<start>[^"]+)" with (?P<field>\w+) set to "(?P<value>.*)"', re.DOTALL), target_fixture="answer")
def books_with(client: TestClient, start: str, field: str, value: str) -> Answer:
    value = "x" * 1001 if value == "<1001 characters>" else value.replace("\\n", "\n")
    return Answer(book(client, {**request("Ada Lovelace", "ada@example.com", moment(start)), field: value}))


@when(parsers.parse('a bot fills in the hidden website field and books "{start}"'), target_fixture="answer")
def bot_books(client: TestClient, start: str) -> Answer:
    return Answer(book(client, request("Bot", "bot@example.com", moment(start), website="https://spam.example")))


@when(parsers.parse('Martin books "{start}" with his own address'), target_fixture="answer")
def martin_books(client: TestClient, start: str) -> Answer:
    return Answer(book(client, request("Martin Franke", MARTIN.upper(), moment(start))))


@when(parsers.parse('a page on "{origin}" asks whether it may book'), target_fixture="answer")
def preflight(client: TestClient, origin: str) -> Answer:
    headers = {"Origin": origin, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "Content-Type"}
    return Answer(client.options("/api/bookings", headers=headers))


@when(
    parsers.re(r"the host reports that Jitsi is (?P<state>running|stopped) with (?P<participants>\w+) participants"),
    target_fixture="answer",
)
def host_reports(client: TestClient, state: str, participants: str) -> Answer:
    count = None if participants == "unknown" else int(participants)
    body = {"running": state == "running", "participants": count}
    return Answer(client.post("/api/room", json=body, headers={"Authorization": f"Bearer {HOST_TOKEN}"}))


@when("someone without the host's token reports that Jitsi is stopped", target_fixture="answer")
def stranger_reports(client: TestClient) -> Answer:
    return Answer(client.post("/api/room", json={"running": False, "participants": None}, headers={"Authorization": "Bearer guess"}))


# Then


@then(parsers.parse('the answer is "{code:d}"'))
def the_answer_is(answer: Answer, code: int) -> None:
    assert answer.response is not None
    assert answer.response.status_code == code, answer.response.text


@then(parsers.parse('the slots on "{day}" start at "{times}"'))
def slots_on(answer: Answer, day: str, times: str) -> None:
    starts = [start.strftime("%H:%M") for start in local(answer.json["slots"]) if start.date() == date.fromisoformat(day)]
    assert starts == times.split()


@then(parsers.parse('there are no slots on "{day}"'))
def no_slots_on(answer: Answer, day: str) -> None:
    assert [start for start in local(answer.json["slots"]) if start.date() == date.fromisoformat(day)] == []


@then(parsers.parse('the answer names the time zone "{zone}" and {minutes:d}-minute slots'))
def names_zone(answer: Answer, zone: str, minutes: int) -> None:
    assert (answer.json["zone"], answer.json["minutes"]) == (zone, minutes)


@then(parsers.parse('the first slot starts at "{start}"'))
def first_slot(answer: Answer, start: str) -> None:
    assert local(answer.json["slots"])[0] == moment(start)


@then(parsers.parse('the last slot starts at "{start}"'))
def last_slot(answer: Answer, start: str) -> None:
    assert local(answer.json["slots"])[-1] == moment(start)


@then("the booking is confirmed with a room on meet.datenwissenschaften.com")
def confirmed(answer: Answer) -> None:
    assert answer.json["room"].startswith(f"{MEET_URL}call-")


@then(parsers.parse('the calendar holds one event on "{day}" from "{start}" to "{end}"'))
def holds_one(calendar: MemoryCalendar, day: str, start: str, end: str) -> None:
    events = [event_of(component) for component in calendar.vevents()]
    assert [(event.start, event.end) for event in events] == [(on(day, start), on(day, end))]


@then("the calendar holds no events")
def holds_none(calendar: MemoryCalendar) -> None:
    assert calendar.vevents() == []


@then(parsers.parse('the event is organized by Martin with "{email}" as attendee'))
def organized_with(calendar: MemoryCalendar, email: str) -> None:
    (event,) = calendar.vevents()
    assert str(event["ORGANIZER"]) == f"mailto:{MARTIN}"
    assert str(event["ATTENDEE"]) == f"mailto:{email}"


@then("the event is organized by Martin without attendees")
def organized_alone(calendar: MemoryCalendar) -> None:
    (event,) = calendar.vevents()
    assert str(event["ORGANIZER"]) == f"mailto:{MARTIN}"
    assert "ATTENDEE" not in event


@then(parsers.parse('the event names "{name}", "{email}", "{message}" and the room'))
def names_details(calendar: MemoryCalendar, answer: Answer, name: str, email: str, message: str) -> None:
    (event,) = calendar.vevents()
    text = str(event["DESCRIPTION"])
    assert all(part in text for part in (name, email, message, answer.json["room"]))
    assert str(event["LOCATION"]) == answer.json["room"]


@then(parsers.parse('the event\'s title is "{title}"'))
def titled(calendar: MemoryCalendar, title: str) -> None:
    (event,) = calendar.vevents()
    assert str(event["SUMMARY"]) == title


@then(parsers.parse('the slot "{start}" is no longer offered'))
def no_longer_offered(client: TestClient, start: str) -> None:
    assert moment(start) not in local(client.get("/api/slots").json()["slots"])


@then("the event is a meeting that opens the room")
def opens_the_room(calendar: MemoryCalendar) -> None:
    (event,) = calendar.vevents()
    assert event_of(event).meeting


@then("the event tells the calendar server not to send the invitation itself")
def client_scheduled(calendar: MemoryCalendar) -> None:
    (event,) = calendar.vevents()
    assert event["ATTENDEE"].params["SCHEDULE-AGENT"] == "CLIENT"


@then(parsers.parse('"{email}" gets a mail with the invitation and the room'))
def mailed(outbox: Outbox, answer: Answer, email: str) -> None:
    (mail,) = outbox.sent
    assert mail["To"] == email
    body = mail.get_body(("plain",))
    assert body is not None and answer.json["room"] in body.get_content()
    (attachment,) = mail.iter_attachments()
    assert attachment.get_content_type() == "text/calendar"
    assert attachment.get_param("method") == "REQUEST"
    assert "METHOD:REQUEST" in attachment.get_content()


@then("the browser is not allowed to")
def not_allowed(answer: Answer) -> None:
    assert answer.response is not None
    assert "access-control-allow-origin" not in answer.response.headers


@then("the browser is allowed to")
def allowed(answer: Answer) -> None:
    assert answer.response is not None
    assert answer.response.headers["access-control-allow-origin"] == "https://www.datenwissenschaften.com"


@then(parsers.parse('the room\'s action is "{action}"'))
def room_action(answer: Answer, action: str) -> None:
    assert answer.json == {"action": action}


@then(parsers.parse('no events were searched in the calendar "{name}"'))
def not_searched(calendar: MemoryCalendar, name: str) -> None:
    assert name not in calendar.searched and BOOKINGS in calendar.searched


@then(parsers.parse('the event is in the calendar "{name}"'))
def in_calendar(calendar: MemoryCalendar, name: str) -> None:
    assert len(calendar.vevents(name)) == 1


@then("no mail is sent")
def no_mail(outbox: Outbox) -> None:
    assert outbox.sent == []


@then("the mail comes from the service's sender with replies going to Martin")
def sender(outbox: Outbox) -> None:
    (mail,) = outbox.sent
    assert SENDER in mail["From"] and mail["Reply-To"] == MARTIN


@then("the mailed invitation has the UID of the calendar event")
def same_uid(outbox: Outbox, calendar: MemoryCalendar) -> None:
    (mail,) = outbox.sent
    (attachment,) = mail.iter_attachments()
    (event,) = calendar.vevents()
    assert f"UID:{event['UID']}" in attachment.get_content()


@then(parsers.parse('the slot "{start}" is offered again'))
def offered_again(client: TestClient, start: str) -> None:
    assert moment(start) in local(client.get("/api/slots").json()["slots"])
