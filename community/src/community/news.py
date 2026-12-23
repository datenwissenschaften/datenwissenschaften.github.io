import html
import re
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from email.utils import parsedate_to_datetime
from typing import Any
from xml.etree import ElementTree

import httpx
from loguru import logger

from community.api import Discord, DiscordError
from community.layout import Feed, Layout
from community.shape import Shaped

ATOM = "{http://www.w3.org/2005/Atom}"
SUMMARY = 300
TEXT = 8000  # what the writer reads of an entry; release notes are far shorter
# Pre-releases (v3.2.1-dev.8, v0.11.0-rc.1) are for testers, not for the community.
PRERELEASE = re.compile(r"\d-(?:dev|rc|alpha|beta|pre)\b", re.IGNORECASE)
HISTORY = "100"


@dataclass(frozen=True, slots=True)
class Entry:
    title: str
    link: str
    published: datetime
    summary: str
    text: str = ""


@dataclass(frozen=True, slots=True)
class NewsReport:
    posted: list[str] = field(default_factory=list[str])
    # Feed URL to what went wrong.
    failed: dict[str, str] = field(default_factory=dict[str, str])


def plain(markup: str, most: int = SUMMARY) -> str:
    """The text of an HTML snippet, cut at a word to most characters."""
    text = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", markup)).split())
    return text if len(text) <= most else text[:most].rsplit(" ", 1)[0] + " …"


def _entry(title: str, link: str, published: datetime, markup: str) -> Entry:
    return Entry(title, link, published, plain(markup), plain(markup, TEXT))


def entries(xml: str) -> list[Entry]:
    """The entries of an RSS 2.0 or Atom feed. The feeds are our own site's and GitHub's."""
    root = ElementTree.fromstring(xml)
    if root.tag == f"{ATOM}feed":
        return [
            _entry(
                entry.findtext(f"{ATOM}title", "").strip(),
                next((link.get("href", "") for link in entry.iter(f"{ATOM}link") if link.get("rel", "alternate") == "alternate"), ""),
                datetime.fromisoformat(entry.findtext(f"{ATOM}updated", "")),
                entry.findtext(f"{ATOM}content") or entry.findtext(f"{ATOM}summary") or "",
            )
            for entry in root.iter(f"{ATOM}entry")
        ]
    return [
        _entry(
            item.findtext("title", "").strip(),
            item.findtext("link", "").strip(),
            parsedate_to_datetime(item.findtext("pubDate", "")),
            item.findtext("description", ""),
        )
        for item in root.iter("item")
    ]


def headline(prefix: str, title: str) -> str:
    """The post's title: the feed's prefix and the entry's title, naming the project once ("📦 repo-steward 0.10.1")."""
    mark, _, name = prefix.partition(" ")
    if name and title.lower().startswith(name.lower()):
        prefix = mark
    return f"{prefix} {title}"[:256]


def describe(entry: Entry, write: Callable[[Entry], str] | None) -> str:
    """The writer's text for an entry, or its plain summary when there is no writer or it fails."""
    if write is None:
        return entry.summary
    try:
        return write(entry)
    except Exception as error:  # an announcement with the plain summary beats none
        logger.warning("The writer failed on {}, posting the plain summary: {}", entry.link, error)
        return entry.summary


def check_news(
    discord: Discord,
    layout: Layout,
    shaped: Shaped,
    fetch: Callable[[str], str],
    now: datetime,
    write: Callable[[Entry], str] | None = None,
) -> NewsReport:
    """Posts every feed entry of the last max_age_days not yet in the channel, oldest first, and publishes it."""
    channel = shaped.channels[layout.news.channel]
    recent = discord.call("GET", f"/channels/{channel}/messages", params={"limit": HISTORY})
    posted = {embed.get("url") for message in recent for embed in message.get("embeds", [])}
    report = NewsReport()
    fresh: list[tuple[Entry, Feed]] = []
    for feed in layout.news.feeds:
        try:
            found = entries(fetch(feed.url))
        except (httpx.HTTPError, ElementTree.ParseError, ValueError) as error:
            logger.warning("Feed {} failed: {}", feed.url, error)
            report.failed[feed.url] = str(error)
            continue
        oldest = now - timedelta(days=layout.news.max_age_days)
        fresh += [
            (entry, feed)
            for entry in found
            if entry.link and entry.link not in posted and entry.published >= oldest and not PRERELEASE.search(entry.title)
        ]
    for entry, feed in sorted(fresh, key=lambda pair: pair[0].published):
        title = headline(feed.prefix, entry.title)
        embed = {
            "title": title,
            "url": entry.link,
            "color": layout.color,
            "timestamp": entry.published.isoformat(),
        }
        if text := describe(entry, write):  # empty when the notes say nothing; the linked title is the post
            embed["description"] = text
        body: dict[str, Any] = {"allowed_mentions": {"parse": []}, "embeds": [embed]}
        if feed.role:
            role = shaped.roles[feed.role]
            body |= {"content": f"<@&{role}>", "allowed_mentions": {"roles": [role]}}
        message = discord.call("POST", f"/channels/{channel}/messages", body)
        try:
            # Crossposts only reach following servers and Discord allows about 10 an hour, so the posts never wait for them.
            discord.call("POST", f"/channels/{channel}/messages/{message['id']}/crosspost", attempts=1)
        except DiscordError as error:
            logger.warning("Not published to followers: {}", error)
        posted.add(entry.link)
        report.posted.append(title)
    return report
