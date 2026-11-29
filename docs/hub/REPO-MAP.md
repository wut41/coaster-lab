# Repository map (Hub only)

| Path | What it is | Edit by hand? |
| --- | --- | --- |
| `hub/archive/sources.json` | Version registry for the Time Machine | Yes |
| `hub/archive/validation.json` | Output of `archive-validate.mjs` | No, regenerate |
| `hub/archive/shim/sandbox-shim.js` | Script injected first into every archived build | Carefully, with a security review |
| `hub/content/team.json` | Team page, credits with evidence | Yes |
| `hub/content/wiki.json` | Player guide, verified features only | Yes |
| `hub/content/academy.json` | Lessons, quizzes, challenges, badges | Yes |
| `hub/content/site.json` | Launch dates, time zones, highlights, tips, roadmap | Yes |
| `hub/content/generated/` | rides.json and shots.json | No, regenerate |
| `hub/src/` | Front end (HTML, CSS, JS, images) | Yes |
| `hub/admin/` | Owner dashboard shell | Yes |
| `hub/tools/` | Build, extraction and validation scripts | Yes |
| `hub/tests/` | Smoke, screenshot and unit tests | Yes |
| `netlify/functions/` | Server-side owner API | Carefully, with tests |
| `sites/*/netlify.toml` | One Netlify config per site | Yes |
| `docs/hub/` | These docs | Yes |

The Hub reads, but never writes, `CHANGELOG.md`, `builds/`, `tests/node_modules` and git history.
