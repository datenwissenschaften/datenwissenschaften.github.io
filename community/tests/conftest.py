# The fake's routes are lambdas over JSON bodies; their parameters stay untyped.
# pyright: reportUnknownLambdaType=false, reportUnknownArgumentType=false
import itertools
import json
import re
from collections.abc import Callable
from pathlib import Path
from typing import Any

import httpx
import pytest

from community.api import Discord
from community.layout import Layout, load

# The step definitions of the feature files.
pytest_plugins = ["steps"]

LAYOUT = Path(__file__).parents[1] / "layout.toml"
GUILD = "712199738023477271"
BOT = "900000000000000001"
NEWS = "727180709227397160"
OLD_GENERAL = "727181336452005888"
BOT_COMMANDS = "1047419630299385937"

Json = dict[str, Any]


class FakeDiscord:
    """The part of Discord's REST API the bot uses, in memory, with the rules Discord enforces on it."""

    def __init__(self) -> None:
        self.ids = itertools.count(2000)
        self.guild: Json = {
            "id": GUILD,
            "name": "Datenwissenschaften",
            "features": [],
            "description": None,
            "verification_level": 0,
            "explicit_content_filter": 0,
            "default_message_notifications": 0,
            "preferred_locale": "en-US",
            "rules_channel_id": None,
            "public_updates_channel_id": None,
            "safety_alerts_channel_id": None,
            "system_channel_id": None,
        }
        self.roles: dict[str, Json] = {}
        self.crossposts_limited = False  # Discord allows about 10 crossposts per channel and hour
        self.slept: list[float] = []
        self.channels: dict[str, Json] = {}
        self.messages: dict[str, list[Json]] = {}
        self.automod: list[Json] = []
        self.onboarding: Json = {"guild_id": GUILD, "prompts": [], "default_channel_ids": [], "enabled": False, "mode": 0}
        self.writes: list[str] = []
        self.add_role(GUILD, "@everyone")
        # Discord's defaults include pinging everyone, creating emoji and stickers, and creating events.
        self.roles[GUILD]["permissions"] = str(1 << 10 | 1 << 11 | 1 << 16 | 1 << 17 | 1 << 43 | 1 << 44)
        self.add_role("3001", "Statbot", managed=True)
        self.add_role("3002", "Datenwissenschaften", managed=True)

    def next_id(self) -> str:
        return str(next(self.ids))

    def add_role(self, id: str, name: str, managed: bool = False) -> None:
        self.roles[id] = {"id": id, "name": name, "color": 0, "hoist": False, "mentionable": False, "managed": managed, "permissions": "0"}

    def add_channel(self, name: str, type: int = 0, parent: str | None = None, id: str | None = None, private: bool = False) -> str:
        id = id or self.next_id()
        overwrites = [{"id": GUILD, "type": 0, "allow": "0", "deny": str(1 << 10)}] if private else []
        position = len(self.channels)  # like Discord: a new channel goes last, so adopted old ones sort before it
        self.channels[id] = {
            "id": id,
            "type": type,
            "name": name,
            "topic": None,
            "parent_id": parent,
            "position": position,
            "permission_overwrites": overwrites,
        }
        self.messages[id] = []
        return id

    def named(self, name: str) -> Json:
        return next(c for c in self.channels.values() if c["name"] == name)

    def post(self, channel: str, author: str, **fields: Any) -> Json:
        message: Json = {"id": self.next_id(), "channel_id": channel, "author": {"id": author}, "content": "", "embeds": [], **fields}
        self.messages[channel].append(message)
        return message

    def handle(self, request: httpx.Request) -> httpx.Response:
        method, path = request.method, request.url.path.removeprefix("/api/v10")
        body = json.loads(request.content) if request.content else None
        if method != "GET":
            self.writes.append(f"{method} {path}")
        for pattern, route in self.routes():
            match = re.fullmatch(pattern, f"{method} {path}")
            if match:
                answer = route(body, *match.groups(), **dict(request.url.params))
                if isinstance(answer, httpx.Response):
                    return answer
                return httpx.Response(200, json=answer) if answer is not None else httpx.Response(204)
        return httpx.Response(404, json={"message": "Unknown route", "code": 0})

    def routes(self) -> list[tuple[str, Callable[..., Any]]]:
        g = GUILD
        return [
            ("GET /users/@me", lambda _: {"id": BOT, "username": "Datenwissenschaften", "bot": True}),
            (f"GET /guilds/{g}", lambda _: self.guild),
            (f"PATCH /guilds/{g}", self.patch_guild),
            (f"GET /guilds/{g}/roles", lambda _: list(self.roles.values())),
            (f"POST /guilds/{g}/roles", self.create_role),
            (rf"PATCH /guilds/{g}/roles/(\d+)", lambda body, id: self.roles[id].update(body) or self.roles[id]),
            (f"GET /guilds/{g}/channels", lambda _: list(self.channels.values())),
            (f"POST /guilds/{g}/channels", self.create_channel),
            (f"PATCH /guilds/{g}/channels", self.move_channels),
            (r"PATCH /channels/(\d+)", self.patch_channel),
            (r"DELETE /channels/(\d+)", lambda _, id: self.channels.pop(id)),
            (r"GET /channels/(\d+)/messages", self.list_messages),
            (r"POST /channels/(\d+)/messages", lambda body, id: self.post(id, BOT, **body)),
            (r"PATCH /channels/(\d+)/messages/(\d+)", self.patch_message),
            (r"POST /channels/(\d+)/messages/(\d+)/crosspost", self.crosspost),
            (f"GET /guilds/{g}/auto-moderation/rules", lambda _: self.automod),
            (f"POST /guilds/{g}/auto-moderation/rules", self.create_rule),
            (rf"PATCH /guilds/{g}/auto-moderation/rules/(\d+)", self.patch_rule),
            (f"GET /guilds/{g}/onboarding", lambda _: self.onboarding),
            (f"PUT /guilds/{g}/onboarding", self.put_onboarding),
        ]

    @staticmethod
    def invalid(message: str) -> httpx.Response:
        return httpx.Response(400, json={"message": message, "code": 50035})

    def community(self) -> bool:
        return "COMMUNITY" in self.guild["features"]

    def patch_guild(self, body: Json) -> Any:
        if "COMMUNITY" in body.get("features", []) and not self.community():
            merged = {**self.guild, **body}
            if not (merged["rules_channel_id"] and merged["public_updates_channel_id"]):
                return self.invalid("Community needs a rules and an updates channel")
            if merged["verification_level"] < 1 or merged["explicit_content_filter"] < 2:
                return self.invalid("Community needs a verified email and the content filter for everyone")
        self.guild.update(body)
        return self.guild

    def create_role(self, body: Json) -> Json:
        id = self.next_id()
        self.roles[id] = {"id": id, "managed": False, "permissions": "0", "color": 0, "hoist": False, "mentionable": False, **body}
        return self.roles[id]

    def check_type(self, body: Json) -> httpx.Response | None:
        if body.get("type") == 5 and not self.community():
            return self.invalid("Announcement channels need Community")
        return None

    def create_channel(self, body: Json) -> Any:
        refused = self.check_type(body)
        if refused:
            return refused
        id = self.add_channel(body["name"], body.get("type", 0), body.get("parent_id"))
        self.channels[id].update(body)
        return self.channels[id]

    def patch_channel(self, body: Json, id: str) -> Any:
        refused = self.check_type(body)
        if refused:
            return refused
        self.channels[id].update(body)
        return self.channels[id]

    def move_channels(self, body: list[Json]) -> Any:
        # Discord counts every parent_id sent, even an unchanged one (seen on the real server 2026-12-23).
        if sum("parent_id" in move for move in body) > 1:
            return httpx.Response(400, json={"message": "Only one channel can have a parent_id modified at a time", "code": 40009})
        for move in body:
            self.channels[move["id"]].update(move)

    def list_messages(self, _: None, id: str, limit: str = "50") -> list[Json]:
        return list(reversed(self.messages[id]))[: int(limit)]

    def patch_message(self, body: Json, channel: str, id: str) -> Json:
        message = next(m for m in self.messages[channel] if m["id"] == id)
        message.update(body)
        return message

    def crosspost(self, _: None, channel: str, id: str) -> Any:
        if self.channels[channel]["type"] != 5:
            return self.invalid("Only announcement channels publish")
        if self.crossposts_limited:
            return httpx.Response(429, json={"message": "You are being rate limited.", "retry_after": 2400.0, "global": False})
        message = next(m for m in self.messages[channel] if m["id"] == id)
        message["published"] = True
        return message

    def create_rule(self, body: Json) -> Any:
        if any(rule["trigger_type"] == body["trigger_type"] for rule in self.automod):
            return self.invalid("One rule per trigger type")
        rule = {"id": self.next_id(), "guild_id": GUILD, "creator_id": BOT, **body}
        # Discord fills in the metadata fields a rule leaves out.
        rule["trigger_metadata"] = {"allow_list": [], **body.get("trigger_metadata", {})}
        self.automod.append(rule)
        return rule

    def patch_rule(self, body: Json, id: str) -> Any:
        rule = next(r for r in self.automod if r["id"] == id)
        if rule["creator_id"] != BOT:  # as on the real server: another creator's rule is not found for the bot
            return httpx.Response(404, json={"message": "404: Not Found", "code": 0})
        rule.update(body)
        return rule

    def put_onboarding(self, body: Json) -> Any:
        if not self.community():
            return self.invalid("Onboarding needs Community")
        writable = [id for id in body["default_channel_ids"] if self.channels[id]["type"] == 0 and not self.read_only(id)]
        if body["enabled"] and (len(body["default_channel_ids"]) < 7 or len(writable) < 5):
            return self.invalid("Onboarding needs 7 default channels, 5 of them writable by everyone")
        self.onboarding.update(body)
        return self.onboarding

    def read_only(self, id: str) -> bool:
        everyone = next((o for o in self.channels[id]["permission_overwrites"] if o["id"] == GUILD), None)
        return everyone is not None and int(everyone["deny"]) & (1 << 11) != 0


def before_the_community(fake: FakeDiscord) -> None:
    """The server as it was in December 2026: an empty #news, a private #general with history, a Statbot counter."""
    entrance = fake.add_channel("--- ENTRANCE HALL ---", 4)
    fake.add_channel("news", 0, entrance, id=NEWS)
    general = fake.add_channel("--- GENERAL ---", 4)
    fake.add_channel("general", 0, general, id=OLD_GENERAL, private=True)
    fake.add_channel("bot-commands", 0, general, id=BOT_COMMANDS, private=True)
    video = fake.add_channel("--- VIDEO ---", 4)
    fake.add_channel("Meeting", 2, video)
    stats = fake.add_channel("--- STATS ---", 4)
    fake.add_channel("Users: 4", 2, stats)  # Statbot writes a no-break space
    for text in ("https://speedlab.datenwissenschaften.com", "https://www.datenwissenschaften.com/en"):
        fake.post(OLD_GENERAL, "1", content=text)


@pytest.fixture
def fake() -> FakeDiscord:
    fake = FakeDiscord()
    before_the_community(fake)
    return fake


@pytest.fixture
def discord(fake: FakeDiscord) -> Discord:
    return Discord("test-token", transport=httpx.MockTransport(fake.handle), sleep=fake.slept.append)


@pytest.fixture
def layout() -> Layout:
    return load(LAYOUT)
