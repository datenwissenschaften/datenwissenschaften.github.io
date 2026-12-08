import secrets
import threading
from collections.abc import Callable
from datetime import datetime
from typing import Annotated
from zoneinfo import available_timezones

from fastapi import FastAPI, Header, HTTPException, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from limits import parse
from limits.storage import MemoryStorage
from limits.strategies import MovingWindowRateLimiter
from loguru import logger
from pydantic import AwareDatetime, BaseModel, ConfigDict, EmailStr, Field, StringConstraints, field_validator
from uvicorn.middleware.proxy_headers import ProxyHeadersMiddleware

from book import room, slots
from book.calendar import Calendar, CalendarUnavailable
from book.invite import Booking, Language, confirmation, invitation, new_room, new_uid
from book.mail import Mailer
from book.rules import BOOKING_RATE, BOOKINGS_PER_DAY, CALL, SITE_URL, SLOTS_RATE, ZONE

ZONES = frozenset(available_timezones())
# A name is one line; a message may break lines but holds no other control characters.
ONE_LINE = r"^[^\x00-\x1f\x7f]*$"
NO_CONTROL = r"^[^\x00-\x08\x0b\x0c\x0e-\x1f\x7f]*$"


class Slots(BaseModel):
    zone: str
    minutes: int
    # Starts in UTC; the browser shows them in the visitor's own time zone.
    slots: list[datetime]


class Details(BaseModel):
    model_config = ConfigDict(extra="forbid")

    start: AwareDatetime
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100, pattern=ONE_LINE)]
    email: Annotated[EmailStr, StringConstraints(max_length=254)]
    message: Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000, pattern=NO_CONTROL)] = ""
    locale: Language
    zone: str = "UTC"
    # The honeypot: hidden from people, so only a bot fills it in.
    website: Annotated[str, Field(max_length=200)] = ""

    @field_validator("zone")
    @classmethod
    def known_zone(cls, zone: str) -> str:
        # It only words the confirmation mail, so a zone the server does not know falls back to UTC.
        return zone if zone in ZONES else "UTC"


class Booked(BaseModel):
    start: datetime
    end: datetime
    room: str


class RoomState(BaseModel):
    model_config = ConfigDict(extra="forbid")

    running: bool
    # Jicofo's participant count; None when Jitsi is down or its count could not be read.
    participants: Annotated[int, Field(ge=0)] | None


class RoomAction(BaseModel):
    action: room.Action


def create_app(
    calendar: Calendar,
    mailer: Mailer,
    now: Callable[[], datetime],
    *,
    organizer: str,
    sender: str,
    own: frozenset[str],
    host_token: str,
    trusted_proxies: list[str],
) -> FastAPI:
    """own: Martin's addresses; a booking from one of them has no attendee and sends no invitation."""
    app = FastAPI(title="Book", docs_url=None, redoc_url=None, openapi_url=None)
    app.add_middleware(CORSMiddleware, allow_origins=[SITE_URL], allow_methods=["GET", "POST"], allow_headers=["Content-Type"])
    # The visitor's address comes from X-Forwarded-For only when the reverse proxy itself sent the request.
    app.add_middleware(ProxyHeadersMiddleware, trusted_hosts=trusted_proxies)
    limiter = MovingWindowRateLimiter(MemoryStorage())
    looking, booking, daily = parse(SLOTS_RATE), parse(BOOKING_RATE), parse(BOOKINGS_PER_DAY)
    # Checking a slot and writing it happen under one lock, so two bookings of one slot cannot both pass the check.
    writing = threading.Lock()
    own_addresses = frozenset(address.casefold() for address in own)

    def visitor(request: Request) -> str:
        if request.client is None:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="The visitor's address is unknown")
        return request.client.host

    def free_slots() -> list[datetime]:
        moment = now()
        try:
            return slots.open_slots(moment, calendar.events(*slots.searched(moment)))
        except CalendarUnavailable as error:
            logger.error(f"Book: the calendar is unavailable: {error}")
            raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="The calendar is unavailable") from error

    def health() -> dict[str, str]:
        return {"status": "ok"}

    def offered(request: Request, response: Response) -> Slots:
        if not limiter.hit(looking, "slots", visitor(request)):
            raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many requests")
        response.headers["Cache-Control"] = "no-store"
        return Slots(zone=ZONE.key, minutes=int(CALL.total_seconds() // 60), slots=free_slots())

    def book(details: Details, request: Request, response: Response) -> Booked:
        if not limiter.hit(booking, "book", visitor(request)):
            raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many bookings")
        if details.website:
            logger.info("Book: the honeypot caught a booking")
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid request")
        if not limiter.test(daily, "book"):
            raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many bookings today")
        call = Booking(details.start, details.name, str(details.email), details.message, details.locale, details.zone)
        attendee = call.email.casefold() not in own_addresses
        link, uid = new_room(), new_uid()
        with writing:
            if call.start not in free_slots():
                raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This time is not free")
            try:
                calendar.add(invitation(call, uid, link, organizer, attendee=attendee))
            except CalendarUnavailable as error:
                logger.error(f"Book: the booking could not be written: {error}")
                raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="The calendar is unavailable") from error
            if attendee:
                request_ics = invitation(call, uid, link, organizer, attendee=True, method="REQUEST")
                try:
                    mailer.send(confirmation(call, link, sender, organizer, request_ics))
                except OSError as error:
                    # A booking the booker never hears of only blocks the slot: it is taken back out of the calendar.
                    logger.error(f"Book: the invitation could not be mailed, so the booking is undone: {error}")
                    undo(uid)
                    raise HTTPException(
                        status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="The invitation could not be sent"
                    ) from error
        limiter.hit(daily, "book")
        logger.info(f"Book: a {call.language} call was booked for {call.start.isoformat()}")
        response.status_code = status.HTTP_201_CREATED
        return Booked(start=call.start, end=call.end, room=link)

    def undo(uid: str) -> None:
        try:
            calendar.remove(uid)
        except CalendarUnavailable as error:
            logger.error(f"Book: the unsent booking {uid} stays in the calendar: {error}")

    def room_action(state: RoomState, authorization: Annotated[str, Header()] = "") -> RoomAction:
        if not secrets.compare_digest(authorization.encode(), f"Bearer {host_token}".encode()):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Unauthorized")
        moment = now()
        try:
            events = calendar.events(*room.searched(moment))
        except CalendarUnavailable as error:
            logger.error(f"Book: the calendar is unavailable: {error}")
            raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="The calendar is unavailable") from error
        return RoomAction(action=room.action(moment, events, state.running, state.participants))

    app.add_api_route("/health", health, methods=["GET"])
    app.add_api_route("/api/slots", offered, methods=["GET"])
    app.add_api_route("/api/bookings", book, methods=["POST"], status_code=status.HTTP_201_CREATED)
    app.add_api_route("/api/room", room_action, methods=["POST"])
    return app
