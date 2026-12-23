import os
from datetime import UTC, datetime

import httpx
from fastapi import FastAPI

from community.api import Discord
from community.app import create_app
from community.environment import community_environment
from community.layout import load
from community.news import check_news
from community.shape import Shaped, shape


def fetch(url: str) -> str:
    response = httpx.get(url, timeout=15, follow_redirects=True)
    response.raise_for_status()
    return response.text


def app() -> FastAPI:
    environment = community_environment(os.environ)
    layout = load(environment.layout)
    discord = Discord(environment.token)

    def news(shaped: Shaped):
        return check_news(discord, layout, shaped, fetch, datetime.now(UTC))

    return create_app(lambda: shape(discord, environment.guild, layout), news, environment.interval)
