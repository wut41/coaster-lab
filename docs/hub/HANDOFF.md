# Handoff

State on 2026-11-29: the Hub is built on `feature/coaster-lab-hub` and waits for owner review in a pull
request. Nothing is merged, deployed or configured in Netlify or Supabase.

## Start here

1. README.md for what the Hub is, then REPO-MAP.md for where things live.
2. DEVELOPMENT.md to build and run it locally.
3. CODING-STANDARDS.md before changing code, and OWNERSHIP.md to see who owns what.

## What the owner needs to decide

- Approve and merge the pull request.
- Create the four Netlify sites (hub, archive, status, admin) from `sites/*/netlify.toml` when ready.
- Buy and attach a domain, then set the URL variables listed in DEPLOYMENT.md.
- Fill in `HUB_ADMIN_USER_IDS` and the Supabase variables to turn on the owner dashboard.

## Good next pieces of work

- Measure the hero on a real iPhone and iPad and tune if needed (PERFORMANCE-REPORT.md).
- Build and review a backend for community submissions before enabling the forms.
- Add a real uptime source to the status page.
- Re-run `archive-validate.mjs` whenever a build is added to `hub/archive/sources.json`.

## Rules that stay in force

Never delete or overwrite a historical build. Never put a secret key in browser code. Keep archived builds
isolated from production services. Don't describe admin access, secrets or exploitable bugs on any page.
