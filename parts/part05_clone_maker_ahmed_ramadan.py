"""
Part 5: Clone Maker
Owner: Ahmed Ramadan Eid Abdelgawad (احمد رمضان عيد عبدالجواد)
Uses pretrained PP-HumanSeg (models/pphumanseg.onnx) for person_prob (Lab 8).
"""

import os, cv2, numpy as np

_MODEL = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models", "pphumanseg.onnx")
_NET = cv2.dnn.readNetFromONNX(_MODEL) if os.path.exists(_MODEL) else None


def person_prob_ahmed_ramadan(frame, bg):
    """Return [0, 1] person probability mask using pretrained PP-HumanSeg."""
    if _NET is not None:
        img = (cv2.resize(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB), (192, 192)).astype(np.float32) / 255.0 - 0.5) / 0.5
        _NET.setInput(cv2.dnn.blobFromImage(img))
        return np.clip(cv2.resize(_NET.forward()[0][1], (frame.shape[1], frame.shape[0])), 0.0, 1.0)
    diff = cv2.cvtColor(cv2.absdiff(frame, bg), cv2.COLOR_BGR2GRAY)
    return cv2.GaussianBlur((diff > 28).astype(np.float32), (13, 13), 0)


def add_clone_ahmed_ramadan(clones, frame, prob, now, last_t, interval=2.5, force=False):
    """Save a cut-out copy of the player every 2.5s (max 5 clones)."""
    if np.mean(prob > 0.4) < 0.02 or (not force and now - last_t < interval): return last_t
    clones.append({"image": frame.copy(), "alpha": prob.copy(), "time": now})
    if len(clones) > 5: clones.pop(0)
    return now


def draw_clones_ahmed_ramadan(base, prob, clones, weights):
    """Draw saved clones oldest-to-newest, then draw the live player on top."""
    out = base.astype(np.float32)
    for c, w in zip(clones, weights):
        a = (c["alpha"] * w)[:, :, np.newaxis]
        out = a * c["image"].astype(np.float32) + (1.0 - a) * out
    la = prob[:, :, np.newaxis]
    return np.clip(la * base.astype(np.float32) + (1.0 - la) * out, 0, 255).astype(np.uint8)
