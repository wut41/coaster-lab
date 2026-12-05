# Coaster Sandbox 10.15.1: security fixes

Security patch on top of 10.15 from an outside security review (no critical or high findings). Gameplay, saves and the
admin tools are unchanged; old saves load as before.

## Fixed in the game
- **Sign-in link swap (M1).** Opening a sign-in or password-reset link for a *different* account no longer switches
  accounts silently. The game asks "Is this your account?", names the account in the link and the one you're signed in
  as, and stores nothing until you tap "Yes, it's mine". "Not me" throws the link away.
- **Error text from links (L3).** A broken or expired link shows the game's own message (expired, too many tries, email
  not confirmed, and so on) instead of text copied from the web address.
- **Bug report privacy (L9).** "Include device info" is now off by default. Unticked, only your message, what you were
  doing and the game version are sent. Settings has a new Privacy section that says what the play counter sends and
  has a button to stop counting your plays.
- **Passwords.** New passwords need 8 characters (was 6).
- **Tighter page rules (L1).** The page's security policy only allows the exact three.js file, the one splash picture
  and the one menu video it uses, instead of whole websites.
- **three.js hosted with the game (L2).** The website copy (deploy/index.html) loads three.js from the same site
  (three-0.160.0.module.js, same file and integrity hash as before), so no outside script site is involved. The single
  HTML file still loads it from jsDelivr with its integrity hash so it works when opened on its own.

## Hosting
- deploy/_headers and netlify.toml add: no framing by other sites (X-Frame-Options DENY and frame-ancestors 'none'),
  HTTPS only for a year (Strict-Transport-Security), and long caching for the three.js file.

## Database
- The live database's migrations since 2026-11-27 are now recorded in the repository (supabase/tests/03_live_2026-12-05.sql)
  with the admin's email, the admin kit and the server secret left out (M3), plus tests for the admin tools,
  bug reports and reserved names (06_admin_tests.sql).
- Two changes are prepared but **not applied** (supabase/proposed, waiting for the owner's yes): a wider
  reserved-name check (L5) and 2-step sign-in for the admin tools (M2, needs a 2-step screen in the game first).

## Tests
- Browser: 28 security checks pass (tests/v10_15_1/t151.mjs), plus the 10.15 regression runs.
- Database: run.sh on a local PostgreSQL, 167 passed, 0 failed.
