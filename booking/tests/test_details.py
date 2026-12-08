from datetime import UTC, datetime

from book.app import Details


def test_a_time_zone_the_server_does_not_know_words_the_mail_in_utc() -> None:
    details = Details(start=datetime(2026, 12, 9, 8, tzinfo=UTC), name="Ada", email="ada@example.com", locale="en", zone="Mars/Olympus")

    assert details.zone == "UTC"


def test_a_known_time_zone_is_kept() -> None:
    details = Details(start=datetime(2026, 12, 9, 8, tzinfo=UTC), name="Ada", email="ada@example.com", locale="en", zone="Europe/Berlin")

    assert details.zone == "Europe/Berlin"
