# Known limitations

- **Builds outside the repo.** Some historical builds (from PR #8 and from files kept in the project folder)
  are not in git. A build run from the repo alone lists them as "not imported". Set `HUB_SOURCE_DIRS`,
  `HUB_PROJECT_FILES` and `HUB_SOURCE_REFS` as in DEVELOPMENT.md to include them.
- **Archive size.** With every build included, the archive is about 70 MB. Fine for Netlify, slow on a weak
  connection, so builds are only fetched on Play.
- **Hero frame rate.** About 14 fps on desktop under software rendering. Not yet measured on real devices.
- **No real-device testing.** iPhone and iPad layouts were checked in Chromium at those sizes only.
- **Owner dashboard is a shell.** Sign-in and server-side authorization work; it shows only whether settings
  exist. Nothing is configured in Netlify or Supabase yet.
- **Community is switched off.** Forms are visible but disabled until a backend is built and reviewed.
- **Live status is not connected.** The status page shows archive health and site config. It shows no uptime or
  player numbers, because nothing measures them yet.
- **Domain.** No domain is set. Sites read their URLs from environment variables when one exists.
- **Ride numbers are simulated.** Stats come from the game's own physics along the traced track, and are labelled
  Simulated. They are not measured on a real ride.
