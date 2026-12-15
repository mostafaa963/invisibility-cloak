"""
Part 10 Helper — Record, Hand-Mark, and Evaluate 20 Clips (Menna Mohamed)
Run: python3 testing/run_20_clip_test.py [record | mark | eval | demo]
"""

from collections import deque
import glob, os, sys, tempfile, time, cv2, numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from parts.part02_any_colour_abdelrahman_mostafa import get_hsv_ranges_abdelrahman_mostafa, pick_colour_abdelrahman_mostafa
from parts.part03_cloak_finder_mostafa_rabea import find_cloak_mask_mostafa_rabea
from parts.part04_mask_cleaner_esraa_ramadan import clean_mask_esraa_ramadan
from parts.part07_report_risks_marwan_mohamed import confirm_consent_marwan_mohamed
from parts.part10_test_lead_menna_mohamed import evaluate_mask_menna_mohamed, save_results_csv_menna_mohamed, summarize_results_menna_mohamed


def record_clips():
    if not confirm_consent_marwan_mohamed():
        return
    os.makedirs("test_data", exist_ok=True)
    cap, i = cv2.VideoCapture(0), 1
    while i <= 20:
        ok, f = cap.read()
        if not ok: break
        f = cv2.flip(f, 1)
        vis = f.copy()
        cv2.putText(vis, f"Clip {i}/20: [Space] record 2s | [q] quit", (12, 32), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (0, 255, 255), 2)
        cv2.imshow("Record 20 Clips", vis)
        k = cv2.waitKey(1) & 0xFF
        if k == ord("q"): break
        if k == ord(" "):
            frames, t0 = [], time.perf_counter()
            while time.perf_counter() - t0 < 2.0:
                ok2, f2 = cap.read()
                if ok2: frames.append(cv2.flip(f2, 1))
            if frames:
                h, w = frames[0].shape[:2]
                out = cv2.VideoWriter(f"test_data/clip_{i:02d}.mp4", cv2.VideoWriter_fourcc(*"mp4v"), 20.0, (w, h))
                for fr in frames: out.write(fr)
                out.release()
                cv2.imwrite(f"test_data/clip_{i:02d}.png", frames[len(frames) // 2])
                i += 1
    cap.release(); cv2.destroyAllWindows()


def mark_ground_truth():
    for path in sorted(glob.glob("test_data/clip_*.png")):
        if path.endswith("_gt.png") or os.path.exists(path.replace(".png", "_gt.png")):
            continue
        img, pts = cv2.imread(path), []
        cv2.namedWindow("Mark Cloak")
        cv2.setMouseCallback("Mark Cloak", lambda e, x, y, f, p: pts.append((x, y)) if e == cv2.EVENT_LBUTTONDOWN else None)
        while True:
            vis = img.copy()
            if len(pts) >= 2: cv2.polylines(vis, [np.array(pts)], False, (0, 255, 255), 2)
            cv2.putText(vis, "Click cloak corners | [s] Save | [r] Reset | [q] Skip", (10, 28), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 255, 0), 2)
            cv2.imshow("Mark Cloak", vis)
            k = cv2.waitKey(20) & 0xFF
            if k == ord("s") and len(pts) >= 3:
                mask = np.zeros(img.shape[:2], np.uint8); cv2.fillPoly(mask, [np.array(pts)], 255)
                cv2.imwrite(path.replace(".png", "_gt.png"), mask); break
            elif k == ord("r"): pts.clear()
            elif k == ord("q"): break
        cv2.destroyAllWindows()


def evaluate_all(folder="test_data", csv_path="outputs/test_results.csv"):
    rows = []
    for gt_path in sorted(glob.glob(os.path.join(folder, "clip_*_gt.png"))):
        img, gt = cv2.imread(gt_path.replace("_gt.png", ".png")), cv2.imread(gt_path, cv2.IMREAD_GRAYSCALE)
        ys, xs = np.where(gt > 0)
        if img is None or len(xs) == 0: continue
        ranges = get_hsv_ranges_abdelrahman_mostafa(pick_colour_abdelrahman_mostafa(img, int(np.mean(xs)), int(np.mean(ys))))
        t0 = time.perf_counter()
        _, steady = find_cloak_mask_mostafa_rabea(img, ranges, deque(maxlen=1))
        pred = clean_mask_esraa_ramadan(steady)
        fps = round(1.0 / max(1e-6, time.perf_counter() - t0), 1)
        v_pct, w_pct = evaluate_mask_menna_mohamed(pred, gt)
        rows.append((os.path.basename(gt_path).replace("_gt.png", ".png"), v_pct, w_pct, fps))
        print(f"{rows[-1][0]:<14} Vanished: {v_pct:6.2f}% | Room Wrong: {w_pct:5.2f}% | {fps:5.1f} FPS")
    if rows:
        avg_v, avg_w = summarize_results_menna_mohamed(rows)
        print(f"AVERAGE -> Vanished: {avg_v:.2f}% | Room Wrong: {avg_w:.2f}%")
        save_results_csv_menna_mohamed(rows, csv_path)


def run_demo():
    rng = np.random.default_rng(7)
    with tempfile.TemporaryDirectory() as tmp:
        i = 1
        for bgr in ((25, 25, 215), (35, 195, 40), (215, 65, 30), (30, 210, 220), (190, 40, 170)):
            for gain in (1.0, 0.65, 0.85, 1.12):
                img = np.full((480, 640, 3), (145, 150, 155), np.float32)
                gt = np.zeros((480, 640), np.uint8); cv2.rectangle(gt, (200, 120), (440, 380), 255, -1)
                img[gt > 0] = bgr
                cv2.imwrite(f"{tmp}/clip_{i:02d}.png", np.clip(img * gain + rng.normal(0, 7, img.shape), 0, 255).astype(np.uint8))
                cv2.imwrite(f"{tmp}/clip_{i:02d}_gt.png", gt); i += 1
        evaluate_all(tmp, "outputs/demo_test_results.csv")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "eval"
    {"record": record_clips, "mark": mark_ground_truth, "demo": run_demo}.get(cmd, evaluate_all)()
