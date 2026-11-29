# Performance report

Measured on 2026-11-29 with `node hub/tests/perf.mjs` in headless Chromium 143 using SwiftShader, a CPU
software renderer. Real phones draw with a GPU, so treat frame rates here as a floor, not a forecast.

| Measure | Desktop 1440x900 | Phone 390x844 |
| --- | --- | --- |
| Home ready | 158 ms | 174 ms |
| Largest contentful paint | 256 ms | 88 ms |
| Home transfer (uncompressed) | 170 KB | 125 KB |
| Hero animation | 14 fps | 30 fps (capped) |
| JS heap | 10 MB | 10 MB |
| Time Machine open | 39 ms | 44 ms |

## Initial download (gzip)

CSS 10 KB, app shell 4.7 KB, DOM helpers 3.2 KB, track renderer 3.7 KB, all page modules together 35.6 KB.
Pages load as separate modules on first visit. Data: rides 41 KB, manifest 13.8 KB, content 8.8 KB.
Archived builds are only fetched when someone presses Play.

## What was tuned

- The 3D track renderer batches rails into 8 depth bands drawn with `Path2D` (a handful of strokes per frame
  instead of one per segment) and caches theme colours.
- The home hero caps device pixel ratio at 1.5 and frame rate at 30, and stops drawing when off screen or
  when reduced motion is on.

## The one soft spot

The desktop hero runs at about 14 fps under software rendering. With the canvas hidden the page holds 61 fps,
so the cost is the full-width canvas being rasterised on the CPU. On GPU hardware this should not show, but it
has not been measured on a real device. If it does show, the next steps are a smaller hero canvas or a static
frame on low-power devices.
