import os
import threading
from datetime import UTC, datetime

import anthropic
import httpx
from fastapi import FastAPI

from community.api import Discord
from community.app import create_app
from community.environment import community_environment
from community.layout import load
from community.news import check_news
from community.presence import stay_online
from community.shape import Shaped, shape
from community.writer import haiku_writer


def fetch(url: str) -> str:
    response = httpx.get(url, timeout=15, follow_redirects=True)
    response.raise_for_status()
    return response.text


def app() -> FastAPI:
    environment = community_environment(os.environ)
    layout = load(environment.layout)
    discord = Discord(environment.token)

    # Without a key the announcements carry the plain summary of the feed entry.
    write = haiku_writer(anthropic.Anthropic()) if os.environ.get("ANTHROPIC_API_KEY") else None

    def news(shaped: Shaped):
        return check_news(discord, layout, shaped, fetch, datetime.now(UTC), write)

    def online(stop: threading.Event) -> None:
        stay_online(environment.token, stop)

    return create_app(lambda: shape(discord, environment.guild, layout), news, environment.interval, online)
