"""Builds the soundtrack + timeline for "In this town, nobody sleeps".

Everything is synthesized here (beat, bass, bells, crickets, whooshes) except the
narration, which comes from Kokoro TTS wav files (voice am_fenrir).

usage: python3 audio.py <tts_dir> <out_dir>
writes  out_dir/mix.wav  and  out_dir/timeline.json  (words + events for the renderer)
"""
import json, sys, re
import numpy as np, soundfile as sf
from scipy import signal

TTS, OUT = sys.argv[1], sys.argv[2]
SR = 48000
DUR = 25.0
BPM = 120
BEAT = 60 / BPM
N = int(SR * DUR)
rng = np.random.default_rng(7)

def buf(): return np.zeros(N)
def at(t): return int(round(t * SR))
def add(dst, src, t, gain=1.0):
    i = at(t)
    if i >= N: return
    j = min(N, i + len(src))
    dst[i:j] += src[: j - i] * gain
def env_exp(n, decay):  # decay in seconds
    return np.exp(-np.arange(n) / (SR * decay))
def lp(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi, order=2): return signal.sosfilt(signal.butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)
def db(x): return 10 ** (x / 20)
def load_tts(name):
    a, sr = sf.read(f"{TTS}/{name}.wav")
    return signal.resample_poly(a, SR, sr)

# ---------------------------------------------------------------- timeline
LINES = json.load(open(f"{TTS}/lines.json"))
VOICE_AT = [0.15, 2.0, 3.0, 4.0, 5.6, 12.1, 14.0, 15.15, 21.2]
HUSS_A = [8.0, 8.5, 9.0, 10.0, 10.5, 11.0, 11.5]
HUSS_B = [16.0, 16.5, 17.0, 18.0, 18.5, 19.0, 19.5]
HUSS_END = 23.55
STRESS = {"sleeps", "baker", "mayor", "rose", "three", "it", "me", "me.", "two"}

def syllables(w):
    w = re.sub(r"[^a-z]", "", w.lower())
    return max(1, len(re.findall(r"[aeiouy]+", w)) - (1 if w.endswith("e") and len(w) > 3 else 0))

words = []
for ln, t0 in zip(LINES, VOICE_AT):
    toks = ln["text"].split()
    wts = [syllables(w) + 0.6 + (0.5 if w[-1] in ",." else 0) for w in toks]
    tot = sum(wts); cur = t0 + 0.04; span = ln["dur"] - 0.12
    for w, wt in zip(toks, wts):
        d = span * wt / tot
        disp = "A.M." if w == "A" else w
        if w == "M,": cur += d; continue          # "A M," shown as one word "3 A.M.,"
        if w == "three": disp = "3"
        key = re.sub(r"[^a-z]", "", w.lower())
        words.append({"w": disp, "s": round(cur, 3), "e": round(cur + d, 3), "line": ln["i"],
                      "hi": key in {"sleeps", "baker", "mayor", "rose", "three", "two"} or (ln["i"] in (6, 7) and key == "me")})
        cur += d
# merge "A.M.," end time to cover the M
for i, w in enumerate(words):
    if w["w"] == "A.M.": w["e"] = words[i + 1]["s"]
for t in HUSS_A + HUSS_B + [HUSS_END]:
    words.append({"w": "HUSS", "s": t, "e": t + 0.42, "line": -1, "hi": True, "huss": True})
words.sort(key=lambda w: w["s"])

DONG = next(w["s"] for w in words if w["w"] == "3")

# ---------------------------------------------------------------- instruments
def kick(dec=0.45, f0=150, f1=42):
    n = int(SR * 0.9); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.04)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * env_exp(n, dec)
    click = hp(rng.standard_normal(n) * env_exp(n, 0.004), 2000) * 0.3
    return np.tanh((x + click) * 1.8) * 0.8

def sub808(freq, length, glide_from=None):
    n = int(SR * length); t = np.arange(n) / SR
    f = np.full(n, freq)
    if glide_from: f = freq + (glide_from - freq) * np.exp(-t / 0.08)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR)
    e = np.minimum(1, t / 0.005) * np.exp(-t / (length * 0.9))
    return np.tanh(x * e * 2.2) * 0.55

def clap():
    n = int(SR * 0.35); x = rng.standard_normal(n)
    e = np.zeros(n)
    for off in (0, 0.011, 0.022):
        k = int(off * SR); e[k:] += env_exp(n - k, 0.012 if off < 0.02 else 0.12)
    return bp(x * e, 900, 5000) * 0.9

def hat(open_=False):
    n = int(SR * (0.25 if open_ else 0.06)); x = rng.standard_normal(n)
    return hp(x * env_exp(n, 0.08 if open_ else 0.015), 7000) * 0.35

def cowbell(freq, length=0.22):
    n = int(SR * length); t = np.arange(n) / SR
    x = signal.square(2 * np.pi * freq * t) * 0.5 + signal.square(2 * np.pi * freq * 1.48 * t) * 0.5
    return bp(x * env_exp(n, 0.07), 600, 4000) * 0.32

def pad(freqs, length, cutoff=900):
    n = int(SR * length); t = np.arange(n) / SR
    x = sum(signal.sawtooth(2 * np.pi * f * d * t) for f in freqs for d in (0.996, 1.0, 1.004))
    x = lp(x / (len(freqs) * 3), cutoff)
    fade = np.minimum(1, np.minimum(t / 1.2, (length - t) / 1.0))
    return x * fade * 0.5

def bell(freq, length=3.5):
    n = int(SR * length); t = np.arange(n) / SR
    parts = [(1, 1, 2.5), (2.0, 0.6, 1.6), (2.76, 0.45, 1.2), (5.4, 0.25, 0.6), (0.5, 0.5, 3.0)]
    x = sum(a * np.sin(2 * np.pi * freq * r * t) * np.exp(-t / d) for r, a, d in parts)
    return x * np.minimum(1, t / 0.002) * 0.4

def crickets(length):
    n = int(SR * length); t = np.arange(n) / SR
    out = np.zeros(n)
    for f, rate, ph in ((4400, 2.1, 0), (4700, 1.7, 0.4), (4100, 2.6, 0.9)):
        chirp = (np.sin(2 * np.pi * 30 * t) > 0.2) * (np.sin(2 * np.pi * rate * t + ph) > 0.55)
        out += np.sin(2 * np.pi * f * t) * lp(chirp.astype(float), 200)
    return out * 0.035

def riser(length):
    n = int(SR * length); t = np.arange(n) / SR
    x = rng.standard_normal(n); y = np.zeros(n); blk = 2048
    for i in range(0, n, blk):
        fc = 300 + 7000 * (i / n) ** 2
        y[i:i + blk] = bp(x[i:i + blk + 0], max(100, fc * 0.6), min(20000, fc * 1.4), 1)
    tone = np.sin(2 * np.pi * np.cumsum(200 + 600 * (t / length) ** 2) / SR) * 0.2
    return (y * 0.6 + tone) * (t / length) ** 2

def whoosh(length=0.45, up=True):
    n = int(SR * length); t = np.arange(n) / SR
    e = np.sin(np.pi * t / length) ** 2
    return bp(rng.standard_normal(n) * e, 400, 3500) * 0.35

def boom():
    n = int(SR * 2.5); t = np.arange(n) / SR
    f = 32 + 90 * np.exp(-t / 0.06)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.9)
    return np.tanh(x * 2.5) * 0.7

def tick():
    n = int(SR * 0.03)
    return bp(rng.standard_normal(n) * env_exp(n, 0.004), 2500, 6000) * 0.5

def rumble(length):
    n = int(SR * length); t = np.arange(n) / SR
    x = lp(rng.standard_normal(n), 120) * 2.5
    rattle = bp(rng.standard_normal(n), 1500, 4000) * (np.sin(2 * np.pi * 18 * t) > 0.6) * 0.25
    fade = np.minimum(1, np.minimum(t / 0.1, (length - t) / 0.15))
    return (x + rattle) * fade * 0.5

def huss_voice(take):
    v = load_tts(f"huss{take}")
    n = len(v) + int(0.35 * SR); out = np.zeros(n); out[:len(v)] = v
    # synthetic exhale layer: breathy "hh" burst then "ss" hiss
    m = int(0.38 * SR); t = np.arange(m) / SR
    breath = bp(rng.standard_normal(m), 700, 2600) * np.exp(-t / 0.05) * 0.25
    hiss = hp(rng.standard_normal(m), 4500) * np.exp(-((t - 0.17) / 0.09) ** 2) * 0.22
    out[:m] += breath + hiss
    # short slap delay
    d = int(0.11 * SR); out[d:] += out[:-d] * 0.22
    return out * 1.35

# ---------------------------------------------------------------- arrange
music = buf(); voice = buf(); sfx = buf()
root = 46.25  # F#1
mel = [369.99, 0, 440.0, 369.99, 0, 329.63, 369.99, 277.18]  # F# minor phonk bell line (8ths)

def beat_section(t0, bars, full=True, filt=None):
    sec = np.zeros(int(SR * (bars * 4 * BEAT + 1.5)))
    def put(x, t, g=1.0):
        i = int(t * SR); j = min(len(sec), i + len(x)); sec[i:j] += x[: j - i] * g
    for b in range(bars):
        bt = b * 4 * BEAT
        for k in (0, 1, 2):  # kicks under each huss (beats 1,2,3)
            put(kick(), bt + k * BEAT, 1.0 if full else 0.0)
        put(kick(0.3), bt + 3.5 * BEAT, 0.7 if full else 0.0)
        put(clap(), bt + 3 * BEAT, 0.9)
        for s in range(16):
            put(hat(s % 8 == 6), bt + s * BEAT / 4, 0.8 if s % 2 == 0 else 0.45)
        notes = [(0, root, 1.4), (2.5, root * 1.335, 0.7), (3.0, root * 1.19, 0.9)]
        for st, f, ln in notes:
            put(sub808(f, ln, glide_from=f * 1.5 if st == 0 else None), bt + st * BEAT, 1.0)
        for s, f in enumerate(mel):
            if f: put(cowbell(f), bt + s * BEAT / 2, 0.9 if full else 0.6)
    if filt: sec = lp(sec, filt, 4) * 1.4
    return sec

# A: night intro 0-8 -------------------------------------------------------
amb = crickets(DUR)
pad_a = pad([92.5, 110.0, 138.6], 8.6, 700)
add(music, pad_a, 0.0, 0.9)
for i in range(16):  # clock ticks on every beat, getting louder
    add(sfx, tick(), i * BEAT, 0.25 + 0.5 * i / 16)
add(sfx, bell(207.65), DONG, 0.9)  # DONG on "three"
add(sfx, bell(207.65 * 0.75, 2.5), DONG + 0.03, 0.4)
add(music, riser(1.9), 6.1, 0.55)
add(music, beat_section(0, 2), 8.0, 1.0)  # drop A 8-12
add(music, lp(beat_section(0, 2, full=False), 650, 4) * 1.6, 12.0, 0.8)  # mid 12-16 (filtered)
add(music, riser(1.4), 14.6, 0.45)
drop_b = beat_section(0, 2)
drop_b += np.concatenate([pad([185.0, 220.0, 277.18], 4.0, 2500), np.zeros(len(drop_b) - int(4.0 * SR))]) * 0.6
# tape stop at 20.0: slow the last 0.5 s down
cut = int(4.0 * SR); tail_len = int(0.5 * SR)
tail = drop_b[cut - tail_len:cut]
idx = np.cumsum(np.linspace(1.0, 0.0, tail_len * 2)) * 0.5
idx = np.clip(idx, 0, tail_len - 1).astype(int)
stop = tail[idx] * np.linspace(1, 0, tail_len * 2)
drop_b = np.concatenate([drop_b[:cut - tail_len], stop])
add(music, drop_b, 16.0, 1.0)
add(sfx, rumble(1.5), 18.0, 0.9)  # garage door rolling up
# end: pillow + boom
add(sfx, whoosh(0.55), 22.65, 1.1)
add(sfx, boom(), HUSS_END, 0.9)
add(music, pad([92.5, 110.0, 138.6], 1.6, 1200), 23.4, 0.6)

# ambience (crickets) everywhere except under the drops
amb_env = np.ones(N)
for a, b in ((8.0, 12.0), (16.0, 20.0)):
    amb_env[at(a):at(b)] = 0.15
amb_env = lp(amb_env, 4)
music += amb * amb_env

# whooshes on the main cuts
for t in (1.85, 3.9, 5.5, 7.95, 13.95, 15.05, 23.2):
    add(sfx, whoosh(0.35), t - 0.18, 0.5)

# voice -----------------------------------------------------------------
for ln, t0 in zip(LINES, VOICE_AT):
    add(voice, load_tts(f"line{ln['i']}"), t0, 1.0)
takes = [0, 1, 0, 0, 1, 2, 1]
for k, t in enumerate(HUSS_A + HUSS_B):
    add(voice, huss_voice(takes[k % len(takes)]), t, 0.95)
add(voice, huss_voice(1), HUSS_END, 1.0)

# duck music under the narration
duck = np.ones(N)
for ln, t0 in zip(LINES, VOICE_AT):
    duck[at(t0 - 0.05):at(t0 + ln["dur"] + 0.1)] = db(-6)
duck = lp(duck, 6)
mix = music * duck * db(-9) + sfx * db(-6) + voice
mix = np.tanh(mix * 1.1) / 1.1
mix = mix / np.max(np.abs(mix)) * 0.89
sf.write(f"{OUT}/mix.wav", np.stack([mix, mix], 1), SR, subtype="PCM_24")

events = {"voice": [{"t": t0, "d": ln["dur"], "text": ln["text"]} for ln, t0 in zip(LINES, VOICE_AT)],
          "hussA": HUSS_A, "hussB": HUSS_B, "hussEnd": HUSS_END, "dong": DONG, "bpm": BPM}
json.dump({"duration": DUR, "words": words, "events": events}, open(f"{OUT}/timeline.json", "w"), indent=1)
print("words", len(words), "peak ok")
