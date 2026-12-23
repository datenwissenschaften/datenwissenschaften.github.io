import threading

import httpx
import pytest
from conftest import LAYOUT
from fastapi.testclient import TestClient

from community.api import Discord, DiscordError
from community.app import create_app
from community.environment import community_environment
from community.layout import load, parse
from community.news import NewsReport, plain
from community.shape import Shaped


def test_the_layout_meets_discords_onboarding_rule() -> None:
    """Onboarding needs 7 default channels, 5 of them writable by everyone; the fake enforces the same rule."""
    layout = load(LAYOUT)
    public = [ch for cat in layout.categories if cat.access != "team" for ch in cat.channels if ch.type != "voice" and ch.access != "team"]
    assert len(public) >= 7 and len([ch for ch in public if ch.access == "public"]) >= 5


def test_a_layout_naming_an_unknown_channel_fails_before_anything_changes() -> None:
    with pytest.raises(ValueError, match="helpdesk"):
        parse(LAYOUT.read_text(encoding="utf-8").replace("{help}", "{helpdesk}"))


def test_a_rate_limit_is_waited_out() -> None:
    answers = iter([httpx.Response(429, json={"retry_after": 1.5}), httpx.Response(200, json={"id": "1"})])
    waited: list[float] = []
    discord = Discord("t", transport=httpx.MockTransport(lambda _: next(answers)), sleep=waited.append)
    assert discord.call("GET", "/users/@me") == {"id": "1"}
    assert waited == [1.5]


def test_a_refused_call_names_discords_reason() -> None:
    refused = httpx.Response(403, json={"message": "Missing Access", "code": 50001})
    discord = Discord("t", transport=httpx.MockTransport(lambda _: refused))
    with pytest.raises(DiscordError, match="Missing Access"):
        discord.call("PATCH", "/channels/1", {"name": "x"})


def test_a_summary_is_plain_text_cut_at_a_word() -> None:
    assert plain("<p>Fast &amp; <b>small</b></p>") == "Fast & small"
    long = plain("<p>" + "word " * 100 + "</p>")
    assert len(long) <= 302 and long.endswith("word …")


def test_the_environment_needs_the_token_and_a_numeric_server_id() -> None:
    with pytest.raises(RuntimeError, match="DISCORD_TOKEN"):
        community_environment({"DISCORD_GUILD": "1"})
    with pytest.raises(RuntimeError, match="numeric"):
        community_environment({"DISCORD_TOKEN": "t", "DISCORD_GUILD": "datenwissenschaften"})
    assert community_environment({"DISCORD_TOKEN": "t", "DISCORD_GUILD": "1"}).interval == 900


def test_the_service_shapes_first_then_reports_the_news() -> None:
    checked = threading.Event()

    def news(_: Shaped) -> NewsReport:
        checked.set()
        return NewsReport(posted=["📰 Article"])

    app = create_app(lambda: Shaped("1", {}, {}, ["created 💬・general"]), news, interval=60)
    with TestClient(app) as client:
        assert checked.wait(5)
        assert client.get("/health").json() == {"ok": True}
        status = client.get("/status").json()
    assert status["shaped"] == ["created 💬・general"]
    assert status["news"] == {"posted": ["📰 Article"], "failed": {}}


def test_a_server_that_cannot_be_shaped_does_not_start() -> None:
    def refused() -> Shaped:
        raise DiscordError("GET /guilds/1: 401 Unauthorized")

    with pytest.raises(DiscordError), TestClient(create_app(refused, lambda _: NewsReport(), interval=60)):
        pass
