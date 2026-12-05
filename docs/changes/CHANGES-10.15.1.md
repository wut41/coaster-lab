# Coaster Sandbox 10.15.1: safer sign-in links

A small security hotfix on top of 10.15.0. Gameplay is unchanged, old saves load as before, and there are no database changes.

## Sign-in links

- **A link waits for your answer.** A sign-in or password-reset link now keeps its sign-in in that tab only until the player answers *Is this your account?*. Until then:
  - the sign-in this device already had stays stored;
  - other open tabs stay signed in as before;
  - nothing is fetched, saved or published as the link's account.
- **"Not me" keeps you signed in as yourself.** Before, it signed the player out of their own account. The link's own session is ended at the account server.
- **"Yes, keep me signed in"** works as before: the device is signed in to the link's account, and other tabs follow.
- **Password-reset links:** the new password is saved as before. After that, the player is still asked *Is this your account?* before the device is signed in.
- The question's wording now says the device is not signed in to that account until the player says yes.

## Links that did not work

- The sign-in window shows the game's own message for a link that has run out or was refused. It never shows text taken from the link.

## Bug reports

- The note under *Include device info* now lists everything a report sends. With the box unticked, a report still sends the message, the activity picked, the game version, and the random id for this device that allows one report an hour.

## For developers

- `authSet10(j, memOnly)` and a new `authSave10()` decide when a sign-in is written to storage. A pending link (`AUTH10.link`) is never stored.
- While a link is pending:
  - `token10()` returns `null`, so requests go out without the player's session;
  - the `storage` listener ignores other tabs.
- `linkNo10()` and `linkDrop10()` handle "Not me". They restore the stored sign-in and never delete it.
- `LINKERR10` maps the account server's `error_code` values to the game's own messages.
- New test: `tests/t27_v10_15_1.js`. Each check also runs against 10.15.0 for comparison, plus the hostile-content checks from the 10.15.0 review.
