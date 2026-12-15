"""
Invisibility Cloak — Tiny Main Program (Pipeline Order: Part 1 -> Part 9; Part 10 = Test)
Run: python3 main.py          (asks: 1 = Live Camera, 2 = Video File Path)
     python3 main.py path.mp4 (starts directly on a video file)
"""

from collections import deque
import sys, time, cv2, numpy as np

from parts.part01_background_nada_hamdy import capture_background_nada_hamdy, update_background_nada_hamdy
from parts.part02_any_colour_abdelrahman_mostafa import get_hsv_ranges_abdelrahman_mostafa, pick_colour_abdelrahman_mostafa
from parts.part03_cloak_finder_mostafa_rabea import cloak_percent_mostafa_rabea, find_cloak_mask_mostafa_rabea
from parts.part04_mask_cleaner_esraa_ramadan import blend_soft_cloak_esraa_ramadan, clean_mask_esraa_ramadan
from parts.part05_clone_maker_ahmed_ramadan import add_clone_ahmed_ramadan, draw_clones_ahmed_ramadan, person_prob_ahmed_ramadan
from parts.part06_fading_clones_marwa_abdelkader import get_fade_weights_marwa_abdelkader
from parts.part07_report_risks_marwan_mohamed import add_edited_label_marwan_mohamed, log_failure_marwan_mohamed
from parts.part08_trick_recorder_mostafa_khalaf import record_frame_mostafa_khalaf, stop_recording_mostafa_khalaf, toggle_recording_mostafa_khalaf
from parts.part09_screen_modes_nourhan_mostafa import MODES, next_mode_nourhan_mostafa, render_screen_nourhan_mostafa

DEFAULT_DEMO = "demo_video/yt_cloak_demo.mp4"


def choose_source():
    if len(sys.argv) > 1:
        return (0, True) if sys.argv[1] == "0" else (sys.argv[1], False)
    print("Choose input:\n  1) Live Camera (Webcam)\n  2) Video File Path")
    ans = input("Enter 1 or 2 (or paste video path): ").strip()
    if ans in ("", "1"):
        return 0, True
    if ans == "2":
        p = input(f"Video path [Enter = {DEFAULT_DEMO}]: ").strip()
        return (p or DEFAULT_DEMO), False
    return ans, False


WIN = "Invisibility Cloak"
source, is_cam = choose_source()
cap = cv2.VideoCapture(source)
assert cap.isOpened(), f"Could not open source: {source}"
if is_cam:
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)

bg, picked_hsv, history = None, np.array([110, 170, 150]), deque(maxlen=5)
mode_idx, clones, last_t, rec, show_masks = 0, [], 0.0, None, False
prev_t = time.perf_counter()

while True:
    ok, frame = cap.read()
    if not ok:
        if not is_cam:
            cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
            continue
        break
    if is_cam:
        frame = cv2.flip(frame, 1)

    now = time.perf_counter()
    fps, prev_t, mode = 1.0 / max(1e-5, now - prev_t), now, MODES[mode_idx]

    # Step 2 -> Step 3 -> Step 4: Colour -> Cloak Mask -> Clean & Soft Blend
    ranges = get_hsv_ranges_abdelrahman_mostafa(picked_hsv)
    raw, steady = find_cloak_mask_mostafa_rabea(frame, ranges, history)
    clean = clean_mask_esraa_ramadan(steady)

    if bg is None:
        out, cloak_a = frame.copy(), np.zeros(frame.shape[:2], np.float32)
    else:
        cloak_img, cloak_a = blend_soft_cloak_esraa_ramadan(frame, bg, clean)
        if mode == "CLOAK":
            out, busy = cloak_img, clean
        else:
            # Step 5 -> Step 6: Cut out player & clones -> Fade clones -> Draw
            prob = person_prob_ahmed_ramadan(frame, bg) * (1.0 - cloak_a if mode == "CLOAK + CLONES" else 1.0)
            last_t = add_clone_ahmed_ramadan(clones, frame, prob, now, last_t)
            weights = get_fade_weights_marwa_abdelkader(clones, now, fading_on=(mode != "CLONES"))
            out = draw_clones_ahmed_ramadan(cloak_img if mode == "CLOAK + CLONES" else frame, prob, clones, weights)
            busy = np.where((clean > 0) | (prob > 0.2), 255, 0).astype(np.uint8)
        bg = update_background_nada_hamdy(bg, frame, busy)  # Step 1: Update static bg

    # Step 7 -> Step 8 -> Step 9: Label -> Record -> Render Screen
    out = add_edited_label_marwan_mohamed(out)
    record_frame_mostafa_khalaf(rec, out, cloak_percent_mostafa_rabea(clean))
    cv2.imshow(WIN, render_screen_nourhan_mostafa(out, raw, clean, mode, len(clones), fps, rec is not None, show_masks, bg is not None))

    k = cv2.waitKey(1 if is_cam else 33) & 0xFF
    if k == ord("q"): break
    elif k == ord("b"): bg = capture_background_nada_hamdy(cap, WIN, flip=is_cam)
    elif k == ord("t"): picked_hsv = pick_colour_abdelrahman_mostafa(frame, frame.shape[1] // 2, frame.shape[0] // 2); history.clear()
    elif k == ord("m"): mode_idx = next_mode_nourhan_mostafa(mode_idx)
    elif k == ord(" ") and bg is not None:
        if mode == "CLOAK": mode_idx = 2
        p_now = person_prob_ahmed_ramadan(frame, bg) * (1.0 - cloak_a if MODES[mode_idx] == "CLOAK + CLONES" else 1.0)
        last_t = add_clone_ahmed_ramadan(clones, frame, p_now, now, last_t, force=True)
    elif k == ord("c"): clones.clear()
    elif k == ord("r"): rec = toggle_recording_mostafa_khalaf(rec, out.shape, fps)
    elif k == ord("v"): show_masks = not show_masks
    elif k == ord("f"): log_failure_marwan_mohamed(mode)

stop_recording_mostafa_khalaf(rec)
cap.release()
cv2.destroyAllWindows()
