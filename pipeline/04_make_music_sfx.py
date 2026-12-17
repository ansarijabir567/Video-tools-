#!/usr/bin/env python3
"""Step 4 - generate original background music and sound effects (no licence issues).
Music: cheerful C-G-Am-F loop at 100 BPM - soft pad, bell melody, pluck arpeggio, kick, hi-hat.
SFX:   whoosh (for transitions), pop (for keyword highlights), shutter (camera moment),
       rewind (tape rewind), creak (door), steps (small footsteps), boss (low "boss walk" brass hits).
Usage: 04_make_music_sfx.py OUT_DIR DURATION_SECONDS [--bpm 100] [--seed 7]
Writes OUT_DIR/music.wav, whoosh.wav, pop.wav, shutter.wav, rewind.wav, creak.wav, steps.wav, boss.wav (48 kHz stereo 16-bit).
Swap music.wav for any track you own and the rest of the pipeline still works.
"""
import argparse, os, wave
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("out"); ap.add_argument("duration", type=float)
ap.add_argument("--bpm", type=float, default=100); ap.add_argument("--seed", type=int, default=7)
a = ap.parse_args()
SR = 48000
rng = np.random.default_rng(a.seed)
os.makedirs(a.out, exist_ok=True)

def save(name, x):
    x = np.atleast_2d(x)
    if x.shape[0] == 1: x = np.vstack([x, x])
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.89
    with wave.open(os.path.join(a.out, name), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x.T * 32767).astype("<i2").tobytes())

def lowpass(x, cutoff):
    """one-pole low-pass; cutoff may be an array (sweeps)"""
    c = np.broadcast_to(np.asarray(cutoff, float), x.shape)
    k = 1 - np.exp(-2 * np.pi * c / SR); y = np.empty_like(x); s = 0.0
    for i in range(len(x)):
        s += k[i] * (x[i] - s); y[i] = s
    return y

def env(n, attack, release):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / release)

hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------------- music ----------------
beat = 60 / a.bpm; bar = 4 * beat
N = int((a.duration + 0.5) * SR)
L = np.zeros(N); R = np.zeros(N)

def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR)
    if i >= N: return
    sig = sig[: N - i] * gain
    L[i:i + len(sig)] += sig * (1 - pan) ** 0.5
    R[i:i + len(sig)] += sig * (1 + pan) ** 0.5

chords = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]   # C  G/B-ish  Am  F
melody = [[72, 76, 79, 76], [74, 71, 74, 79], [76, 72, 69, 72], [77, 76, 74, 72]]
t_bar = 0.0; b = 0
while t_bar < a.duration:
    ch = chords[b % 4]
    # pad: soft detuned sines with a few harmonics, slow attack
    n = int(bar * SR); t = np.arange(n) / SR
    pad = sum(np.sin(2 * np.pi * hz(m - 12) * d * t) * 0.5 + np.sin(4 * np.pi * hz(m - 12) * d * t) * 0.12
              for m in ch for d in (0.997, 1.003))
    add(pad * np.minimum(1, t / 0.6) * np.minimum(1, (bar - t) / 0.4), t_bar, gain=0.05)
    # bass on beats 1 and 3
    for k in (0, 2):
        nb = int(beat * 1.6 * SR); tb = np.arange(nb) / SR
        add(np.sin(2 * np.pi * hz(ch[0] - 24) * tb) * env(nb, 0.005, 0.35), t_bar + k * beat, gain=0.32)
    # bell melody (inharmonic partials = glockenspiel feel), from bar 2
    if b >= 1:
        for k, m in enumerate(melody[b % 4]):
            nm = int(1.2 * SR); tm = np.arange(nm) / SR
            bell = (np.sin(2 * np.pi * hz(m) * tm) + 0.4 * np.sin(2 * np.pi * hz(m) * 2.76 * tm)
                    + 0.2 * np.sin(2 * np.pi * hz(m) * 5.4 * tm)) * env(nm, 0.002, 0.28)
            add(bell, t_bar + k * beat, pan=0.3 * (-1) ** k, gain=0.10)
    # pluck arpeggio on 8th notes
    for k in range(8):
        m = ch[k % 3] + (12 if k >= 4 else 0)
        npk = int(0.4 * SR); tp = np.arange(npk) / SR
        pl = (np.sign(np.sin(2 * np.pi * hz(m) * tp)) * 0.3 + np.sin(2 * np.pi * hz(m) * tp)) * env(npk, 0.002, 0.08)
        add(pl, t_bar + k * beat / 2, pan=-0.4, gain=0.05)
    # drums from bar 2: kick on 1 & 3, hat on 8ths, clap-ish on 2 & 4
    if b >= 1:
        for k in range(4):
            if k in (0, 2):
                nk = int(0.3 * SR); tk = np.arange(nk) / SR
                kick = np.sin(2 * np.pi * (50 * tk + 60 * (1 - np.exp(-tk * 30)) / 30)) * env(nk, 0.001, 0.12)
                add(kick, t_bar + k * beat, gain=0.5)
            else:
                nc = int(0.15 * SR)
                add(rng.standard_normal(nc) * env(nc, 0.001, 0.04), t_bar + k * beat, gain=0.08)
        for k in range(8):
            nh = int(0.05 * SR); hh = np.diff(rng.standard_normal(nh + 1))
            add(hh * env(nh, 0.0005, 0.012), t_bar + k * beat / 2, pan=0.35, gain=0.05 if k % 2 else 0.08)
    t_bar += bar; b += 1

music = np.vstack([L, R])[:, : int(a.duration * SR)]
fade = int(1.5 * SR); music[:, -fade:] *= np.linspace(1, 0, fade); music[:, :int(0.5 * SR)] *= np.linspace(0, 1, int(0.5 * SR))
save("music.wav", music)

# ---------------- sound effects ----------------
n = int(0.55 * SR); t = np.arange(n) / SR
sweep = 300 + 5000 * np.sin(np.pi * t / t[-1]) ** 2          # cutoff rises then falls
w = lowpass(rng.standard_normal(n), sweep) - lowpass(rng.standard_normal(n), 200) * 0.3
w *= np.sin(np.pi * t / t[-1]) ** 1.5
save("whoosh.wav", np.vstack([w * np.linspace(1.2, 0.8, n), w * np.linspace(0.8, 1.2, n)]))

n = int(0.12 * SR); t = np.arange(n) / SR
save("pop.wav", np.sin(2 * np.pi * (500 * t + 4000 * t * t)) * env(n, 0.001, 0.03))

n = int(0.25 * SR); t = np.arange(n) / SR
click = rng.standard_normal(n) * (env(n, 0.0005, 0.01) + 0.7 * np.roll(env(n, 0.0005, 0.015), int(0.09 * SR)))
save("shutter.wav", lowpass(click, 6000))
# rewind: fast warbling tape squeal sweeping down, with hiss, ending in a clunk
n = int(0.9 * SR); t = np.arange(n) / SR
f0 = 1800 * np.exp(-t * 2.2) + 250
ph = 2 * np.pi * np.cumsum(f0 * (1 + 0.15 * np.sin(2 * np.pi * 23 * t))) / SR
tape = (np.sin(ph) + 0.5 * np.sin(2 * ph + 0.3) + 0.25 * np.sin(3 * ph)) * 0.6
hiss = lowpass(rng.standard_normal(n), 3500) * 0.35
rw = (tape + hiss) * np.minimum(1, t / 0.03) * np.minimum(1, (t[-1] - t) / 0.08)
nc = int(0.08 * SR); clunk = np.zeros(n); tc = np.arange(nc) / SR
clunk[n - nc:] = np.sin(2 * np.pi * 120 * tc) * env(nc, 0.001, 0.02)
save("rewind.wav", rw + clunk * 1.5)

# creak: stick-slip friction - pulses whose rate wanders 25-90 Hz, through a wooden resonance
n = int(1.3 * SR); t = np.arange(n) / SR
rate = 55 + 30 * np.sin(2 * np.pi * 0.9 * t + 1) + 12 * np.sin(2 * np.pi * 3.1 * t)
pulse_ph = np.cumsum(rate) / SR
pulses = (np.diff(np.floor(pulse_ph), prepend=0) > 0).astype(float) * (0.6 + 0.4 * rng.random(n))
cr = np.zeros(n)
for fr, g in ((420, 1.0), (910, 0.6), (1650, 0.35)):      # damped resonators
    r = np.exp(-2 * np.pi * 60 / SR); w0 = 2 * np.pi * fr / SR
    b1, b2 = 2 * r * np.cos(w0), -r * r; y1 = y2 = 0.0; out = np.empty(n)
    for i in range(n):
        y = pulses[i] + b1 * y1 + b2 * y2; out[i] = y; y2, y1 = y1, y
    cr += out * g
save("creak.wav", cr * np.sin(np.pi * t / t[-1]) ** 0.7)

# steps: six quick light footsteps (a child's), alternating left/right
n = int(2.0 * SR); L2 = np.zeros(n); R2 = np.zeros(n)
for k in range(6):
    i = int((0.05 + k * 0.3 + rng.uniform(-0.02, 0.02)) * SR); ns = int(0.12 * SR); ts = np.arange(ns) / SR
    thump = lowpass(rng.standard_normal(ns), 900) * env(ns, 0.002, 0.025) * 3 + np.sin(2 * np.pi * 90 * ts) * env(ns, 0.001, 0.03)
    g = 0.7 + 0.3 * rng.random()
    (L2 if k % 2 else R2)[i:i + ns] += thump * g; (R2 if k % 2 else L2)[i:i + ns] += thump * g * 0.5
save("steps.wav", np.vstack([L2, R2]))

# boss: three low brass-like stabs (saw stack through a closing filter) + sub hit, "dun... dun... DUN"
n = int(2.6 * SR); bo = np.zeros(n)
for k, (m, st, ln) in enumerate(((41, 0.0, 0.45), (41, 0.6, 0.45), (36, 1.2, 1.3))):
    nb = int(ln * SR); tb = np.arange(nb) / SR
    saw = sum(((tb * hz(m) * d) % 1 * 2 - 1) for d in (0.995, 1.0, 1.006)) / 3
    sub = np.sin(2 * np.pi * hz(m - 12) * tb)
    stab = lowpass(saw, 300 + 2500 * np.exp(-tb * 6)) * 1.5 + sub * 0.6
    i = int(st * SR); bo[i:i + nb] += stab * env(nb, 0.008, ln * 0.6) * (1.3 if k == 2 else 1)
save("boss.wav", bo)
print("wrote music.wav, whoosh.wav, pop.wav, shutter.wav, rewind.wav, creak.wav, steps.wav, boss.wav to", a.out)
