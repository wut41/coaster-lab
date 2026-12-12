# In this town, nobody sleeps — 25 s vertical short

An original "In this town…" / huss-huss-huss style short (9:16, 1080×1920, 30 fps, 25 s). Ready for TikTok, YouTube Shorts and Reels.

- **Final video:** `out/in-this-town-nobody-sleeps.mp4` (high quality) and `out/in-this-town-nobody-sleeps-phone.mp4` (smaller)
- **Research, brainstorm, judging and script:** [`BRAINSTORM.md`](BRAINSTORM.md)

## How it's made (all local, nothing licensed)
| Piece | Tool |
|---|---|
| Narration | Kokoro TTS (`kokoro-onnx`, voice `am_fenrir`, picked for the widest pitch range = least robotic) |
| "HUSS" breaths | Kokoro "Huss!" plus a synthesized exhale (breath burst + "ss" hiss) and a slap delay |
| Beat | Synthesized in numpy/scipy: 808 kick + sub glide, clap, hats, phonk cowbell line in F# minor, 120 BPM; risers, bell DONG, tape-stop, crickets, door rumble, whooshes |
| 3D | three.js: blocky characters with drawn faces (awake / smug / strain / shock / angry / grin…), night town, garage gym; ACES tone mapping, soft shadows, bloom, MSAA |
| Captions + stickers | HTML/CSS overlay (Montserrat Black, Luckiest Guy; both OFL), word-timed, stressed word yellow |
| Render | headless Chromium (Playwright) renders `setFrame(t)` for each frame -> JPEG -> ffmpeg x264 + grain, -15 LUFS |

## Rebuild
```bash
pip install kokoro-onnx soundfile scipy   # model files: github.com/thewh1teagle/kokoro-onnx releases (model-files-v1.0)
npm install
python3 src/voice.py <tts_dir>              # Kokoro narration + huss takes (put the two model files in tts_dir)
python3 src/audio.py <tts_dir> build         # -> build/mix.wav + build/timeline.json
node src/render.js frames build/frames 30    # ~1 s/frame on CPU
src/assemble.sh                              # -> out/*.mp4
python3 src/qa.py out/in-this-town-nobody-sleeps.mp4
```
`node src/render.js stills <prefix> 0 1.5 3.2 ...` renders single frames for checking shots; `src/sheet.py` makes a contact sheet.
