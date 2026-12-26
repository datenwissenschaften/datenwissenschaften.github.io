import re
import tomllib
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Literal

Access = Literal["public", "readonly", "team", "private"]
Kind = Literal["text", "announcement", "voice"]
# {key} in a card's text: a channel of the layout.
MENTION = re.compile(r"\{(\w+)\}")


@dataclass(frozen=True, slots=True)
class Channel:
    key: str
    name: str
    type: Kind = "text"
    access: Access = "public"
    topic: str | None = None
    # An existing channel the layout adopts, so it keeps its messages.
    id: str | None = None
    # Names the channel had before, to adopt it without an id.
    was: tuple[str, ...] = ()


@dataclass(frozen=True, slots=True)
class Category:
    key: str
    name: str
    access: Access = "public"
    channels: tuple[Channel, ...] = ()


@dataclass(frozen=True, slots=True)
class Role:
    key: str
    name: str
    color: int = 0
    hoist: bool = False


@dataclass(frozen=True, slots=True)
class Card:
    title: str
    text: str


@dataclass(frozen=True, slots=True)
class Ping:
    title: str
    description: str
    role: str


@dataclass(frozen=True, slots=True)
class Feed:
    url: str
    prefix: str
    role: str | None = None  # the role a post pings; releases ping nobody (members found it too noisy)


@dataclass(frozen=True, slots=True)
class News:
    channel: str
    max_age_days: int
    feeds: tuple[Feed, ...]


@dataclass(frozen=True, slots=True)
class Server:
    description: str
    verification_level: int
    explicit_content_filter: int
    default_message_notifications: int
    preferred_locale: str
    rules: str
    updates: str
    joins: str
    remove: tuple[str, ...]


@dataclass(frozen=True, slots=True)
class Layout:
    color: int
    server: Server
    roles: tuple[Role, ...]
    categories: tuple[Category, ...]
    welcome: tuple[Card, ...]
    pings: tuple[Ping, ...]
    news: News

    def channels(self) -> list[Channel]:
        return [channel for category in self.categories for channel in category.channels]


def _with(raw: dict[str, Any], **fields: Any) -> dict[str, Any]:
    return {**raw, **fields}


def load(path: Path) -> Layout:
    return parse(path.read_text(encoding="utf-8"))


def parse(text: str) -> Layout:
    """The layout; unknown fields and keys the file never defines fail here, before anything changes."""
    raw = tomllib.loads(text)
    news = raw["news"]
    layout = Layout(
        color=raw["color"],
        server=Server(**_with(raw["server"], remove=tuple(raw["server"]["remove"]))),
        roles=tuple(Role(**role) for role in raw["roles"]),
        categories=tuple(
            Category(
                **_with(category, channels=tuple(Channel(**_with(ch, was=tuple(ch.get("was", ())))) for ch in category.get("channels", ())))
            )
            for category in raw["categories"]
        ),
        welcome=tuple(Card(**card) for card in raw["welcome"]),
        pings=tuple(Ping(**ping) for ping in raw["pings"]),
        news=News(news["channel"], news["max_age_days"], tuple(Feed(**feed) for feed in news["feeds"])),
    )
    _check(layout)
    return layout


def _check(layout: Layout) -> None:
    channels = {channel.key for channel in layout.channels()}
    keys = [c.key for c in layout.channels()] + [c.key for c in layout.categories]
    if len(keys) != len(set(keys)):
        raise ValueError("layout: a channel or category key is used twice")
    roles = {role.key for role in layout.roles}
    used_channels = {layout.server.rules, layout.server.updates, layout.server.joins, layout.news.channel}
    used_channels |= {key for card in layout.welcome for key in MENTION.findall(card.text)}
    used_roles = {"team"} | {ping.role for ping in layout.pings} | {feed.role for feed in layout.news.feeds if feed.role}
    if used_channels - channels or used_roles - roles:
        raise ValueError(f"layout: unknown keys {sorted((used_channels - channels) | (used_roles - roles))}")
