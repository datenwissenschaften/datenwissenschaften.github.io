import asyncio
import json
import threading
from collections.abc import AsyncIterator
from datetime import UTC, datetime
from typing import Any

import anthropic
import httpx
import httpx2
import pytest
from conftest import LAYOUT
from fastapi.testclient import TestClient

from community.api import Discord, DiscordError
from community.app import create_app
from community.environment import community_environment
from community.layout import load, parse
from community.news import Entry, NewsReport, plain
from community.presence import session
from community.shape import Shaped
from community.writer import Unusable, haiku_writer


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


def claude(reply: dict[str, Any], seen: list[dict[str, Any]]) -> anthropic.Anthropic:
    """The real SDK against a fake Messages API that records each request body."""

    def handle(request: httpx2.Request) -> httpx2.Response:
        seen.append(json.loads(request.content))
        message = {"id": "msg_1", "type": "message", "role": "assistant", "model": "claude-haiku-5-5", "stop_sequence": None}
        return httpx2.Response(200, json={**message, "usage": {"input_tokens": 9, "output_tokens": 9}, **reply})

    return anthropic.Anthropic(api_key="test", http_client=httpx2.Client(transport=httpx2.MockTransport(handle)), max_retries=0)


NOTES = Entry(
    "mamori v2.0.0", "https://github.com/x/releases/v2.0.0", datetime(2026, 12, 23, tzinfo=UTC), "short", "Changed ... the full notes"
)


def test_haiku_writes_from_the_full_notes_at_low_effort() -> None:
    seen: list[dict[str, Any]] = []
    reply = {"content": [{"type": "text", "text": "Mamori now hardens any Debian machine."}], "stop_reason": "end_turn"}
    assert haiku_writer(claude(reply, seen))(NOTES) == "Mamori now hardens any Debian machine."
    (body,) = seen
    assert body["model"] == "claude-haiku-5-5" and body["output_config"] == {"effort": "low"}
    assert body["messages"] == [{"role": "user", "content": "Title: mamori v2.0.0\n\nChanged ... the full notes"}]


def test_a_refused_or_empty_reply_is_not_posted() -> None:
    refused: dict[str, Any] = {"content": [], "stop_reason": "refusal"}
    blank: dict[str, Any] = {"content": [{"type": "text", "text": " "}], "stop_reason": "end_turn"}
    for reply in (refused, blank):
        with pytest.raises(Unusable):
            haiku_writer(claude(reply, []))(NOTES)


def test_notes_with_nothing_to_say_get_no_text() -> None:
    # Seen live: Haiku explained its rule instead of answering with the bare word.
    explained = "I can't write a useful announcement from this. The rules for a thin input call for SKIP."
    for text in ("SKIP", explained):
        reply: dict[str, Any] = {"content": [{"type": "text", "text": text}], "stop_reason": "end_turn"}
        assert haiku_writer(claude(reply, []))(NOTES) == "", text


def test_a_long_reply_ends_at_its_last_whole_sentence() -> None:
    first = "Mamori now hardens any Debian machine. " * 10
    reply: dict[str, Any] = {
        "content": [{"type": "text", "text": first + "Breaking: harden.sh takes new arguments now."}],
        "stop_reason": "end_turn",
    }
    text = haiku_writer(claude(reply, []))(NOTES)
    assert len(text) <= 400 and text.endswith("machine.") and "…" not in text


class FakeGateway:
    """Discord's gateway as far as the bot uses it: hello first, then the given events."""

    def __init__(self, *events: dict[str, Any]) -> None:
        self.events = [json.dumps(event) for event in events]
        self.sent: list[dict[str, Any]] = []

    async def send(self, message: str) -> None:
        self.sent.append(json.loads(message))

    async def recv(self) -> str:
        return json.dumps({"op": 10, "d": {"heartbeat_interval": 41250}})

    def __aiter__(self) -> AsyncIterator[str]:
        async def events() -> AsyncIterator[str]:
            for event in self.events:
                yield event

        return events()


def test_the_bot_identifies_online_answers_heartbeats_and_leaves_when_asked_to_reconnect() -> None:
    gateway = FakeGateway({"op": 0, "t": "READY", "s": 1, "d": {}}, {"op": 1, "d": None}, {"op": 7, "d": None}, {"op": 0, "s": 9, "d": {}})
    asyncio.run(session(gateway, "token"))
    identify, heartbeat = gateway.sent
    assert identify["op"] == 2 and identify["d"]["token"] == "token" and identify["d"]["intents"] == 0
    assert identify["d"]["presence"]["status"] == "online"
    assert heartbeat == {"op": 1, "d": 1}  # the last sequence number, and nothing after the reconnect request
