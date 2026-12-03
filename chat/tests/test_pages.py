from pathlib import Path

from conftest import write_site

from ask.pages import markdown, site_pages


def test_each_language_gets_its_own_pages(tmp_path: Path) -> None:
    write_site(tmp_path)

    pages = site_pages(tmp_path)

    assert [page.url for page in pages["en"]] == [
        "https://www.datenwissenschaften.com/en/services",
        "https://www.datenwissenschaften.com/en/open-source",
    ]
    assert [page.url for page in pages["de"]] == [
        "https://www.datenwissenschaften.com/de/leistungen",
        "https://www.datenwissenschaften.com/de/open-source",
    ]


def test_a_page_is_its_main_content_with_a_one_line_title() -> None:
    html = (
        "<nav>Menu</nav><main><h1>Data Science &amp;<br><em>AI Consulting</em></h1>"
        '<img alt="x" src="a.webp"><p>Text with <a href="/en">a link</a>.</p></main>'
    )

    found = markdown(html)

    assert found.strip().startswith("# Data Science & AI Consulting")
    assert "Text with a link." in found
    assert "Menu" not in found
    assert "a.webp" not in found
