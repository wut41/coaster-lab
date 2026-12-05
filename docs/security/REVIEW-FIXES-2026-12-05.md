# Security review of 10.15.0: what was fixed — 2026-12-05

An outside, read-only review of the 10.15.0 build and the live database found no critical or high issues. This page
records what each finding led to. (The review itself is not kept in this public repository.)

| Finding | Where it is fixed | Status |
|---|---|---|
| M1 sign-in link for another account switched accounts silently | game 10.15.1 (`src/v10_15_1/sec1151.py`) | ✅ asks "Is this your account?" and stores nothing until Yes |
| M2 admin tools rely on a password only | `supabase/proposed/10_15_1_admin_two_step.sql` + [README](../../supabase/proposed/README.md) | 🟡 prepared and tested, **not applied**: needs a 2-step screen in the game first |
| M3 live migrations not in the repository | `supabase/tests/03_live_2026-12-05.sql`, tests in `06_admin_tests.sql` | ✅ recorded (owner email, admin kit and server secret left out) and tested in CI |
| L1 broad Content-Security-Policy hosts | game 10.15.1 | ✅ exact file URLs only |
| L2 three.js from an outside site | `builds/v10_15_1_site/` | ✅ website copy hosts it itself; single file keeps jsDelivr with integrity |
| L3 error text taken from the web address | game 10.15.1 | ✅ known error codes mapped to the game's own words |
| L5 reserved names miss look-alikes and the current game name | `supabase/proposed/10_15_1_reserved_names.sql` | 🟡 prepared and tested, **not applied** (0 of 5 existing names affected) |
| L9 bug reports sent device info by default | game 10.15.1 | ✅ off unless ticked; Privacy section in Settings |
| Hosting headers | `builds/v10_15_1_site/_headers`, `netlify.toml` | ✅ no framing, HTTPS only, long cache for three.js |

## Verified
- Browser: `tests/v10_15_1/t151.mjs` 28 / 28, plus the 10.15 smoke and regression runs, with no page errors.
- Database: `bash supabase/tests/run.sh payments` on PostgreSQL 16: **167 passed, 0 failed** (production snapshot,
  repository migrations, live migrations to 2026-12-05, admin tools, proposals, payments design).
- Nothing in production was written. The only live query was a read-only count for L5.
