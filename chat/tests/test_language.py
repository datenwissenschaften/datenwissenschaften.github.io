import pytest

from ask.booking import wants_a_call
from ask.language import language_of


@pytest.mark.parametrize(
    ("question", "language"),
    [
        ("Was kostet ein Projekt mit Ihnen?", "de"),
        ("Bieten Sie Schulungen zu MLOps an?", "de"),
        ("How much does a project cost?", "en"),
        ("Do you work with Databricks?", "en"),
    ],
)
def test_the_question_decides_its_language(question: str, language: str) -> None:
    assert language_of(question, "en" if language == "de" else "de") == language


@pytest.mark.parametrize("page", ["en", "de"])
def test_the_page_decides_when_the_question_says_too_little(page: str) -> None:
    assert language_of("hi", "de" if page == "de" else "en") == page


@pytest.mark.parametrize(
    "question",
    [
        "Can I hire you for a data platform?",
        "What are your prices?",
        "Could we work together on an LLM project?",
        "Was kostet ein Projekt?",
        "Wie läuft die Zusammenarbeit ab?",
        "Haben Sie im Januar Kapazität für eine Beratung?",
        "Kannst du uns beim Aufbau einer Datenplattform helfen?",
        "Können Sie unser Team bei MLOps unterstützen?",
        "Can you help us build a data platform?",
        "Could you support our team with experimentation?",
    ],
)
def test_hiring_projects_prices_and_working_together_want_a_call(question: str) -> None:
    assert wants_a_call(question)


@pytest.mark.parametrize("question", ["What is ops-gate?", "Was macht kanso-runner?", "Where did Martin study?"])
def test_other_questions_do_not(question: str) -> None:
    assert not wants_a_call(question)


@pytest.mark.parametrize("page", ["en", "de"])
def test_a_question_without_words_takes_the_page_language(page: str) -> None:
    assert language_of("???", "de" if page == "de" else "en") == page
