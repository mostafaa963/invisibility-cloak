# Invisibility Cloak — Capstone Project Report

**Course:** Computational Perception · Final Project  
**Instructor:** Dr. Ahmed M. AbdAl-Montalib  
**Project:** Project 8 of 10 — Invisibility Cloak  
**Report Lead (Part 7):** Marwan Mohamed Badry Sayed  
**Team Integrator (Part 9):** Nourhan Mostafa Hassan Ali  

---

## 1. Introduction & Goal

Invisibility Cloak is a real-time computer vision application built with Python, OpenCV, and NumPy that runs live from a standard webcam (or a video file for testing). The system accomplishes two interactive visual effects in one unified loop:

1. **Invisibility Cloak:** After recording a clean empty-room background on pressing `b`, any plain cloth of any user-selected colour (`t`) vanishes smoothly on screen, revealing the room behind the player.
2. **Time Clones & Fading Clones:** In clone modes, the system segments the player using the pretrained **PP-HumanSeg** neural model (`models/pphumanseg.onnx` via `cv2.dnn`, ~100 FPS on CPU), captures cut-out snapshots over time as the player walks across the room, layers them in chronological order behind the live player, and smoothly fades older clones away.

The project builds directly on **Lab 1** (live camera loop, drawing, pixel blending), **Lab 2** (HSV colour masks and key `t` sampling), **Lab 4** (`time.perf_counter()` speed measurement), **Lab 7** (multi-frame averaging for steady masks), and **Lab 8** (`person_prob`, soft alpha blending, and edited-media ethics), while adding new techniques not taught in the labs: morphological noise/hole removal (`cv2.morphologyEx`), red hue wrap-around in HSV, gentle adaptive background updating (`cv2.accumulateWeighted`), and chronological clone compositing.

---

## 2. System Architecture & Team Ownership (Exact Pipeline Order)

To keep the program modular, strictly balanced (**36–38 lines per student**), testable, and fast on CPU-only lab computers, the codebase is ordered in exact execution sequence under `parts/`, connected by `main.py`.

| Step | Part | Owner | Module | Key Responsibility |
|---|---|---|---|---|
| 1 | Background | Nada Hamdy Hantash Saad | `part01_background_nada_hamdy.py` | `[b]` 3-second countdown, 30-frame averaged empty room, gentle `cv2.accumulateWeighted` lighting updates on static pixels. |
| 2 | Any Colour | Abdelrahman Mostafa Ibrahim Abdelmoez | `part02_any_colour_abdelrahman_mostafa.py` | Key `t` sampling from center box, `(h+90)%180` red wrap-around median, 1- or 2-range HSV output. |
| 3 | Cloak Finder | Mostafa Rabea Shaaban Ahmed | `part03_cloak_finder_mostafa_rabea.py` | BGR-to-HSV conversion, `cv2.inRange` combination, 5-frame temporal average (`deque`, Lab 7), cloak coverage %. |
| 4 | Mask Cleaner | Esraa Ramadan Abdelhamid Mohamed | `part04_mask_cleaner_esraa_ramadan.py` | `cv2.morphologyEx` (`MORPH_OPEN` removes specks, `MORPH_CLOSE` fills holes), `GaussianBlur` soft edges, Lab 8 alpha blending. |
| 5 | Clone Maker | Ahmed Ramadan Eid Abdelgawad | `part05_clone_maker_ahmed_ramadan.py` | Pretrained `PP-HumanSeg` (`models/pphumanseg.onnx`) `person_prob`, timed/manual clone snapshots (max 5), layered compositing. |
| 6 | Fading Clones | Marwa Abdelkader Hassan Abdelhamid | `part06_fading_clones_marwa_abdelkader.py` | Linear fade weight `max(0, 1 - age / 8.0)` and automatic removal of faded clones. |
| 7 | Report & Risks | Marwan Mohamed Badry Sayed | `part07_report_risks_marwan_mohamed.py`, `docs/` | `"EDITED VIDEO"` disclosure overlay (Lab 8), live failure logger (`f`), consent verification (Rule 6), and final report. |
| 8 | Trick Recorder | Mostafa Ahmed Khalaf Soliman | `part08_trick_recorder_mostafa_khalaf.py` | Toggleable `.mp4` (or `.avi` fallback) recording (`r`) plus automatic `_best.png` snapshot of highest vanishing coverage. |
| 9 | Screen & Modes *(Integrator)* | Nourhan Mostafa Hassan Ali | `part09_screen_modes_nourhan_mostafa.py`, `main.py` | Mode switching (`CLOAK`, `CLONES`, `FADING CLONES`, `CLOAK + CLONES`), top HUD bar, `time.perf_counter()` FPS, `[v]` mask view, integration. |
| 10 | Test Lead | Menna Mohamed Abdelmoez Rashad | `part10_test_lead_menna_mohamed.py`, `testing/` | 20-clip recording tool, manual polygon ground-truth annotator, automated accuracy & CSV export. |

---

## 3. Key Technical Challenges & Solutions

### 3.1 Clean & Adaptive Background (Step 1)
A single webcam frame contains sensor grain. Pressing `b` triggers a 3-second countdown and averages **30 empty-room frames** to suppress sensor noise cleanly. Because lab lights or auto-exposure can drift over time, `update_background_nada_hamdy` applies `cv2.accumulateWeighted` (`speed = 0.01`) **strictly on empty pixels** where neither the cloak nor a person is detected, keeping the room updated without truncation drift or ghosts.

### 3.2 Any Colour Including Red Wrap-Around (Steps 2 & 3)
In OpenCV HSV, Hue lies in `[0, 179]`, meaning red splits across both ends (`[0..15]` and `[165..179]`). Step 2 detects wrap-around (`max - min > 90`), shifts Hue by `+90 % 180` before computing the median, and returns **two HSV intervals** whenever `H ± 15` crosses `0` or `179`. Step 3 combines all intervals with `cv2.bitwise_or` and averages the last 5 frames (Lab 7) to stop single-frame flicker.

### 3.3 Removing Holes & Harsh Edges (Step 4)
Raw HSV masks suffer from tiny background specks and dark holes along cloth folds. Step 4 applies:
1. `cv2.morphologyEx(..., cv2.MORPH_OPEN)` to erase isolated specks.
2. `cv2.morphologyEx(..., cv2.MORPH_CLOSE)` to seal holes inside the cloak.
3. `cv2.GaussianBlur` on the float mask to obtain a soft alpha map `α ∈ [0, 1]`, blended via `result = α · background + (1 − α) · frame`.

### 3.4 Real-Time Pretrained Clones & Smooth Fading (Steps 5 & 6)
Step 5 runs the lightweight pretrained **PP-HumanSeg** ONNX model (`192×192`, ~100 FPS on CPU via `cv2.dnn`) **only** when a clone mode is active. Clones are rendered oldest-to-newest with weights computed by Step 6 (`weight = 1 - age / 8.0`), followed by the live player on top so the real person never clips behind their past clones.

---

## 4. Testing Methodology & Results (Step 10)

Following Rule 4 and Page 9 of the handout:
1. **Data Collection:** 20 short clips are filmed using `python3 testing/run_20_clip_test.py record` across multiple plain cloth colours and lighting setups.
2. **Ground Truth First:** Before running the cloak algorithm, one frame per clip is hand-marked using `python3 testing/run_20_clip_test.py mark` to create exact ground-truth binary masks.
3. **Evaluation Metrics:** `python3 testing/run_20_clip_test.py eval` computes:
   - **Cloak Vanished % (Recall):** `TP / (TP + FN) × 100`
   - **Room Wrongly Replaced % (False Positive Rate):** `FP / (FP + TN) × 100`
   - **Speed (FPS):** measured live with `time.perf_counter()` (Lab 4).

### Summary Table *(Fill in after running `python3 testing/run_20_clip_test.py eval` on your 20 filmed clips)*

| Condition / Colour | Clips | Avg Cloak Vanished % | Avg Room Wrongly Replaced % | Avg FPS |
|---|---:|---:|---:|---:|
| Bright Lab Lighting | 5 | | | |
| Dim Room Lighting | 5 | | | |
| Shadows / Folds | 5 | | | |
| Glare / Mixed Light | 5 | | | |
| **Overall (20 Clips)** | **20** | | | |

*(Attach screenshots of: (a) Smallest working version, (b) Raw vs. Clean Mask comparison using key `v`, and (c) Cloak + Fading Clones live demo.)*

---

## 5. Failure Cases, Limits, Risks & Ethics (Step 7)

### 5.1 Documented Failure Cases
During development and testing (logged with key `f` into `outputs/failure_cases.txt`), the system fails or degrades under these known conditions:
1. **Camera Movement:** If the stand bumps or tilts after background capture, the stored background misaligns with the live room. *(Fix: press `b` to recapture background.)*
2. **Matching Room Colours:** If a shirt, chair, or wall shares the cloak's HSV hue, those room pixels are wrongly replaced (higher False Positive %). *(Fix: pick a unique strong cloth colour.)*
3. **Deep Cloth Shadows & Specular Glare:** Very dark folds drop Value (`V`) and bright glare washes out Saturation (`S`), creating temporary holes in the cloak.
4. **Sudden Lighting Shifts:** Turning lights on/off changes room brightness faster than gentle background adaptation can track.
5. **Fast Motion Lag:** Rapidly moving across the frame leaves a thin coloured edge trail due to Lab 7's 5-frame temporal mask average.

### 5.2 Risks & Potential Harm
- **Deceptive / Unlabelled Media:** Video manipulation can mislead viewers if shared as unedited footage.
- **Privacy & Consent:** Recording classmates or bystanders without permission violates privacy and course Rule 6.

### 5.3 Safeguards Implemented
- **Informed Consent:** All participants confirm consent via `docs/CONSENT_FORM.md` and `confirm_consent_marwan_mohamed()` before recording. Unconsented recordings are never saved or kept.
- **Clear Disclosure (Lab 8):** Every live output and recorded `.mp4` clip displays `"EDITED VIDEO"` via `add_edited_label_marwan_mohamed()`.

---

## 6. Conclusion

Our 10-student team built a fast, strictly balanced (36–38 lines per student), live **Invisibility Cloak** system ordered step-by-step along the computer vision pipeline. Starting from a verified smallest working version, we integrated HSV colour picking with red wrap-around, 5-frame smoothing, morphological mask cleaning and soft alpha blending, pretrained PP-HumanSeg player clones with linear fading, trick recording, a full 20-clip ground-truth evaluation pipeline, and explicit ethical safeguards.
