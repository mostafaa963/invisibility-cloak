# Measured numbers

Machine: the sandbox that built this (1 vCPU, 2 GB RAM, Python 3.10, OpenCV 5.1 headless, CPU only).
Frames: 90 real frames from `demo_video/yt_cloak_demo.mp4`, JPEG quality 70, exactly what the browser sends.

## Server side, per frame (decode JPEG → pipeline → encode JPEG)

| mode | size | mean | p95 | ceiling |
|---|---|---|---|---|
| CLOAK | 640×480 | 9.8 ms | 10.3 ms | 102 fps |
| CLOAK | 480×360 | 5.7 ms | 5.8 ms | 177 fps |
| CLONES | 640×480 | 29.3 ms | 30.3 ms | 34 fps |
| CLONES | 480×360 | 22.2 ms | 22.8 ms | 45 fps |
| CLOAK + CLONES | 640×480 | 29.4 ms | 31.5 ms | 34 fps |
| CLOAK + CLONES | 480×360 | 22.7 ms | 25.5 ms | 44 fps |

Stage breakdown in CLOAK + CLONES at 640×480: decode 0.73 ms, pipeline 29.6 ms (of which PP-HumanSeg
≈16 ms), encode 0.65 ms. The cloak-only mode never calls the segmentation net, which is why it is
three times faster.

## Over the wire (WebSocket, one frame in flight, localhost)

| metric | value |
|---|---|
| round trip mean | 34.9 ms |
| round trip median | 36.9 ms |
| round trip p95 | 38.9 ms |
| round trip max | 54.2 ms |
| effective frames per second | 28.7 |

Localhost has no network cost, and the client and server shared the single core, so this is a
CPU-bound floor rather than a network figure.

## In a real browser (headless Chrome, fake camera playing the demo clip, same 1-core machine)

| metric | value |
|---|---|
| server ms per frame | 42–57 ms |
| round trip | 79 ms |
| client fps | 16 |

The browser, the JPEG encoder and the server all shared one core here. A host with two or more
cores, with the client on the visitor's own device, should sit near the server-side ceiling above
plus the network distance; that is what the deployed Space has to be measured against.
