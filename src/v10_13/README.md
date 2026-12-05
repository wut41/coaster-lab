# 10.13.0 sources

`build.py` patches the 10.10.9 build into 10.13.0:

    python3 build.py coaster_sandbox_v10_10_9.html coaster_sandbox_v10_13_0.html

- `v1110*.js/css`: Rush mode (10.11/10.12). 10.13 adds the Rush quest event and fixes the My Park / Disaster Mode check.
- `v1120.js/css`: Quick start, builder coach, Rush it, My Park goal tracker (10.12).
- `v1130.js/css`: home player panel, quests, bonus chest, quest streak and the 🛍 Coin Shop (10.13). Inserted inside
  the 10.x block, after `v1120.js` and before `31_art.js`.
- New saved keys: `coasterlab.v1130.*` (q, deals, since, fold, ghostSkin). Old saves are untouched.
- Coins stay on the device and only buy looks. A shared or tradeable wallet would need a server-checked table first.
