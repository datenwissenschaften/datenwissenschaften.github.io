import pytest

from book.environment import book_environment

COMPLETE = {
    "CALDAV_URL": "https://caldav.fastmail.com/dav/",
    "CALDAV_USER": "martin@example.org",
    "CALDAV_PASSWORD": "app-password",
    "CALDAV_CALENDAR": "Calendar",
    "BOOK_HOST_TOKEN": "token",
    "TRUSTED_PROXY_IPS": "172.17.0.1, 10.0.0.0/8",
}


def test_fastmail_sends_the_invitations_and_martins_login_organizes_by_default() -> None:
    environment = book_environment(COMPLETE)

    assert (environment.invites, environment.organizer) == ("caldav", "martin@example.org")
    assert environment.trusted_proxies == ["172.17.0.1", "10.0.0.0/8"]


def test_another_of_martins_addresses_can_organize_and_mail_can_carry_the_invitations() -> None:
    environment = book_environment({**COMPLETE, "BOOK_ORGANIZER": "hello@example.org", "BOOK_INVITES": "smtp"})

    assert (environment.invites, environment.organizer) == ("smtp", "hello@example.org")


@pytest.mark.parametrize("name", list(COMPLETE))
def test_every_value_is_required(name: str) -> None:
    with pytest.raises(RuntimeError, match=name):
        book_environment({**COMPLETE, name: " "})


def test_an_unknown_way_of_inviting_is_refused() -> None:
    with pytest.raises(RuntimeError, match="BOOK_INVITES"):
        book_environment({**COMPLETE, "BOOK_INVITES": "pigeon"})
