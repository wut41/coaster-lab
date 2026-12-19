# 🏟️ The Generator Arena: many AIs, one judge

**Goal:** make the 🎲 Generate tab (the "AI builder", which needs no API and no internet) produce coasters that are
*fun*, *varied* and *reliable*. Several AIs work on it **at the same time**, each on a different idea, and the
**benchmark decides** whose ideas get merged. Ideas compete; the owner keeps the winners.

> The Generate tab is not an LLM. It is a seeded grammar plus a search ("tuner"). Every idea below stays that way:
> **no API key, no server, works offline on a phone.** If a plan needs an API it is out of scope.

## Update: what the owner's newer game already has (10.24 to 10.33 line)

The newest game file (10.33.x) already contains a words-to-coaster builder: **Dream it** (type what you want), **Coach**,
**Improve it for me**, and Light / standard / Pro tiers ("Coaster Brain"). They all run on the same `tuneAsync10` /
`tuneScore10` this arena improves, so the arena plugs in underneath them. Consequences:
* **Lane D (prompt box) and lane E (coach) are mostly done there.** Do not rebuild them. Their new, smaller jobs are in
  [PROMPTS.md](PROMPTS.md) ("Lane D/E, updated").
* **Lane P (port) is done by `tools/port/inject.mjs`**: it puts the arena into a built 10.33 page with asserted exact-match
  patches, refuses to run on a generator it does not recognise, and never touches the input file. Verified: tuner,
  measure and Dream-parse results are identical before and after, and only generator code changes.
* Pacing is **opt-in per goal** (`goal.pace`). The Generate tab uses it; Dream it and the Coach do not, so they behave exactly as before.

## The five rules (every AI, every time)

1. **One lane per AI.** Each lane owns *new files* listed in its prompt. Do not edit another lane's files.
2. **Plug in, don't patch.** Use the sockets in `src/v10/js/04_genx.js` (`GENX10.grammar / terms / mutators / rank / html / userGoal`).
   They are empty by default, so a build without plug-ins behaves exactly like before.
3. **Never edit generated files.** `coaster_lab_v10_1.html`, `builds/*.html` and the zip's `index.html` are outputs.
   Edit `src/v10/**`, then run `node build.mjs --check`.
4. **The judge decides.** Run `tools/bench/gen_bench.js` *before* and *after* on the same machine and paste both
   tables. "Looks better" is not evidence. A change that lowers pass rate or pacing is not an improvement.
5. **Report only what you ran.** List files changed, commands run and their output. Say "not tested" when it was not.
   Another AI's claims are reports to verify, never facts.

## Which file is the truth?

| What | Authoritative |
|---|---|
| Source code | `src/v10/**` on the branch named in your prompt (**not** any `.html`) |
| Build | `node build.mjs --check` (reads `coaster_lab_v9_0.html`, writes `coaster_lab_v10_1.html`) |
| Judge | `tools/bench/gen_bench.js` (+ `tests/t7_v10_rides.js` must still pass) |
| Pacing score | `src/v10/js/32_pace.js` (read-only metric; change its weights only in lane A) |

**Version warning.** This repo builds 10.1. The owner's newest game file is `10.33.1` (a single built HTML). The
generator and tuner in 10.33.1 are **byte-for-byte identical** to this repo's (checked), so lane work ports over.
Porting into the 10.2–10.33 line is its own step (lane P) done **after** the lanes are merged.

## Branches and merge order

* Start every lane from `claude/great-tesla-6xt7e6` (lane A's foundation) and push to **`ai/<tool>/<lane>`**.
* Nobody merges into `main`. The owner (or the integrator) merges into **`integration/generator-arena`**, re-running the
  benchmark after **each** merge, in this order: **A → D, E, F (UI/plug-ins) → C (grammar) → B (search)**.
* If two lanes need the same socket, the one merged first wins; the other rebases (small, since files are separate).

## The lanes

| Lane | Idea | Good fit | Owns (new files) | Prompt |
|---|---|---|---|---|
| **A** | Foundation: sockets, pacing score, benchmark | Claude (done) | `04_genx.js`, `32_pace.js`, `tools/bench/` | n/a |
| **B** | Smarter search: structural moves, restarts, pick best 3 of 12, novelty filter | Codex | `33_gen_search.js` (+ may edit `tuneAsync10`/`genGo10` in `30_gen.js`) | [B](PROMPTS.md#lane-b--smarter-search-codex) |
| **C** | Richer grammar: motifs learned from the 12 hand-built rides, new styles | ChatGPT | `34_gen_motifs.js` | [C](PROMPTS.md#lane-c--motifs-and-new-styles-chatgpt) |
| **D** | Text prompt box ("tall scary looper, 3 inversions") + mobile polish | Gemini | `35_gen_prompt.js`, `css/35_gen_prompt.css` | [D](PROMPTS.md#lane-d--prompt-box-gemini) |
| **E** | Coach: "✨ Improve my ride" on the player's own coaster | Replit AI / another Claude | `36_gen_coach.js` | [E](PROMPTS.md#lane-e--coach-mode-replit-ai-or-another-claude) |
| **F** | Taste memory: 👍/👎, favourites, shareable seed codes | any | `37_gen_taste.js` | [F](PROMPTS.md#lane-f--taste-memory-any-ai) |
| **G** | Research only: can the tuner run in a Web Worker? | any strong reasoner | `docs/ai-team/reports/worker.md` (no code) | [G](PROMPTS.md#lane-g--web-worker-feasibility-research-only) |
| **R** | Reviewer: independently check every lane's claims | a different AI than the author | review notes only | [R](PROMPTS.md#lane-r--independent-reviewer) |
| **P** | Port the merged modules into the 10.2–10.33 line | Codex (knows those files) | injector + port notes | [P](PROMPTS.md#lane-p--port-to-the-10233-line-codex-after-merge) |

**Chat-only AIs** (no repo access): paste them `04_genx.js`, `32_pace.js`, the lane's prompt, and the three functions
they interact with (`genEls10` / `tuneMutate10` / `genGo10`). Ask for **one new file's full content** back. Then Claude or
Codex drops it in `src/v10/js/`, builds and runs the benchmark. A chat AI never gets to claim the result passes.

## Scoreboard (fill in after each merge)

Same machine, `--seeds 2`, size m. See `RESULTS.md` for the raw tables.

| Step | pass (of 3) | pacing avg | pacing min | dup % | s per click (avg) |
|---|---|---|---|---|---|
| Baseline 10.1, tuner ignores pacing | 2.86 | 70.6 | 0 | 3 | 58.8 |
| **A: tuner aims for pacing (done)** | **2.93** | **82.8** | **43** | **0** | 59.9 |
| + D / E / F (plug-ins) | | | | | |
| + C: motifs | | | | | |
| + B: search | | | | | |
