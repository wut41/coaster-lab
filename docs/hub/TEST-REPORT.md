# Test report

Run on 2026-11-29 on branch `feature/coaster-lab-hub`, in a Linux container with headless Chromium 143
(SwiftShader software rendering, so no GPU). Every number below comes from a run in this session. Nothing
here was run on a real iPhone or iPad; see "Not tested" at the end.

## Results

| Suite | Command | Result |
| --- | --- | --- |
| Unit, owner API | `node --test hub/tests/unit/*.test.mjs` | 11 passed, 0 failed |
| Smoke, every page | `node hub/tests/smoke.mjs` | 14 routes load (13 pages plus the 404), no console errors, no page errors, no off-site requests |
| Interaction | `node hub/tests/interact.mjs` | 22 passed, 0 failed (desktop and phone) |
| Archive isolation | `node hub/tools/archive-validate.mjs` | 42 of 42 build files passed all 13 isolation probes and booted |
| Build, all four sites | `node hub/tools/build.mjs --site hub|archive|status|admin` | All built |
| Admin key guard | admin build with an `sb_secret_` key | Build refused the key and exited 1, as intended |
| Screenshots | `node hub/tests/screens.mjs` plus a light-mode run | Reviewed by eye at 1440x900, 820x1180, 390x844 and 320x568 in dark, and 1440 and 390 in light |

The smoke and interaction suites run the built site behind a routed origin (`https://hub.test`) that applies
the real `_headers` file, so the production Content Security Policy is in force during the tests.

## What the interaction suite covers

Timeline drag, arrow keys and era filters; the command palette; the compare slider; playing and closing an
archived build; the theme and reduced-motion switches; secret spoilers; an Academy quiz; the 404 page; no
requests leaving the site; and on a 390 wide phone, the menu, no sideways scrolling on any page, and swiping
the timeline.

## Archive isolation probes (per build)

`opaqueOrigin`, `harnessLocked`, `memoryStorage`, `fetchRefused`, `xhrRefused`, `websocketRefused`,
`beaconRefused`, `popupRefused`, `parentUnreachable`, `cspBlocksRawFetch`, `cookieInert`,
`hubStorageUntouched`, `noRequestsOutsideAllowList`. The only network requests any archived build made were
the pinned three.js file and the Google Fonts stylesheet. Full results are in `hub/archive/validation.json`.

## Not tested

- Real iPhone and iPad hardware (Safari/WebKit). Layout was checked at phone and tablet sizes in Chromium only.
- Netlify deploy previews, because no Netlify account change was made.
- The owner sign-in against a real Supabase project. The function's logic is unit tested with stubbed keys.
- Screen readers. Landmarks, labels, focus order and reduced motion were built in and checked by hand, not
  with VoiceOver or NVDA.
