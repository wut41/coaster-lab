# Coaster Sandbox 11.1.0: Coaster Intelligence 3

A big upgrade of the 🧠 Coaster Coach. The ride physics, the ✓ Check rules, the Coach score and saved designs did not change.
It is still rules plus simulation on the player's own device: not an AI model, no network, no cost.

**It reads the ride piece by piece.** Every piece gets a grade from A to F with a reason. New: an excitement curve of the lap
(opening, middle, finale, quiet stretch), front / middle / back seat comparison, five made-up riders with their own taste,
and which kind of real-world coaster it is closest to.

**It answers questions**: "why this score?", "which seat is best?", "how fast is the loop?", "what is airtime?".
"What if I add a loop?" is tried on a copy first, with a "Do it for real" button.

**It understands much more**
- one exact piece: "make piece 4 bigger", "flip the first turn", "swap the last turn for a helix", "move the loop to the end"
- number goals: "comfort above 8", "2 inversions", "make it 90 seconds long", "60 mph"
- whole styles: "make it a hyper coaster" (also family, wooden, launched, looper, inversion machine, airtime)
- leaving things alone: "smoother but keep the loop"
- follow-ups: "a bit more", "too much", "undo", "go back to the best one"

**A smarter 🚀 Improve.** It can now change the layout (add, swap, flip, remove pieces) and tunes numbers directly against the
Coach score. Six aims: Balanced, Thrill, Comfort, Airtime, Family, Pacing. Up to three finished versions to pick from.
A small flip-free coaster stays small and flip-free. It remembers on the device what the player keeps or undoes
(`cs.ci3.pref`); "forget my taste" clears it.

Measured on six test coasters, standard search, headless Chromium, about 39 s each: average score after Improve 6.6 (11.0.0) → 8.7 (11.1.0),
no must-fix problems and no warnings left on any of them. The search is timed, so results differ a little from run to run.

Code: `src/v11/ci3_1_read.js`, `ci3_2_search.js`, `ci3_3_talk.js`, `ci3_4_ui.js`.
Build: `node build-v11.mjs <unpacked 11.0.0 folder> <output folder>`. The 11.0.0 source was built outside this repository,
so the unpacked 11.0.0 deploy is needed as input.
Tests: `COASTER_DIR=<output folder> node tests/t27_ci3.js <1-8>`.
Not tested: a real phone, Safari or Firefox.
