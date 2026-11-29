# Hub security

## What we protect

The live game, player accounts and cloud saves, payments, the owner's admin access, and the Hub's own visitors.
The main new risk the Hub adds is **running old game builds**: some contain the old account client, the old owner
gate or bugs that were fixed later. They must not be able to reach anything real.

## Archived builds: defence in depth

Each layer is enough on its own to stop the obvious attacks; together they cover each other's gaps.

1. **Sanitiser** (`hub/tools/lib/sanitize.mjs`). Removes the build's own CSP, then injects, first in `<head>`, a strict
   archive CSP meta tag, `referrer: no-referrer` and the shim. Pins three.js with its SRI hash. The build refuses to
   continue if the shim is not first.
2. **Shim** (`hub/archive/shim/sandbox-shim.js`). Replaces `localStorage`/`sessionStorage` with in-memory stores, makes
   `document.cookie` inert, removes IndexedDB and Cache Storage, and makes `fetch`, XHR, WebSocket, EventSource,
   WebRTC, `sendBeacon`, service workers and `window.open` fail. It locks the test-harness flag to false so the old
   client-side owner gate cannot be skipped. Properties are defined non-configurable.
3. **Archive CSP**: `default-src 'none'`; scripts only inline plus the pinned three.js URL; `connect-src` only that URL;
   no frames, workers, objects, forms or base changes.
4. **Opaque origin**: served with a CSP `sandbox allow-scripts allow-pointer-lock` header and framed with the same
   `sandbox` attribute, without `allow-same-origin`. The build cannot read the Hub's storage or cookies, cannot reach
   the parent page, cannot open pop-ups and cannot navigate the top window.
5. **Separate origin (recommended)**: set `HUB_ARCHIVE_ORIGIN` to serve builds from their own domain, so even a sandbox
   escape lands on an origin with nothing on it. The archive site only allows the Hub to frame it.

The validator proves each build against 13 probes before it can be played: opaque origin, harness locked, memory
storage, fetch, XHR, WebSocket, beacon and pop-ups refused, parent unreachable, CSP blocks a raw fetch even without the
shim, cookies inert, the Hub's storage untouched, and no network request outside the allow list.

## The Hub itself

- CSP `default-src 'self'; script-src 'self'`, no inline scripts, `frame-ancestors 'none'`, `form-action 'none'`.
- Every value rendered through an escaping template.
- No analytics, no third-party requests, no cookies. Preferences (theme, badges, progress) stay in `localStorage`.
- Community forms are disabled and never submit.

## Owner dashboard

- The page only holds the Supabase **publishable** key; the build refuses anything that looks like a secret or
  service-role key.
- Authorisation happens in `netlify/functions/admin-summary.mjs` on every request: the token's signature is checked
  (JWKS for ES256/RS256, or the server-only secret for legacy HS256), then expiry, issuer, audience and role, then the
  user id against `HUB_ADMIN_USER_IDS`. It fails closed when not configured.
- It returns yes/no configuration only, never secrets or player data, with `Cache-Control: no-store`.

## Reporting

Follow the repository's [SECURITY.md](../../SECURITY.md). Do not describe vulnerabilities on the Hub's pages or
changelog view.
