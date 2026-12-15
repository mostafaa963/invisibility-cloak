---
title: Invisibility Cloak
emoji: 🧥
colorFrom: gray
colorTo: green
sdk: docker
app_port: 7860
pinned: false
---

# Invisibility Cloak — web version

Capstone project (Computational Perception): OpenCV + PP-HumanSeg invisibility cloak and fading
clones, moved from a desktop OpenCV window to FastAPI + React.

The browser sends one JPEG frame over a WebSocket; the server runs the same ten `parts/` modules
in the same order as `main.py` and answers with the processed frame.

## Where the live demo runs

- **Browser build (live):** GitHub Pages, served from the `gh-pages` branch. There is no CI
  workflow: `cd web && npm run build` writes `web/dist`, and that build is pushed to `gh-pages`.
  The pipeline runs inside the page: `web/src/engine/pipeline.ts` is the `parts/` maths in
  TypeScript and `web/src/engine/model.ts` runs PP-HumanSeg through onnxruntime-web.
- **Server build:** `server/` (FastAPI + WebSocket) with the same `parts/` modules imported
  as they are. Useful when the device is weak and the model should run on a machine instead.

## Run the desktop version (Python)

### Invisibility Cloak — Computational Perception Capstone Project

Live webcam & video **Invisibility Cloak & Fading Clones** project for **Computational Perception** (Dr. Ahmed M. AbdAl-Montalib).
Uses OpenCV + NumPy + bundled pretrained **PP-HumanSeg** ONNX model (`models/pphumanseg.onnx`) with zero backend/frontend.

All 10 student files in `parts/` are numbered in **exact execution pipeline order** (`part01` → `part10`) and strictly balanced (**36–38 lines each**).

#### Setup
```bash
pip install -r requirements.txt
```

#### Run
1. **Smallest Working Version (First Lab Demo):**
   ```bash
   python3 smallest_version.py
   ```
2. **Full 10-Part Program (asks: 1 = Live Camera, 2 = Video File Path):**
   ```bash
   python3 main.py
   python3 main.py demo_video/yt_cloak_demo.mp4   # or pass a video directly
   ```
3. **20-Clip Ground-Truth Test (Part 10 — Menna Mohamed):**
   ```bash
   python3 testing/run_20_clip_test.py record
   python3 testing/run_20_clip_test.py mark
   python3 testing/run_20_clip_test.py eval
   python3 testing/run_20_clip_test.py demo   # instant 20-clip test
   ```

#### Pipeline Order (`parts/`)
| Step | Part | Owner | File |
|---|---|---|---|
| 1 | Background | Nada Hamdy | `parts/part01_background_nada_hamdy.py` |
| 2 | Any Colour (`t`) | Abdelrahman Mostafa | `parts/part02_any_colour_abdelrahman_mostafa.py` |
| 3 | Cloak Finder | Mostafa Rabea | `parts/part03_cloak_finder_mostafa_rabea.py` |
| 4 | Mask Cleaner | Esraa Ramadan | `parts/part04_mask_cleaner_esraa_ramadan.py` |
| 5 | Clone Maker (`PP-HumanSeg`) | Ahmed Ramadan | `parts/part05_clone_maker_ahmed_ramadan.py` |
| 6 | Fading Clones | Marwa Abdelkader | `parts/part06_fading_clones_marwa_abdelkader.py` |
| 7 | Report & Risks (`EDITED VIDEO`) | Marwan Mohamed | `parts/part07_report_risks_marwan_mohamed.py` |
| 8 | Trick Recorder (`r`) | Mostafa Ahmed Khalaf | `parts/part08_trick_recorder_mostafa_khalaf.py` |
| 9 | Screen & Modes *(Integrator)* | Nourhan Mostafa | `parts/part09_screen_modes_nourhan_mostafa.py` |
| 10 | Test Lead (20 Clips) | Menna Mohamed | `parts/part10_test_lead_menna_mohamed.py` |

## Team

Ten students, one part each, in the order the pipeline runs. The names are exactly as they are
written in `docs/ONE_PAGE_PLAN.md` and in the owner line at the top of each `parts/` file.

| Step | Part | Name | Name (Arabic) | File |
|---|---|---|---|---|
| 1 | Background | Nada Hamdy Hantash Saad | ندا حمدي هنطش سعد | `parts/part01_background_nada_hamdy.py` |
| 2 | Any colour | Abdelrahman Mostafa Ibrahim Abdelmoez | عبد الرحمن مصطفى ابراهيم عبد المعز | `parts/part02_any_colour_abdelrahman_mostafa.py` |
| 3 | Cloak finder | Mostafa Rabea Shaaban Ahmed | مصطفى ربيع شعبان احمد | `parts/part03_cloak_finder_mostafa_rabea.py` |
| 4 | Mask cleaner | Esraa Ramadan Abdelhamid Mohamed | اسراء رمضان عبدالحميد محمد | `parts/part04_mask_cleaner_esraa_ramadan.py` |
| 5 | Clone maker | Ahmed Ramadan Eid Abdelgawad | احمد رمضان عيد عبدالجواد | `parts/part05_clone_maker_ahmed_ramadan.py` |
| 6 | Fading clones | Marwa Abdelkader Hassan Abdelhamid | مروة عبدالقادر حسن عبدالحميد | `parts/part06_fading_clones_marwa_abdelkader.py` |
| 7 | Report & risks | Marwan Mohamed Badry Sayed | مروان محمد بدري سيد | `parts/part07_report_risks_marwan_mohamed.py`, `docs/` |
| 8 | Trick recorder | Mostafa Ahmed Khalaf Soliman | مصطفى أحمد خلف سليمان | `parts/part08_trick_recorder_mostafa_khalaf.py` |
| 9 | Screen & modes (integrator) | Nourhan Mostafa Hassan Ali | نورهان مصطفى حسن علي | `parts/part09_screen_modes_nourhan_mostafa.py`, `main.py` |
| 10 | Test lead | Menna Mohamed Abdelmoez Rashad | منة محمد عبد المعز رشاد | `parts/part10_test_lead_menna_mohamed.py`, `testing/` |
