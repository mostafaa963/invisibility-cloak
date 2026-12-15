# One-Page Capstone Project Plan — Invisibility Cloak

**Course:** Computational Perception · Final Project (Dr. Ahmed M. AbdAl-Montalib)  
**Project:** Project 8 of 10 — **Invisibility Cloak** (Hard)  
**Team Size:** 10 Students | **Integrator:** Nourhan Mostafa Hassan Ali

---

## 1. Project
We are building **Invisibility Cloak**, a live webcam application where holding up a plain cloth of any chosen colour makes the player disappear into the stored room background, and in clone modes leaves behind fading copies of the player as they walk across the room. Anyone watching understands the goal in one sentence: *"Put on a cloak of any chosen colour and vanish live on camera, or leave fading clones of yourself behind."*

---

## 2. Pipeline (Exact Execution Order: Part 1 → Part 9; Part 10 = Test)

```text
+-------------+     +------------------------+     +---------------------------+
| Live Camera | --> | Part 1: Background     |     | Part 2: Any Colour        |
| or Video    |     | [b] 3s + 30-frame avg  |     | Key 't' center box +      |
+------+------+     | + gentle auto-adapt    |     | Red wrap-around (0/179)   |
       |            +-----------+------------+     +-------------+-------------+
       v                        |                                |
+---------------------------+   |                                v
| Part 3: Cloak Finder      | <----------------------------------+
| BGR->HSV + inRange +      |
| Lab 7 5-frame average     |
+-------------+-------------+
              v
+---------------------------+     +---------------------------+
| Part 4: Mask Cleaner      | --> | Part 5: Clone Maker       |
| morphologyEx OPEN/CLOSE   |     | Pretrained PP-HumanSeg    |
| + GaussianBlur + Blend    |     | person_prob + 5 clones    |
+-------------+-------------+     +-------------+-------------+
              |                                 v
              |                   +---------------------------+
              |                   | Part 6: Fading Clones     |
              |                   | Linear alpha fade w/ time |
              |                   +-------------+-------------+
              v                                 v
+-------------------------------------------------------------+
| Part 7: Report & Risks ("EDITED VIDEO" label + [f] logger)  |
|   --> Part 8: Trick Recorder ([r] .mp4 + best frame .png)   |
|   --> Part 9: Screen & Modes (HUD, FPS, [m] modes, [v] view)|
+-------------------------------------------------------------+
| Offline Evaluation: Part 10: Test Lead (20 clips + GT CSV)  |
+-------------------------------------------------------------+
```

---

## 3. Team Parts & Ownership (Ordered by Pipeline Step, 36–38 Lines Each)

| Step | Part | Student Name (English) | Student Name (Arabic) | Code File |
|---|---|---|---|---|
| 1 | **Background** | Nada Hamdy Hantash Saad | ندا حمدي هنطش سعد | `parts/part01_background_nada_hamdy.py` |
| 2 | **Any colour** | Abdelrahman Mostafa Ibrahim Abdelmoez | عبد الرحمن مصطفى ابراهيم عبد المعز | `parts/part02_any_colour_abdelrahman_mostafa.py` |
| 3 | **Cloak finder** | Mostafa Rabea Shaaban Ahmed | مصطفى ربيع شعبان احمد | `parts/part03_cloak_finder_mostafa_rabea.py` |
| 4 | **Mask cleaner** | Esraa Ramadan Abdelhamid Mohamed | اسراء رمضان عبدالحميد محمد | `parts/part04_mask_cleaner_esraa_ramadan.py` |
| 5 | **Clone maker** | Ahmed Ramadan Eid Abdelgawad | احمد رمضان عيد عبدالجواد | `parts/part05_clone_maker_ahmed_ramadan.py` |
| 6 | **Fading clones** | Marwa Abdelkader Hassan Abdelhamid | مروة عبدالقادر حسن عبدالحميد | `parts/part06_fading_clones_marwa_abdelkader.py` |
| 7 | **Report & risks** | Marwan Mohamed Badry Sayed | مروان محمد بدري سيد | `parts/part07_report_risks_marwan_mohamed.py`, `docs/` |
| 8 | **Trick recorder** | Mostafa Ahmed Khalaf Soliman | مصطفى أحمد خلف سليمان | `parts/part08_trick_recorder_mostafa_khalaf.py` |
| 9 | **Screen & modes *(Integrator)*** | Nourhan Mostafa Hassan Ali | نورهان مصطفى حسن علي | `parts/part09_screen_modes_nourhan_mostafa.py`, `main.py` |
| 10 | **Test lead** | Menna Mohamed Abdelmoez Rashad | منة محمد عبد المعز رشاد | `parts/part10_test_lead_menna_mohamed.py`, `testing/` |

---

## 4. Test Plan (Known Ground Truth)
- **Dataset:** 20 short clips filmed across multiple plain cloth colours (e.g., blue, green, red, yellow) and lighting setups (bright lab, dim room, window glare, shadows).
- **Right Answers First:** Before running the program on the test clips, we extract one frame per clip and mark the true cloak boundary by hand (`python3 testing/run_20_clip_test.py mark`) to save binary ground-truth masks.
- **Metrics Reported (`python3 testing/run_20_clip_test.py eval`):**
  1. **% of Cloak Vanished** (Recall = `TP / (TP + FN)`)
  2. **% of Room Wrongly Replaced** (False Positive Rate = `FP / (FP + TN)`)
  3. **Live FPS** measured with `time.perf_counter()` (Lab 4).

---

## 5. Limits, Risks & Consent
- **Where it fails:** Camera movement after capturing background, sudden room lighting changes, room objects/clothes sharing the cloak's hue, strong shadows/wrinkles on the cloth, and fast motion lag from 5-frame averaging.
- **Potential harm:** Edited videos could be misleading if shared out of context, or people could be filmed without permission.
- **Mitigation & Consent:** Every participant signs/confirms our consent form (`docs/CONSENT_FORM.md`) before filming; no unconsented recordings are kept; all live & saved videos display an `"EDITED VIDEO"` disclosure label (Lab 8).

---

## 6. Smallest Working Version (First Lab Demo)
Implemented in `smallest_version.py`: a still camera captures the empty room background on pressing `b` (3-second countdown, 30-frame average). When a player holds one coloured cloth and presses `t`, pixels matching its HSV range are replaced directly by the stored background pixels.
