# 10.15.1 sources (security patch)

`build.py` patches the 10.10.9 build into 10.15.1:

    python3 build.py coaster_sandbox_v10_10_9.html coaster_sandbox_v10_15_1.html             # single file (three.js from jsDelivr, with integrity)
    python3 build.py coaster_sandbox_v10_10_9.html index.html --selfhost                      # website copy (three.js from the same site)

- Everything from 10.15 (`v1110*` to `v1150*`), unchanged.
- `sec1151.py`: exact text patches for the security review fixes (sign-in link confirmation, link error codes, bug
  report device info off by default, 8-character new passwords, tighter Content-Security-Policy, self-hosted three.js).
- `v1151.js/css`: the Privacy section in Settings (what the play counter sends, and a button to stop it).
- No new saved keys apart from the existing play-counter opt-out. Parks and saves are unchanged.
The website copy and its three.js file, licence and hosting headers are in `builds/v10_15_1_site/`.
