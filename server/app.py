"""
FastAPI service for the invisibility cloak.

The browser sends one JPEG frame at a time over a WebSocket and gets the processed
frame back as JPEG, plus a small JSON block of numbers about the last frame. One
frame in flight at a time is what keeps the round trip honest: the browser cannot
pile up frames the server has no chance of answering.

    uvicorn server.app:app --host 0.0.0.0 --port 8000
"""

import json
import os
import time

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.concurrency import run_in_threadpool

from server.pipeline import MODES, Session, decode, encode

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB_DIST = os.path.join(HERE, "web", "dist")

app = FastAPI(title="Invisibility Cloak", docs_url="/api/docs", openapi_url="/api/openapi.json")
app.add_middleware(GZipMiddleware, minimum_size=1024)


@app.get("/api/health")
def health() -> JSONResponse:
    return JSONResponse(
        {
            "ok": True,
            "modes": MODES,
            "frames_for_background": 30,
            "jpeg_quality": 80,
        }
    )


@app.websocket("/ws")
async def stream(socket: WebSocket) -> None:
    await socket.accept()
    session = Session()
    await socket.send_json({"type": "hello", "modes": MODES, "background_frames": 30})
    last_stats = 0.0
    try:
        while True:
            message = await socket.receive()
            text = message.get("text")
            payload = message.get("bytes")
            if text is not None:
                try:
                    command = json.loads(text)
                except json.JSONDecodeError:
                    continue
                kind = command.get("type")
                if kind == "mode":
                    session.set_mode(int(command.get("index", 0)))
                elif kind == "next_mode":
                    session.next_mode()
                elif kind == "colour":
                    picked = session.pick_colour(int(command.get("x", 0)), int(command.get("y", 0)))
                    await socket.send_json(
                        {"type": "colour", "hsv": None if picked is None else [int(v) for v in picked]}
                    )
                elif kind == "background":
                    session.start_background()
                elif kind == "clear":
                    session.clear_clones()
                elif kind == "record":
                    session.recording = bool(command.get("on", False))
                continue

            if payload is None:
                continue
            try:
                frame = decode(payload)
            except ValueError:
                await socket.send_json({"type": "error", "message": "frame is not a readable image"})
                continue

            started = time.perf_counter()
            processed, stats = await run_in_threadpool(session.process, frame)
            body = await run_in_threadpool(encode, processed)
            await socket.send_bytes(body)

            now = time.perf_counter()
            if now - last_stats > 0.5:
                last_stats = now
                stats["type"] = "stats"
                stats["server_ms"] = round((now - started) * 1000.0, 1)
                stats["bytes_out"] = len(body)
                await socket.send_json(stats)
    except WebSocketDisconnect:
        return
    except RuntimeError:
        return


if os.path.isdir(WEB_DIST):
    app.mount("/", StaticFiles(directory=WEB_DIST, html=True), name="web")
else:

    @app.get("/")
    def placeholder() -> FileResponse:
        return FileResponse(os.path.join(HERE, "server", "placeholder.html"))
