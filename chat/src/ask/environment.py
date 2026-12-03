from collections.abc import Mapping
from dataclasses import dataclass

NAMES = {
    "anthropic_key": "ASK_ANTHROPIC_API_KEY",
    "altcha_key": "ASK_ALTCHA_KEY",
    "trusted_proxies": "TRUSTED_PROXY_IPS",
}


@dataclass(frozen=True, slots=True)
class AskEnvironment:
    anthropic_key: str
    # Signs the proof-of-work challenges.
    altcha_key: str
    # The reverse proxy's addresses, comma-separated; only their X-Forwarded-For is believed.
    trusted_proxies: list[str]


def ask_environment(environment: Mapping[str, str]) -> AskEnvironment:
    missing = [name for name in NAMES.values() if not environment.get(name, "").strip()]
    if missing:
        raise RuntimeError(f"Ask needs {', '.join(missing)}")
    return AskEnvironment(
        anthropic_key=environment[NAMES["anthropic_key"]],
        altcha_key=environment[NAMES["altcha_key"]],
        trusted_proxies=[address.strip() for address in environment[NAMES["trusted_proxies"]].split(",")],
    )
