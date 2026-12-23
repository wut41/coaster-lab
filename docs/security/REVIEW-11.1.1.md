# Security review, 11.1.1 (2026-12-23)

A review by hand of the 11.1.0 deploy: the game page, its headers, saved data, share codes, accounts, the shop, the owner
tools and the test tools. It is not a Claude Security scan and not an outside penetration test. Findings about the live
server are reported to the owner directly.

## Fixed
| What | Why it mattered |
|---|---|
| "Export all" and "Import" skip this device's private items (random device ids, unsent bug reports, wrong-passcode counters), also inside the old automatic backup | A shared backup gave them away, and a pasted one could reset the counters |
| Coaster, park and player names drop invisible and text-direction characters | A name could look like a different one. Emoji and Arabic names still work |
| `_headers`: window isolation (COOP), more device features off, and a load-nothing policy for the four legal pages | Less for an attacker to use if another mistake is ever made |
| `tests/tools/open_dir.js` answers this computer only and stays strictly inside its folder | Test tool, never shipped |

## Attacked, and it held
Hostile coaster files and track codes, every saved item replaced by hostile text or the wrong kind of value, hostile web
addresses, forged and stranger's sign-in links, two tabs renewing or signing out together, the owner panel, and pasted parks.
three.js is identical to the official 0.160.0 file.

## Tests
`tests/t28_security_v11.js` (parts 1 to 5) is new. `tests/t20_security.js` runs on 11.x again (sections A to J): it now
answers the age question and the "add your parks?" question, and expects the owner button to be hidden from players.
Not tested: a real phone, Safari, Firefox, and the headers on the real host.

## Left open on purpose
The page policy still allows inline scripts (`'unsafe-inline'`), because the game is one file. Fingerprints would be stricter,
but any later edit without a new fingerprint would leave the game blank.
