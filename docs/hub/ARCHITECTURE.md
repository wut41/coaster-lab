# Architecture

## In one picture

```
hub/archive/sources.json ─┐            ┌─ hub/dist/hub      (main Hub: all pages + same-origin sandboxed archive)
hub/archive/validation.json┤            ├─ hub/dist/archive  (archive builds on their own origin, optional)
hub/content/*.json ────────┼─ build.mjs ┼─ hub/dist/status   (the Status page on its own)
hub/content/generated/*    ┤            └─ hub/dist/admin    (owner dashboard shell + netlify/functions)
CHANGELOG.md, git ─────────┘
```

## Data pipeline (all offline, all reproducible)

1. **`hub/archive/sources.json`** is the hand-edited registry: one entry per version, oldest first, with dates, features,
   limitations, milestones and evidence-backed contributors. Each version lists its build files ("variants").
2. **`hub/tools/extract-rides.mjs`** boots the current build headless and traces all 30 rides with the game's own
   debug hooks, writing `hub/content/generated/rides.json` (track centre lines, simulated stats, ratings, elements).
3. **`hub/tools/import_shots.py`** turns the curated development screenshots kept with each build into small WebP files
   and `hub/content/generated/shots.json`. Account, owner and security screens are excluded.
4. **`hub/tools/archive-validate.mjs`** runs every build inside the same sandbox the Hub uses, proves the isolation with
   13 probes, records boot errors (and separates errors the original build also has), takes a capture and measures
   frame rate. Results go to `hub/archive/validation.json`.
5. **`hub/tools/build.mjs`** joins all of this into `manifest.json`, sanitises each playable build, writes the
   `_headers` for Netlify and copies the front end.

## Front end

Plain ES modules, no framework and no dependencies (`hub/src/assets/js`).

- `app.js`: shell, router (plain `#name` hashes, so it works anywhere including sandboxed previews), command palette
  (⌘K, Ctrl+K or /), theme and reduced-motion switches.
- `views/*.js`: one module per page, each exporting `mount(el, ctx, arg)` and returning `{ update, destroy }`.
  Views are lazy-loaded.
- `lib/dom.js`: the `html` tagged template that escapes every value, icons, formatting, storage and toasts.
- `lib/track3d.js`: a dependency-free canvas renderer for real track centre lines (drag, pinch, keys, auto-rotate,
  pauses off-screen, draws once under reduced motion).
- `lib/player.js`: the portal transition and the sandboxed player for archived builds.
- CSS is one file (`hub.css`) with tokens for dark and light themes.

## Archive isolation

See [SECURITY.md](SECURITY.md). Short version: every archived build is rewritten by `hub/tools/lib/sanitize.mjs` to
drop its own CSP and add a strict archive CSP plus a shim that replaces storage, cookies and every network API, and is
then served with a CSP `sandbox` header and shown in an `<iframe sandbox="allow-scripts allow-pointer-lock">`
(no `allow-same-origin`), so it runs on an opaque origin with no access to the Hub, the game or any account.

## Sites

`build.mjs --site hub|archive|status|admin` produces four independent static sites. Nothing names a domain; every
address comes from environment variables at build time. See [DEPLOYMENT.md](DEPLOYMENT.md).
