from collections.abc import Callable
from datetime import datetime
from pathlib import Path

import anthropic
from agentic_data_analyst import (
    Analyst,
    AnswerCache,
    DailyBudget,
    Domain,
    GuardedAnalyst,
    Models,
    RateLimit,
    connect,
    network_key,
)

from ask.booking import wants_a_call
from ask.costs import (
    ANSWER_BUDGET_USD,
    BURST_RATE,
    CACHE_SECONDS,
    CACHE_SIZE,
    DAILY_BUDGET_USD,
    LIMITS,
    MODEL,
    NETWORK_RATE,
    VISITOR_RATE,
)
from ask.language import LANGUAGES, Language, language_of
from ask.pages import index_file
from ask.reply import Shown, shown

BUDGET_FILE = "budget.json"
DOMAIN = Domain(
    about=(
        "Dr. Franke Datenwissenschaften, the independent data science and AI consultancy of Dr. Martin Franke: its "
        "services, selected work, case studies, open-source repositories and how to start working together"
    ),
    mode="docs",
    sql_rules=None,
    review_rules=None,
)


class Desk:
    """One guarded analyst per language over that language's pages; the guards and the budget are shared."""

    def __init__(self, client: anthropic.AsyncAnthropic, pages: Path, state: Path, now: Callable[[], datetime]):
        models = Models(analyst=MODEL, analyst_effort="low", reviewer=MODEL, reviewer_effort="low")
        budget = DailyBudget(state / BUDGET_FILE, DAILY_BUDGET_USD, ANSWER_BUDGET_USD, now)
        burst = RateLimit(BURST_RATE)
        networks = RateLimit(NETWORK_RATE)
        self.visitors = RateLimit(VISITOR_RATE)
        self.guarded = {
            language: GuardedAnalyst(
                Analyst(client, connect(index_file(pages, language)), models, LIMITS, DOMAIN),
                budget,
                AnswerCache(CACHE_SIZE, CACHE_SECONDS),
                burst,
                networks,
            )
            for language in LANGUAGES
        }

    async def ask(self, question: str, page: Language, address: str) -> Shown:
        language = language_of(question, page)
        reply = await self.guarded[language].ask(question, self.visitors, address, network_key(address))
        return shown(reply, language, wants_a_call(question))
