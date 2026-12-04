# 10.14.0 sources

`build.py` patches the 10.10.9 build into 10.14.0:

    python3 build.py coaster_sandbox_v10_10_9.html coaster_sandbox_v10_14_0.html

- Everything from 10.13 (`v1110*`, `v1120*`, `v1130*`), unchanged except where noted in CHANGES-10.14.
- `v1140.js/css`: My Park builder 2.0. Connect with a path, Needs map, scenery brush, Quick builds, premium scenery
  (Coin Shop tab "My Park") and My Park quests. Inserted inside the 10.x block, right after `v1130.js`.
- New saved keys: `coasterlab.v1140.*` (brush, layer, since). Parks save as before. Nothing goes to a server.
