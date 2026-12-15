"""
Part 9: Screen and Modes (+ Team Integrator)
Owner: Nourhan Mostafa Hassan Ali (نورهان مصطفى حسن علي)
"""

import cv2, numpy as np
from parts.part03_cloak_finder_mostafa_rabea import label_mask_mostafa_rabea

MODES = ["CLOAK", "CLONES", "FADING CLONES", "CLOAK + CLONES"]


def next_mode_nourhan_mostafa(mode_idx):
    """Switch to the next mode in the list."""
    return (mode_idx + 1) % len(MODES)


def render_screen_nourhan_mostafa(out, raw, clean, mode, n_clones, fps, is_rec, show_masks=False, bg_ready=True):
    """Draw normal view (or Raw vs Clean mask view), top bar, and keys."""
    h, w = out.shape[:2]
    if show_masks:
        left = label_mask_mostafa_rabea(raw, "RAW (Mostafa)", (w // 2, h), (0, 255, 255))
        right = label_mask_mostafa_rabea(clean, "CLEAN (Esraa)", (w - w // 2, h), (0, 255, 0))
        disp = np.hstack([left, right])
    else:
        disp = out.copy()
        cv2.rectangle(disp, (w // 2 - 18, h // 2 - 18), (w // 2 + 18, h // 2 + 18), (0, 255, 255), 1)
        if not bg_ready:
            cv2.putText(disp, "Press [b] to capture empty room", (14, 68), cv2.FONT_HERSHEY_SIMPLEX, 0.72, (0, 255, 255), 2)

    cv2.rectangle(disp, (0, 0), (w, 36), (90, 75, 25), -1)
    cv2.putText(disp, f"{mode} MODE | CLONES: {n_clones} | FPS: {fps:.1f}", (10, 25), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
    if is_rec:
        cv2.putText(disp, "REC", (w - 58, 25), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
    cv2.rectangle(disp, (0, h - 24), (w, h), (25, 25, 25), -1)
    cv2.putText(disp, "[b]Bg [t]Color [m]Mode [Space]Clone [c]Clear [r]Rec [v]Masks [f]Fail [q]Quit", (6, h - 7), cv2.FONT_HERSHEY_SIMPLEX, 0.38, (230, 230, 230), 1)
    return disp
