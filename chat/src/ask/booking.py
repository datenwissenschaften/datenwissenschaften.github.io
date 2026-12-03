import re

from ask.language import Language

# The site's booking target: the hero, the contact page and the closing call to action all open this calendar.
BOOKING_URL = "https://calendly.com/datenwissenschaften"
LABELS: dict[Language, str] = {"en": "Book a call", "de": "Termin vereinbaren"}
# Hiring, a project, prices or working together, in English and German; word starts, so plurals and compounds count.
TOPICS = re.compile(
    r"\b(hir|employ|contract|freelanc|project|engag|pric|cost|rate|fee|budget|quote|offer|availab|collaborat|"
    r"consult|work together|working together|work with you|book|call|"
    r"(can|could|would) you (help|support)|help (us|me|our)|support (us|me|our)|"
    r"beauftrag|helfen|unterstütz|einstell|anstell|projekt|preis|kosten|tagessatz|stundensatz|honorar|angebot|verfügbar|"
    r"zusammenarbeit|zusammen arbeiten|beratung|termin|gespräch|buchen)",
    re.IGNORECASE,
)


def wants_a_call(question: str) -> bool:
    return TOPICS.search(question) is not None
