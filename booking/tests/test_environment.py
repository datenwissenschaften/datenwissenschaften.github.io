import pytest

from book.environment import book_environment

COMPLETE = {
    "CALDAV_URL": "https://caldav.fastmail.com/dav/",
    "CALDAV_USER": "martin@example.org",
    "CALDAV_PASSWORD": "app-password",
    "SMTP_HOST": "smtp.example.org",
    "SMTP_PORT": "587",
    "SMTP_USER": "admin@example.org",
    "SMTP_PASSWORD": "smtp-password",
    "SMTP_FROM": "admin@example.org",
    "BOOK_HOST_TOKEN": "token",
    "TRUSTED_PROXY_IPS": "172.17.0.1, 10.0.0.0/8",
}


def test_bookings_go_to_datenwissenschaften_organized_by_martins_login_and_mail_uses_starttls() -> None:
    environment = book_environment(COMPLETE)

    assert (environment.caldav_calendar, environment.organizer) == ("Datenwissenschaften", "martin@example.org")
    assert (environment.smtp_port, environment.smtp_use_tls, environment.smtp_from) == (587, True, "admin@example.org")
    assert environment.trusted_proxies == ["172.17.0.1", "10.0.0.0/8"]


def test_the_calendar_the_organizer_and_tls_can_be_set() -> None:
    environment = book_environment(
        {**COMPLETE, "CALDAV_CALENDAR": " Work ", "BOOK_ORGANIZER": "hello@example.org", "SMTP_USE_TLS": "false"}
    )

    assert (environment.caldav_calendar, environment.organizer, environment.smtp_use_tls) == ("Work", "hello@example.org", False)


@pytest.mark.parametrize("name", list(COMPLETE))
def test_every_value_is_required(name: str) -> None:
    with pytest.raises(RuntimeError, match=name):
        book_environment({**COMPLETE, name: " "})


def test_a_port_is_a_number() -> None:
    with pytest.raises(RuntimeError, match="SMTP_PORT"):
        book_environment({**COMPLETE, "SMTP_PORT": "submission"})
