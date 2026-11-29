# The archive and the Time Machine

## Adding a version

1. Ship the build file as usual (never overwrite an older file).
2. Add an entry to `hub/archive/sources.json` at its place in history (the list is oldest first and the Time Machine
   shows it in that order). Fill in what is known and leave the rest `null`. Each fact should be traceable to the
   changelog, a report or git history.
3. Run `node hub/tools/archive-validate.mjs --only=<variant id>`.
4. Rebuild and check the version in the Time Machine.

## Variant statuses

| Status | Meaning |
| --- | --- |
| Playable | The sanitised file matches the copy that passed every isolation probe and it boots |
| Pending review | Not validated yet, or the file or sanitiser changed since validation |
| Unavailable | Failed a security probe, or does not boot in the archive |
| Not imported | The file is not in this checkout (for example still on PR #8 or in project files) |

## What the manifest records per build file

Source path and commit, source and sanitised SHA-256, size, line count, script share, renderer and online features
used, validation time and environment, all 13 security probe results, requests blocked, boot errors (split into
errors the original build also has and errors only in the archive), a capture, and frame-rate figures from a
software renderer (relative only).
