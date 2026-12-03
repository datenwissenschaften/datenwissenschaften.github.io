import sys
import xml.etree.ElementTree as ElementTree
from pathlib import Path
from urllib.parse import urlparse

from agentic_data_analyst import Page, index_docs
from bs4 import BeautifulSoup
from markdownify import markdownify  # pyright: ignore[reportUnknownVariableType]

from ask.language import LANGUAGES, Language

SITE_URL = "https://www.datenwissenschaften.com"
SITEMAP = "sitemap.xml"
SITEMAP_LOC = "{http://www.sitemaps.org/schemas/sitemap/0.9}loc"
STEMMERS: dict[Language, str] = {"en": "porter", "de": "german"}
# Nothing in these says anything a visitor could ask about.
HIDDEN = ["script", "style", "svg", "img", "picture", "video", "iframe", "button"]
HEADINGS = ["h1", "h2", "h3", "h4", "h5", "h6"]


def index_file(folder: Path, language: Language) -> Path:
    return folder / f"{language}.duckdb"


def page_language(url: str) -> Language:
    return "de" if urlparse(url).path.startswith("/de") else "en"


def markdown(html: str) -> str:
    """The page's <main> as Markdown, its H1 first; headings flattened to one line so they stay headings."""
    main = BeautifulSoup(html, "html.parser").find("main")
    if main is None:
        raise ValueError("The page has no <main>")
    for tag in main.find_all(HIDDEN):
        tag.decompose()
    for heading in main.find_all(HEADINGS):
        heading.string = heading.get_text(" ", strip=True)
    return markdownify(str(main), heading_style="ATX", strip=["a"])


def site_pages(dist: Path) -> dict[Language, list[Page]]:
    """Every page of the sitemap from the prerendered site, by language."""
    urls = [loc.text for loc in ElementTree.parse(dist / SITEMAP).getroot().iter(SITEMAP_LOC) if loc.text]
    pages: dict[Language, list[Page]] = {language: [] for language in LANGUAGES}
    for url in urls:
        html = (dist / urlparse(url).path.lstrip("/") / "index.html").read_text(encoding="utf-8")
        pages[page_language(url)].append(Page(url, markdown(html)))
    return pages


def index_site(dist: Path, folder: Path) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    for language, pages in site_pages(dist).items():
        index_docs(index_file(folder, language), pages, STEMMERS[language])


if __name__ == "__main__":
    index_site(Path(sys.argv[1]), Path(sys.argv[2]))
