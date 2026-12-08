from agentic_data_analyst import Reply
from agentic_data_analyst.guarded import Outcome
from pydantic import BaseModel

from ask.booking import BOOKING_URLS, LABELS
from ask.costs import MAX_QUESTION_CHARS
from ask.language import Language

# What a visitor reads when a guard answers instead of the model, or the model could not finish.
GUARDED: dict[Language, dict[Outcome | None, str]] = {
    "en": {
        "invalid": f"Please ask a question of at most {MAX_QUESTION_CHARS} characters.",
        "rate_limited": "You have asked a lot of questions. Please try again later.",
        "network_limited": "Many questions came from your network. Please try again later.",
        "burst": "Many people are asking right now. Please try again in a minute.",
        "hour_budget": "The assistant is busy right now. Please try again in a few minutes.",
        "budget": "Today's questions are used up. Please come back tomorrow.",
        "unavailable": "The assistant cannot answer right now. Please try again in a moment.",
        None: "Sorry, I could not finish this answer. Please ask a narrower question.",
    },
    "de": {
        "invalid": f"Bitte stellen Sie eine Frage mit höchstens {MAX_QUESTION_CHARS} Zeichen.",
        "rate_limited": "Sie haben schon viele Fragen gestellt. Bitte versuchen Sie es später noch einmal.",
        "network_limited": "Aus Ihrem Netzwerk kamen viele Fragen. Bitte versuchen Sie es später noch einmal.",
        "burst": "Gerade fragen sehr viele. Bitte versuchen Sie es in einer Minute noch einmal.",
        "hour_budget": "Der Assistent ist gerade ausgelastet. Bitte versuchen Sie es in ein paar Minuten noch einmal.",
        "budget": "Die Fragen für heute sind aufgebraucht. Bitte kommen Sie morgen wieder.",
        "unavailable": "Der Assistent kann gerade nicht antworten. Bitte versuchen Sie es gleich noch einmal.",
        None: "Leider konnte ich diese Antwort nicht abschließen. Bitte stellen Sie eine engere Frage.",
    },
}


class Link(BaseModel):
    title: str
    url: str


class Shown(BaseModel):
    text: str
    outcome: Outcome
    language: Language
    # The pages the answer cites, each once.
    pages: list[Link]
    # The site's booking link, for questions about hiring, a project, prices or working together.
    book_call: Link | None


def shown(reply: Reply, language: Language, call: bool) -> Shown:
    answer = reply.answer
    book_call = Link(title=LABELS[language], url=BOOKING_URLS[language]) if call else None
    if answer is None:
        return Shown(text=GUARDED[language][reply.outcome], outcome=reply.outcome, language=language, pages=[], book_call=book_call)
    if not answer.complete:
        return Shown(text=GUARDED[language][None], outcome=reply.outcome, language=language, pages=[], book_call=book_call)
    cited = {passage.url: passage.title for passage in answer.passages if passage.url in answer.text}
    pages = [Link(title=title, url=url) for url, title in cited.items()]
    return Shown(text=answer.text, outcome=reply.outcome, language=language, pages=pages, book_call=book_call)
