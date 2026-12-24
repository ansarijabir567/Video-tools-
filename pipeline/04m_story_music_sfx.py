#!/usr/bin/env python3
"""Step 4 (story reels) - original two-mood music + extra sound effects, no licence issues.
Music:  playful part (the cheerful loop from 04_make_music_sfx.py) up to --switch,
        a short silence (--gap), then a serious part: slow Am-F-C-G piano + warm pad at 72 BPM,
        with a gentle lift (soft kick + higher arpeggio) from --lift to the end (CTA).
SFX:    clap, applause, sparkle, tick, alarm, heart, swish, boom, ding, riser, scratch, rewind, chime (+ whoosh/pop/shutter from step 4).
Usage:  04m_story_music_sfx.py OUT_DIR DURATION --switch 66.4 [--gap 0.6] [--lift 91.3]   (--switch 0 --gap 0: serious part only)
Writes OUT_DIR/music.wav (48 kHz stereo 16-bit) and the SFX wavs.
"""
import argparse, os, subprocess, sys, wave
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("out"); ap.add_argument("duration", type=float)
ap.add_argument("--switch", type=float, required=True, help="where the serious part starts (s)")
ap.add_argument("--gap", type=float, default=0.6, help="silence before the serious part (s)")
ap.add_argument("--lift", type=float, default=None, help="where the serious part lifts for the CTA (s)")
ap.add_argument("--seed", type=int, default=11)
ap.add_argument("--groove", action="store_true", help="soft lo-fi groove under the serious part (brushed hats, rim, warm bass, vinyl)")
a = ap.parse_args()
SR = 48000; rng = np.random.default_rng(a.seed); os.makedirs(a.out, exist_ok=True)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def save(name, x, norm=0.89):
    x = np.atleast_2d(x)
    if x.shape[0] == 1: x = np.vstack([x, x])
    x = x / (np.max(np.abs(x)) + 1e-9) * norm
    with wave.open(os.path.join(a.out, name), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x.T * 32767).astype("<i2").tobytes())
def read(path):
    with wave.open(path) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float32) / 32768
        return x.reshape(-1, w.getnchannels()).T
def env(n, attack, release):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / release)
def lowpass(x, cutoff):
    c = np.broadcast_to(np.asarray(cutoff, float), x.shape); k = 1 - np.exp(-2 * np.pi * c / SR)
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s += k[i] * (x[i] - s); y[i] = s
    return y

# ---------- playful part: reuse step 4's loop (also writes whoosh/pop/shutter) ----------
here = os.path.dirname(os.path.abspath(__file__))
subprocess.run([sys.executable, f"{here}/04_make_music_sfx.py", a.out, str(max(3.0, a.switch - a.gap + 0.8))], check=True, stdout=subprocess.DEVNULL)
play = read(f"{a.out}/music.wav")
N = int(a.duration * SR); music = np.zeros((2, N))
cut = max(int(SR), int((a.switch - a.gap) * SR)); play = play[:, :cut].copy()
f = int(0.8 * SR); play[:, -f:] *= np.linspace(1, 0, f) ** 2
if a.switch - a.gap > 1.0:   # --switch 0: no playful part, the serious part runs from the start
    music[:, :play.shape[1]] += play / (np.max(np.abs(play)) + 1e-9)

# ---------- serious part ----------
beat = 60 / 72; bar = 4 * beat
chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]          # Am F C G
L = np.zeros(N); R = np.zeros(N)
def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR)
    if i >= N or i < 0: return
    sig = sig[: N - i] * gain
    L[i:i + len(sig)] += sig * (1 - pan) ** 0.5; R[i:i + len(sig)] += sig * (1 + pan) ** 0.5
def piano(m, dur=2.5):
    n = int(dur * SR); t = np.arange(n) / SR; f0 = hz(m)
    s = sum(np.sin(2 * np.pi * f0 * k * t * (1 + 0.0004 * k * k)) * (0.6 ** (k - 1)) * np.exp(-t * (1.2 + 0.9 * k)) for k in range(1, 6))
    return s * np.minimum(1, t / 0.004)
t_bar, b = a.switch, 0
lift = a.lift if a.lift is not None else a.duration + 1
while t_bar < a.duration:
    ch = chords[b % 4]; up = t_bar >= lift
    n = int(bar * SR); t = np.arange(n) / SR
    pad = sum(np.sin(2 * np.pi * hz(m - 12) * d * t) for m in ch for d in (0.996, 1.004))
    add(lowpass(pad, 900) * np.minimum(1, t / 1.0) * np.minimum(1, (bar - t) / 0.6), t_bar, gain=0.06)
    nb = int(bar * SR); tb = np.arange(nb) / SR
    add(np.sin(2 * np.pi * hz(ch[0] - 24) * tb) * env(nb, 0.02, 1.2), t_bar, gain=0.22)          # low bass note
    for k, m in enumerate([ch[0], ch[1], ch[2], ch[1]] if not up else [ch[0], ch[2], ch[1] + 12, ch[2] + 12, ch[0] + 12, ch[2], ch[1] + 12, ch[2] + 12]):
        step = beat if not up else beat / 2
        add(piano(m + 12), t_bar + k * step, pan=0.25 * (-1) ** k, gain=0.13 if not up else 0.10)
    if up:   # soft heartbeat kick on 1 and 3
        for k in (0, 2):
            nk = int(0.35 * SR); tk = np.arange(nk) / SR
            add(np.sin(2 * np.pi * (45 * tk + 50 * (1 - np.exp(-tk * 25)) / 25)) * env(nk, 0.002, 0.15), t_bar + k * beat, gain=0.35)
    if a.groove:   # brushed 8th hats, rim on 2 and 4, warm sub following the chord
        for k in range(8):
            nh = int(0.09 * SR); th = np.arange(nh) / SR
            h = rng.standard_normal(nh); h = h - lowpass(h, 6000); h = lowpass(h, 11000)
            add(h * env(nh, 0.001, 0.025 if k % 2 else 0.04), t_bar + k * beat / 2 + (0.012 if k % 2 else 0), pan=0.35, gain=0.045 if k % 2 else 0.06)
        for k in (1, 3):
            nr = int(0.12 * SR); tr = np.arange(nr) / SR
            r = np.sin(2 * np.pi * 1700 * tr) * 0.4 + lowpass(rng.standard_normal(nr), 3500)
            add(r * env(nr, 0.001, 0.03), t_bar + k * beat, pan=-0.2, gain=0.05)
        for k, m in enumerate((ch[0] - 12, ch[0] - 12, ch[2] - 24, ch[0] - 12)):
            nb2 = int(beat * 0.9 * SR); tb2 = np.arange(nb2) / SR
            add(lowpass(np.tanh(1.5 * np.sin(2 * np.pi * hz(m) * tb2)), 400) * env(nb2, 0.01, 0.5), t_bar + k * beat, gain=0.12)
    t_bar += bar; b += 1
if a.groove:   # faint vinyl crackle over the whole serious part
    nv = N - int(a.switch * SR); v = np.zeros(nv)
    idx = rng.integers(0, nv, size=int(nv / SR * 18)); v[idx] = rng.standard_normal(len(idx)) * 0.6
    v = lowpass(v, 5000) + lowpass(rng.standard_normal(nv), 1500) * 0.015
    add(v, a.switch, gain=0.05)
ser = np.vstack([L, R]); s0 = int(a.switch * SR)
fi = int(1.2 * SR); ser[:, s0:s0 + fi] *= np.linspace(0, 1, fi)
ser /= (np.max(np.abs(ser)) + 1e-9)
music += ser * 0.9
fo = int(1.5 * SR); music[:, -fo:] *= np.linspace(1, 0, fo)
save("music.wav", music)

# ---------- extra sound effects ----------
def noise(n): return rng.standard_normal(n)
# clap: a few close noise bursts, band-limited
n = int(0.35 * SR); c = np.zeros(n)
for d in (0, 0.012, 0.025, 0.04): i = int(d * SR); c[i:] += noise(n - i) * env(n - i, 0.0005, 0.03 if d < 0.04 else 0.08)
save("clap.wav", lowpass(c, 5000) - lowpass(c, 700))
# applause-ish crowd of claps (for "badhai ho")
n = int(1.6 * SR); ap_ = np.zeros(n)
for _ in range(70):
    i = int(rng.uniform(0, 1.3) * SR); m = int(0.12 * SR); seg = noise(m) * env(m, 0.0005, 0.02) * rng.uniform(0.3, 1)
    ap_[i:i + m] += seg[: n - i]
ap_ *= np.minimum(1, np.arange(n) / (0.1 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.5 * SR))
save("applause.wav", lowpass(ap_, 6000) - lowpass(ap_, 600))
# sparkle: rising little bells
n = int(0.9 * SR); sp = np.zeros(n)
for k, m in enumerate([84, 88, 91, 96, 100]):
    i = int(k * 0.07 * SR); mm = n - i; tt = np.arange(mm) / SR
    sp[i:] += (np.sin(2 * np.pi * hz(m) * tt) + 0.3 * np.sin(2 * np.pi * hz(m) * 2.7 * tt)) * env(mm, 0.001, 0.18)
save("sparkle.wav", sp)
# tick: clock tick (short filtered click) and tick-tock pair
n = int(0.06 * SR); tk = lowpass(noise(n) * env(n, 0.0002, 0.004), 7000)
tt = np.arange(n) / SR; tk += 0.4 * np.sin(2 * np.pi * 2400 * tt) * env(n, 0.0002, 0.006)
save("tick.wav", tk)
# alarm: classic beep-beep-beep x2
n = int(1.4 * SR); al = np.zeros(n); tt = np.arange(n) / SR
for k in range(8):
    if k % 4 == 3: continue
    i0 = int((k * 0.14 + (0.25 if k >= 4 else 0)) * SR); i1 = i0 + int(0.09 * SR)
    al[i0:i1] = np.sign(np.sin(2 * np.pi * 2000 * tt[i0:i1])) * 0.6 + np.sin(2 * np.pi * 4000 * tt[i0:i1]) * 0.2
save("alarm.wav", lowpass(al, 6000), norm=0.7)
# heart: soft bubbly pop (for likes)
n = int(0.18 * SR); tt = np.arange(n) / SR
save("heart.wav", np.sin(2 * np.pi * (700 * tt + 2500 * tt * tt)) * env(n, 0.002, 0.05) + 0.4 * np.sin(2 * np.pi * 1400 * tt) * env(n, 0.002, 0.03))
# swish: short scroll swipe
n = int(0.22 * SR); tt = np.arange(n) / SR
sw = lowpass(noise(n), 1500 + 6000 * (tt / tt[-1])) * np.sin(np.pi * tt / tt[-1]) ** 2
save("swish.wav", sw)
# boom: low cinematic hit with sub drop
n = int(1.8 * SR); tt = np.arange(n) / SR
bm = np.sin(2 * np.pi * (60 * tt - 15 * tt * tt)) * env(n, 0.003, 0.6) + lowpass(noise(n), 300) * env(n, 0.001, 0.15) * 0.6
save("boom.wav", bm)
# ding: notification chime (two notes)
n = int(0.8 * SR); tt = np.arange(n) / SR; dg = np.zeros(n)
for d, m in ((0, 88), (0.12, 93)):
    i = int(d * SR); t2 = tt[: n - i]
    dg[i:] += (np.sin(2 * np.pi * hz(m) * t2) + 0.25 * np.sin(2 * np.pi * hz(m) * 3 * t2)) * env(n - i, 0.002, 0.25)
save("ding.wav", dg)
# riser: noise + tone swelling up (before the "dawa" reveal)
n = int(1.5 * SR); tt = np.arange(n) / SR
rs = lowpass(noise(n), 300 + 7000 * (tt / tt[-1]) ** 2) * (tt / tt[-1]) ** 2 + 0.3 * np.sin(2 * np.pi * (200 * tt + 300 * tt * tt)) * (tt / tt[-1]) ** 2
save("riser.wav", rs, norm=0.8)
# record scratch: pitch-swept noisy tone, two quick strokes (freeze-frame "wait, what?")
n = int(0.45 * SR); tt = np.arange(n) / SR; sc = np.zeros(n)
for d, f0, f1 in ((0.0, 900, 200), (0.16, 250, 1100)):
    i = int(d * SR); m = int(0.16 * SR); t2 = np.arange(m) / SR; f = np.linspace(f0, f1, m)
    sc[i:i + m] += (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.6 + lowpass(noise(m), f * 3) * 0.8) * np.sin(np.pi * t2 / t2[-1])
save("scratch.wav", sc)
# rewind: tape spin-back - fast warbling falling tone + hiss
n = int(0.9 * SR); tt = np.arange(n) / SR
f = 1800 * np.exp(-tt * 1.2) * (1 + 0.15 * np.sin(2 * np.pi * 23 * tt))
rw = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5 + lowpass(noise(n), 4000) * 0.25
save("rewind.wav", rw * np.minimum(1, tt / 0.05) * np.minimum(1, (tt[-1] - tt) / 0.1))
# outro chime: warm major arpeggio
n = int(2.2 * SR); ch = np.zeros(n)
for k, m in enumerate([72, 76, 79, 84]):
    i = int(k * 0.11 * SR); t2 = np.arange(n - i) / SR
    ch[i:] += (np.sin(2 * np.pi * hz(m) * t2) + 0.3 * np.sin(2 * np.pi * hz(m) * 2 * t2)) * env(n - i, 0.003, 0.9)
save("chime.wav", ch)
print("wrote music.wav + SFX to", a.out)
