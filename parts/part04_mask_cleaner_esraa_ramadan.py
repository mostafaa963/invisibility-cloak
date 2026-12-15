"""
Part 4: Mask Cleaner
Owner: Esraa Ramadan Abdelhamid Mohamed (اسراء رمضان عبدالحميد محمد)
"""

import cv2
import numpy as np


def clean_mask_esraa_ramadan(mask):
    """Remove specks (MORPH_OPEN) and fill holes (MORPH_CLOSE) via cv2.morphologyEx."""
    k_open = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    k_close = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))
    k_dilate = np.ones((3, 3), np.uint8)
    no_specks = cv2.morphologyEx(mask, cv2.MORPH_OPEN, k_open)
    no_holes = cv2.morphologyEx(no_specks, cv2.MORPH_CLOSE, k_close, iterations=2)
    cleaned = cv2.dilate(no_holes, k_dilate)
    return cleaned


def make_soft_alpha_esraa_ramadan(cleaned_mask, blur=15):
    """Blur the binary mask to create smooth [0, 1] soft edges (Lab 8)."""
    mask_float = cleaned_mask.astype(np.float32) / 255.0
    blurred = cv2.GaussianBlur(mask_float, (blur, blur), 0)
    alpha = np.clip(blurred, 0.0, 1.0)
    return alpha


def blend_soft_cloak_esraa_ramadan(frame, bg, cleaned_mask):
    """Soften edges and alpha-blend the cloak with the stored background (Lab 8)."""
    alpha = make_soft_alpha_esraa_ramadan(cleaned_mask)
    a = alpha[:, :, np.newaxis]
    bg_f = bg.astype(np.float32)
    frame_f = frame.astype(np.float32)
    blended = a * bg_f + (1.0 - a) * frame_f
    return np.clip(blended, 0, 255).astype(np.uint8), alpha
