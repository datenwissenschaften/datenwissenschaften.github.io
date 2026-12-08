import json
from pathlib import Path

import pytest
from agentic_data_analyst import RateLimit
from conftest import NOW

from ask.desk import BUDGET_FILE, Desk

VISITOR = "203.0.113.7"


async def test_a_german_question_is_answered_from_the_german_pages_with_the_booking_link(desk: Desk) -> None:
    shown = await desk.ask("Was kostet ein Projekt mit Ihnen?", "en", VISITOR)

    assert shown.outcome == "answered"
    assert shown.language == "de"
    assert [page.url for page in shown.pages] == ["https://www.datenwissenschaften.com/de/leistungen"]
    assert shown.book_call is not None
    assert (shown.book_call.title, shown.book_call.url) == ("Termin vereinbaren", "https://www.datenwissenschaften.com/de/kontakt#book")


async def test_an_english_question_cites_the_english_page_without_the_booking_link(desk: Desk) -> None:
    shown = await desk.ask("What does ops-gate give agents?", "de", VISITOR)

    assert shown.language == "en"
    assert [page.url for page in shown.pages] == ["https://www.datenwissenschaften.com/en/case-study"]
    assert shown.text.startswith("From [Case studies](https://www.datenwissenschaften.com/en/case-study)")
    assert shown.book_call is None


async def test_a_guard_answers_in_the_language_of_the_question(desk: Desk) -> None:
    shown = await desk.ask("Ist " + "sehr " * 80 + "lange Fragen erlaubt?", "en", VISITOR)

    assert shown.outcome == "invalid"
    assert shown.text == "Bitte stellen Sie eine Frage mit höchstens 300 Zeichen."


async def test_one_visitor_over_the_limit_is_told_to_wait(desk: Desk) -> None:
    desk.visitors = RateLimit("1/hour")
    await desk.ask("What does ops-gate give agents?", "en", VISITOR)

    shown = await desk.ask("Where does a project start?", "en", VISITOR)

    assert shown.outcome == "rate_limited"
    assert shown.book_call is not None


async def test_the_day_budget_holds_once_it_is_spent(desk: Desk, tmp_path: Path) -> None:
    (tmp_path / "state").mkdir()
    (tmp_path / "state" / BUDGET_FILE).write_text(json.dumps({"day": NOW.date().isoformat(), "spent_usd": 2.0}))

    shown = await desk.ask("Welche Leistungen bieten Sie an?", "de", VISITOR)

    assert shown.outcome == "budget"
    assert shown.text == "Die Fragen für heute sind aufgebraucht. Bitte kommen Sie morgen wieder."


async def test_a_repeated_question_is_answered_from_the_cache(desk: Desk) -> None:
    await desk.ask("What does ops-gate give agents?", "en", VISITOR)

    shown = await desk.ask("what does  ops-gate give agents?", "en", "198.51.100.2")

    assert shown.outcome == "cached"


@pytest.mark.parametrize("address", ["not-an-address"])
async def test_an_address_that_is_no_ip_is_refused(desk: Desk, address: str) -> None:
    with pytest.raises(ValueError):
        await desk.ask("What is ops-gate?", "en", address)
