import os
from datetime import UTC, datetime
from pathlib import Path

import anthropic
from fastapi import FastAPI

from ask.app import create_app
from ask.desk import Desk
from ask.environment import ask_environment
from ask.proof import ProofOfWork

# Paths in the image: the Dockerfile indexes the site's pages into PAGES; Dokku keeps STATE across deploys.
PAGES = Path("/app/pages")
STATE = Path("/state")


def utc_now() -> datetime:
    return datetime.now(UTC)


def app() -> FastAPI:
    environment = ask_environment(os.environ)
    client = anthropic.AsyncAnthropic(api_key=environment.anthropic_key)
    desk = Desk(client, PAGES, STATE, utc_now)
    return create_app(desk, ProofOfWork(environment.altcha_key), environment.trusted_proxies)
