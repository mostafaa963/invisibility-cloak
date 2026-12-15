"""
Part 10: Test Lead
Owner: Menna Mohamed Abdelmoez Rashad (منة محمد عبد المعز رشاد)
"""

import csv, os, numpy as np


def evaluate_mask_menna_mohamed(pred_mask, gt_mask):
    """Compare predicted mask vs hand-marked ground truth (% Vanished, % Room Wrong)."""
    pred, gt = pred_mask > 0, gt_mask > 0
    tp = int(np.sum(pred & gt))
    fp = int(np.sum(pred & ~gt))
    fn = int(np.sum(~pred & gt))
    tn = int(np.sum(~pred & ~gt))
    vanished = 100.0 * tp / (tp + fn) if (tp + fn) > 0 else 0.0
    wrong = 100.0 * fp / (fp + tn) if (fp + tn) > 0 else 0.0
    return round(vanished, 2), round(wrong, 2)


def summarize_results_menna_mohamed(rows):
    """Compute overall average (% Cloak Vanished, % Room Wrong) across all clips."""
    if not rows:
        return 0.0, 0.0
    avg_v = float(np.mean([r[1] for r in rows]))
    avg_w = float(np.mean([r[2] for r in rows]))
    return round(avg_v, 2), round(avg_w, 2)


def save_results_csv_menna_mohamed(rows, path="outputs/test_results.csv"):
    """Save the 20-clip benchmark table to CSV for the final report."""
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["clip", "cloak_vanished_pct", "room_wrong_pct", "fps"])
        w.writerows(rows)
    return path
