# In this town, nobody sleeps — vertical short (v2: 50 s)

An original "In this town…" / huss-huss-huss style short (9:16, 1080×1920, 30 fps). Ready for TikTok, YouTube Shorts and Reels.

**v2 (50 s)** keeps the first 20 s of v1 and adds a full second act: BONK, the mayor bans the huss, the silent town can't sleep,
Grandma Rose knocks at 3 AM to beg for "just one huss", one giant huss knocks the whole town out, they all huss together every night… and the hero is the one who can't sleep.

- **v2 (50 s):** `out/in-this-town-nobody-sleeps-v2.mp4` (high quality) and `out/in-this-town-nobody-sleeps-v2-phone.mp4` (smaller)
- **v1 (25 s):** `out/in-this-town-nobody-sleeps.mp4` and `-phone.mp4` (from the v1 commit; sources in git history)
- **Research, brainstorm, judging and script:** [`BRAINSTORM.md`](BRAINSTORM.md)

## How it's made (all local, nothing licensed)
| Piece | Tool |
|---|---|
| Narration + characters | Kokoro TTS (`kokoro-onnx`): narrator `am_fenrir`, the mayor `bm_george`, Grandma Rose `af_nicole`, a 5-voice crowd for the group huss |
| "HUSS" breaths | Kokoro "Huss!" plus a synthesized exhale (breath burst + "ss" hiss) and a slap delay |
| Beat | Synthesized in numpy/scipy: 808 kick + sub glide, clap, hats, phonk cowbell line in F# minor, 120 BPM; risers, bell DONG, tape-stop, BONK, morning birds + plucks, gavel, silent-night drone, knocks, music-box lullaby, group-huss drop, snores, whooshes |
| 3D | three.js: bevelled blocky characters with drawn faces (awake / smug / strain / shock / angry / sleep / plead / dizzy…), night + morning town, garage gym, bedroom set; ACES, soft shadows, GTAO ambient occlusion, bloom, MSAA, lamp light cones, door light shaft, fireflies, clouds, shockwave |
| Grade | custom pass: split-tone, S-curve, vignette, chromatic edges, film grain (`?ao=0` in the page URL turns AO off for fast previews) |
| Captions + stickers | HTML/CSS overlay (Montserrat Black, Luckiest Guy; both OFL), word-timed, stressed word yellow |
| Render | headless Chromium (Playwright) renders `setFrame(t)` for each frame -> JPEG -> ffmpeg x264 + grain, -15 LUFS |

## Rebuild
```bash
pip install kokoro-onnx soundfile scipy   # model files: github.com/thewh1teagle/kokoro-onnx releases (model-files-v1.0)
npm install
python3 src/voice.py <tts_dir>              # Kokoro narration + huss takes (put the two model files in tts_dir)
python3 src/audio.py <tts_dir> build         # -> build/mix.wav + build/timeline.json
node src/render.js frames build/frames 30 0 1500   # ~2 s/frame on CPU; split the range over several processes
src/assemble.sh                              # -> out/*.mp4
python3 src/qa.py out/in-this-town-nobody-sleeps-v2.mp4
```
`node src/render.js stills <prefix> 0 1.5 3.2 ...` renders single frames for checking shots; `src/sheet.py` makes a contact sheet.
