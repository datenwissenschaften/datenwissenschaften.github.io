import os
from datetime import UTC, datetime

from caldav.davclient import DAVClient
from fastapi import FastAPI

from book.app import create_app
from book.calendar import CalDavCalendar
from book.environment import book_environment
from book.mail import SmtpMailer


def utc_now() -> datetime:
    return datetime.now(UTC)


def app() -> FastAPI:
    environment = book_environment(os.environ)
    client = DAVClient(url=environment.caldav_url, username=environment.caldav_user, password=environment.caldav_password, timeout=15)
    calendar = CalDavCalendar(client, environment.caldav_calendar)
    return create_app(
        calendar,
        SmtpMailer(environment.caldav_user, environment.caldav_password),
        utc_now,
        organizer=environment.organizer,
        own=frozenset({environment.organizer, environment.caldav_user}),
        invites=environment.invites,
        host_token=environment.host_token,
        trusted_proxies=environment.trusted_proxies,
    )
