"""Quality report on the finished video, against the hit baseline from the research.
usage: python3 qa.py video.mp4"""
import json, subprocess, sys, re
import numpy as np

v = sys.argv[1]
probe = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", v], capture_output=True, text=True).stdout)
vs = next(s for s in probe["streams"] if s["codec_type"] == "video")
print(f"resolution {vs['width']}x{vs['height']}  fps {vs['r_frame_rate']}  duration {float(probe['format']['duration']):.2f}s  size {int(probe['format']['size'])/1e6:.1f} MB")

# small RGB frames for picture stats
w, h = 90, 160
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", v, "-vf", f"scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3).astype(np.float32) / 255
mx, mn = fr.max(-1), fr.min(-1)
sat = np.where(mx > 0.05, (mx - mn) / np.maximum(mx, 1e-3), 0).mean((1, 2))
bri = fr.mean((1, 2, 3))
diff = np.abs(np.diff(fr, axis=0)).mean((1, 2, 3))
cuts = [i + 1 for i, d in enumerate(diff) if d > 0.08]
cut_t = [c / 30 for c in cuts]
shots = np.diff([0] + cut_t + [len(fr) / 30])
black = int((bri < 0.03).sum())
flashes = [i for i in range(1, len(diff)) if diff[i - 1] > 0.08 and diff[i] > 0.08]  # 1-frame blips
print(f"median saturation {np.median(sat):.2f} (hits 0.45-0.75)  mean brightness {bri.mean():.2f}  black frames {black}")
print(f"cuts {len(cuts)} at {[round(t, 2) for t in cut_t]}")
print(f"median shot {np.median(shots):.2f}s (hits 1.4-2.6)  longest {shots.max():.2f}s  first cut/motion by {cut_t[0] if cut_t else 'none'}s")
print(f"single-frame blips {[round(i / 30, 2) for i in flashes]}")
print(f"frames with visible change (camera/anim) {(diff > 0.004).mean() * 100:.0f}%")

# audio
out = subprocess.run(["ffmpeg", "-hide_banner", "-i", v, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
I = re.findall(r"I:\s+(-?[\d.]+) LUFS", out)[-1]; tp = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", out)[-1]
print(f"loudness {I} LUFS (target -14..-16)  true peak {tp} dBFS")
