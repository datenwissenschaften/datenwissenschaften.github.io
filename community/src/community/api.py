import time
from collections.abc import Callable
from typing import Any

import httpx

API = "https://discord.com/api/v10"
ATTEMPTS = 5


class DiscordError(RuntimeError):
    pass


class Discord:
    """Discord's REST API as the bot: one call per request, waiting out rate limits."""

    def __init__(self, token: str, transport: httpx.BaseTransport | None = None, sleep: Callable[[float], None] = time.sleep) -> None:
        self._client = httpx.Client(
            base_url=API,
            headers={"Authorization": f"Bot {token}", "User-Agent": "DiscordBot (https://www.datenwissenschaften.com, 1.0)"},
            timeout=15,
            transport=transport,
        )
        self._sleep = sleep

    def call(self, method: str, path: str, body: object = None, params: dict[str, str] | None = None, attempts: int = ATTEMPTS) -> Any:
        """With attempts=1 a rate limit raises at once instead of being waited out."""
        for attempt in range(1, attempts + 1):
            response = self._client.request(method, path, json=body, params=params)
            if response.status_code == 429:
                if attempt == attempts:
                    break
                self._sleep(float(response.json().get("retry_after", 1)))
                continue
            if response.is_error:
                raise DiscordError(f"{method} {path}: {response.status_code} {response.text[:500]}")
            return response.json() if response.content else None
        raise DiscordError(f"{method} {path}: still rate limited after {attempts} attempts")
