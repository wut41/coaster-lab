# Benchmark results (the scoreboard's raw tables)

How to reproduce: `cd tests && npm ci`, then
`node build.mjs --check` and `node tools/bench/gen_bench.js --file coaster_lab_v10_1.html --seeds 2 --pace off|on`.
Machine: a shared cloud container (software WebGL, no GPU). Times are slow and **only comparable on the same machine**.
Sample: 2 seeds x 7 styles = 14 Generate clicks per arm, so small differences (a few points, a few seconds) are noise.
Raw numbers: `bench-baseline-pace-off.json`, `bench-lane-a-pace-on.json`.

## Lane A: the tuner aims for pacing (same build, switch flipped with `paceTune`)

| style | pass off | pass on | pacing off | pacing on | pacing min off | pacing min on | s/click off | s/click on |
|---|---|---|---|---|---|---|---|---|
| family | 3.00 | 3.00 | 47.7 | 79.7 | 0 | 58 | 20.5 | 38.2 |
| looper | 3.00 | 3.00 | 83.5 | 82.2 | 62 | 68 | 36.5 | 39.4 |
| launch | 3.00 | 3.00 | 81.7 | 92.7 | 61 | 72 | 64.6 | 40.9 |
| hyper | 3.00 | 3.00 | 85.7 | 93.0 | 63 | 91 | 50.9 | 47.7 |
| twister | 3.00 | 3.00 | 68.5 | 75.8 | 42 | 43 | 79.8 | 71.9 |
| woodie | 2.00 | 2.50 | 59.3 | 78.0 | 36 | 63 | 123.6 | 129.1 |
| any | 3.00 | 3.00 | 64.0 | 77.7 | 0 | 55 | 35.8 | 51.9 |
| **overall** | **2.86** | **2.93** | **70.6** | **82.8** | | | avg 58.8 | avg 59.9 |

Duplicates 3 % -> 0 %. Results failing the full check after generation: 0 and 0. Page errors: 0 and 0.

**Read this honestly**
* Pacing is a *simulated game-design heuristic* (see `src/v10/js/32_pace.js`), calibrated on the 12 hand-built rides
  (average 69.3 on the final metric). It is not a measure of real-world ride quality and not a safety rating.
* Family coasters got **shorter** with pacing on (419 m -> 370 m). That is a mild side-effect: a shorter ride has less
  room for quiet stretches. The "at least 5 elements" rule stops the worst of it. Lane B/C should watch length.
* **Woodie is the weakest style**: 2 of 3 pass at best and one click takes about 2 minutes on this machine. It is the best
  first target for lane B (search) and lane C (grammar).
* Two hand-built rides score low in the simulation, which is a finding about the rides, not the metric:
  **Nova Giant 0** (the last third coasts at about 7 m/s, 23 % of top speed; a quiet stretch of 23 s) and
  **Pendulum Pass 35** (a 20 s quiet stretch, no finale).
* An "early stop" (stop tuning once pacing >= 90 and no warnings) gave back the extra time in the first run
  (family 48.7 s -> 34.4 s on the 4-style check). Final table above includes it.

## Tests actually run (final build)
`tests/t33_gen_arena.js` 14/14 PASS (new) · `tests/t7_v10_rides.js` all PASS (generator, preview, Place it, Undo) ·
`tests/t16_builder.js` 28 PASS, 0 FAIL. Not run: the other 24 suites (nothing outside the generator changed, but they were
not re-run here), real phones, and the 10.2-10.33 build line.
