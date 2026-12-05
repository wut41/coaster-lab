# 10.13.0 tests

Headless Chromium checks (playwright-core + @sparticuz/chromium), run against a local copy of the game. `h.mjs` fakes the
cloud, so nothing touches the real database.

- `t13.mjs <w> <h> <tag>`: home panel, Coin Shop buy/use, level gate, quests, chest, reload.
- `reg.mjs <file> <w> <h> <quality> <tag>`: old and broken saves.
- `rq13.mjs`: Rush quests count; Rush is blocked inside My Park.
- `idle13.mjs`: no rewards from the demo ride behind the home screen.
