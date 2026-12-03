#!/usr/bin/env python3
"""Coaster Sandbox - Early Access Beta trailer score. Original; every sound is synthesized here.
128 BPM, A minor. Drums, bass, supersaws, plucks, lead, braams, risers, the lift-hill chain clack,
wind, thunder, sleigh bells, crickets and a tape-stop gag for Disaster Mode.
Usage: python3 music.py out.wav            (writes out.wav and cues.json next to it)
The beat map below is shared with the video edit (edit.js reads cues.json)."""
import sys, os, json
import numpy as np
from numba import njit
from scipy.signal import butter, sosfilt
import pedalboard as pb
from pedalboard.io import AudioFile

SR = 48000
BPM = 128.0
SPB = 60.0 / BPM
END_BEAT = 158
TAIL = 3.4
N = int((END_BEAT * SPB + TAIL) * SR)
rng = np.random.default_rng(20261201)

# ---------------------------------------------------------------- beat map (shared with the edit)
SECTIONS = dict(intro=(0, 12), crest=(12, 14), dropA=(14, 46), dropB=(46, 78), chaos=(78, 110),
                climax=(110, 126), logo=(126, 142), end=(142, 158))
TAPE_STOP = 97.0          # Disaster Mode freeze frame
HOLIDAY = 100.0           # music comes back with sleigh bells

def bi(b): return int(round(b * SPB * SR))
def mtof(m): return 440.0 * 2.0 ** ((m - 69) / 12.0)
def tarr(n): return np.arange(n) / SR
_sos = {}
def _s(kind, f, o):
    k = (kind, f if np.isscalar(f) else tuple(f), o)
    if k not in _sos: _sos[k] = butter(o, f, kind, fs=SR, output='sos')
    return _sos[k]
def lp(x, f, o=2): return sosfilt(_s('lowpass', f, o), x, axis=-1)
def hp(x, f, o=2): return sosfilt(_s('highpass', f, o), x, axis=-1)
def bp(x, lo, hi, o=2): return sosfilt(_s('bandpass', [lo, hi], o), x, axis=-1)
def norm(x, peak=1.0):
    m = np.max(np.abs(x)); return x * (peak / m) if m > 0 else x
def fade(x, a=0.002, r=0.01):
    n = x.shape[-1]; na = min(n, int(a * SR)); nr = min(n, int(r * SR))
    if na > 1: x[..., :na] *= np.linspace(0, 1, na)
    if nr > 1: x[..., n - nr:] *= np.linspace(1, 0, nr)
    return x

@njit(cache=True)
def _svf(x, fc, q, mode):
    n = x.shape[0]; y = np.empty(n); ic1 = 0.0; ic2 = 0.0; k = 1.0 / q
    for i in range(n):
        f = fc[i]
        if f < 15.0: f = 15.0
        if f > 21000.0: f = 21000.0
        g = np.tan(np.pi * f / 48000.0)
        a1 = 1.0 / (1.0 + g * (g + k)); a2 = g * a1; a3 = g * a2
        v3 = x[i] - ic2; v1 = a1 * ic1 + a2 * v3; v2 = ic2 + a2 * ic1 + a3 * v3
        ic1 = 2.0 * v1 - ic1; ic2 = 2.0 * v2 - ic2
        if mode == 0: y[i] = v2
        elif mode == 1: y[i] = v1
        else: y[i] = x[i] - k * v1 - v2
    return y
def svf(x, fc, q=0.707, mode=0):
    x = np.ascontiguousarray(x, dtype=np.float64)
    fc = np.ascontiguousarray(np.broadcast_to(np.asarray(fc, dtype=np.float64), x.shape))
    return _svf(x, fc, float(q), mode)

# ---------------------------------------------------------------- oscillators
def saw(freq, n, ph0=0.0):
    dt = np.ascontiguousarray(np.broadcast_to(np.asarray(freq, dtype=np.float64), (n,))) / SR
    ph = (ph0 + np.cumsum(dt)) % 1.0
    y = 2.0 * ph - 1.0
    m = ph < dt; x = ph[m] / dt[m]; y[m] -= x + x - x * x - 1.0
    m = ph > 1.0 - dt; x = (ph[m] - 1.0) / dt[m]; y[m] -= x * x + x + x + 1.0
    return y
def square(freq, n, ph0=0.0): return 0.5 * (saw(freq, n, ph0) - saw(freq, n, ph0 + 0.5))
def sine_sweep(f, n):
    f = np.broadcast_to(np.asarray(f, dtype=np.float64), (n,))
    return np.sin(2 * np.pi * np.cumsum(f) / SR)

# ---------------------------------------------------------------- buses (two parts, for the tape stop)
PART = [1]
class Bus:
    def __init__(self, name): self.name = name; self.x = {1: np.zeros((2, N)), 2: np.zeros((2, N))}
    def add(self, sig, b=None, i=None, g=1.0, pan=0.0):
        i0 = bi(b) if i is None else int(i)
        s = np.asarray(sig, dtype=np.float64)
        if s.ndim == 1: s = np.stack([s * min(1.0, 1.0 - pan), s * min(1.0, 1.0 + pan)])
        if i0 < 0: s = s[:, -i0:]; i0 = 0
        n = min(s.shape[1], N - i0)
        if n > 0: self.x[PART[0]][:, i0:i0 + n] += g * s[:, :n]
NAMES = ['kick', 'drums', 'bass', 'chords', 'pad', 'lead', 'arp', 'bells', 'fx', 'sfx', 'post']
B = {k: Bus(k) for k in NAMES}
KICKS = []

# ---------------------------------------------------------------- drum sounds
def mk_kick(f0=160, f1=47, pd=0.042, decay=0.34, drive=1.7, ln=0.5):
    n = int(ln * SR); t = tarr(n)
    body = sine_sweep(f1 + (f0 - f1) * np.exp(-t / pd), n) * np.exp(-t / decay)
    cl = bp(rng.standard_normal(n) * np.exp(-t / 0.0022), 1800, 9000) * 0.9
    y = np.tanh(drive * (body + cl)) / np.tanh(drive)
    return fade(y, 0.0004, 0.02)
KICK = mk_kick()
HEART = fade(lp(mk_kick(f0=90, f1=38, pd=0.05, decay=0.22, drive=1.2), 180, 4) * 1.6, 0.001, 0.05)
def mk_clap():
    n = int(0.55 * SR); t = tarr(n); env = np.zeros(n)
    for k, off in enumerate([0.0, 0.010, 0.021, 0.030]):
        tt = t - off; m = tt >= 0; env[m] += np.exp(-tt[m] / (0.008 if k < 3 else 0.17)) * (0.85 if k < 3 else 1.0)
    return fade(norm(bp(rng.standard_normal(n) * env, 850, 6000)), 0.0003, 0.03)
CLAP = mk_clap()
def mk_snare(decay=0.15, tone=185):
    n = int(0.65 * SR); t = tarr(n)
    body = np.sin(2 * np.pi * tone * t) * np.exp(-t / 0.055) + 0.4 * np.sin(2 * np.pi * tone * 1.62 * t) * np.exp(-t / 0.03)
    nz = hp(rng.standard_normal(n), 1700) * np.exp(-t / decay)
    return fade(norm(0.55 * body + nz), 0.0005, 0.03)
SNARE = mk_snare(); SNARE_BIG = mk_snare(decay=0.32, tone=160)
def mk_hat(decay=0.035):
    n = int((decay * 7 + 0.02) * SR); t = tarr(n)
    y = sum(np.sign(np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28))) for f in np.array([205.3, 304.4, 369.6, 522.7, 540.0, 800.0]) * 2.3)
    y = hp(y + 1.2 * rng.standard_normal(n), 7200, 4) * np.exp(-t / decay)
    return fade(norm(y), 0.0004, 0.005)
HAT = mk_hat(); OHAT = mk_hat(0.16); SHAKER = fade(norm(bp(rng.standard_normal(int(0.08 * SR)), 5000, 12000) * np.exp(-tarr(int(0.08 * SR)) / 0.018)), 0.003, 0.01)
def mk_crash(decay=1.9):
    n = int(decay * 3.2 * SR); t = tarr(n); nz = rng.standard_normal(n)
    ring = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) for f in (3150, 4970, 6230, 8110, 9420)) / 5
    y = 0.75 * hp(nz, 4200) + 0.6 * hp(nz * ring, 3000)
    return fade(norm(y * np.exp(-t / decay)), 0.0015, 0.2)
CRASH = mk_crash()
REVCYM = fade(CRASH[::-1].copy(), 0.4, 0.004)
def mk_tom(f0=170, f1=85):
    n = int(0.6 * SR); t = tarr(n)
    y = sine_sweep(f1 + (f0 - f1) * np.exp(-t / 0.06), n) * np.exp(-t / 0.22) + 0.25 * bp(rng.standard_normal(n), 300, 3000) * np.exp(-t / 0.03)
    return fade(np.tanh(1.4 * y), 0.0005, 0.03)
TOMS = [mk_tom(f, f / 2) for f in (210, 170, 135, 105)]

# ---------------------------------------------------------------- cinematic fx
def mk_boom(ln=3.6, f0=95, f1=30, pd=0.22, decay=1.25, drive=1.9):
    n = int(ln * SR); t = tarr(n)
    y = sine_sweep(f1 + (f0 - f1) * np.exp(-t / pd), n) * np.exp(-t / decay)
    y += lp(rng.standard_normal(n), 650) * np.exp(-t / 0.11) * 0.9
    y += bp(rng.standard_normal(n), 180, 5000) * np.exp(-t / 0.018) * 0.7
    return fade(norm(np.tanh(drive * y)), 0.001, 0.4)
BOOM = mk_boom(); BOOM_S = mk_boom(ln=2.2, f0=120, f1=40, decay=0.6)
SUCK = fade(mk_boom(ln=1.4, decay=0.5)[::-1].copy(), 0.3, 0.004)
def mk_subdrop(ln=2.6):
    n = int(ln * SR); t = tarr(n)
    return fade(sine_sweep(24 + 50 * np.exp(-t / 0.55), n) * np.exp(-t / 1.3), 0.004, 0.3)
SUBDROP = mk_subdrop()
CH = {  # name: (bass root, triad) - voice-led around A3..F4
    'Am': (33, [57, 60, 64]), 'F': (29, [57, 60, 65]), 'C': (36, [55, 60, 64]), 'G': (31, [55, 59, 62]),
    'E': (28, [56, 59, 64]), 'Dm': (38, [57, 62, 65])}
def mk_braam(notes, ln=2.8, drive=2.4):
    n = int(ln * SR); t = tarr(n); out = []
    for side in (0, 1):
        y = np.zeros(n)
        for m in notes:
            for d in (-0.13, -0.045, 0.05, 0.12): y += saw(mtof(m + d + (0.02 if side else -0.02)), n, rng.random())
        peak = np.minimum(1, t / 0.14)
        fc = 140 + (2600 - 140) * peak * np.exp(-np.maximum(t - 0.14, 0) / 0.55) + 380 * (1 - np.exp(-t / 0.3))
        y = svf(y, fc, 1.3, 0)
        amp = np.minimum(1, t / 0.03) * np.exp(-t / 1.5)
        out.append(np.tanh(drive * y * amp / (len(notes) * 2.2)))
    return fade(norm(np.stack(out)), 0.002, 0.5)
def braam_for(name):
    r = CH[name][0]
    return mk_braam((r, r + 12, r + 19)) if name != 'Am9' else mk_braam((33, 45, 52, 57, 59), ln=4.2)
CH['Am9'] = CH['Am']
BRAAM = {k: braam_for(k) for k in ['Am', 'F', 'Dm', 'E', 'C', 'G', 'Am9']}
def mk_riser(ln, f0=260, f1=9500, q=2.2, tonal=True):
    n = int(ln * SR); t = tarr(n); u = t / ln
    fc = f0 * (f1 / f0) ** (u ** 1.5)
    y = svf(rng.standard_normal(n), fc, q, 1) * (u ** 2.0)
    if tonal:
        g = mtof(57) * 2 ** (2.0 * u ** 1.3)
        ton = sum(saw(g * 2 ** (d / 12), n, rng.random()) for d in (-0.1, 0.0, 0.1)) / 3
        y = y + 0.45 * svf(ton, fc * 0.6 + 300, 0.9, 0) * (u ** 2.4)
    return fade(norm(y), 0.05, 0.01)
def mk_whoosh(ln=0.75, peak=0.55, pan=True):
    n = int(ln * SR); t = tarr(n); u = t / ln
    fc = np.where(u < peak, 450 * (5200 / 450) ** (u / peak), 5200 * (1300 / 5200) ** ((u - peak) / (1 - peak)))
    y = svf(rng.standard_normal(n), fc, 1.8, 1)
    amp = np.where(u < peak, (u / peak) ** 2.2, np.exp(-(u - peak) / (1 - peak) * 3.5))
    y = norm(y * amp)
    p = np.linspace(-0.85, 0.85, n) if pan else np.zeros(n)
    return fade(np.stack([y * np.minimum(1, 1 - p), y * np.minimum(1, 1 + p)]), 0.003, 0.02)
WHOOSH = mk_whoosh()

# ---------------------------------------------------------------- coaster + world sfx
def mk_clack(var=0):
    n = int(0.11 * SR); t = tarr(n); s = 1 + 0.035 * var
    click = bp(rng.standard_normal(n) * np.exp(-t / 0.004), 1700 * s, 3300 * s)
    ring = sum(a * np.sin(2 * np.pi * f * s * t) * np.exp(-t / d) for f, a, d in ((1240, 0.5, 0.022), (2870, 0.35, 0.016), (4130, 0.22, 0.011)))
    thunk = np.sin(2 * np.pi * 92 * t) * np.exp(-t / 0.028) * 0.9
    return fade(norm(1.3 * click + 0.6 * ring + thunk), 0.0004, 0.01)
CLACK = [mk_clack(0), mk_clack(1)]
def mk_wind(ln, shape):
    n = int(ln * SR); t = tarr(n)
    w = lp(rng.standard_normal(n), 1100) + 0.25 * svf(rng.standard_normal(n), 900 + 500 * np.sin(2 * np.pi * 0.37 * t), 6.0, 1)
    l = norm(w); r = norm(np.roll(w, 731) * 0.9 + lp(rng.standard_normal(n), 900) * 0.4)
    env = shape(t / ln)
    return fade(np.stack([l * env, r * env]), 0.02, 0.05)
def mk_creak(ln=0.7):
    n = int(ln * SR); t = tarr(n)
    f = 62 + 18 * np.sin(2 * np.pi * 1.3 * t) + 6 * rng.standard_normal(n).cumsum() / np.sqrt(n)
    y = bp(saw(f, n), 380, 1700) * (0.6 + 0.4 * (rng.random(n) > 0.5)) * np.sin(np.pi * t / ln) ** 1.5
    return fade(norm(y), 0.01, 0.05)
def mk_thunder(ln=4.5):
    n = int(ln * SR); t = tarr(n)
    crack = hp(rng.standard_normal(n), 1800) * np.exp(-t / 0.05) * (1 + (rng.random(n) > 0.92) * 2)
    rum = lp(rng.standard_normal(n).cumsum() / 50, 260)
    rum = rum - lp(rum, 25)
    rum *= np.exp(-t / 1.6) * (0.65 + 0.35 * np.sin(2 * np.pi * 1.7 * t + 1) ** 2)
    y = 0.6 * crack + norm(rum) * 1.0
    return fade(norm(np.tanh(1.3 * y)), 0.001, 0.4)
def mk_metal():  # Disaster Mode: wheels leave the track
    n = int(1.6 * SR); t = tarr(n)
    grit = bp(rng.standard_normal(n), 250, 6500) * np.exp(-t / 0.25) * (0.5 + (rng.random(n) > 0.6))
    parts = sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t / d) for f, a, d in ((347, 1, .5), (811, .8, .35), (1460, .6, .25), (2390, .5, .18), (3710, .4, .12), (5120, .3, .09)))
    y = np.tanh(2.2 * (0.8 * grit + 0.7 * parts)) + 0.8 * BOOM_S[:n] if n <= BOOM_S.size else 0
    return fade(norm(y), 0.0005, 0.3)
def mk_tink(f):
    n = int(0.35 * SR); t = tarr(n)
    return fade(sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / d) for r, a, d in ((1, 1, .09), (2.32, .6, .05), (4.1, .4, .03))), 0.0003, 0.02)
def mk_crickets(ln=1.6):
    n = int(ln * SR); y = np.zeros(n); t = tarr(n)
    for c0 in (0.05, 0.62, 1.15):
        for p in range(3):
            s = c0 + p * 0.048; m = (t >= s) & (t < s + 0.028)
            y[m] += np.sin(2 * np.pi * 4650 * t[m]) * np.sin(np.pi * (t[m] - s) / 0.028)
    return y
def mk_tick(f):
    n = int(0.12 * SR); t = tarr(n)
    return fade(np.sin(2 * np.pi * f * t) * np.exp(-t / 0.018) + 0.3 * bp(rng.standard_normal(n), 2000, 7000) * np.exp(-t / 0.003), 0.0003, 0.01)
def mk_whoom(ln=1.8):
    n = int(ln * SR); t = tarr(n)
    y = sine_sweep(80 + 420 * np.exp(-t / 0.35), n) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t)) * np.exp(-t / 0.7)
    return fade(norm(y), 0.004, 0.2)
def mk_sleigh():
    n = int(0.22 * SR); t = tarr(n); y = np.zeros(n)
    for k in range(7):
        o = int(rng.uniform(0, 0.014) * SR); f = rng.uniform(5200, 8800); tt = t[: n - o]
        y[o:] += np.sin(2 * np.pi * f * tt) * np.exp(-tt / rng.uniform(0.03, 0.07)) * rng.uniform(0.5, 1)
    y += hp(rng.standard_normal(n), 6000) * np.exp(-t / 0.02) * 0.6
    return fade(norm(y), 0.0003, 0.02)
SLEIGH = [mk_sleigh() for _ in range(4)]

# ---------------------------------------------------------------- tonal voices
_cache = {}
def pluck(m, ln=0.42, bright=1.0):
    key = ('pl', m, ln, bright)
    if key in _cache: return _cache[key]
    n = int(ln * SR); t = tarr(n); f = mtof(m); y = np.zeros(n)
    for k in range(1, int(min(42, 17000 / f)) + 1):
        y += (1.0 / k) * np.sin(2 * np.pi * f * k * t + 0.37 * k) * np.exp(-t * (5 + 10 * k / bright))
    _cache[key] = fade(y * 0.6, 0.0015, 0.02); return _cache[key]
def glock(m, ln=1.6):
    key = ('gl', m, ln)
    if key in _cache: return _cache[key]
    n = int(ln * SR); t = tarr(n); f = mtof(m)
    y = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / d) for r, a, d in ((1, 1, .9), (2.76, .35, .35), (5.4, .18, .14), (8.93, .08, .07)))
    _cache[key] = fade(y, 0.001, 0.05); return _cache[key]
def supersaw(m, dur, voices=7, spread=0.2, a=0.006, r=0.09, cut=5200, width=0.8):
    key = ('ss', m, round(dur, 4), voices, spread, a, r, cut, width)
    if key in _cache: return _cache[key]
    n = int((dur + r) * SR); t = tarr(n); L = np.zeros(n); R = np.zeros(n)
    for v in range(voices):
        x = 2 * v / (voices - 1) - 1
        y = saw(mtof(m + spread * x), n, rng.random()); p = x * width
        L += y * min(1, 1 - p); R += y * min(1, 1 + p)
    env = np.minimum(1, t / a) * np.where(t > dur, np.exp(-(t - dur) / (r / 4.5)), 1.0)
    out = lp(np.stack([L, R]) * env / voices, cut, 2)
    _cache[key] = fade(out, 0.0, 0.004); return _cache[key]
def lead(m, dur):
    key = ('ld', m, round(dur, 4))
    if key in _cache: return _cache[key]
    r = 0.12; n = int((dur + r) * SR); t = tarr(n)
    vib = 1 + 0.0045 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.16) / 0.2, 0, 1)
    f = mtof(m) * vib
    y = saw(f * 2 ** (-0.08 / 12), n, rng.random()) + saw(f * 2 ** (0.08 / 12), n, rng.random()) + 0.6 * square(f * 0.5, n, rng.random())
    y = svf(y, 1300 + 4200 * np.exp(-t / 0.22), 1.15, 0)
    env = np.minimum(1, t / 0.008) * (0.72 + 0.28 * np.exp(-t / 0.18)) * np.where(t > dur, np.exp(-(t - dur) / (r / 4.5)), 1.0)
    _cache[key] = fade(y * env * 0.5, 0.0, 0.004); return _cache[key]
def bassnote(m, dur):
    key = ('bs', m, round(dur, 4))
    if key in _cache: return _cache[key]
    n = int((dur + 0.02) * SR); t = tarr(n); f = mtof(m)
    y = 0.85 * np.sin(2 * np.pi * f * t) + 0.55 * svf(saw(f, n), 240 + 1500 * np.exp(-t / 0.07), 1.35, 0)
    env = np.minimum(1, t / 0.003) * np.where(t > dur, np.exp(-(t - dur) / 0.005), 1.0)
    _cache[key] = fade(np.tanh(1.5 * y) * env, 0.0, 0.003); return _cache[key]
def subnote(m, dur):
    n = int((dur + 0.4) * SR); t = tarr(n)
    env = np.minimum(1, t / 0.08) * np.where(t > dur, np.exp(-(t - dur) / 0.1), 1.0)
    return fade(np.sin(2 * np.pi * mtof(m) * t) * env, 0.0, 0.01)
def stab(m, dur):  # staccato ostinato
    n = int((dur + 0.05) * SR); t = tarr(n)
    y = svf(saw(mtof(m), n, rng.random()) + saw(mtof(m + 12.06), n, rng.random()) * 0.5, 600 + 2200 * np.exp(-t / 0.05), 1.2, 0)
    return fade(y * np.exp(-t / 0.09), 0.001, 0.01)

HOOK = {'Am': [76, 76, None, 74, 76, None, 79, None], 'F': [77, 76, None, 72, None, None, 69, None],
        'C': [76, 76, None, 74, 76, None, 79, 81], 'G': [79, None, 76, None, 74, None, 71, None],
        'E': [76, None, 80, None, 83, None, 80, None], 'Dm': [77, None, 74, None, 69, None, 74, None]}
JINGLE = {'C': [76, 79, 84, None, 83, 79, None, 76], 'G': [74, 79, 83, None, 81, 79, None, 74],
          'E': [76, 80, 83, None, 88, None, 83, None], 'Am': [76, 72, 69, None, 72, 76, None, 81]}
ARP = [0, 1, 2, 3, 2, 1, 2, 3]

# ---------------------------------------------------------------- arrangement helpers
def kick_at(b, g=1.0):
    B['kick'].add(KICK, b=b, g=g); KICKS.append((b, g, PART[0]))
def chord(name, b, beats, g=1.0, pad=False):
    root, tri = CH[name]
    notes = tri + [tri[0] + 12] if not pad else [n - 12 for n in tri] + tri
    for m in notes:
        if pad: B['pad'].add(supersaw(m, beats * SPB, voices=5, spread=0.14, a=0.45, r=0.6, cut=1900, width=1.0), b=b, g=g * 0.8)
        else: B['chords'].add(supersaw(m, beats * SPB - 0.02), b=b, g=g)
def bassline(name, b0, b1, g=1.0, style='roll'):
    root = CH[name][0]
    if style == 'roll':
        for k, b in enumerate(np.arange(b0, b1 - 1e-9, 0.5)):
            B['bass'].add(bassnote(root + (12 if k % 2 else 0), 0.5 * SPB * 0.86), b=b, g=g)
    else:
        B['bass'].add(subnote(root + 12, (b1 - b0) * SPB), b=b0, g=g)
def arp(name, b0, b1, g=1.0, step=0.25, oct=12, ln=0.42, bus='arp'):
    tones = [x + oct for x in CH[name][1]] + [CH[name][1][0] + oct + 12]
    for k, b in enumerate(np.arange(b0, b1 - 1e-9, step)):
        B[bus].add(pluck(tones[ARP[k % 8]], ln), b=b, g=g * (1.0 if k % 4 == 0 else 0.78), pan=(0.25 if k % 2 else -0.25))
def melody(table, name, b, g=1.0, oct=0, voice='lead'):
    seq = table[name]
    for k, m in enumerate(seq):
        if m is None: continue
        j = k + 1
        while j < 8 and seq[j] is None: j += 1
        dur = (j - k) * 0.5 * SPB * (0.9 if j - k > 1 else 0.82)
        if voice == 'lead': B['lead'].add(lead(m + oct, dur), b=b + 0.5 * k, g=g)
        else: B['bells'].add(glock(m + oct), b=b + 0.5 * k, g=g * (1.0 if k % 2 == 0 else 0.8))
def drums(b0, b1, g=1.0, clap=True, hats=True, shaker=True, ohat=False, kick=True):
    for b in np.arange(b0, b1 - 1e-9, 1.0):
        if kick: kick_at(b, g)
        if clap and int(round(b - b0)) % 2 == 1: B['drums'].add(CLAP, b=b, g=0.75 * g)
        if hats: B['drums'].add(OHAT if ohat else HAT, b=b + 0.5, g=(0.32 if ohat else 0.42) * g, pan=0.18)
        if shaker:
            for s in (0.25, 0.75): B['drums'].add(SHAKER, b=b + s, g=0.22 * g, pan=-0.3)
def groove(b0, prog, hook=False, hook_oct=0, g=1.0, arp_g=1.0, chords_g=1.0, ohat_from=None, clap=True, hats=True):
    for k, name in enumerate(prog):
        bs = b0 + 4 * k
        chord(name, bs, 4, g=0.5 * chords_g)
        bassline(name, bs, bs + 4, g=0.9 * g)
        arp(name, bs, bs + 4, g=0.55 * arp_g)
        if hook: melody(HOOK, name, bs, g=0.9 * g, oct=hook_oct)
    b1 = b0 + 4 * len(prog)
    drums(b0, b1, g=g, clap=clap, hats=hats, ohat=False)
    if ohat_from is not None: drums(ohat_from, b1, g=g * 0.8, clap=False, kick=False, shaker=False, ohat=True)
def fill(b0, b1, g=1.0, toms=False):
    for k, b in enumerate(np.arange(b0, b1 - 1e-9, 0.25)):
        u = (b - b0) / (b1 - b0)
        if toms: B['drums'].add(TOMS[min(3, int(u * 4))], b=b, g=0.8 * g, pan=-0.4 + 0.8 * u)
        else: B['drums'].add(SNARE, b=b, g=(0.35 + 0.5 * u) * g)
def roll(b0, b1, g=1.0):
    b = b0
    while b < b1 - 1e-9:
        u = (b - b0) / (b1 - b0); step = 0.5 if u < 0.4 else 0.25 if u < 0.75 else 0.125
        B['drums'].add(SNARE, b=b, g=(0.18 + 0.75 * u ** 1.4) * g); b += step
def impact(b, name='Am', big=True, mega=False):
    B['fx'].add(BOOM if big else BOOM_S, b=b, g=1.0 if big else 0.7)
    B['drums'].add(CRASH, b=b, g=0.6 if big else 0.42)
    if big: B['fx'].add(BRAAM['Am9' if mega else name], b=b, g=0.75 if not mega else 0.9)
    if mega: B['fx'].add(SUBDROP, b=b, g=0.9)
def riser(b0, b1, g=1.0, tonal=True): B['fx'].add(mk_riser((b1 - b0) * SPB, tonal=tonal), b=b0, g=g)
def revcym(b_end, g=0.55): B['drums'].add(REVCYM, i=bi(b_end) - REVCYM.size, g=g)
def whoosh(b_hit, g=0.5): B['fx'].add(WHOOSH, i=bi(b_hit) - int(0.55 * WHOOSH.shape[1]), g=g)

# ================================================================= ARRANGEMENT
PART[0] = 1
# ---- INTRO (0-12): the lift hill
dn = int(12.15 * SPB * SR); t = tarr(dn)
drone = sum(saw(mtof(m) * (1 + 0.002 * np.sin(2 * np.pi * 0.2 * t + m)), dn, rng.random()) for m in (33, 40, 45))
drone = lp(drone, 420, 4) * np.minimum(1, t / (3 * SPB)) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.5 * t))
B['pad'].add(fade(drone / 3, 0.0, 0.03), b=0, g=0.55)
for b in (0, 4, 8):
    B['fx'].add(HEART, b=b, g=0.6); B['fx'].add(HEART, b=b + 0.75, g=0.35)
for k, b in enumerate(np.arange(0, 12, 0.5)):
    B['sfx'].add(CLACK[k % 2], b=b, g=0.5 + 0.3 * b / 12, pan=0.1)
tmp = {1: np.zeros((2, N)), 2: np.zeros((2, N))}
save = B['arp'].x; B['arp'].x = tmp
for bs, name, ln in ((4, 'Am', 4), (8, 'F', 2), (10, 'E', 2)): arp(name, bs, bs + ln, g=0.6)
B['arp'].x = save
i0, i1 = bi(4), bi(12.05); u = np.linspace(0, 1, i1 - i0)
for c in range(2): B['arp'].x[1][c, i0:i1] += svf(tmp[1][c, i0:i1], 380 * (7000 / 380) ** (u ** 1.3), 1.1, 0) * (0.35 + 0.65 * u)
riser(6, 12, g=0.4)
roll(8, 12, g=0.75)
revcym(12, g=0.5)
# ---- CREST (12-14): the moment at the top
B['sfx'].add(mk_wind(3.2 * SPB + 0.5, lambda u: np.sin(np.pi * np.clip(u, 0, 1)) ** 0.7), b=11.2, g=0.35)
B['sfx'].add(mk_creak(), b=12.3, g=0.45)
B['fx'].add(SUCK, i=bi(14) - SUCK.size, g=0.8)
# ---- DROP A (14-46): the plunge + ride montage
impact(14, 'Am', big=True); B['fx'].add(SUBDROP, b=14, g=0.7)
progA = ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'E']
groove(14, progA, hook=True, ohat_from=30)
B['sfx'].add(mk_wind(8 * SPB, lambda u: np.exp(-u * 2.2)), b=14, g=0.55)
B['drums'].add(CRASH, b=30, g=0.45)
fill(45, 46, g=0.8)
# ---- DROP B (46-78): build / sketch / park
impact(46, 'F', big=False)
progB = ['F', 'G', 'Am', 'C', 'F', 'G', 'E', 'E']
groove(46, progB, hook=True, hook_oct=0, ohat_from=46)
for b in (54, 62, 70): B['drums'].add(CRASH, b=b, g=0.35)
for b in (46, 54, 62): whoosh(b, g=0.45)
fill(77, 78, g=0.9, toms=True)
# ---- CHAOS (78-110): storms, night, gravity, disaster, holiday
for b, name in ((78, 'Am'), (82, 'F'), (86, 'Dm')):
    impact(b, name, big=True)
    for k, bb in enumerate(np.arange(b, b + 4, 0.25)):   # ostinato
        if k % 4 != 3: B['chords'].add(stab(CH[name][0] + 12 + (12 if k % 8 == 4 else 0), 0.2 * SPB), b=bb, g=0.33)
    kick_at(b, 1.0); kick_at(b + 2.5, 0.8)
    B['drums'].add(SNARE_BIG, b=b + 2, g=0.85)
    for bb in np.arange(b, b + 4, 0.5): B['drums'].add(HAT, b=bb + 0.5, g=0.25, pan=0.2)
    chord(name, b, 4, g=0.4, pad=True)
B['sfx'].add(mk_thunder(), b=78.05, g=0.9)
B['fx'].add(mk_whoom(), b=86.0, g=0.55)
# tension (90-94): Disaster Mode switches on
for k, b in enumerate(np.arange(90, 94, 0.5)): B['sfx'].add(mk_tick(1900 if k % 2 == 0 else 1450), b=b, g=0.4 + 0.1 * k / 8)
for b in (90, 92): B['fx'].add(HEART, b=b, g=0.9); B['fx'].add(HEART, b=b + 0.75, g=0.55)
tn = int(4.0 * SPB * SR); t = tarr(tn)
trem = sum(saw(mtof(m), tn, rng.random()) for m in (52, 59, 64)) * (0.55 + 0.45 * np.sin(2 * np.pi * 15 * t) ** 2)
B['pad'].add(fade(lp(trem, 2200) * (t / t[-1]) ** 1.6 / 3, 0.05, 0.01), b=90, g=0.5)
riser(92, 94, g=0.5)
B['drums'].add(REVCYM, i=bi(94) - REVCYM.size, g=0.4)
# CRASH (94): the train leaves the track
impact(94, 'Am', big=True)
B['sfx'].add(mk_metal(), b=94.02, g=0.9)
for b in (94, 95, 96): kick_at(b, 1.0)
fill(95, 97, g=1.0, toms=True)
chord('E', 94, 3, g=0.45)
for k, b in enumerate(np.arange(94, 97, 0.5)): B['bass'].add(bassnote(28 + (12 if k % 2 else 0), 0.5 * SPB * 0.85), b=b, g=0.9)
# ---- PART 2: after the tape stop
PART[0] = 2
for b, f in ((97.35, 2900), (97.8, 4100), (98.4, 3500)): B['post'].add(mk_tink(f), b=b, g=0.35, pan=rng.uniform(-0.5, 0.5))
B['post'].add(mk_crickets(), b=98.6, g=0.12, pan=0.35)
# HOLIDAY (100-110)
B['fx'].add(BOOM_S, b=100, g=0.55); B['drums'].add(CRASH, b=100, g=0.35)
for k, name in enumerate(['C', 'G']):
    bs = 100 + 4 * k
    chord(name, bs, 4, g=0.38); bassline(name, bs, bs + 4, g=0.75)
    melody(JINGLE, name, bs, g=0.85, voice='glock'); melody(JINGLE, name, bs, g=0.35, oct=-12, voice='glock')
drums(100, 108, g=0.8, shaker=False)
for k, b in enumerate(np.arange(100, 110, 0.25)): B['bells'].add(SLEIGH[k % 4], b=b, g=(0.55 if k % 2 == 0 else 0.3), pan=0.35)
chord('E', 108, 2, g=0.45); bassline('E', 108, 110, g=0.8); melody(JINGLE, 'E', 108, g=0.7, voice='glock')
roll(108, 110, g=0.8); riser(106, 110, g=0.5); revcym(110, g=0.45)
# ---- CLIMAX (110-126): RIDE. BUILD. CRASH. REPEAT.
impact(110, 'Am', big=True)
for name, bs in (('Am', 110), ('F', 114), ('C', 118), ('E', 122)):
    chord(name, bs, 4 if bs < 122 else 3.5, g=0.55); arp(name, bs, bs + (4 if bs < 122 else 3.5), g=0.6)
    melody(HOOK, name, bs, g=0.95, oct=12 if bs >= 118 else 0)
    if bs < 122: bassline(name, bs, bs + 4, g=0.95)
    else: bassline(name, bs, bs + 3.5, g=0.95)
    if bs > 110: impact(bs, name, big=False)
drums(110, 125, g=1.0)
drums(110, 125, g=0.9, clap=False, kick=False, shaker=False, ohat=True)
roll(118, 125.5, g=0.95); riser(117, 125.5, g=0.7); revcym(126, g=0.6)
# ---- LOGO (126-142): COASTER SANDBOX, EARLY ACCESS BETA
impact(126, 'Am', big=True, mega=True)
for k in range(8): B['bells'].add(pluck([81, 88, 93, 95, 100, 93, 88, 84][k], 0.9, bright=2.0), b=126 + 0.25 * k, g=0.4, pan=-0.5 + k / 8)
for name, bs in (('Am', 126), ('F', 130), ('C', 134), ('G', 138)):
    chord(name, bs, 4, g=0.75, pad=True); bassline(name, bs, bs + 4, g=0.7, style='sub')
    arp(name, max(bs, 128), bs + 4, g=0.5, step=0.5, ln=0.6)
drums(134, 142, g=0.6, clap=False, shaker=False)
for b in (130, 134): whoosh(b, g=0.4)
roll(140, 142, g=0.5); revcym(142, g=0.45)
# ---- END CARD (142-158): PLAY FREE NOW - coastersandbox.com
impact(142, 'F', big=False)
for name, bs in (('F', 142), ('C', 146), ('G', 150)):
    chord(name, bs, 4, g=0.4); chord(name, bs, 4, g=0.4, pad=True); bassline(name, bs, bs + 4, g=0.8); arp(name, bs, bs + 4, g=0.5)
drums(142, 154, g=0.8)
impact(154, 'Am', big=True)
chord('Am', 154, 4, g=0.9, pad=True); B['bass'].add(subnote(45, 4 * SPB), b=154, g=0.7)
for k, m in enumerate([69, 72, 76, 81, 84, 88]): B['bells'].add(glock(m, 2.5), b=154 + 0.25 * k, g=0.45)

# ================================================================= MIX
def duck_curve(part):
    d = np.ones(N); n = int(0.32 * SR); t = tarr(n)
    shape = np.exp(-t / 0.085) * np.minimum(1, t / 0.004)
    for b, g, p in KICKS:
        if p != part: continue
        i0 = bi(b); m = min(n, N - i0)
        if m > 0: d[i0:i0 + m] = np.minimum(d[i0:i0 + m], 1 - min(1, g) * shape[:m])
    return d
def run(plugin, x): return plugin(np.ascontiguousarray(x, dtype=np.float32), SR).astype(np.float64)
HALL = pb.Reverb(room_size=0.82, damping=0.45, wet_level=1.0, dry_level=0.0, width=1.0)
HUGE = pb.Reverb(room_size=0.95, damping=0.32, wet_level=1.0, dry_level=0.0, width=1.0)
ROOM = pb.Reverb(room_size=0.32, damping=0.6, wet_level=1.0, dry_level=0.0, width=0.8)
DLY = pb.Delay(delay_seconds=0.75 * SPB, feedback=0.33, mix=1.0)
CHOR = pb.Chorus(rate_hz=0.5, depth=0.35, centre_delay_ms=9, feedback=0.0, mix=0.5)
DCOMP = pb.Compressor(threshold_db=-16, ratio=3.0, attack_ms=4, release_ms=80)
GAIN = dict(kick=0.8, drums=0.62, bass=0.62, chords=0.4, pad=0.42, lead=0.3, arp=0.3, bells=0.17, fx=0.2, sfx=0.55, post=0.8)
DUCK = dict(bass=0.85, chords=0.6, pad=0.45, arp=0.35, lead=0.22, bells=0.15)
def mix_part(p):
    d = duck_curve(p); out = np.zeros((2, N)); stems = {}
    for k in NAMES:
        x = B[k].x[p].copy()
        if not np.any(x): continue
        if k in DUCK: x *= (1 - DUCK[k]) + DUCK[k] * d
        if k == 'kick': x = hp(x, 28)
        elif k == 'drums': x = run(DCOMP, x); x = x + 0.14 * run(ROOM, x) + 0.08 * run(HALL, x)
        elif k == 'bass': x = lp(hp(x, 26), 3800)
        elif k == 'chords': x = hp(x, 170); x = x + 0.22 * run(HALL, x)
        elif k == 'pad': x = run(CHOR, x); x = x + 0.38 * run(HALL, x)
        elif k == 'lead': x = hp(x, 200); x = x + 0.22 * run(DLY, x) + 0.2 * run(HALL, x)
        elif k == 'arp': x = hp(x, 240); x = x + 0.3 * run(DLY, x) + 0.26 * run(HALL, x)
        elif k == 'bells': x = x + 0.4 * run(HALL, x)
        elif k == 'fx': x = x + 0.12 * run(HUGE, x)
        elif k in ('sfx', 'post'): x = x + 0.16 * run(HALL, x)
        stems[k] = x * GAIN[k]; out += stems[k]
    return out, stems
def tape_stop(x, b, ln=0.55):
    i0 = bi(b); n = int(ln * SR); u = np.arange(n) / n
    pos = np.cumsum((1 - u) ** 1.7); src = x[:, i0:i0 + n + 10].copy()
    seg = np.stack([np.interp(pos, np.arange(src.shape[1]), src[c]) for c in range(2)]) * (1 - u) ** 0.35
    x[:, i0:i0 + n] = seg; x[:, i0 + n:] = 0
    return x

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'music.wav'
    p1, s1 = mix_part(1); p2, s2 = mix_part(2)
    p1 = tape_stop(p1, TAPE_STOP)
    mixed = p1 + p2
    mixed = hp(mixed, 22)
    mixed = run(pb.Compressor(threshold_db=-11, ratio=2.0, attack_ms=12, release_ms=160), mixed)
    mixed = norm(mixed, 0.85)
    mixed = run(pb.Limiter(threshold_db=-2.5, release_ms=90), mixed)
    mixed = fade(mixed, 0.0, 1.2)
    with AudioFile(out, 'w', SR, 2, bit_depth=24) as f: f.write(mixed.astype(np.float32))
    cues = dict(bpm=BPM, spb=SPB, sections=SECTIONS, tape_stop=TAPE_STOP, holiday=HOLIDAY, end_beat=END_BEAT, duration=N / SR)
    json.dump(cues, open(os.path.join(os.path.dirname(os.path.abspath(out)), 'cues.json'), 'w'), indent=1)
    rms = lambda a, b: 20 * np.log10(np.sqrt(np.mean(mixed[:, bi(a):bi(b)] ** 2)) + 1e-9)
    print('wrote', out, f'{N / SR:.2f}s', 'peak', f'{20 * np.log10(np.max(np.abs(mixed))):.2f} dBFS')
    for k, (a, b) in SECTIONS.items(): print(f'  {k:7s} beats {a:3d}-{b:3d}  rms {rms(a, b):6.1f} dB')
