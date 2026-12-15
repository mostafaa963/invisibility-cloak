"""
Smallest Working Version — Invisibility Cloak (Lab Demo 1)
Controls: [b] capture background | [t] pick center cloth colour | [q] quit
"""

import time
import cv2
import numpy as np

cap = cv2.VideoCapture(0)
if not cap.isOpened():
    raise RuntimeError("Could not open webcam (index 0).")
lower = np.array([95, 80, 50], dtype=np.uint8)   # default blue
upper = np.array([135, 255, 255], dtype=np.uint8)
bg = None


def capture_bg():
    t0 = time.perf_counter()
    while time.perf_counter() - t0 < 3:
        ok, f = cap.read()
        if not ok:
            return None
        f = cv2.flip(f, 1)
        sec = int(3 - (time.perf_counter() - t0)) + 1
        cv2.putText(f, f"Step out! Background in {sec}...", (20, 40), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0, 0, 255), 2)
        cv2.imshow("Smallest Cloak", f)
        if cv2.waitKey(1) & 0xFF == ord("q"):
            return None

    frames = []
    for i in range(30):
        ok, f = cap.read()
        if not ok:
            break
        f = cv2.flip(f, 1)
        frames.append(f.astype(np.float32))
        cv2.putText(f, f"Capturing: {i + 1}/30...", (20, 40), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0, 255, 0), 2)
        cv2.imshow("Smallest Cloak", f)
        if cv2.waitKey(1) & 0xFF == ord("q"):
            return None
    return np.mean(frames, axis=0).astype(np.uint8) if frames else None


def pick_color(frame):
    global lower, upper
    h_img, w_img = frame.shape[:2]
    cx, cy = w_img // 2, h_img // 2
    patch = cv2.cvtColor(frame[cy - 15:cy + 16, cx - 15:cx + 16], cv2.COLOR_BGR2HSV).reshape(-1, 3)
    h, s, v = np.median(patch, axis=0).astype(int)
    lower = np.array([max(0, h - 15), max(40, s - 60), max(30, v - 60)], dtype=np.uint8)
    upper = np.array([min(179, h + 15), min(255, s + 60), min(255, v + 60)], dtype=np.uint8)


while True:
    ok, frame = cap.read()
    if not ok:
        break
    frame = cv2.flip(frame, 1)
    result = frame.copy()

    if bg is not None:
        mask = cv2.inRange(cv2.cvtColor(frame, cv2.COLOR_BGR2HSV), lower, upper)
        result[mask > 0] = bg[mask > 0]  # replace cloth pixels with stored background
    else:
        cv2.putText(result, "Press [b] to capture empty background", (12, 62),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.72, (0, 255, 255), 2)

    h, w = result.shape[:2]
    cv2.rectangle(result, (w // 2 - 15, h // 2 - 15), (w // 2 + 15, h // 2 + 15), (0, 255, 255), 1)
    cv2.putText(result, "[b] Capture Bg | [t] Pick Colour | [q] Quit", (10, 28),
                cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
    cv2.imshow("Smallest Cloak", result)

    key = cv2.waitKey(1) & 0xFF
    if key == ord("q"):
        break
    elif key == ord("b"):
        bg = capture_bg()
    elif key == ord("t"):
        pick_color(frame)

cap.release()
cv2.destroyAllWindows()
