import asyncio
import threading
from collections.abc import AsyncGenerator, Callable
from contextlib import asynccontextmanager
from dataclasses import asdict
from typing import Any

from fastapi import FastAPI
from loguru import logger

from community.news import NewsReport
from community.shape import Shaped


def create_app(
    shape: Callable[[], Shaped],
    news: Callable[[Shaped], NewsReport],
    interval: float,
    online: Callable[[threading.Event], None] | None = None,
) -> FastAPI:
    """Shapes the server before it serves, so a layout that fails fails the deploy; then checks the news every interval
    and, with online, keeps the bot's gateway presence."""
    status: dict[str, Any] = {"shaped": None, "news": None}
    stop = threading.Event()

    def check(shaped: Shaped) -> None:
        while not stop.is_set():
            try:
                report = news(shaped)
                status["news"] = asdict(report)
                if report.posted:
                    logger.info("Posted {}", report.posted)
            except Exception as error:  # one failed check must not end the loop
                logger.exception("The news check failed")
                status["news"] = {"error": str(error)}
            stop.wait(interval)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncGenerator[None]:
        shaped = await asyncio.to_thread(shape)
        logger.info("Shaped the server: {}", shaped.report or "no changes")
        status["shaped"] = shaped.report
        thread = threading.Thread(target=check, args=(shaped,), daemon=True, name="news")
        thread.start()
        if online is not None:
            threading.Thread(target=online, args=(stop,), daemon=True, name="presence").start()
        yield
        stop.set()
        thread.join(timeout=5)

    app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)

    @app.get("/health")
    def health() -> dict[str, bool]:
        return {"ok": True}

    @app.get("/status")
    def get_status() -> dict[str, Any]:
        """What the last shaping changed and what the last news check posted or failed on."""
        return status

    return app
