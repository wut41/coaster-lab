# Deployment (prepared, not switched on)

Nothing in this branch is deployed, no domain is bought and no DNS is changed. These steps are for the owner.

## Sites

| Netlify site | Base directory | Serves |
| --- | --- | --- |
| Hub | `sites/hub` | The companion site, with the archive under `/archive` unless an archive origin is set |
| Archive | `sites/archive` | Sanitised builds only, on their own origin (recommended) |
| Status | `sites/status` | The Status page on its own |
| Admin | `sites/admin` | Owner dashboard and its function |

Each `netlify.toml` builds from the repository root with `node hub/tools/build.mjs --site <name>`.

## Environment variables

All addresses must be `https://`. None is required for a first preview.

| Variable | Sites | Purpose |
| --- | --- | --- |
| `HUB_SITE_URL` | hub, archive, status | The Hub's address (links, sitemap, archive framing) |
| `HUB_ARCHIVE_ORIGIN` | hub | Archive site address; unset means same-site `/archive` |
| `HUB_STATUS_URL` | hub | Status site address |
| `HUB_GAME_URL` | hub | Live game address for Launch buttons |
| `HUB_ADMIN_URL` | hub | Adds an "Owner sign-in" link to the footer if set |
| `HUB_SUPABASE_URL` | admin | Supabase project origin |
| `HUB_SUPABASE_PUBLISHABLE_KEY` | admin | Publishable key only |
| `HUB_ADMIN_USER_IDS` | admin (function) | Comma-separated owner user ids |
| `HUB_SUPABASE_JWT_SECRET` | admin (function) | Only for legacy HS256 projects |

## Builds outside git

Netlify only sees committed files. Versions whose files are still on PR #8 or only in project files show as
"Not imported" until they are committed under `builds/` (or `hub/archive/builds/imported/` for files that should not
sit beside the game builds). Committing them is the owner's call.

## Suggested order

1. Merge PR #8 (build imports) and decide on 10.5, 10.6 and 10.9.2.
2. Create the Archive site first and note its address.
3. Create the Hub site with `HUB_ARCHIVE_ORIGIN` set, then set `HUB_SITE_URL` on the Archive site and redeploy it.
4. Status and Admin when wanted.
