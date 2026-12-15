"""
Part 8: Trick Recorder
Owner: Mostafa Ahmed Khalaf Soliman (مصطفى أحمد خلف سليمان)
"""

import os, cv2
from datetime import datetime


def toggle_recording_mostafa_khalaf(rec, shape, fps=20.0):
    """Start saving a trick video, or stop and save the best vanishing PNG."""
    if rec is not None:
        stop_recording_mostafa_khalaf(rec)
        return None
    os.makedirs("outputs", exist_ok=True)
    h, w = shape[:2]
    path = f"outputs/trick_{datetime.now():%Y%m%d_%H%M%S}.mp4"
    writer = cv2.VideoWriter(path, cv2.VideoWriter_fourcc(*"mp4v"), max(10.0, min(25.0, fps)), (w, h))
    if not writer.isOpened():
        path = path.replace(".mp4", ".avi")
        writer = cv2.VideoWriter(path, cv2.VideoWriter_fourcc(*"XVID"), max(10.0, min(25.0, fps)), (w, h))
    return {"writer": writer, "path": path, "best_pct": -1.0, "best_frame": None}


def record_frame_mostafa_khalaf(rec, frame, cloak_pct):
    """Write one frame and keep the frame with the highest vanishing %."""
    if rec is None: return
    rec["writer"].write(frame)
    if cloak_pct > rec["best_pct"]:
        rec["best_pct"], rec["best_frame"] = cloak_pct, frame.copy()


def stop_recording_mostafa_khalaf(rec):
    """Finish the video and save the best vanishing moment as PNG."""
    if rec is None: return
    rec["writer"].release()
    if rec["best_frame"] is not None: cv2.imwrite(os.path.splitext(rec["path"])[0] + "_best.png", rec["best_frame"])
    print(f"Saved trick video -> {rec['path']}")
