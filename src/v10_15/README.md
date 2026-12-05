# 10.15.0 sources

`build.py` patches the 10.10.9 build into 10.15.0:

    python3 build.py coaster_sandbox_v10_10_9.html coaster_sandbox_v10_15_0.html

- Everything from 10.14 (`v1110*` to `v1140*`), unchanged.
- `v1150.js/css`: new 3D models for the six shops and facilities, scenery and carousel horses (merged, lighter on Low),
  live model preview while placing, shops that face the path, and the 🎓 Park Coach tutorial with the mistake spotter.
  Inserted inside the 10.x block, right after `v1140.js`.
- New saved keys: `coasterlab.v1150.*` (coach progress per park). Parks save as before. Nothing goes to a server.
