"""Narration, dialogue and huss takes with Kokoro TTS (v2, 50 s cut).
usage: python3 voice.py <dir with kokoro-v1.0.onnx + voices-v1.0.bin>   (writes lineN.wav, hussN.wav, lines.json there)
"""
import json, os, sys
import numpy as np, soundfile as sf
os.chdir(sys.argv[1])
from kokoro_onnx import Kokoro

k = Kokoro("kokoro-v1.0.onnx", "voices-v1.0.bin")
NARR, MAYOR, GRANNY = "am_fenrir", "bm_george", "af_nicole"
LINES = [  # (text, voice, speed, speaker)
    ("In this town, nobody sleeps.", NARR, 1.12, "n"),
    ("Not the baker.", NARR, 1.12, "n"),
    ("Not the mayor.", NARR, 1.12, "n"),
    ("Not even Grandma Rose.", NARR, 1.12, "n"),
    ("Every night at three A M, the whole town hears it.", NARR, 1.12, "n"),
    ("Nobody knows where it's coming from.", NARR, 1.12, "n"),
    ("Except me.", NARR, 1.12, "n"),
    ("Because it's me.", NARR, 1.12, "n"),
    ("The next morning, the mayor made a new law.", NARR, 1.15, "n"),
    ("No huss. Ever.", MAYOR, 0.95, "mayor"),
    ("That night, the town was silent for the first time in ten years.", NARR, 1.15, "n"),
    ("And nobody could sleep. At all.", NARR, 1.1, "n"),
    ("At three A M, someone knocked on my garage.", NARR, 1.15, "n"),
    ("It was Grandma Rose.", NARR, 1.08, "n"),
    ("Just one huss. Please.", GRANNY, 0.92, "granny"),
    ("The whole town fell asleep in seconds.", NARR, 1.12, "n"),
    ("Now, every night at three, we huss together.", NARR, 1.12, "n"),
    ("And everybody sleeps.", NARR, 1.05, "n"),
    ("Except me.", NARR, 1.0, "n"),
]

def trim(a, pre=240, post=480):
    idx = np.where(np.abs(a) > 0.01)[0]
    return a[max(0, idx[0] - pre): idx[-1] + post]

info = []
for i, (t, v, sp, who) in enumerate(LINES):
    a, sr = k.create(t, voice=v, speed=sp, lang="en-gb" if v.startswith("b") else "en-us")
    a = trim(a)
    sf.write(f"line{i}.wav", a, sr)
    info.append({"i": i, "text": t, "dur": round(len(a) / sr, 3), "who": who})
    print(i, round(len(a) / sr, 2), who, t)
for j, (t, sp) in enumerate([("Huss!", 1.0), ("Huss.", 1.1), ("Hhuss!", 1.0)]):
    a, sr = k.create(t, voice=NARR, speed=sp, lang="en-us")
    sf.write(f"huss{j}.wav", trim(a, 120, 240), sr)
# crowd huss takes (different voices, stacked later into a town chant)
for j, v in enumerate(["am_michael", "am_puck", "af_bella", "bm_lewis", "af_sarah"]):
    a, sr = k.create("Huss!", voice=v, speed=1.0, lang="en-us")
    sf.write(f"crowd{j}.wav", trim(a, 120, 240), sr)
json.dump(info, open("lines.json", "w"), indent=1)
