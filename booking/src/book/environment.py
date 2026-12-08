from collections.abc import Mapping
from dataclasses import dataclass

REQUIRED = {
    "caldav_url": "CALDAV_URL",
    "caldav_user": "CALDAV_USER",
    "caldav_password": "CALDAV_PASSWORD",
    "smtp_host": "SMTP_HOST",
    "smtp_port": "SMTP_PORT",
    "smtp_user": "SMTP_USER",
    "smtp_password": "SMTP_PASSWORD",
    "smtp_from": "SMTP_FROM",
    "host_token": "BOOK_HOST_TOKEN",
    "trusted_proxies": "TRUSTED_PROXY_IPS",
}
# The calendar the bookings go into; all of Martin's calendars block slots.
BOOKINGS_CALENDAR = "Datenwissenschaften"


@dataclass(frozen=True, slots=True)
class BookEnvironment:
    caldav_url: str
    caldav_user: str
    caldav_password: str
    # The display name of the calendar that receives the bookings (CALDAV_CALENDAR).
    caldav_calendar: str
    smtp_host: str
    smtp_port: int
    # STARTTLS on SMTP_PORT (SMTP_USE_TLS=true), as Martin's other apps send.
    smtp_use_tls: bool
    smtp_user: str
    smtp_password: str
    # The address the invitations come from; replies go to the organizer.
    smtp_from: str
    # The host's timer sends it to ask whether the meeting room should run.
    host_token: str
    # The reverse proxy's addresses, comma-separated; only their X-Forwarded-For is believed.
    trusted_proxies: list[str]
    # The address bookings are organized by; Martin's CalDAV login unless BOOK_ORGANIZER names another of his addresses.
    organizer: str


def book_environment(environment: Mapping[str, str]) -> BookEnvironment:
    missing = [name for name in REQUIRED.values() if not environment.get(name, "").strip()]
    if missing:
        raise RuntimeError(f"Book needs {', '.join(missing)}")
    port = environment["SMTP_PORT"].strip()
    if not port.isdigit():
        raise RuntimeError("SMTP_PORT is a port number")
    user = environment["CALDAV_USER"].strip()
    return BookEnvironment(
        caldav_url=environment["CALDAV_URL"].strip(),
        caldav_user=user,
        caldav_password=environment["CALDAV_PASSWORD"],
        caldav_calendar=environment.get("CALDAV_CALENDAR", "").strip() or BOOKINGS_CALENDAR,
        smtp_host=environment["SMTP_HOST"].strip(),
        smtp_port=int(port),
        smtp_use_tls=environment.get("SMTP_USE_TLS", "true").strip().lower() in ("1", "true", "yes"),
        smtp_user=environment["SMTP_USER"].strip(),
        smtp_password=environment["SMTP_PASSWORD"],
        smtp_from=environment["SMTP_FROM"].strip(),
        host_token=environment["BOOK_HOST_TOKEN"].strip(),
        trusted_proxies=[address.strip() for address in environment["TRUSTED_PROXY_IPS"].split(",")],
        organizer=environment.get("BOOK_ORGANIZER", "").strip() or user,
    )
