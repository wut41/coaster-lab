# Copy-ready prompts, one per lane

Paste the **Common header** first, then **one** lane block. Each lane is independent: different files, different branch.
The owner is a beginner programmer who coordinates several AIs, so explain decisions in plain English.

---

## Common header (paste before every lane)

```
You are working on Coaster Lab, a single-file browser roller-coaster simulator (HTML + JavaScript + Three.js).
Repo: wut41/coaster-lab. Start from branch `claude/great-tesla-6xt7e6` and push to the branch named in your lane.
Read docs/ai-team/README.md first (the five rules), then src/v10/js/04_genx.js, 05_tune.js, 30_gen.js and 32_pace.js.

What we are improving: the 🎲 Generate tab in the Track Builder. It is NOT an LLM and must never call an API, a server
or the internet. It is a seeded grammar (genEls10 writes a layout from real track pieces) plus a tuner (tuneAsync10
nudges numbers until the full ✓ Check passes). It must keep working offline on an iPhone.

Hard rules
- Source of truth is src/v10/**. Never hand-edit coaster_lab_v10_1.html, builds/*.html or any built file.
  Build with `node build.mjs --check` (writes coaster_lab_v10_1.html; use CL_OUT=/path/out.html to write elsewhere).
- Put your work in the NEW files named in your lane and plug in through GENX10 (04_genx.js). If you truly must touch an
  existing file, change as few lines as possible, say which and why in your report.
- Preserve everything that works: all 30 rides, builder, cameras, saves, Undo. The tests in tests/ must still pass
  (at least t7_v10_rides.js and t16_builder.js; run with `cd tests && npm ci && node t7_v10_rides.js`).
- The judge: `node tools/bench/gen_bench.js --file <your build>.html --seeds 2 --hand --json bench-<lane>.json`.
  Run it BEFORE your change (on a fresh build of the starting branch) and AFTER, same machine. Paste both tables.
  Pass rate must not drop, "results that fail the full check" must stay 0, page errors must stay 0.
- Do not claim to have run, tested or built anything you did not. List every command you ran with its real output.
- Never put secrets, API keys or personal data in code, commits or reports.

Deliver: (1) the branch name pushed, (2) files changed, (3) before/after benchmark tables, (4) tests run and results,
(5) what is NOT tested (e.g. real phones), (6) risks and suggested next step. Plain English, short.
```

---

## Lane B: smarter search (Codex)

```
LANE B. Branch: ai/codex/search. You own: src/v10/js/33_gen_search.js (new). You may edit tuneAsync10 and genGo10 in
src/v10/js/30_gen.js (you are the only lane allowed to), but keep the diff small and leave the GENX10 hook lines in place.

Problem: the tuner (tuneMutate10) only nudges numbers of the pieces the grammar already chose. It cannot add, remove,
reorder or duplicate pieces, it restarts from nothing when stuck, and genGo10 keeps the first 3 coasters that pass.

Build, in this order, measuring after each step with the benchmark:
1. Structural mutators via GENX10.mutators + GENX10.mutP (e.g. 0.15): insert a piece from an allowed list, delete a
   mid-ride piece, swap two neighbours, duplicate a good piece with smaller numbers. Keep els[0] the station, respect
   info.lock, return a NEW clone, never produce an invalid piece (use ET[type].ps min/max via clampP).
2. A better acceptance rule: simulated annealing (accept slightly worse early, strict late) and restarts from the
   best-so-far. Keep the time budget logic (it counts thinking time, not frames) and the 20 s hard stop.
3. Candidate pool: generate up to 12 passing candidates (not 3), then choose the best 3 by LOWEST tuner penalty with
   a novelty filter (reject near-duplicates: same length/20, height/3, inversions, speed/2 fingerprint). Implement the
   final choice as a GENX10.rank function if possible.
Goal: higher average pacing (parts in 32_pace.js), higher pass rate, fewer duplicates, and NOT more than ~15% slower per click.
Do not change pace weights (32_pace.js is lane A's). If you think a weight is wrong, say so with numbers.
Acceptance: pace avg up >= 5 points vs the "tuner uses pacing: ON" baseline OR duplicates down >= 30% with pace not lower;
pass rate not lower; 0 failing results; tests t7 and t16 pass.
```

---

## Lane C: motifs and new styles (ChatGPT)

```
LANE C. Branch: ai/chatgpt/motifs. You own: src/v10/js/34_gen_motifs.js (new). Do not edit other files except adding
a chip to GSTY10 from your own file.

Problem: genEls10 builds each style from a hand-written recipe with random numbers, so layouts feel samey. The 12
hand-built 10.0 rides (src/v10/js/11_designs.js, 12_rides.js) are much better paced.

Build:
1. Read the 12 hand designs (DSN10 in 11_designs.js). Extract 10-20 MOTIFS: short runs of 2-4 pieces that make a good moment
   (e.g. "dive drop -> airtime -> helix", "launch -> top hat -> zero-g"). Store each as a function (R, k) => piece list
   with sensible random ranges taken from the real rides (cite which ride each came from, in a comment).
2. New styles through GENX10.grammar: at least 'remix' (stitch 3-5 motifs: opener, build, climax, finale) and one
   themed style of your choice. Each needs: a chip pushed into GSTY10 BEFORE the 'any' chip, a goal in GGOAL10 (copy a
   nearby style's goal), the key added to GENX10.anyStyles (start from the 6 built-in keys plus yours).
3. Motifs must be valid pieces only (types and params that exist in ET). Never invent a piece type.
Note: adding chips changes tests/t7_v10_rides.js ("seven styles"); update that single number and say so.
Acceptance: benchmark rows for your styles: pass >= 2.5 of 3, pace avg >= the hand-built average minus 10, duplicates
< 25%; built-in style rows unchanged; t7 passes.
```

---

## Lane D: prompt box (Gemini)

```
LANE D. Branch: ai/gemini/prompt. You own: src/v10/js/35_gen_prompt.js and src/v10/css/35_gen_prompt.css (both new).
You may NOT change generator logic.

Build a one-line "describe your coaster" box at the top of the Generate tab (GENX10.html adds markup; listen for clicks
and input on your own elements). A plain keyword parser, no network, no LLM, turns text into settings:
- style words -> GEN10.style (looper, loop, hyper, giga, launch, rocket, twister, wood, family, kids, surprise...)
- size words -> GEN10.size (small, short, big, huge...)
- "N inversions" / "no inversions" -> GENX10.userGoal.inv
- "gentle / smooth / scary / extreme / airtime / fast / tall" -> goal numbers (gMax, lat, air, vmax, h) from small tables
Show what it understood as chips ("🌀 looper · 3 inversions · scary") so the player can see and remove each one.
Must work with a touch keyboard on a 390 px wide phone, in the existing look (see src/v10/css and the .b8seg chips).
Handle junk input gracefully (empty, emoji, 500 characters). Clear userGoal when the box is cleared.
Acceptance: unit-style tests in a new tests/t30_gen_prompt.js (e.g. 25 phrases -> expected settings), a Playwright
screenshot at 390x844 and at 1200x800, page errors 0, t7 and t16 pass, benchmark unchanged (you do not touch search).
```

---

## Lane D/E, updated (read this instead if you are working on the 10.24-10.33 line)

The newer game already parses words (`dreamParse24`, `words2num30`) and has Coach / "Improve it for me". Do NOT write a second
parser or coach. Smaller jobs, same rules and same judge:
* **D2:** make the Generate tab's chips and the Dream box agree: call the existing parser and put its result into
  `GENX10.userGoal` (and `GEN10.style` / `GEN10.size`), so "tall scary looper" works in both places. New file `35_gen_prompt.js` only.
* **E2:** let the Coach's idea-scoring use pacing: ask `pace10(r, goal)` for a score and show "pacing 52 -> 71" next to the
  existing Coach score. Opt in per call (`goal.pace = 1`); the default Dream / Coach results must stay identical (prove it with
  the same-seed comparison in the lane-P notes).

---

## Lane E: coach mode (Replit AI or another Claude)

```
LANE E. Branch: ai/replit/coach. You own: src/v10/js/36_gen_coach.js (new).

Build "✨ Improve my ride" in the Generate tab (GENX10.html). It runs the existing tuner on the PLAYER'S current coaster
(global D) without destroying it: preview through the same genPreview10-style flow (b8Begin, so Undo works).
- Locks: keep the station, keep every piece the player added by hand unless they tick "let it change pieces"; only
  numbers of unlocked pieces move (tuneAsync10 `lock` option, see genGo10 for an example).
- Goal: fewer must-fix problems first, then fewer warnings, then better pacing (goal.pace = 1).
- Show a plain-English summary before/after: "pacing 52 -> 71, 2 warnings -> 0, longest quiet stretch 14 s -> 9 s"
  using pace10 parts. Never claim real-world safety; label numbers as simulated.
- Cancel button, progress, works when the design is empty or already perfect ("nothing to improve").
Acceptance: a test (tests/t31_gen_coach.js) on 3 deliberately weak designs shows improvement and that the player's
original design is restored by Undo exactly (JSON-equal). t7, t16 pass. 0 page errors.
```

---

## Lane F: taste memory (any AI)

```
LANE F. Branch: ai/<tool>/taste. You own: src/v10/js/37_gen_taste.js (new).

Build on the Generate results: a 👍 / 👎 on each result card, a ⭐ to keep favourites, and a short seed code per result
("LOOP-4F9K") that regenerates the same coaster (genGo10 is seeded: seed -> same layout, check how GEN10.seed and
`base * 7 + c * 101` work and reproduce them exactly).
- Store votes in localStorage under the existing key helpers (SS10 / K10 in 00_core.js); validate on load (a corrupted
  entry must never crash, see cleanPark10 notes in docs/DEVELOPMENT.md).
- Use votes through GENX10.rank: lightly prefer styles and element mixes the player liked; never hide new ideas
  (keep >= 1 of 3 results explorative).
- A "Load code" box that accepts a seed code and shows exactly that coaster.
Acceptance: test tests/t32_gen_taste.js (vote persistence, corrupted storage, code round-trip gives identical design JSON),
t7/t16 pass, 0 page errors, benchmark pass rate not lower.
```

---

## Lane G: Web Worker feasibility (research only)

```
LANE G. No code on any branch. Deliver docs/ai-team/reports/worker.md only.

Question: can the tuner (tuneScore10 -> inspect -> generate/traceOf/statsOf/validate) run in a Web Worker so phones get
many more tries per second without freezing the screen? Read src/v10/js/05_tune.js, 30_gen.js and the 9.0 functions they
call in coaster_lab_v9_0.html (generate, inspect, ctxOf, traceOf, statsOf, validate). Find which of them touch the DOM,
THREE objects, globals or mutable caches (_smp, ET, PH...). Check build.mjs: the page ships a Content-Security-Policy
("worker-src" etc.), so say exactly what would have to change and whether a blob: worker is allowed.
Report: yes / no / only-with-X, the smallest design (what is copied into the worker, what is posted back), expected speed-up
as an honest range with reasoning (do not invent numbers), risks (iOS Safari, single-file build, CSP), and a test plan.
```

---

## Lane R: independent reviewer

```
LANE R. Use a DIFFERENT AI than the one that wrote the lane. You review; you do not edit.

For branch <ai/...>: (1) check out, `node build.mjs --check`, run `tests/t7_v10_rides.js` and `tests/t16_builder.js`,
(2) re-run `tools/bench/gen_bench.js --seeds 2 --hand` on base and branch on YOUR machine, (3) read the diff: any file
outside the lane's ownership? any API/network call? any removed feature? any unguarded exception inside a tuner loop?
any state kept between runs (stale caches, leaked listeners, duplicate click handlers added on every open)?
(4) check the author's claims against your numbers. Output: PASS / PASS WITH FIXES / FAIL, a list of evidence, and the
exact lines of each problem. Do not trust the author's report.
```

---

## Lane P: port to the 10.2-10.33 line (Codex, after merge)

```
LANE P. Only after lanes A-F are merged and benchmarked on branch integration/generator-arena.

The owner's current game is a single built file (10.33.1). Its genEls10 / tuneScore10 are byte-identical to this repo's.
Write tools/port/inject.mjs that takes the built module files (04_genx.js, 32_pace.js, 33-37_*.js and css) and inserts
them into a built page with ASSERTED exact-match patches (same style as build.mjs `patch`: stop if a patch finds 0 or >1
matches). It must be idempotent (running twice is a no-op), print a diff summary, and refuse unknown versions.
Run the new page through that line's own tests, state which passed, and keep the original file untouched (write a new
file name). Do not claim it works on a real iPhone unless someone actually tried.
```
