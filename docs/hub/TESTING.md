# Testing

| Suite | Command | Checks |
| --- | --- | --- |
| Unit (owner API) | `node --test hub/tests/unit/*.test.mjs` | Token verification, allowlist, fail-closed config, no secret values in responses |
| Smoke | `node hub/tests/smoke.mjs` | Every page loads in Chromium with the production CSP; any console error, page error or off-site request fails |
| Interaction | `node hub/tests/interact.mjs` | Timeline drag, keys and filters, command palette, compare slider, play and close an archived build, theme and motion switches, secret spoilers, quiz, mobile menu |
| Screenshots | `node hub/tests/screens.mjs --full` | Visual review at 1440, 820, 390 and 320 wide, dark and light |
| Archive isolation | `node hub/tools/archive-validate.mjs` | 13 isolation probes and boot checks per build |

CI runs the unit tests, syntax checks and a build on every pull request that touches the Hub
(`.github/workflows/hub.yml`). Browser suites run locally or in the existing regression workflow environment.
