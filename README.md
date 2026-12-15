# Invisibility Cloak — Computational Perception Capstone Project

Live webcam & video **Invisibility Cloak & Fading Clones** project for **Computational Perception** (Dr. Ahmed M. AbdAl-Montalib).
Uses OpenCV + NumPy + bundled pretrained **PP-HumanSeg** ONNX model (`models/pphumanseg.onnx`) with zero backend/frontend.

All 10 student files in `parts/` are numbered in **exact execution pipeline order** (`part01` → `part10`) and strictly balanced (**36–38 lines each**).

## Setup
```bash
pip install -r requirements.txt
```

## Run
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

## Pipeline Order (`parts/`)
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
