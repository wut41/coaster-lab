# HEARTLINE

**A roller coaster that designs itself from physics.**

![HEARTLINE title screen: a generated hyper-coaster across golden-hour hills, with the live design log on the right](docs/intro.jpg)

Most coaster games give you track pieces and hope the physics works out. HEARTLINE goes the other way: you pick the **forces a rider should feel**, and the shape of the track is *integrated* from them. Every hill, loop, roll and turn comes out of the same equations that the train then rides. Each seed makes a different, fully verified hyper-coaster in well under a second. You can watch it being built, then ride it.

**One HTML file. Zero libraries. Zero assets. No network.** The WebGL2 renderer, procedural world, synthesized audio and physics designer are all hand-written.

▶ **Run it:** open [`heartline.html`](heartline.html) in a recent desktop or mobile browser (Chrome, Edge, Safari or Firefox with WebGL2).

---

## What you see

| | |
|---|---|
| ![Front-seat view at the bottom of the first drop: 147 km/h, 3.44 g](docs/pov-drop.jpg) | ![Chase camera over the camelback crest at −0.36 g ejector airtime](docs/chase-camelback.jpg) |
| **Front seat** at the bottom of the 73° first drop: 150 km/h, with a 3.4 g pull-out measured *at your heart*. | **Chase cam** over the camelback: −0.36 g of ejector airtime, the number on the right. |
| ![Night mode: the clothoid loop outlined in LED light under the stars](docs/night-loop.jpg) | ![Blueprint panel: plan view and g-force profile, with stats](docs/blueprint.jpg) |
| **Night mode**: LED-lit track, bloom, stars. The loop is a true clothoid. | **Blueprint**: the plan view coloured by felt g, the force profile, and the designer's full decision log. |

- **The build reveal.** On load, the track grows along its length while the designer's log streams in: *"Loop: solved top force 1.14 g → 43.7 m tall"*, *"Clearance: closest pass 4.6 m"*.
- **An auto-director** cuts between front seat, chase, trackside, drone, crane and orbit shots, picking a framing suited to each element (POV for drops, trackside for loops, chase for airtime).
- **Live instruments**: speed, vertical and lateral g at the rider's heart, a g-ball, and a full-ride telemetry strip. Click the strip to jump anywhere on the ride.
- **Golden hour / night**, a synthesized soundtrack (wind, wheel roar, lift-chain clicks, brake hiss, generative pads), and a 15-second "next coaster" loop after each ride, so it can run unattended as a kiosk. Left idle on the title screen, it starts riding by itself.

## How it works (short version)

1. **Integrate the heart, not the rail.** The simulation follows the rider's heart in a moving frame (forward T, up U, right R). A requested felt force maps directly to path curvature:
   `g_vertical = v²·κ_pitch / g + U·ŷ` → `κ_pitch = g·(g_vertical − U·ŷ) / v²`.
   Speed comes from energy with rolling friction and air drag. The rails are hung 1.1 m below the heart, so every roll is a heartline roll.
2. **Elements are force programs.** A clothoid loop is a ramp in felt force, solved by bisection for its target height. The zero-g roll asks for 0 g, which gives a ballistic parabola, and the roll is scheduled on tan(pitch) so its rate is constant in time. Turns auto-bank to cancel lateral g, and when a crest unloads the rider, the bank goes past 90°. **The overbanked turn is emergent, not scripted.**
3. **Comfort is engineered in.** Jerk limits of 5.5 g/s vertical and 4 g/s lateral, plus a roll-acceleration limit, keep transitions smooth.
4. **The designer checks its own work.** Every element runs in a sandbox first and is re-solved or dropped if it stalls or breaks a force limit. After the build, forces are re-measured by finite differences of the final geometry, track sections must stay at least 4 m apart, and a vector-field guidance law steers the train home so the circuit closes. A failed layout is re-planned from a derived seed.

The full write-up, with equations, references and an honesty box, is in the app under **How it works** (press `H`).

## Verified, not vibes

`node tools/verify.cjs 1000` designs 1,000 consecutive seeds and checks each one against the invariants below:

```
HEARTLINE verify · 1000 seeds from 1 · 73.3 s total
                     min … mean … max
  track length m     2200 … 2399 … 2627
  top speed km/h     144 … 150 … 155
  peak vertical g    3.53 … 3.88 … 4.24
  min vertical g     -0.45 … -0.31 … -0.10
  peak lateral g     0.87 … 0.96 … 1.04
  airtime s          6.6 … 10.1 … 12.7
  inversions         2 … 2 … 2
  verify Δg          0.100 … 0.163 … 0.237
  clearance m        4.08 … 4.74 … 5.31
  design time ms     59 … 73 … 202
  rejected layouts   55 (re-planned automatically)

✓ all 1000 designs pass every invariant
```

The invariants:

- the circuit closes;
- clearance is at least 4 m;
- vertical force stays between −1.2 g and 5 g, and lateral force within ±1.6 g;
- the rider frame is orthonormal;
- samples are evenly spaced;
- the train never stalls;
- the heart stays above the lake;
- verification error is under 0.3 g.

These design times were measured in Node. Exact numbers vary by machine.

## Controls

| Key | Action |
|---|---|
| `1`–`5` | Director · Front seat · Chase · Trackside · Orbit |
| `N` | Design a new coaster |
| `B` | Blueprint and design log |
| `H` | How it works |
| `T` | Golden hour / night |
| `M` | Sound |
| `Space` | Pause |
| `F` | Fullscreen |
| Drag / pinch / wheel | Orbit camera |

URL options: `?seed=42` (a specific coaster), `&night=1`, `&cam=pov|chase|side|orbit`, `&autoplay=1`, `&hud=0` (clean capture mode), `&nobuild=1` (skip the build reveal), `&stay=1` (no attract mode).

## Project layout

```
heartline/
  heartline.html   ← the deliverable (generated, self-contained)
  build.mjs        ← concatenates src/ into heartline.html
  src/
    math.js        vectors, matrices, seeded RNG, noise
    designer.js    the force-first track designer and verifier
    scene.js       track / supports / terrain / trees / station / train meshes
    gl.js          WebGL2 renderer: shadows, sky, water, HDR, bloom, ACES
    audio.js       Web Audio synthesis
    app.js         simulation, cameras, director, HUD, build reveal
    index.html     page template and the "How it works" article
    style.css      UI
  tools/
    verify.cjs     1,000-seed physics and geometry audit
    smoke.cjs      headless browser boot and screenshot test
    director.cjs   screenshots of the director on every element
```

Rebuild after editing: `node build.mjs`.

## Honesty box

This is a point-mass simulation for entertainment and teaching. Friction (μ = 0.015) and drag (k = 2.4·10⁻⁴ /m) are assumed values, not measurements. The force limits are design targets for this demo, not values quoted from a standard. Real rides are certified against standards such as ASTM F2291, using full multibody analysis. Nothing here is fit for building a real ride.

Testing: desktop and phone layouts were tested in headless Chromium, with software WebGL and phone viewport emulation. It has not been tested on physical phones.

## Sources

- Roller-coaster loop shapes (clothoid loops), University of Gothenburg / Liseberg physics: <https://physics.gu.se/LISEBERG/eng/loop_pe.html>
- The New Revolution (1976), the first modern clothoid loop: <https://en.wikipedia.org/wiki/The_New_Revolution>
- Heartline roll: <https://coasterpedia.net/wiki/Heartline_roll>
- Airtime (floater / ejector): <https://en.wikipedia.org/wiki/Airtime_(rides)>
- Energy losses on a real coaster, University of Gothenburg: <https://physics.gu.se/LISEBERG/tf/speedmonster/energy.html>
- Falcons Flight (scale reference): <https://en.wikipedia.org/wiki/Falcons_Flight>
- ASTM F2291, Design of Amusement Rides and Devices: <https://store.astm.org/f2291-23b.html>
