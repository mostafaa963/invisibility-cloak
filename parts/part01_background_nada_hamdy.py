"""
Part 1: Background
Owner: Nada Hamdy Hantash Saad (ندا حمدي هنطش سعد)
"""

import time, cv2, numpy as np

_bg_float = None


def _read_frame(cap, flip):
    ok, f = cap.read()
    if not ok and not flip:
        cap.set(cv2.CAP_PROP_POS_FRAMES, 0); ok, f = cap.read()
    return (cv2.flip(f, 1) if flip else f) if ok else None


def capture_background_nada_hamdy(cap, win="Invisibility Cloak", flip=True):
    """3-second countdown, then average 30 empty-room frames to remove noise."""
    global _bg_float
    t0 = time.perf_counter()
    while time.perf_counter() - t0 < 3.0:
        f = _read_frame(cap, flip)
        if f is None: return None
        cv2.putText(f, f"STEP OUT! {int(3.0 - (time.perf_counter() - t0)) + 1}...", (15, 35), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0, 0, 255), 2)
        cv2.imshow(win, f)
        if cv2.waitKey(1 if flip else 33) & 0xFF == ord("q"): return None
    frames = [f.astype(np.float32) for _ in range(30) if (f := _read_frame(cap, flip)) is not None]
    _bg_float = np.mean(frames, axis=0).astype(np.float32) if frames else None
    return np.clip(np.round(_bg_float), 0, 255).astype(np.uint8) if _bg_float is not None else None


def update_background_nada_hamdy(bg, frame, busy_mask, speed=0.01):
    """Slowly update background lighting ONLY on empty pixels (busy_mask == 0)."""
    global _bg_float
    _bg_float = bg.astype(np.float32) if (_bg_float is None or _bg_float.shape != bg.shape) else _bg_float
    cv2.accumulateWeighted(frame.astype(np.float32), _bg_float, speed, mask=(busy_mask == 0).astype(np.uint8) * 255)
    return np.clip(np.round(_bg_float), 0, 255).astype(np.uint8)
