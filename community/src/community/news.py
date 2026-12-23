import html
import re
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from email.utils import parsedate_to_datetime
from xml.etree import ElementTree

import httpx
from loguru import logger

from community.api import Discord
from community.layout import Feed, Layout
from community.shape import Shaped

ATOM = "{http://www.w3.org/2005/Atom}"
SUMMARY = 300
HISTORY = "100"


@dataclass(frozen=True, slots=True)
class Entry:
    title: str
    link: str
    published: datetime
    summary: str


@dataclass(frozen=True, slots=True)
class NewsReport:
    posted: list[str] = field(default_factory=list[str])
    # Feed URL to what went wrong.
    failed: dict[str, str] = field(default_factory=dict[str, str])


def plain(markup: str) -> str:
    """The text of an HTML snippet, cut at a word to SUMMARY characters."""
    text = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", markup)).split())
    return text if len(text) <= SUMMARY else text[:SUMMARY].rsplit(" ", 1)[0] + " …"


def entries(xml: str) -> list[Entry]:
    """The entries of an RSS 2.0 or Atom feed. The feeds are our own site's and GitHub's."""
    root = ElementTree.fromstring(xml)
    if root.tag == f"{ATOM}feed":
        return [
            Entry(
                entry.findtext(f"{ATOM}title", "").strip(),
                next((link.get("href", "") for link in entry.iter(f"{ATOM}link") if link.get("rel", "alternate") == "alternate"), ""),
                datetime.fromisoformat(entry.findtext(f"{ATOM}updated", "")),
                plain(entry.findtext(f"{ATOM}content") or entry.findtext(f"{ATOM}summary") or ""),
            )
            for entry in root.iter(f"{ATOM}entry")
        ]
    return [
        Entry(
            item.findtext("title", "").strip(),
            item.findtext("link", "").strip(),
            parsedate_to_datetime(item.findtext("pubDate", "")),
            plain(item.findtext("description", "")),
        )
        for item in root.iter("item")
    ]


def check_news(discord: Discord, layout: Layout, shaped: Shaped, fetch: Callable[[str], str], now: datetime) -> NewsReport:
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
        fresh += [(entry, feed) for entry in found if entry.link and entry.link not in posted and entry.published >= oldest]
    for entry, feed in sorted(fresh, key=lambda pair: pair[0].published):
        role = shaped.roles[feed.role]
        title = f"{feed.prefix} {entry.title}"[:256]
        embed = {
            "title": title,
            "url": entry.link,
            "description": entry.summary,
            "color": layout.color,
            "timestamp": entry.published.isoformat(),
        }
        body = {"content": f"<@&{role}>", "allowed_mentions": {"roles": [role]}, "embeds": [embed]}
        message = discord.call("POST", f"/channels/{channel}/messages", body)
        discord.call("POST", f"/channels/{channel}/messages/{message['id']}/crosspost")
        posted.add(entry.link)
        report.posted.append(title)
    return report
