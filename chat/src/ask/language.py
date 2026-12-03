from typing import Literal, cast

# py3langid ships no type information.
from py3langid.langid import MODEL_FILE, LanguageIdentifier  # pyright: ignore[reportMissingTypeStubs]

Language = Literal["en", "de"]
LANGUAGES: tuple[Language, ...] = ("en", "de")
# Below this, a short question such as "Hi" says too little; the page the visitor reads decides.
CONFIDENT = 0.8

_identifier = LanguageIdentifier.from_model_file(MODEL_FILE, norm_probs=True)  # pyright: ignore[reportUnknownMemberType]
_identifier.set_languages(list(LANGUAGES))  # pyright: ignore[reportUnknownMemberType]


def language_of(question: str, page: Language) -> Language:
    found, probability = cast(tuple[str, float], _identifier.classify(question))  # pyright: ignore[reportUnknownMemberType]
    if probability >= CONFIDENT:
        for language in LANGUAGES:
            if found == language:
                return language
    return page
