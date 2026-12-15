"""
Server-side session around the team's pipeline.

The ten files in parts/ are imported as they are: this module only keeps their
per-user state (background, five-frame mask history, clones) and runs the same
steps in the same order as main.py.

Two things differ from the desktop program, both because one server serves many
sessions at once:

* part01 keeps the running background average in a module global. Here each
  session owns its own float buffer and calls cv2.accumulateWeighted with the
  same 0.01 speed.
* the PP-HumanSeg net is a single shared model, and OpenCV's Net is not safe to
  run from two threads at once, so inference is serialised by a lock.
"""

from collections import deque
import threading
import time

import cv2
import numpy as np

from parts.part02_any_colour_abdelrahman_mostafa import (
    get_hsv_ranges_abdelrahman_mostafa,
    pick_colour_abdelrahman_mostafa,
)
from parts.part03_cloak_finder_mostafa_rabea import cloak_percent_mostafa_rabea, find_cloak_mask_mostafa_rabea
from parts.part04_mask_cleaner_esraa_ramadan import blend_soft_cloak_esraa_ramadan, clean_mask_esraa_ramadan
from parts.part05_clone_maker_ahmed_ramadan import (
    add_clone_ahmed_ramadan,
    draw_clones_ahmed_ramadan,
    person_prob_ahmed_ramadan,
)
from parts.part06_fading_clones_marwa_abdelkader import get_fade_weights_marwa_abdelkader

MODES = ["CLOAK", "CLONES", "FADING CLONES", "CLOAK + CLONES"]
BG_FRAMES = 30
BG_SECONDS = 3.0
JPEG_QUALITY = 80

_NET_LOCK = threading.Lock()


def _person_prob(frame: np.ndarray, bg: np.ndarray) -> np.ndarray:
    with _NET_LOCK:
        return person_prob_ahmed_ramadan(frame, bg)


class Session:
    """One browser's view of the room: its own background, history and clones."""

    def __init__(self) -> None:
        self.bg: np.ndarray | None = None
        self._bg_float: np.ndarray | None = None
        self.history: deque = deque(maxlen=5)
        self.picked_hsv = np.array([110, 170, 150])
        self.mode_idx = 0
        self.clones: list = []
        self.last_t = 0.0
        self.recording = False
        self.last_frame: np.ndarray | None = None
        self.last_output: np.ndarray | None = None
        self.bg_run: list[np.ndarray] | None = None
        self.bg_started = 0.0
        self.frames = 0
        self.last_clean: np.ndarray | None = None

    # ---- background ------------------------------------------------------

    def start_background(self) -> None:
        """The web twin of pressing [b]: collect frames, average them, step out."""
        self.bg_run = []
        self.bg_started = time.perf_counter()

    def background_progress(self) -> dict:
        if self.bg_run is None:
            return {"active": False, "collected": 0, "needed": BG_FRAMES, "seconds_left": 0.0}
        return {
            "active": True,
            "collected": len(self.bg_run),
            "needed": BG_FRAMES,
            "seconds_left": round(max(0.0, BG_SECONDS - (time.perf_counter() - self.bg_started)), 2),
        }

    def _add_background_frame(self, frame: np.ndarray) -> bool:
        assert self.bg_run is not None
        self.bg_run.append(frame.astype(np.float32))
        if len(self.bg_run) < BG_FRAMES:
            return False
        self._bg_float = np.mean(self.bg_run, axis=0).astype(np.float32)
        self.bg = np.clip(np.round(self._bg_float), 0, 255).astype(np.uint8)
        self.bg_run = None
        self.history.clear()
        return True

    def _update_background(self, frame: np.ndarray, busy_mask: np.ndarray) -> None:
        if self.bg is None:
            return
        if self._bg_float is None or self._bg_float.shape != self.bg.shape:
            self._bg_float = self.bg.astype(np.float32)
        cv2.accumulateWeighted(frame.astype(np.float32), self._bg_float, 0.01, mask=(busy_mask == 0).astype(np.uint8) * 255)
        self.bg = np.clip(np.round(self._bg_float), 0, 255).astype(np.uint8)

    # ---- controls --------------------------------------------------------

    def set_mode(self, index: int) -> None:
        if 0 <= index < len(MODES):
            self.mode_idx = index

    def next_mode(self) -> None:
        self.mode_idx = (self.mode_idx + 1) % len(MODES)

    def pick_colour(self, x: int, y: int) -> np.ndarray | None:
        if self.last_frame is None:
            return None
        h, w = self.last_frame.shape[:2]
        self.picked_hsv = pick_colour_abdelrahman_mostafa(self.last_frame, min(max(x, 0), w - 1), min(max(y, 0), h - 1))
        self.history.clear()
        return self.picked_hsv

    def clear_clones(self) -> None:
        self.clones.clear()

    # ---- the pipeline ----------------------------------------------------

    def process(self, frame: np.ndarray) -> tuple[np.ndarray, dict]:
        """Run the parts/ pipeline on one frame and return the frame to show."""
        started = time.perf_counter()
        marks: dict[str, float] = {}
        self.frames += 1
        self.last_frame = frame
        now = time.perf_counter()
        mode = MODES[self.mode_idx]

        ranges = get_hsv_ranges_abdelrahman_mostafa(self.picked_hsv)
        raw, steady = find_cloak_mask_mostafa_rabea(frame, ranges, self.history)
        clean = clean_mask_esraa_ramadan(steady)
        self.last_clean = clean
        marks["mask"] = (time.perf_counter() - started) * 1000.0

        if self.bg_run is not None:
            done = self._add_background_frame(frame)
            out = frame.copy()
            cloak_a = np.zeros(frame.shape[:2], np.float32)
            if done:
                out = frame.copy()
            marks["total"] = (time.perf_counter() - started) * 1000.0
            return out, {
                "mode": mode,
                "background": self.background_progress(),
                "background_ready": self.bg is not None,
                "cloak_percent": cloak_percent_mostafa_rabea(clean),
                "clones": len(self.clones),
                "ms": {k: round(v, 1) for k, v in marks.items()},
                "recording": self.recording,
            }

        if self.bg is None:
            out = frame.copy()
            marks["total"] = (time.perf_counter() - started) * 1000.0
            return out, {
                "mode": mode,
                "background": self.background_progress(),
                "background_ready": False,
                "cloak_percent": cloak_percent_mostafa_rabea(clean),
                "clones": 0,
                "ms": {k: round(v, 1) for k, v in marks.items()},
                "recording": self.recording,
            }

        cloak_img, cloak_a = blend_soft_cloak_esraa_ramadan(frame, self.bg, clean)
        marks["cloak"] = (time.perf_counter() - started) * 1000.0

        if mode == "CLOAK":
            out = cloak_img
            busy = clean
        else:
            prob = _person_prob(frame, self.bg) * (1.0 - cloak_a if mode == "CLOAK + CLONES" else 1.0)
            marks["segment"] = (time.perf_counter() - started) * 1000.0
            self.last_t = add_clone_ahmed_ramadan(self.clones, frame, prob, now, self.last_t)
            weights = get_fade_weights_marwa_abdelkader(self.clones, now, fading_on=(mode != "CLONES"))
            out = draw_clones_ahmed_ramadan(cloak_img if mode == "CLOAK + CLONES" else frame, prob, self.clones, weights)
            busy = np.where((clean > 0) | (prob > 0.2), 255, 0).astype(np.uint8)
            marks["clones"] = (time.perf_counter() - started) * 1000.0

        self._update_background(frame, busy)
        self.last_output = out
        marks["total"] = (time.perf_counter() - started) * 1000.0
        return out, {
            "mode": mode,
            "background": self.background_progress(),
            "background_ready": True,
            "cloak_percent": cloak_percent_mostafa_rabea(clean),
            "clones": len(self.clones),
            "ms": {k: round(v, 1) for k, v in marks.items()},
            "recording": self.recording,
        }


def encode(frame: np.ndarray, quality: int = JPEG_QUALITY) -> bytes:
    ok, buffer = cv2.imencode(".jpg", frame, [int(cv2.IMWRITE_JPEG_QUALITY), quality])
    if not ok:
        raise RuntimeError("could not encode frame")
    return buffer.tobytes()


def decode(payload: bytes) -> np.ndarray:
    array = np.frombuffer(payload, dtype=np.uint8)
    frame = cv2.imdecode(array, cv2.IMREAD_COLOR)
    if frame is None:
        raise ValueError("frame is not a readable image")
    return frame
