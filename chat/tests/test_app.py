from agentic_data_analyst import RateLimit
from conftest import solved
from fastapi import FastAPI
from fastapi.testclient import TestClient

from ask.desk import Desk

SITE = "https://www.datenwissenschaften.com"


def ask(client: TestClient, question: str, altcha: str, forwarded: str) -> dict[str, object]:
    response = client.post(
        "/api/ask", json={"question": question, "locale": "en", "altcha": altcha}, headers={"X-Forwarded-For": forwarded}
    )
    assert response.status_code == 200, response.text
    return response.json()


def test_health(client: TestClient) -> None:
    assert client.get("/health").json() == {"status": "ok"}


def test_a_question_with_a_solved_proof_is_answered(client: TestClient) -> None:
    reply = ask(client, "What does ops-gate give agents?", solved(client), "203.0.113.7")

    assert reply["outcome"] == "answered"
    assert reply["pages"] == [{"title": "Open source", "url": f"{SITE}/en/open-source"}]


def test_a_question_without_a_valid_proof_is_refused(client: TestClient) -> None:
    response = client.post("/api/ask", json={"question": "What is ops-gate?", "locale": "en", "altcha": "bm90IGEgcHJvb2Y="})

    assert response.status_code == 403


def test_a_proof_counts_once(client: TestClient) -> None:
    altcha = solved(client)
    ask(client, "What does ops-gate give agents?", altcha, "203.0.113.7")

    response = client.post("/api/ask", json={"question": "What is ops-gate?", "locale": "en", "altcha": altcha})

    assert response.status_code == 403
    assert response.json()["detail"] == "The proof of work was used before"


def test_the_trusted_proxy_tells_visitors_apart(client: TestClient, desk: Desk) -> None:
    desk.visitors = RateLimit("1/hour")
    ask(client, "What does ops-gate give agents?", solved(client), "203.0.113.7")

    reply = ask(client, "Where does a project start?", solved(client), "198.51.100.2")

    assert reply["outcome"] == "answered"


def test_an_untrusted_client_cannot_pick_its_address(app: FastAPI, desk: Desk) -> None:
    desk.visitors = RateLimit("1/hour")
    with TestClient(app, client=("192.0.2.10", 40000)) as client:
        ask(client, "What does ops-gate give agents?", solved(client), "203.0.113.7")

        reply = ask(client, "Where does a project start?", solved(client), "198.51.100.2")

    assert reply["outcome"] == "rate_limited"


def test_only_the_website_may_ask_from_a_browser(client: TestClient) -> None:
    preflight = {"Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "Content-Type"}

    allowed = client.options("/api/ask", headers={**preflight, "Origin": SITE})
    foreign = client.options("/api/ask", headers={**preflight, "Origin": "https://example.com"})

    assert allowed.headers["access-control-allow-origin"] == SITE
    assert "access-control-allow-origin" not in foreign.headers
