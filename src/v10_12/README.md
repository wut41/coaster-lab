# 10.12.0 sources

`build.py` patches the 10.10.9 build into 10.12.0:

    python3 build.py coaster_sandbox_v10_10_9.html coaster_sandbox_v10_12_0.html

- `v1110*.js/css`: Rush mode (10.11), now with Rush on your own coaster and the 👻 ghost.
- `v1120.js/css`: Quick start, builder coach, Rush it button, My Park goal tracker, one more smooth-mode step.
  Inserted inside the 10.x block (before `31_art.js`) so it can see My Park and the generator.
- New saved keys: `coasterlab.v1120.*` (qs, coach, pgMin, ghost, ghostOn). Old saves are untouched.
