# Ownership

- **Owner** approves every pull request into `main` (see `.github/CODEOWNERS`) and decides on deployment, domains and
  anything that costs money.
- **The Hub** (`hub/`, `sites/`, `netlify/functions/`, `docs/hub/`) is open to any collaborator through pull requests
  into `develop`. Changes to `hub/archive/shim/`, `hub/tools/lib/sanitize.mjs` or `netlify/functions/` need a
  security-minded review and passing tests.
- **Content files** in `hub/content/` can be edited by anyone with evidence for the facts they add.
- **Game files** (`builds/`, root `coaster_lab_v*.html`, `src/`) are not edited by Hub work.
