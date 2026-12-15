"""
Part 2: Any Colour
Owner: Abdelrahman Mostafa Ibrahim Abdelmoez (عبد الرحمن مصطفى ابراهيم عبد المعز)
"""

import cv2
import numpy as np


def pick_colour_abdelrahman_mostafa(frame, x, y, box=18):
    """Pick cloth HSV colour from center box around (x, y) (works for red too!)."""
    h_img, w_img = frame.shape[:2]
    patch = frame[max(0, y - box):min(h_img, y + box + 1), max(0, x - box):min(w_img, x + box + 1)]
    hsv = cv2.cvtColor(patch, cv2.COLOR_BGR2HSV).reshape(-1, 3)

    h_vals = hsv[:, 0].astype(int)
    if h_vals.max() - h_vals.min() > 90:  # Red wraps around 0 and 179
        h = (int(np.median((h_vals + 90) % 180)) - 90) % 180
    else:
        h = int(np.median(h_vals))
    return np.array([h, int(np.median(hsv[:, 1])), int(np.median(hsv[:, 2]))], dtype=int)


def get_hsv_ranges_abdelrahman_mostafa(picked_hsv, th=15, ts=65, tv=65):
    """Return 1 or 2 (lower, upper) HSV ranges; splits automatically for red (0/179)."""
    h, s, v = int(picked_hsv[0]), int(picked_hsv[1]), int(picked_hsv[2])
    ls, hs = max(40, s - ts), min(255, s + ts)
    lv, hv = max(35, v - tv), min(255, v + tv)

    if h - th < 0:
        return [(np.array([0, ls, lv], np.uint8), np.array([h + th, hs, hv], np.uint8)),
                (np.array([180 + h - th, ls, lv], np.uint8), np.array([179, hs, hv], np.uint8))]
    if h + th > 179:
        return [(np.array([h - th, ls, lv], np.uint8), np.array([179, hs, hv], np.uint8)),
                (np.array([0, ls, lv], np.uint8), np.array([h + th - 180, hs, hv], np.uint8))]
    return [(np.array([h - th, ls, lv], np.uint8), np.array([h + th, hs, hv], np.uint8))]
