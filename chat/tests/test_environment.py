import pytest

from ask.environment import ask_environment

COMPLETE = {"ASK_ANTHROPIC_API_KEY": "key", "ASK_ALTCHA_KEY": "secret", "TRUSTED_PROXY_IPS": "172.17.0.1, 10.0.0.0/8"}


def test_the_trusted_proxies_are_a_list() -> None:
    assert ask_environment(COMPLETE).trusted_proxies == ["172.17.0.1", "10.0.0.0/8"]


@pytest.mark.parametrize("name", list(COMPLETE))
def test_every_value_is_required(name: str) -> None:
    with pytest.raises(RuntimeError, match=name):
        ask_environment({**COMPLETE, name: " "})
