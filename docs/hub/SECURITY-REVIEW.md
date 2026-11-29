# Security review

Scope: everything under `hub/`, `netlify/` and `sites/` on `feature/coaster-lab-hub`. The game itself,
other branches and the production Supabase project were not changed.

## Archived builds

- Each historical build is run through the sanitizer, then served from a sandboxed, opaque-origin iframe
  (`sandbox="allow-scripts allow-pointer-lock"`), with a strict CSP meta tag and a CSP `sandbox` header on
  the archive path. It can be served from a separate origin by setting `HUB_ARCHIVE_ORIGIN`.
- The shim replaces storage with memory, refuses fetch, XHR, WebSocket, beacons and popups, and cannot reach
  the parent page. Builds have no way to reach production Supabase, accounts, admin, payments, multiplayer or
  auth tokens.
- Every build was probed (13 checks, see TEST-REPORT.md). All 42 build files passed. A build that fails any
  probe is marked pending review or unavailable and cannot be played.
- The manifest records each build's source commit, source and sanitized SHA-256, sanitizer version,
  compatibility and security status.

## Hub site

- CSP: `script-src 'self'`, no inline scripts, no third-party scripts, `frame-ancestors 'none'`,
  `form-action 'none'`, `object-src 'none'`. three.js is served from the site itself.
- No analytics, no cookies, no tracking. Local storage holds only preferences and Academy progress.
- Content pages were written from public facts only. No private source, secrets, endpoints, admin access
  methods, debug commands or exploitable bugs are described. Changelog and roadmap omit vulnerability details.
- Community forms are disabled in the markup and their submit is blocked until a backend is reviewed.

## Owner dashboard

- The browser holds only the Supabase publishable key. The build refuses an `sb_secret_` key or a JWT whose
  role is `service_role`, so a secret cannot be shipped by mistake.
- Authorization happens in a Netlify Function: it verifies the Supabase JWT with Web Crypto (JWKS for ES256
  and RS256, or the HS256 secret), checks expiry and audience, then checks the user id against
  `HUB_ADMIN_USER_IDS`. It fails closed with 503 when not configured, 401 on a bad token and 403 when not
  allowed, and it returns only whether settings are present, never their values.
- The admin site is `noindex`, `no-store` and has its own tighter CSP.

## Open items for the owner

- Choose whether the archive runs on its own subdomain (recommended once a domain exists).
- Create the admin allowlist and Supabase settings in Netlify when ready. Nothing is configured today.
- A security reviewer should look over `netlify/functions/lib/verify-jwt.mjs` before the dashboard goes live.
