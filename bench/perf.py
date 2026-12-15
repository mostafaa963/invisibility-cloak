"""
Honest numbers for the web version.

A) in-process: take real frames from demo_video, JPEG-encode them like the browser
   does, then decode -> pipeline -> encode, and time every stage.
B) over the wire: run uvicorn, connect a WebSocket client, send the same frames one
   at a time and wait for each answer, so the round trip includes everything.

    python3 bench/perf.py            # both
    python3 bench/perf.py local      # A only
    python3 bench/perf.py ws         # B only
"""

import asyncio
import json
import os
import statistics
import subprocess
import sys
import time

import cv2
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from server.pipeline import Session, decode, encode  # noqa: E402

VIDEO = os.path.join(ROOT, "demo_video", "yt_cloak_demo.mp4")
FRAMES = 120
SIZE = (640, 480)


def frames_from_video(limit: int = FRAMES) -> list[bytes]:
    cap = cv2.VideoCapture(VIDEO)
    out = []
    while len(out) < limit:
        ok, frame = cap.read()
        if not ok:
            break
        out.append(encode(cv2.resize(frame, SIZE), 70))
    cap.release()
    return out


def describe(name: str, values: list[float]) -> dict:
    return {
        "stage": name,
        "n": len(values),
        "mean": round(statistics.fmean(values), 2),
        "median": round(statistics.median(values), 2),
        "p95": round(sorted(values)[max(0, int(len(values) * 0.95) - 1)], 2),
        "max": round(max(values), 2),
    }


def bench_local(payloads: list[bytes], mode_index: int = 3) -> dict:
    session = Session()
    session.set_mode(mode_index)
    # a background the pipeline can blend with: the first frame, then 30 frames in
    session.start_background()
    for payload in payloads[:30]:
        session.process(decode(payload))
    decode_ms, pipe_ms, encode_ms, total_ms, inner = [], [], [], [], []
    for payload in payloads:
        t0 = time.perf_counter()
        frame = decode(payload)
        t1 = time.perf_counter()
        processed, stats = session.process(frame)
        t2 = time.perf_counter()
        encode(processed)
        t3 = time.perf_counter()
        decode_ms.append((t1 - t0) * 1000)
        pipe_ms.append((t2 - t1) * 1000)
        encode_ms.append((t3 - t2) * 1000)
        total_ms.append((t3 - t0) * 1000)
        inner.append(stats)
    mean_total = statistics.fmean(total_ms)
    return {
        "mode": inner[-1]["mode"],
        "server_fps_ceiling": round(1000.0 / mean_total, 1),
        "stages": [
            describe("decode jpeg", decode_ms),
            describe("pipeline (parts/)", pipe_ms),
            describe("encode jpeg", encode_ms),
            describe("total per frame", total_ms),
        ],
    }


async def bench_ws(payloads: list[bytes], port: int = 8011) -> dict:
    import websockets

    async with websockets.connect(f"ws://127.0.0.1:{port}/ws", max_size=8 * 1024 * 1024) as socket:
        hello = json.loads(await socket.recv())
        await socket.send(json.dumps({"type": "mode", "index": 3}))
        await socket.send(json.dumps({"type": "background"}))
        for payload in payloads[:30]:
            await socket.send(payload)
            await socket.recv()
        rtts, sizes = [], []
        for payload in payloads:
            started = time.perf_counter()
            await socket.send(payload)
            body = await socket.recv()
            rtts.append((time.perf_counter() - started) * 1000)
            sizes.append(len(body))
        return {
            "hello": hello,
            "round_trip_ms": describe("send -> answer", rtts),
            "round_trip_fps": round(1000.0 / statistics.fmean(rtts), 1),
            "answer_bytes": {"mean": round(statistics.fmean(sizes)), "max": max(sizes)},
        }


def main() -> None:
    what = sys.argv[1] if len(sys.argv) > 1 else "both"
    payloads = frames_from_video()
    print(f"frames: {len(payloads)} at {SIZE[0]}x{SIZE[1]} jpeg q70, {len(payloads[0]) / 1024:.1f} KB each")
    if what in ("both", "local"):
        print(json.dumps({"local": bench_local(payloads)}, indent=2, ensure_ascii=False))
    if what in ("both", "ws"):
        port = 8011
        server = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "server.app:app", "--host", "127.0.0.1", "--port", str(port), "--log-level", "warning"],
            cwd=ROOT,
        )
        try:
            for _ in range(120):
                time.sleep(0.25)
                try:
                    import urllib.request

                    urllib.request.urlopen(f"http://127.0.0.1:{port}/api/health", timeout=1)
                    break
                except Exception:
                    continue
            print(json.dumps({"websocket": asyncio.run(bench_ws(payloads, port))}, indent=2, ensure_ascii=False))
        finally:
            server.terminate()
            server.wait(timeout=10)


if __name__ == "__main__":
    main()
