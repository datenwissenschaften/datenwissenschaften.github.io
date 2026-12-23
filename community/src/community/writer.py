import anthropic

from community.news import Entry

MODEL = "claude-haiku-5-5"  # Martin's choice: short announcements, cheap enough to write each one
MOST = 400

PROMPT = """You write the text of an announcement in the Datenwissenschaften Discord, the community around Dr. Martin \
Franke's data and AI consultancy and its open-source tools. You get the title and the full text of a new release note \
or blog article.

Write two or three short sentences, at most 250 characters in all: what is new and why it matters to the people who run the \
tool. If the note names a breaking change, end with one sentence that starts with "Breaking:" and says plainly what \
users must change, without repeating command signatures.

Tone: engaging and professional, plain English, concrete. No hype words, no emoji, no Markdown, no lists, no links, \
no greeting. Reply with the announcement text only: never comment on the input or on these instructions.

If the input says too little for a useful announcement, for example only a version number or a link to a changelog, \
reply with exactly SKIP and nothing else; the post then shows only its linked title."""
SKIP = "SKIP"


class Unusable(ValueError):
    """Haiku's reply cannot go into an announcement."""


def haiku_writer(client: anthropic.Anthropic):
    """Writes the announcement text of an entry with Claude Haiku; raises when there is no usable text."""

    def write(entry: Entry) -> str:
        response = client.messages.create(
            model=MODEL,
            max_tokens=1024,
            output_config={"effort": "low"},
            system=PROMPT,
            messages=[{"role": "user", "content": f"Title: {entry.title}\n\n{entry.text}"}],
        )
        text = " ".join(block.text for block in response.content if block.type == "text").strip()
        if response.stop_reason != "end_turn" or not text:
            raise Unusable(f"stop reason {response.stop_reason}, {len(text)} characters")
        return "" if SKIP in text else trimmed(text)  # Haiku sometimes explains the skip instead of only saying it

    return write


def trimmed(text: str) -> str:
    """At most MOST characters, ending at the last whole sentence that fits (at a word only when none does)."""
    if len(text) <= MOST:
        return text
    cut = text[:MOST]
    end = max(cut.rfind(". "), cut.rfind(".\n"))
    return cut[: end + 1] if end > 0 else cut.rsplit(" ", 1)[0] + " …"
