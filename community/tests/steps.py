"""Step definitions shared by the feature files."""

import dataclasses
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import Any

import httpx
import pytest
from conftest import BOT, GUILD, NEWS, OLD_GENERAL, FakeDiscord
from pytest_bdd import given, parsers, then, when

from community.api import Discord
from community.layout import Card, Layout
from community.news import Entry, NewsReport, check_news
from community.shape import Shaped, shape

VIEW, SEND = 1 << 10, 1 << 11
BLOG = "https://www.datenwissenschaften.com/blog/rss.xml"
AUTOMOD_SYSTEM = "1008776202191634432"  # Discord's AutoMod user, which made the server's mention spam rule in 2022
SYSTEM_MENTION_RULE: dict[str, Any] = {
    "id": "1030554520465440818",
    "guild_id": GUILD,
    "creator_id": AUTOMOD_SYSTEM,
    "name": "Block Mention Spam",
    "event_type": 1,
    "trigger_type": 5,
    "trigger_metadata": {"mention_total_limit": 20, "mention_raid_protection_enabled": True},
    "actions": [{"type": 1, "metadata": {}}],
    "enabled": True,
}
STEWARD = "https://github.com/datenwissenschaften/repo-steward/releases.atom"


@dataclass
class World:
    layout: Layout
    shaped: Shaped | None = None
    news: NewsReport | None = None
    now: datetime = datetime(2026, 12, 23, 12, tzinfo=UTC)
    articles: list[tuple[str, datetime]] = field(default_factory=list[tuple[str, datetime]])
    releases: list[tuple[str, datetime]] = field(default_factory=list[tuple[str, datetime]])
    failing: set[str] = field(default_factory=set[str])
    write: Callable[[Entry], str] | None = None
    written: list[Entry] = field(default_factory=list[Entry])


@pytest.fixture
def world(layout: Layout) -> World:
    return World(layout)


def moment(text: str) -> datetime:
    return datetime.strptime(text, "%Y-%m-%d %H:%M").replace(tzinfo=UTC)


def article_link(title: str) -> str:
    return f"https://www.datenwissenschaften.com/blog/{title.lower().replace(' ', '-')}"


def rss(articles: list[tuple[str, datetime]]) -> str:
    items = "".join(
        f"<item><title>{title}</title><link>{article_link(title)}</link>"
        f"<pubDate>{date.strftime('%a, %d %b %Y %H:%M:%S GMT')}</pubDate><description>About {title}.</description></item>"
        for title, date in articles
    )
    return f'<?xml version="1.0"?><rss version="2.0"><channel><title>Engineering notes</title>{items}</channel></rss>'


def atom(releases: list[tuple[str, datetime]]) -> str:
    entries = "".join(
        f'<entry><title>{tag}</title><link rel="alternate" type="text/html" '
        f'href="https://github.com/datenwissenschaften/repo-steward/releases/tag/{tag}"/>'
        f"<updated>{date.isoformat()}</updated>"
        f'<content type="html">&lt;h2&gt;What&amp;#39;s new&lt;/h2&gt;&lt;p&gt;Merges green pull requests.&lt;/p&gt;</content></entry>'
        for tag, date in releases
    )
    return f'<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>Releases</title>{entries}</feed>'


def fetcher(world: World):
    def fetch(url: str) -> str:
        if url in world.failing:
            raise httpx.ConnectError("connection refused")
        if url == BLOG:
            return rss(world.articles)
        if url == STEWARD:
            return atom(world.releases)
        return atom([])

    return fetch


def shaped(world: World) -> Shaped:
    assert world.shaped is not None
    return world.shaped


def channel_id(fake: FakeDiscord, name: str) -> str:
    return fake.named(name)["id"]


def role_id(fake: FakeDiscord, name: str) -> str:
    return next(r["id"] for r in fake.roles.values() if r["name"] == name)


def permissions(fake: FakeDiscord, channel: str, roles: list[str], member: str | None = None) -> int:
    """What a member with these roles may do in the channel: the role overwrites, then the member's own."""
    allowed = VIEW | SEND
    overwrites = fake.named(channel)["permission_overwrites"]
    for kind, ids in ((0, [GUILD]), (0, roles), (1, [member] if member else [])):
        deny = allow = 0
        for overwrite in overwrites:
            if overwrite["type"] == kind and overwrite["id"] in ids:
                deny |= int(overwrite["deny"])
                allow |= int(overwrite["allow"])
        allowed = (allowed & ~deny) | allow
    return allowed


def posts(fake: FakeDiscord) -> list[dict[str, Any]]:
    return fake.messages[NEWS]


# Given


@given("the server as it was before the community")
def _before() -> None:
    """The fake starts out that way."""


@given("the bot shaped the server")
def _shaped(world: World, discord: Discord, fake: FakeDiscord) -> None:
    world.shaped = shape(discord, GUILD, world.layout)
    fake.writes.clear()


@given("Discord's own AutoMod rule against mention spam")
def _system_rule(fake: FakeDiscord) -> None:
    fake.automod.append(dict(SYSTEM_MENTION_RULE))


@given(parsers.parse('the writer turns every entry into "{text}"'))
def _writer(world: World, text: str) -> None:
    def write(entry: Entry) -> str:
        world.written.append(entry)
        return text

    world.write = write


@given("Discord limits crossposts")
def _limited(fake: FakeDiscord) -> None:
    fake.crossposts_limited = True


@then("the bot did not wait for Discord")
def _no_wait(fake: FakeDiscord) -> None:
    assert fake.slept == []


@given("the writer finds nothing to say")
def _silent_writer(world: World) -> None:
    world.write = lambda entry: ""


@given("the writer fails")
def _failing_writer(world: World) -> None:
    def write(entry: Entry) -> str:
        raise RuntimeError("Claude is overloaded")

    world.write = write


@given(parsers.parse('the server also has the text channel "{name}" in "{category}"'))
def _extra_in(fake: FakeDiscord, name: str, category: str) -> None:
    fake.add_channel(name, 0, channel_id(fake, category))


@given(parsers.parse('the server also has the text channel "{name}"'))
def _extra(fake: FakeDiscord, name: str) -> None:
    fake.add_channel(name, 0)


@given(parsers.parse('the layout\'s rules card says "{text}"'))
def _rules_card(world: World, text: str) -> None:
    cards = [Card(card.title, text) if card.title == "📜 Rules" else card for card in world.layout.welcome]
    world.layout = dataclasses.replace(world.layout, welcome=tuple(cards))


@given(parsers.parse('it is "{when}" UTC'))
def _now(world: World, when: str) -> None:
    world.now = moment(when)


@given(parsers.parse('the blog has the article "{title}" from "{when}"'))
def _article(world: World, title: str, when: str) -> None:
    world.articles.append((title, moment(when)))


@given(parsers.parse('repo-steward has the release "{tag}" from "{when}"'))
def _release(world: World, tag: str, when: str) -> None:
    world.releases.append((tag, moment(when)))


@given("the blog's feed fails")
def _blog_fails(world: World) -> None:
    world.failing.add(BLOG)


@given("the bot checked the news")
def _checked(world: World, discord: Discord) -> None:
    check_news(discord, world.layout, shaped(world), fetcher(world), world.now, world.write)


# When


@when("the bot shapes the server")
def _shape(world: World, discord: Discord) -> None:
    world.shaped = shape(discord, GUILD, world.layout)


@when("the bot checks the news")
def _check(world: World, discord: Discord) -> None:
    world.news = check_news(discord, world.layout, shaped(world), fetcher(world), world.now, world.write)


# Then: shaping


@then("the channel list reads")
def _channel_list(fake: FakeDiscord, datatable: list[list[str]]) -> None:
    def ranked(parent: str | None) -> list[dict[str, Any]]:
        children = [c for c in fake.channels.values() if c["parent_id"] == parent]
        return sorted(children, key=lambda c: (c["type"] == 2, c["position"], int(c["id"])))

    listed = [
        [category["name"], ", ".join(c["name"] for c in ranked(category["id"]))] for category in ranked(None) if category["type"] == 4
    ]
    assert listed == datatable[1:]


@then(parsers.parse('the roles "{a}", "{b}" and "{c}" exist'))
def _roles(fake: FakeDiscord, a: str, b: str, c: str) -> None:
    names = {role["name"] for role in fake.roles.values()}
    assert {a, b, c} <= names
    assert "Release pings" not in names


@then(parsers.parse('the old #news is "{name}", an announcement channel'))
def _news_adopted(fake: FakeDiscord, name: str) -> None:
    assert (fake.channels[NEWS]["name"], fake.channels[NEWS]["type"]) == (name, 5)


@then(parsers.parse('the old #general is "{name}", open to members, and still holds its messages'))
def _general_adopted(fake: FakeDiscord, name: str) -> None:
    assert fake.channels[OLD_GENERAL]["name"] == name
    assert permissions(fake, name, []) & VIEW
    assert len(fake.messages[OLD_GENERAL]) == 2


@then(parsers.parse('the old voice channel "Meeting" is "{name}"'))
def _voice_adopted(fake: FakeDiscord, name: str) -> None:
    voice = [c["name"] for c in fake.channels.values() if c["type"] == 2]
    assert voice == [name]


@then("nothing was written")
def _no_writes(fake: FakeDiscord) -> None:
    assert fake.writes == []


@then(parsers.parse('the channels "{a}", "{b}", "{c}" and "{d}" are gone'))
def _gone(fake: FakeDiscord, a: str, b: str, c: str, d: str) -> None:
    names = {channel["name"].replace(" ", " ") for channel in fake.channels.values()}
    assert not {a, b, c, d} & names


@then(parsers.parse('the channels "{a}", "{b}" and "{c}" are still there'))
def _kept(fake: FakeDiscord, a: str, b: str, c: str) -> None:
    names = {channel["name"] for channel in fake.channels.values()}
    assert {a, b, c} <= names


@then(parsers.parse('the report names "{name}" as not in the layout'))
def _reported(world: World, name: str) -> None:
    assert f"not in the layout: {name}" in shaped(world).report


@then("members cannot ping everyone, add emoji or stickers, or create events, but can still read and write")
def _everyone(fake: FakeDiscord) -> None:
    allowed = int(fake.roles[GUILD]["permissions"])
    for bit in (1 << 17, 1 << 43, 1 << 44):  # mention everyone, create expressions, create events
        assert not allowed & bit, bit
    assert allowed & VIEW and allowed & SEND


@then(parsers.parse('the report says "{line}"'))
def _report_says(world: World, line: str) -> None:
    assert line in shaped(world).report


@then(parsers.parse('members can read but not write in "{a}" and "{b}"'))
def _read_only(fake: FakeDiscord, a: str, b: str) -> None:
    for name in (a, b):
        assert permissions(fake, name, []) & (VIEW | SEND) == VIEW, name


@then(parsers.parse('the team and the bot can write in "{name}"'))
def _team_writes(fake: FakeDiscord, name: str) -> None:
    assert permissions(fake, name, [role_id(fake, "Team")]) & SEND
    assert permissions(fake, name, [], BOT) & SEND


@then(parsers.parse('members can write in "{name}"'))
def _members_write(fake: FakeDiscord, name: str) -> None:
    assert permissions(fake, name, []) & SEND


@then(parsers.parse('members cannot see "{a}" or "{b}", but the team and the bot can'))
def _hidden(fake: FakeDiscord, a: str, b: str) -> None:
    for name in (a, b):
        assert not permissions(fake, name, []) & VIEW, name
        assert permissions(fake, name, [role_id(fake, "Team")]) & VIEW, name
        assert permissions(fake, name, [], BOT) & VIEW, name


@then(parsers.parse('members and the team cannot see "{name}", only the owner and the bot can'))
def _private(fake: FakeDiscord, name: str) -> None:
    # Discord shows the owner every channel, so the overwrites only need to let the bot in.
    assert not permissions(fake, name, []) & VIEW
    assert not permissions(fake, name, [role_id(fake, "Team")]) & VIEW
    assert permissions(fake, name, [], BOT) & VIEW


@then(parsers.parse('the server has the Community feature with "{rules}" as rules and "{updates}" for updates'))
def _community(fake: FakeDiscord, rules: str, updates: str) -> None:
    assert "COMMUNITY" in fake.guild["features"]
    assert fake.guild["rules_channel_id"] == channel_id(fake, rules)
    assert fake.guild["public_updates_channel_id"] == channel_id(fake, updates)


@then(parsers.parse('join messages go to "{name}"'))
def _joins(fake: FakeDiscord, name: str) -> None:
    assert fake.guild["system_channel_id"] == channel_id(fake, name)


@then("members need a verified email and notifications are mentions only")
def _safety(fake: FakeDiscord) -> None:
    assert fake.guild["verification_level"] >= 1
    assert fake.guild["default_message_notifications"] == 1


@then(parsers.parse('"{name}" holds one post by the bot, its rules card saying "{text}"'))
def _welcome_post(fake: FakeDiscord, name: str, text: str) -> None:
    messages = fake.messages[channel_id(fake, name)]
    assert len(messages) == 1 and messages[0]["author"]["id"] == BOT
    rules = next(embed for embed in messages[0]["embeds"] if embed["title"] == "📜 Rules")
    assert rules["description"] == text


@then(parsers.parse('its "{title}" card links "{a}" and "{b}"'))
def _welcome_links(fake: FakeDiscord, title: str, a: str, b: str) -> None:
    post = fake.messages[channel_id(fake, "👋・welcome")][0]
    card = next(embed for embed in post["embeds"] if embed["title"] == title)
    for name in (a, b):
        assert f"<#{channel_id(fake, name)}>" in card["description"], name
    assert "{" not in card["description"]


@then("AutoMod blocks harmful words, spam and mention spam")
def _automod(fake: FakeDiscord) -> None:
    keyword_preset, spam, mention_spam = 4, 3, 5
    assert sorted(rule["trigger_type"] for rule in fake.automod) == sorted([keyword_preset, spam, mention_spam])
    for rule in fake.automod:
        assert rule["enabled"] and any(action["type"] == 1 for action in rule["actions"]), rule["name"]


@then("Discord's mention spam rule is unchanged")
def _system_rule_kept(fake: FakeDiscord) -> None:
    assert [rule for rule in fake.automod if rule["creator_id"] == AUTOMOD_SYSTEM] == [SYSTEM_MENTION_RULE]


@then(parsers.parse('every AutoMod rule alerts "{name}"'))
def _automod_alerts(fake: FakeDiscord, name: str) -> None:
    for rule in fake.automod:
        alerts = [action["metadata"]["channel_id"] for action in rule["actions"] if action["type"] == 2]
        assert alerts == [channel_id(fake, name)], rule["name"]


@then(parsers.parse('onboarding offers only "{title}" with "{role}"'))
def _onboarding(fake: FakeDiscord, title: str, role: str) -> None:
    assert fake.onboarding["enabled"]
    options = [(o["title"], o["role_ids"]) for prompt in fake.onboarding["prompts"] for o in prompt["options"]]
    assert options == [(title, [role_id(fake, role)])]


@then("onboarding starts members in every public text channel")
def _defaults(fake: FakeDiscord) -> None:
    public = {c["id"] for c in fake.channels.values() if c["type"] in (0, 5) and permissions(fake, c["name"], []) & VIEW}
    assert set(fake.onboarding["default_channel_ids"]) == public


# Then: news


@then(parsers.parse('"{name}" holds the post "{title}" linking the article'))
def _posted(fake: FakeDiscord, name: str, title: str) -> None:
    assert channel_id(fake, name) == NEWS
    (post,) = posts(fake)
    assert post["embeds"][0]["title"] == title
    assert post["embeds"][0]["url"] == article_link(title.removeprefix("📰 "))


@then(parsers.parse('the post pings "{role}" and nobody else'))
def _ping(fake: FakeDiscord, role: str) -> None:
    (post,) = posts(fake)
    assert post["content"] == f"<@&{role_id(fake, role)}>"
    assert post["allowed_mentions"] == {"roles": [role_id(fake, role)]}


@then("the post is published to followers")
def _published(fake: FakeDiscord) -> None:
    assert all(post.get("published") for post in posts(fake))


@then(parsers.parse('"{name}" holds {count:d} post'))
@then(parsers.parse('"{name}" holds {count:d} posts'))
def _count(fake: FakeDiscord, name: str, count: int) -> None:
    assert len(fake.messages[channel_id(fake, name)]) == count


@then(parsers.parse('the posts read "{first}", "{second}" in that order'))
def _order(fake: FakeDiscord, first: str, second: str) -> None:
    assert [post["embeds"][0]["title"] for post in posts(fake)] == [first, second]


@then("the release post pings nobody and sums up its notes")
def _release_post(fake: FakeDiscord) -> None:
    post = posts(fake)[1]
    assert not post.get("content") and post["allowed_mentions"] == {"parse": []}
    assert post["embeds"][0]["description"] == "What's new Merges green pull requests."


@then(parsers.parse('the only post reads "{title}"'))
def _only_post(fake: FakeDiscord, title: str) -> None:
    assert [post["embeds"][0]["title"] for post in posts(fake)] == [title]


@then("the post has no text")
def _no_text(fake: FakeDiscord) -> None:
    assert ["description" in post["embeds"][0] for post in posts(fake)] == [False]


@then(parsers.parse('the post says "{text}"'))
def _post_says(fake: FakeDiscord, text: str) -> None:
    assert [post["embeds"][0]["description"] for post in posts(fake)] == [text]


@then("the writer read the release's full notes")
def _writer_read(world: World) -> None:
    assert [(entry.title, entry.text) for entry in world.written] == [("v0.10.0", "What's new Merges green pull requests.")]


@then("the news report names the blog's feed as failed")
def _failed(world: World) -> None:
    assert world.news is not None
    assert list(world.news.failed) == [BLOG]
