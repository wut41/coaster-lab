# Development

Requirements: Node 22 and the test dependencies (`cd tests && npm ci`), which provide Playwright and the exact
three.js the game pins. Set `CHROME_PATH` to use a specific Chromium.

```
node hub/tools/build.mjs --site hub            # builds hub/dist/hub
node hub/tests/smoke.mjs                        # loads every page in Chromium, fails on any error
node hub/tests/screens.mjs --full              # screenshots at 1440, 820, 390 and 320 wide into hub/qa/screens
node --test hub/tests/unit/*.test.mjs          # owner API tests
```

To preview by hand, serve `hub/dist/hub` with any static server (for example `npx serve hub/dist/hub`). The CSP in
`_headers` only applies on Netlify or through `hub/tools/lib/serve.mjs`, which the tests use.

## Builds that are not in git yet

Some historical builds live only in pull request #8 or in the owner's project files. Point the tools at them without
copying them into the repository:

```
HUB_SOURCE_DIRS=/path/to/pr8-export HUB_PROJECT_FILES=/path/to/project-files HUB_SOURCE_REFS=origin/import \
  node hub/tools/build.mjs --site hub
```

Builds that cannot be found show as "Not imported" in the Time Machine.

## Regenerating data

```
node hub/tools/extract-rides.mjs               # after a new game build (resumable)
python3 hub/tools/import_shots.py              # after new development screenshots
node hub/tools/archive-validate.mjs [--only=v10-10-1]   # after adding or changing any build
```

A build is only playable when its sanitised hash matches `validation.json`, so rerun the validator whenever a build or
the sanitiser changes.
