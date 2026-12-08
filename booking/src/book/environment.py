from collections.abc import Mapping
from dataclasses import dataclass
from typing import Literal

REQUIRED = {
    "caldav_url": "CALDAV_URL",
    "caldav_user": "CALDAV_USER",
    "caldav_password": "CALDAV_PASSWORD",
    "caldav_calendar": "CALDAV_CALENDAR",
    "host_token": "BOOK_HOST_TOKEN",
    "trusted_proxies": "TRUSTED_PROXY_IPS",
}
Invites = Literal["caldav", "smtp"]


@dataclass(frozen=True, slots=True)
class BookEnvironment:
    caldav_url: str
    caldav_user: str
    caldav_password: str
    # The display name of the calendar that both blocks slots and receives the bookings.
    caldav_calendar: str
    # The host's timer sends it to ask whether the meeting room should run.
    host_token: str
    # The reverse proxy's addresses, comma-separated; only their X-Forwarded-For is believed.
    trusted_proxies: list[str]
    # The address bookings are organized by; Martin's login unless BOOK_ORGANIZER names another of his addresses.
    organizer: str
    # Who sends the invitation: Fastmail's CalDAV scheduling, or the service by mail (BOOK_INVITES=smtp).
    invites: Invites


def book_environment(environment: Mapping[str, str]) -> BookEnvironment:
    missing = [name for name in REQUIRED.values() if not environment.get(name, "").strip()]
    if missing:
        raise RuntimeError(f"Book needs {', '.join(missing)}")
    invites = environment.get("BOOK_INVITES", "caldav").strip() or "caldav"
    if invites not in ("caldav", "smtp"):
        raise RuntimeError("BOOK_INVITES is caldav or smtp")
    user = environment["CALDAV_USER"].strip()
    return BookEnvironment(
        caldav_url=environment["CALDAV_URL"].strip(),
        caldav_user=user,
        caldav_password=environment["CALDAV_PASSWORD"],
        caldav_calendar=environment["CALDAV_CALENDAR"].strip(),
        host_token=environment["BOOK_HOST_TOKEN"].strip(),
        trusted_proxies=[address.strip() for address in environment["TRUSTED_PROXY_IPS"].split(",")],
        organizer=environment.get("BOOK_ORGANIZER", "").strip() or user,
        invites="smtp" if invites == "smtp" else "caldav",
    )
