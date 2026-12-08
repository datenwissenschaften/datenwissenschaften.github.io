import secrets
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime
from email.message import EmailMessage
from typing import Literal
from zoneinfo import ZoneInfo

import icalendar

from book.calendar import put
from book.rules import CALL, HOST, MEET_URL, ROOM_OPENS, SITE_URL

Language = Literal["en", "de"]
PRODID = "-//Dr. Franke Datenwissenschaften//Booking//EN"
COPY: dict[Language, dict[str, str]] = {
    "en": {
        "title": "Initial call: {name} and {host}",
        "room": "Video call: {room}\nThe room opens {opens} minutes before the call.",
        "details": "Name: {name}\nEmail: {email}\nMessage:\n{message}",
        "origin": "Booked on {site}",
        "subject": "Your call with {host} on {day}",
        "greeting": "Hello {name},\n\nthank you for booking a call. The invitation is attached; please add it to your calendar.",
        "day": "%Y-%m-%d, %H:%M",
    },
    "de": {
        "title": "Erstgespräch: {name} und {host}",
        "room": "Videocall: {room}\nDer Raum öffnet {opens} Minuten vor dem Gespräch.",
        "details": "Name: {name}\nE-Mail: {email}\nNachricht:\n{message}",
        "origin": "Gebucht auf {site}",
        "subject": "Ihr Gespräch mit {host} am {day}",
        "greeting": "Hallo {name},\n\ndanke für Ihre Buchung. Die Einladung ist angehängt; bitte übernehmen Sie sie in Ihren Kalender.",
        "day": "%d.%m.%Y, %H:%M",
    },
}


@dataclass(frozen=True, slots=True)
class Booking:
    start: datetime
    name: str
    email: str
    message: str
    language: Language
    # The booker's IANA time zone, from the browser; the confirmation mail states the time in it.
    zone: str

    @property
    def end(self) -> datetime:
        return self.start + CALL


def new_room() -> str:
    """A fresh, unguessable room on the own Jitsi."""
    return f"{MEET_URL}call-{secrets.token_hex(8)}"


def description(booking: Booking, room: str) -> str:
    copy = COPY[booking.language]
    return "\n\n".join(
        [
            copy["room"].format(room=room, opens=int(ROOM_OPENS.total_seconds() // 60)),
            copy["details"].format(name=booking.name, email=booking.email, message=booking.message or "–"),
            copy["origin"].format(site=SITE_URL.removeprefix("https://")),
        ]
    )


def new_uid() -> str:
    """The booking's UID: the calendar event, its iCloud copy and the mailed invitation all carry it."""
    return f"{uuid.uuid4()}@datenwissenschaften.com"


def invitation(booking: Booking, uid: str, room: str, organizer: str, *, attendee: bool, method: str | None = None) -> str:
    """The call as an iCalendar object, organized by Martin, with the booker as attendee unless Martin booked it himself.

    The attendee is marked SCHEDULE-AGENT=CLIENT (RFC 6638): the service mails the invitation itself, with method
    REQUEST, and no calendar server along the Fastmail and iCloud sync sends another one.
    """
    calendar = icalendar.Calendar()
    put(calendar, "PRODID", PRODID)
    put(calendar, "VERSION", "2.0")
    if method is not None:
        put(calendar, "METHOD", method)
    event = icalendar.Event()
    put(event, "UID", uid)
    put(event, "DTSTAMP", datetime.now(UTC))
    put(event, "DTSTART", booking.start.astimezone(UTC))
    put(event, "DTEND", booking.end.astimezone(UTC))
    put(event, "SUMMARY", COPY[booking.language]["title"].format(name=booking.name, host=HOST))
    put(event, "DESCRIPTION", description(booking, room))
    put(event, "LOCATION", room)
    put(event, "URL", room)
    put(event, "STATUS", "CONFIRMED")
    put(event, "TRANSP", "OPAQUE")
    put(event, "ORGANIZER", f"mailto:{organizer}", parameters={"CN": HOST})
    if attendee:
        parameters = {"CN": booking.name, "ROLE": "REQ-PARTICIPANT", "PARTSTAT": "NEEDS-ACTION", "RSVP": "TRUE", "SCHEDULE-AGENT": "CLIENT"}
        put(event, "ATTENDEE", f"mailto:{booking.email}", parameters=parameters)
    calendar.add_component(event)
    return calendar.to_ical().decode()


def confirmation(booking: Booking, room: str, sender: str, organizer: str, request: str) -> EmailMessage:
    """The mail that carries the invitation: from the service's sender, with replies and RSVPs going to Martin."""
    copy = COPY[booking.language]
    mail = EmailMessage()
    mail["From"] = f"{HOST} <{sender}>"
    mail["Reply-To"] = organizer
    mail["To"] = booking.email
    day = booking.start.astimezone(ZoneInfo(booking.zone)).strftime(copy["day"]) + f" ({booking.zone})"
    mail["Subject"] = copy["subject"].format(host=HOST, day=day)
    mail.set_content(copy["greeting"].format(name=booking.name) + "\n\n" + description(booking, room) + f"\n\n{HOST}\n")
    mail.add_attachment(request.encode(), maintype="text", subtype="calendar", filename="invite.ics", params={"method": "REQUEST"})
    return mail
