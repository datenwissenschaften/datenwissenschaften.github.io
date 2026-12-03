import json
from collections.abc import Iterator
from datetime import UTC, datetime
from pathlib import Path
from typing import Any, cast

import anthropic
import pytest
from altcha import Payload, solve_challenge  # pyright: ignore[reportUnknownVariableType]
from altcha.v2 import Challenge
from anthropic.types.beta import BetaMessage
from fastapi import FastAPI
from fastapi.testclient import TestClient

from ask.app import create_app
from ask.costs import MODEL
from ask.desk import Desk
from ask.pages import index_site
from ask.proof import ProofOfWork

ALTCHA_KEY = "test-altcha-key"
PROXY = "testclient"
NOW = datetime(2026, 12, 3, 12, tzinfo=UTC)
SITE = {
    "en/services": ("Services", "Data platforms, applied machine learning and MLOps. Projects start with a free initial call."),
    "en/open-source": ("Open source", "ops-gate gives agents allowlisted root commands with a human approval."),
    "de/leistungen": ("Leistungen", "Datenplattformen, Machine Learning und MLOps. Projekte beginnen mit einem kostenlosen Erstgespräch."),
    "de/open-source": ("Open Source", "ops-gate gibt Agenten freigegebene Root-Befehle mit der Freigabe eines Menschen."),
}


class FakeMessages:
    """A model that searches the pages for the question, then answers citing the first page it found."""

    def __init__(self) -> None:
        self.calls = 0

    async def create(self, **request: Any) -> BetaMessage:
        self.calls += 1
        latest = request["messages"][-1]["content"]
        if isinstance(latest, str):
            block = {"type": "tool_use", "id": f"call-{self.calls}", "name": "search_docs", "input": {"query": latest}}
            return message([block], "tool_use")
        passages = json.loads(latest[0]["content"])
        text = f"From [{passages[0]['title']}]({passages[0]['url']}): {passages[0]['text']}"
        return message([{"type": "text", "text": text}], "end_turn")


class FakeClient:
    def __init__(self) -> None:
        self.beta = type("Beta", (), {"messages": FakeMessages()})()


def message(content: list[dict[str, Any]], stop_reason: str) -> BetaMessage:
    return BetaMessage.model_validate(
        {
            "id": "msg",
            "type": "message",
            "role": "assistant",
            "model": MODEL,
            "content": content,
            "stop_reason": stop_reason,
            "stop_sequence": None,
            "usage": {"input_tokens": 100, "output_tokens": 50},
        }
    )


def write_site(dist: Path) -> None:
    locs = "".join(f"<url><loc>https://www.datenwissenschaften.com/{path}</loc></url>" for path in SITE)
    sitemap = f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{locs}</urlset>'
    (dist / "sitemap.xml").parent.mkdir(parents=True, exist_ok=True)
    (dist / "sitemap.xml").write_text(sitemap, encoding="utf-8")
    for path, (title, text) in SITE.items():
        page = dist / path / "index.html"
        page.parent.mkdir(parents=True)
        page.write_text(f"<html><body><nav>Menu</nav><main><h1>{title}</h1><p>{text}</p></main></body></html>", encoding="utf-8")


def solved(client: TestClient) -> str:
    challenge = Challenge.from_dict(client.get("/api/challenge").json())  # pyright: ignore[reportUnknownMemberType]
    solution = solve_challenge(challenge)
    assert solution is not None
    return Payload(challenge, solution).to_base64()


@pytest.fixture
def pages(tmp_path: Path) -> Path:
    dist = tmp_path / "dist"
    write_site(dist)
    index_site(dist, tmp_path / "pages")
    return tmp_path / "pages"


@pytest.fixture
def desk(pages: Path, tmp_path: Path) -> Desk:
    return Desk(cast(anthropic.AsyncAnthropic, FakeClient()), pages, tmp_path / "state", lambda: NOW)


@pytest.fixture
def app(desk: Desk) -> FastAPI:
    return create_app(desk, ProofOfWork(ALTCHA_KEY), [PROXY])


@pytest.fixture
def client(app: FastAPI) -> Iterator[TestClient]:
    with TestClient(app) as client:
        yield client
