# Changelog

Every Coaster Lab version in one place, newest first. Format based on [Keep a Changelog](https://keepachangelog.com/);
versions follow `MAJOR.MINOR.PATCH` (see [`docs/RELEASES.md`](docs/RELEASES.md)).

**Where the details live.** Versions up to 10.1 were built in this repository and have full notes in
[`docs/changes/`](docs/changes/) and [`docs/reports/`](docs/reports/). Versions 10.2 to 10.10.0 were built outside
the repository; their entries below were reconstructed on 2026-11-27 from the version-tagged notes inside each build
file (`builds/`) and from the 10.9 developer report. They are accurate summaries, not complete lists. Items marked
*unreleased* exist only on a branch and are not in any shipped build.

---

## [Unreleased]

### Game
- **10.16.0: 3D rides, park graphics, Track Builder lessons** (2026-12-05, branch `feature/10.11.0-rush-mode`, awaiting
  owner review): new 3D models for all seven flat rides with smooth start and stop, paved ride plazas, seamless paths
  with kerbs, striped lawns; Track Builder gets 5 step-by-step coaster lessons and a piece search. Low graphics uses 27%
  fewer draw calls. Built on the owner's 10.15.1 file and keeps its security fixes. See
  [`docs/changes/CHANGES-10.16.0.md`](docs/changes/CHANGES-10.16.0.md).
- **10.15.1: security fixes** (2026-12-05, branch `feature/10.11.0-rush-mode`, awaiting owner review): a sign-in or
  reset link for a different account now asks "Is this your account?" before switching; link errors show the game's own
  words; bug reports leave device info out unless ticked; Settings has a Privacy section with a button to stop the play
  counter; new passwords need 8 characters; a tighter page security policy; the website copy hosts three.js itself;
  hosting headers forbid framing and require HTTPS. The live database migrations since 2026-11-27 are now recorded in
  `supabase/tests/03_live_2026-12-05.sql` (secrets left out) with tests; two database changes are prepared in
  `supabase/proposed/` and not applied. Details in [`docs/changes/CHANGES-10.15.1.md`](docs/changes/CHANGES-10.15.1.md).
- **10.15.0: My Park looks finished, and a coach that teaches by doing** (2026-12-04, branch `feature/10.11.0-rush-mode`,
  awaiting owner review): each of the six shops and facilities has its own detailed 3D building (giant burger, giant cup,
  ice cream cart with parasol, souvenir house with balloons, restrooms, info kiosk), new trees, flower beds, benches,
  lamps, bins and fountain, carousel horses, a see-through preview of the real model while placing, shops that face the
  path, and the 🎓 Park Coach: a 7-step hands-on tutorial that points at the button to press and a mistake spotter with
  one-tap fixes. Low quality draws 15% fewer triangles than 10.14 with shops in view. No database changes. Details in
  [`docs/changes/CHANGES-10.15.md`](docs/changes/CHANGES-10.15.md).
- **10.14.0: My Park builder 2.0** (2026-12-04, branch `feature/10.11.0-rush-mode`, awaiting owner review): 🛤 Connect
  with a path (one button lays the shortest path from a ride or shop to your paths), 🌡 Needs map (path tiles coloured by
  how far they are from food, drinks, restrooms, benches, bins or scenery, with Show me and a one-tap fix), 🖌 scenery
  brush, 🧩 six Quick builds with their own path, ⭐ premium scenery bought with coins in a new My Park tab of the Coin
  Shop, and My Park quests. Every bulk action is one Undo. Phone build bar and scenery theme chips fixed. No database
  changes. Details in [`docs/changes/CHANGES-10.14.md`](docs/changes/CHANGES-10.14.md).
- **10.13.0: home panel, quests, bonus chest and the 🛍 Coin Shop** (2026-12-04, branch `feature/10.11.0-rush-mode`,
  awaiting owner review): the home screen gets a player panel (level, XP, coins, today's quests with Claim, a daily
  bonus chest with a quest streak, weekly countdown) and a Coin Shop with daily deals and new things to save up for
  (8 train looks up to 🪙7,500, Rush ghost colours, titles), plus Rush quests. Fixes: Rush could start inside My Park,
  the replay quest showed 0/0, and the demo ride behind the home screen paid lap coins while nobody played. Coins stay
  on the device and only buy looks. Details in [`docs/changes/CHANGES-10.13.md`](docs/changes/CHANGES-10.13.md).
- **10.12.0: easier builder, Rush your own coaster, 👻 ghost, My Park goal tracker** (2026-12-04, branch
  `feature/10.11.0-rush-mode`, awaiting owner review): ✨ Quick start in the builder (make a coaster in seconds from a
  style, or start from a classic), a three-step builder coach, ⚡ Rush it on your own coasters (stars and best times, no
  coins), a ghost of your best Rush run with a live ahead/behind timer, and an always-on My Park goal tracker with Show
  me buttons. Low quality turns off edge smoothing and smooth mode gets one more step for very weak computers; High is
  unchanged. Details in [`docs/changes/CHANGES-10.12.md`](docs/changes/CHANGES-10.12.md) and the research in
  [`docs/changes/RESEARCH-10.12.md`](docs/changes/RESEARCH-10.12.md).
- **10.11.0: ⚡ Rush mode, simpler title screen, low-end speed-up** (2026-12-04, branch `feature/10.11.0-rush-mode`,
  awaiting owner review): drive the coaster with Boost and Brake, wipe out if you take a red gate too fast, 3 stars and
  a best time on every ride, Daily Rush (2× coins), star milestones (Lightning train, Rush Legend title). Title screen
  trimmed to My Park, Ride now, Rush and four everyday cards plus More. Fixes: daily reward popup no longer opens over
  a new player's first ride, phones/Low/weak computers now get the light riders (Low: 468k → 280k triangles), version
  badge. Built on 10.10.9. No database or server changes. Details: [`docs/changes/CHANGES-10.11.md`](docs/changes/CHANGES-10.11.md).

### Repository
- **Hub renamed to Coaster Sandbox** (2026-11-29, branch `feature/hub-coaster-playground-brand`, awaiting owner
  review): every Coaster Lab mention in the Hub's pages, titles, meta tags, content and labels now says Coaster
  Sandbox, and the wordmark stacks on phones so the longer name fits. Archived builds are unchanged. Not deployed.
- **Coaster Lab Hub** (2026-11-29, branch `feature/coaster-lab-hub`, awaiting owner review): a companion website in
  `hub/` with a Time Machine of 42 archived build files (sanitized, sandboxed, isolation-tested), ride encyclopedia,
  guide, academy, changelog, roadmap, status and a disabled community page; an owner dashboard shell with server-side
  checks in `netlify/functions/`; Netlify configs in `sites/`; docs in `docs/hub/`. Not deployed. No game code changed.
- Security hardening (2026-11-27, in `main`): test dependencies locked (`tests/package-lock.json`, exact pins, `npm ci`);
  required `regression 10.10.1` job; `database` CI job attacking a copy of production (RLS, privileges, owner and VIP
  permissions); `lockfile` CI job; branch-protection rulesets ready for the owner. Report:
  [`docs/security/HARDENING-2026-11-27.md`](docs/security/HARDENING-2026-11-27.md). No game code changed.
- Reorganized the repository: `main` and `develop` branches, centralized changelog, contributor guide, branch
  inventory, CI syntax checks, secret scanning and regression workflow (2026-11-27). No game code changed.

### Work preserved on branches, not in any build yet
- **Ride challenges** (10.0 line): 12 bronze/silver/gold feats checked every lap, with XP, coins, badges, titles and
  a Champion skin. Branches `feature/ride-challenges` and `feature/ride-challenges-first-draft`. *Unreleased.*
- **8.7 VIP pack** ($2 one-time): 3 golden coasters and VIP colours, plus Supabase `vip-status` / `vip-webhook`
  functions, and a Remotion trailer project for 8.6. Branch `feature/vip-pack-8.7`. Built on 8.6, never
  merged into 9.x/10.x. *Unreleased.*
- **Review squad**: five permanent review agents (developer, debugger, designer, security, tester) and their reports on
  8.6. Branch `chore/review-squad`. Several of its findings were applied in 10.6 ("squad fixes"); the agents
  and reports themselves were never merged.

## [10.10.0] — merged build
- **Riders**: two rider styles; the sculpted 10.5 riders (hair, faces, beards, glasses) are the default, Codex's lofted
  riders remain available. Both keep the arm animation; riders sit lower to fit the new bucket seats.
- **Landscape**: Codex landscape pieces are tagged so Holiday Mode snow coats them correctly.
- Two files carry this version. The later one (`coaster_lab_v10_10_0_2`) adds one fix: arm pivots are no longer
  treated as riders, so holiday hats are not placed on arms. **Pending confirmation of which file is canonical.**

## [10.9.2]
- **Cloud saves & accounts**: a park fetched for one account can never land in another account's profile; parks are
  put away before sign-out completes (if that fails, the player stays signed in); sync no longer stays stuck "running";
  uploads that finish after a sign-out or account switch are discarded safely.
- **Park ids**: repaired ids use the lowest free numbers when no room is left above the highest id.

## [10.9.1]
- **Save integrity**: every object id is checked on load; the first object keeps a duplicated id, repeats get new ones.
- **Cloud**: a revision counter (`RVNEXT10`) is written in the same write as the park; the replaced park is backed up
  first; starting again from nothing replaces the account copy in one checked step; answers lost after a successful
  cloud save are remembered and reconciled; guest and account parks are kept apart on one device.

## [10.9] — release-candidate fixes (from the 10.9 developer report)
- **Simulation timing**: park time follows real time × speed; slow frames (up to 1 s) are caught up over the next frames.
- **Holiday Mode**: visuals and the Winter Festival share one calendar entry (1 Dec – 6 Jan); auto mode re-checks the
  date every 30 s, on tab return and at local midnight; snow coating is spread across frames to avoid shader-compile
  hitches; scene scans adapt to load; holiday effects step down when frames drop below ~28 fps.
- **Train looks**: one documented precedence for who decides a train's skin (Train Studio preview first).
- Full plan and bug register: [`docs/reports/REPORT-10.9-developer.md`](docs/reports/REPORT-10.9-developer.md).

## [10.8]
- **Holiday Mode**: a winter wonderland for the rides and My Park — falling snow, snow-coated ground and scenery,
  twinkling lights, festive trees, presents, snowmen, candy-cane rails, Holiday Express, Santa hats, seasonal audio.
- **POV recorder** (10/15/30-second clips, portrait/landscape).

## [10.7]
- **My Park**: speech bubbles that say what visitors want, staff visible at work, security guards, staff cards.
- Two files carry this version; the later one (`coaster_lab_v10_7_2`) adds the review squad's import fixes (safer
  old-design conversion, sanitized imports, validated user pixel ratio).

## [10.6]
- **Squad fixes**: designer-review P1-1, P1-2 and P1-4 from the review squad (branch `claude/great-fermat-rrwnat`).

## [10.5]
- **People**: sculpted riders — heads shaped from a sphere (jaw, chin, cheekbones, eye sockets, brow ridge), hair, faces.

## [10.4]
- **Atmosphere**: directionally shaded cloud decks baked for the game.

## [10.3]
- **Graphics**: ambient occlusion (soft shading where objects meet) from a half-size depth pass.
- A second 10.3 file (`coaster-lab.html`) adds lake-scene pine trees with drooping, uneven branch tiers.

## [10.2]
- **My Park, building round two**: Undo button, Weekly Park Awards on the day card, trophy cabinet, Trophy Room and
  trophy pop-ups; move anything you built (✥ Move, or G to grab).
- **Track Builder → Looks**: ride types; water-coaster boats with a short hull, gunwales, bench and pointed bow.

## [10.1] — 2026-11-16 — engineering, security and feature upgrade
- Security hardening, save reliability, Diagnostics Center (owner), database hardening migration.
- Track Builder 6: live numbers, status chip, history, suggestions, "test from here", ten more layouts.
- My Park: Reports, Park Advisor, recent events; visitor-loop crash fix.
- Merged branches: park-build-2, trailer, daily-streak, sharper graphics. 22 test suites, 875 checks passed.
- Details: [`docs/changes/CHANGES-10.1.md`](docs/changes/CHANGES-10.1.md), [`docs/reports/REPORT-10.1.md`](docs/reports/REPORT-10.1.md).

## [10.0.1]
- Sharper graphics: crisp by default; only steep drops and launches shake or blur.

## [10.0] — 2026-11-13 — "Coaster Lab 3.0"
- **My Park**: build and run a park (paths, coasters, flat rides, shops, staff, days, money ledger, goals, levels).
- Living visitors; ten new coasters, two rebuilt flagships, eight new train types; park sharing; accounts and cloud saves.
- Sound upgrade (rider screams, My Park soundscape), graphics extras (glow, sun, shinier metal, speed effects),
  neon logo and sky art, first-visit trailer, daily streak and rewards.
- Details: [`docs/changes/CHANGES-10.0.md`](docs/changes/CHANGES-10.0.md), [`CHANGES-SOUND.md`](docs/changes/CHANGES-SOUND.md),
  [`CHANGES-STREAK.md`](docs/changes/CHANGES-STREAK.md), [`docs/reports/REPORT-10.0.md`](docs/reports/REPORT-10.0.md).

## [9.0.1]
- Fixed Replay: the replay bar's controls were never built, so the HUD task failed every frame.

## [9.0] — 2026-11-11
- Track Builder 5.0 (three builder levels, grouped diagnostics, repair + undo, starter blueprints).
- Sketch-to-Coaster closed circuits; ride fares and guest speech bubbles in the park.
- Details: [`docs/changes/CHANGES-9.0.md`](docs/changes/CHANGES-9.0.md).

## [8.6] — 2026-11-09
- 🪐 Gravity Lab (Moon, Mars, Earth, Jupiter), 💥 Disaster Mode, 🧬 Evolve in the Track Builder, 📅 Daily Challenge.
- Details: [`docs/changes/CHANGES-8.6.md`](docs/changes/CHANGES-8.6.md), plan: [`docs/plans/PLAN-8.6.md`](docs/plans/PLAN-8.6.md).

## [8.5] — untouched baseline
- The version every later build is compared against.

## Before 8.5 (not in this repository)
- **4.1** "Coaster Lab 4.1" (four rides: Looping Adventure, Canyon Rush, Sky Serpent, Mine Mountain) and the
  **Owner's Edition** (4.x + owner panel, telemetry, weather, JSON track workshop) are preserved in `builds/legacy/`.
- **VELOCITY v1.1**, a separate 2D-canvas prototype, is preserved in `builds/legacy/`.
