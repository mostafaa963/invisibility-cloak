"""
Part 3: Cloak Finder
Owner: Mostafa Rabea Shaaban Ahmed (مصطفى ربيع شعبان احمد)
"""

import cv2
import numpy as np


def find_cloak_mask_mostafa_rabea(frame, hsv_ranges, history):
    """Convert frame to HSV, build cloak mask, and average last 5 frames (Lab 7)."""
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    raw = np.zeros(hsv.shape[:2], dtype=np.uint8)
    for lower, upper in hsv_ranges:
        part = cv2.inRange(hsv, lower, upper)
        raw = cv2.bitwise_or(raw, part)

    binary = (raw > 0).astype(np.float32)
    history.append(binary)
    avg = np.mean(history, axis=0)
    steady = (avg >= 0.5).astype(np.uint8) * 255
    return raw, steady


def cloak_percent_mostafa_rabea(mask):
    """Return what percentage of the frame is currently covered by the cloak."""
    covered = np.mean(mask > 0)
    percent = float(covered * 100.0)
    return round(percent, 2)


def label_mask_mostafa_rabea(mask, title, size, color):
    """Convert a binary mask to a labelled BGR panel for side-by-side viva view."""
    bgr = cv2.cvtColor(mask, cv2.COLOR_GRAY2BGR)
    panel = cv2.resize(bgr, size)
    cv2.putText(panel, title, (10, 65), cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2)
    return panel
