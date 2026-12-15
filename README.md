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

- **Browser build (live):** GitHub Pages, built by `.github/workflows/pages.yml` from `web/`.
  The pipeline runs inside the page: `web/src/engine/pipeline.ts` is the `parts/` maths in
  TypeScript and `web/src/engine/model.ts` runs PP-HumanSeg through onnxruntime-web.
- **Server build:** `server/` (FastAPI + WebSocket) with the same `parts/` modules imported
  as they are. Useful when the device is weak and the model should run on a machine instead.
