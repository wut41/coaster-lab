# 10.11.0 sources

`builds/coaster_sandbox_v10_11_0.html` = the 10.10.9 page + these files, made by `build.py`:

```
python3 src/v10_11/build.py coaster_sandbox_v10_10_9.html coaster_sandbox_v10_11_0.html
```

- `v1110_early.js`: light riders (inserted before the first train is built).
- `v1110.js`: debug hooks.
- `v1110_rush.js`: ⚡ Rush mode, the simpler title screen, and the pause guard.
- `v1110.css`: styles for both.
- `build.py` also changes the version strings and fixes the daily-reward popup timing in place.

Everything wraps existing functions; nothing is rewritten. New saves use `coasterlab.v1110.*`.
The 10.10.9 page itself is not in the repository yet (10.10.2 to 10.10.9 were built outside it).
