# 10.11.0 browser tests

Headless Chromium (playwright-core + @sparticuz/chromium, SwiftShader) with a fake cloud and all network blocked
except a local three.js. `h.mjs` is the harness (paths inside point at the test machine; adjust before reuse).

- `rush1.mjs`: Rush profile audit on every ride (normal lap, perfect driver, boost the whole lap).
- `rush3.mjs <w> <h> <quality> <tag> <bot|boost>`: a live Rush run with real key presses, screenshots.
- `reg.mjs <file> <w> <h> <quality> <tag>`: old saves + broken Rush save, a normal ride, reward popup timing, perf numbers.
- `start.mjs <file> <w> <h> <tag>`: title screen screenshot and button list.

Results: `docs/changes/CHANGES-10.11.md`.
