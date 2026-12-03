# Coaster Sandbox — Early Access Beta YouTube trailer

Everything used to make the ~77 s launch trailer. All footage is real gameplay from the 10.10.2 build; the music and
sound effects are synthesized from scratch in `music.py`.

1. `python3 music.py music.wav` — the score (128 BPM) and `cues.json`, the beat map the edit follows. Needs numpy, scipy, numba, pedalboard.
2. `GAME=<coaster_sandbox_v10_10_2.html> W=1280 H=720 OUT=f720 node shoot.js [shot ...]` — films each shot frame by frame on a virtual clock (`studio.js` opens the game; needs `tests/` installed with `npm ci`).
3. `FR=f720 OUT=comp node comp.js` — cuts the shots to the beat and adds titles, the logo with the EARLY ACCESS BETA badge and the coastersandbox.com end card (fonts: Exo 2 / Nunito Sans woff2 in `../fonts`).
4. ffmpeg: frames + music → 1920×1080 H.264/AAC, loudness-normalized to −14 LUFS.

`YOUTUBE.md` has the title, description and tags.
