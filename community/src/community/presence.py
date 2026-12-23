import asyncio
import json
import random
import threading
from collections.abc import Callable
from typing import Any, Protocol

import websockets
from loguru import logger

GATEWAY = "wss://gateway.discord.gg/?v=10&encoding=json"
DISPATCH, HEARTBEAT, IDENTIFY, RECONNECT, INVALID_SESSION, HELLO = 0, 1, 2, 7, 9, 10
# Close codes after which connecting again cannot help: bad token, bad intents.
FATAL = {4004, 4013, 4014}
WATCHING = 3


class Socket(Protocol):
    async def send(self, message: str) -> None: ...
    async def recv(self) -> str | bytes: ...
    def __aiter__(self) -> Any: ...


def identify(token: str) -> dict[str, Any]:
    """Logs in without intents (the bot reads nothing from the gateway) and shows it online, watching the site."""
    return {
        "op": IDENTIFY,
        "d": {
            "token": token,
            "intents": 0,
            "properties": {"os": "linux", "browser": "datenwissenschaften-community", "device": "datenwissenschaften-community"},
            "presence": {
                "status": "online",
                "afk": False,
                "since": None,
                "activities": [{"name": "datenwissenschaften.com", "type": WATCHING}],
            },
        },
    }


async def session(socket: Socket, token: str) -> None:
    """One gateway session: hello, identify, heartbeats until Discord asks for a new connection or closes this one."""
    hello = json.loads(await socket.recv())
    interval = hello["d"]["heartbeat_interval"] / 1000
    await socket.send(json.dumps(identify(token)))
    state: dict[str, int | None] = {"seq": None}

    async def beat() -> None:
        await asyncio.sleep(interval * random.random())  # Discord asks for a jittered first heartbeat
        while True:
            await socket.send(json.dumps({"op": HEARTBEAT, "d": state["seq"]}))
            await asyncio.sleep(interval)

    beating = asyncio.create_task(beat())
    try:
        async for raw in socket:
            event = json.loads(raw)
            if event.get("s") is not None:
                state["seq"] = event["s"]
            if event["op"] == HEARTBEAT:
                await socket.send(json.dumps({"op": HEARTBEAT, "d": state["seq"]}))
            elif event["op"] in (RECONNECT, INVALID_SESSION):
                return
    finally:
        beating.cancel()


def stay_online(token: str, stop: threading.Event, connect: Callable[[str], Any] = websockets.connect) -> None:
    """Keeps a gateway session open until stop is set, connecting again after a drop."""
    pause = 5.0
    while not stop.is_set():

        async def once() -> None:
            async with connect(GATEWAY) as socket:
                await session(socket, token)

        try:
            asyncio.run(once())
            pause = 5.0
        except websockets.ConnectionClosed as closed:
            code = closed.rcvd.code if closed.rcvd else None
            logger.warning("The gateway closed the connection ({})", code)
            pause = 3600.0 if code in FATAL else pause
        except Exception:  # a dropped connection must not end the presence
            logger.exception("The gateway session failed")
            pause = min(pause * 2, 300.0)
        stop.wait(pause)
