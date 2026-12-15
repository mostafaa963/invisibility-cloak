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
