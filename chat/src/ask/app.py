from typing import Any

from fastapi import FastAPI, HTTPException, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger
from pydantic import BaseModel, ConfigDict
from uvicorn.middleware.proxy_headers import ProxyHeadersMiddleware

from ask.desk import Desk
from ask.language import Language
from ask.pages import SITE_URL
from ask.proof import ProofOfWork
from ask.reply import Shown


class Question(BaseModel):
    model_config = ConfigDict(extra="forbid")

    question: str
    # The language of the page the visitor asks from; it decides when the question alone does not.
    locale: Language
    # The visitor's ALTCHA solution, base64 as the widget hands it over.
    altcha: str


def create_app(desk: Desk, proof: ProofOfWork, trusted_proxies: list[str]) -> FastAPI:
    app = FastAPI(title="Ask", docs_url=None, redoc_url=None, openapi_url=None)
    app.add_middleware(CORSMiddleware, allow_origins=[SITE_URL], allow_methods=["GET", "POST"], allow_headers=["Content-Type"])
    # The visitor's address comes from X-Forwarded-For only when the reverse proxy itself sent the request.
    app.add_middleware(ProxyHeadersMiddleware, trusted_hosts=trusted_proxies)

    async def health() -> dict[str, str]:
        return {"status": "ok"}

    async def challenge(response: Response) -> dict[str, Any]:
        response.headers["Cache-Control"] = "no-store"
        return proof.challenge()

    async def ask(question: Question, request: Request) -> Shown:
        if request.client is None:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="The visitor's address is unknown")
        refusal = proof.refusal(question.altcha)
        if refusal is not None:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=refusal)
        reply = await desk.ask(question.question, question.locale, request.client.host)
        logger.info(f"Ask: a {reply.language} question was {reply.outcome}")
        return reply

    app.add_api_route("/health", health, methods=["GET"])
    app.add_api_route("/api/challenge", challenge, methods=["GET"])
    app.add_api_route("/api/ask", ask, methods=["POST"])
    return app
