from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True, slots=True)
class CommunityEnvironment:
    # The bot's token from the Discord Developer Portal.
    token: str
    # The server's id.
    guild: str
    layout: Path
    # Seconds between news checks.
    interval: float


def community_environment(environment: Mapping[str, str]) -> CommunityEnvironment:
    token = environment.get("DISCORD_TOKEN", "").strip()
    guild = environment.get("DISCORD_GUILD", "").strip()
    if not token or not guild:
        raise RuntimeError("The community bot needs DISCORD_TOKEN and DISCORD_GUILD")
    if not guild.isdigit():
        raise RuntimeError("DISCORD_GUILD is the server's numeric id")
    interval = environment.get("NEWS_INTERVAL_SECONDS", "900").strip()
    if not interval.isdigit() or int(interval) < 60:
        raise RuntimeError("NEWS_INTERVAL_SECONDS is a whole number of at least 60")
    return CommunityEnvironment(token, guild, Path(environment.get("COMMUNITY_LAYOUT", "layout.toml")), float(interval))
