# Coding standards

Written so several people and AIs can work on the Hub without stepping on each other.

- **No dependencies in the front end.** Plain ES modules, no bundler. Tools may use the repo's existing dev
  dependencies (Playwright, three) only.
- **Escape everything.** Build markup with the `html` tagged template from `lib/dom.js`; use `raw()` only for strings
  you built yourself from escaped parts. Never assign untrusted text to `innerHTML`.
- **CSP stays strict.** No inline scripts, no `eval`, no external hosts on the Hub. Inline `style` attributes are
  allowed (`style-src-attr`), inline `<style>` is not.
- **Facts, not filler.** Every number shown comes from a file, a measurement or the game itself, and says which.
  Unknown is shown as unknown. Simulated numbers are labelled "Simulated". Live data that is not connected says
  "Not connected".
- **Credit with evidence only.** A contributor gets credit for specific work only when a commit, changelog or file says
  so, and `team.json` / `sources.json` record that evidence.
- **Never publish anything sensitive.** No source code excerpts of the game, no keys, endpoints, owner or admin
  mechanisms, debug commands or exploitable bugs, in pages, data files or docs.
- **Views own their cleanup.** `mount()` returns `destroy()` that stops animation frames, observers and listeners
  on `window`.
- **Accessibility.** Every control is a real button or link with a label, works from the keyboard, has a visible
  focus ring, and respects reduced motion (`reduced()` in `lib/dom.js`).
- **Phones first.** Test at 390 and 320 wide; touch targets are at least 40 px.
- **Generated files are not edited by hand.** Change the generator and rerun it.
- **Small pull requests** with a plain description, one area each, into `develop`.
