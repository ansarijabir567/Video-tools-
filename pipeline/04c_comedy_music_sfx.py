#!/usr/bin/env python3
"""Step 4 (comedy variant) - original bouncy score + cartoon sound effects for funny reels.
Music: 112 BPM F-major plucked-string theme (Karplus-Strong pizzicato) + bassoon-like bass + light kick/clap/shaker.
       --sneak A B   swaps the theme for a quiet tiptoe pattern (staccato low plucks, minor walk) between A and B s
       --stop A B    cuts the music out (fast fade) between A and B s, e.g. right before a punchline; repeatable
       --big A       from A s on the theme plays fuller (extra octave + claps) for the ending
SFX:   boing, pop, scratch (record), whoosh, swoosh, ding, tap, rimshot (ba-dum-tss), dundun (dramatic hits),
       slideup, slidedown (slide whistle), boom (deep sub drop), click (door latch), shutter (camera),
       crunch (chips), zip (snatch), wahwah (sad trombone), bonk, sparkle, tada.
Everything is synthesised here, so there are no licence issues.
Usage: 04c_comedy_music_sfx.py OUT_DIR DURATION [--sneak A B] [--stop A B]... [--big A] [--seed 7]
Writes OUT_DIR/music.wav + one WAV per SFX (48 kHz stereo 16-bit).
"""
import argparse, os, wave
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("out"); ap.add_argument("duration", type=float)
ap.add_argument("--sneak", nargs=2, type=float, action="append", default=[])
ap.add_argument("--stop", nargs=2, type=float, action="append", default=[])
ap.add_argument("--big", type=float, default=None)
ap.add_argument("--seed", type=int, default=7)
a = ap.parse_args()
SR = 48000
rng = np.random.default_rng(a.seed)
os.makedirs(a.out, exist_ok=True)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def save(name, x, peak=0.89):
    x = np.atleast_2d(x)
    if x.shape[0] == 1: x = np.vstack([x, x])
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    with wave.open(os.path.join(a.out, name), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x.T * 32767).astype("<i2").tobytes())


def onepole(x, cutoff):
    """vectorised-enough one-pole low-pass (fixed cutoff) via scipy-free IIR loop on blocks"""
    k = 1 - np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)):
        s += k * (x[i] - s); y[i] = s
    return y


def t_(sec):
    return np.arange(int(sec * SR)) / SR


def env(n, attack, release):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / release)


def pluck(f, dur, bright=0.5, decay=0.996):
    """Karplus-Strong plucked string"""
    n = int(dur * SR); p = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, p) * (0.6 + 0.4 * bright)
    out = np.empty(n)
    for i in range(n):
        j = i % p
        out[i] = buf[j]
        buf[j] = decay * 0.5 * (buf[j] + buf[(j + 1) % p])
    return out * env(n, 0.002, dur * 0.6)


_pl = {}
def pl(m, dur, bright=0.5):
    key = (m, round(dur, 3), bright)
    if key not in _pl: _pl[key] = pluck(hz(m), dur, bright)
    return _pl[key]


def bassoon(m, dur):
    t = t_(dur); f = hz(m)
    x = sum(np.sin(2 * np.pi * f * k * t) / k ** 1.3 for k in range(1, 8))
    return x * env(len(t), 0.01, dur * 0.5) * np.minimum(1, (dur - t) / 0.02)


def kick(dur=0.25):
    t = t_(dur); f = 120 * np.exp(-t * 30) + 45
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14)


def clap(dur=0.18):
    t = t_(dur); n = rng.uniform(-1, 1, len(t))
    e = np.exp(-t * 30) + 0.6 * np.exp(-np.maximum(0, t - 0.012) * 40) * (t > 0.012)
    return (n - onepole(n, 900)) * e


def shaker(dur=0.06):
    t = t_(dur); n = rng.uniform(-1, 1, len(t))
    return (n - onepole(n, 5000)) * np.exp(-t * 60)


def mix(*xs):
    """sum signals of different lengths (zero-padded)"""
    n = max(len(x) for x in xs); out = np.zeros(n)
    for x in xs: out[:len(x)] += x
    return out


def add(buf, x, at, g=1.0):
    i = int(at * SR)
    if i >= len(buf) or i + len(x) <= 0: return
    j = min(len(buf), i + len(x))
    buf[i:j] += g * x[:j - i]


# ---------- music ----------
D = a.duration
N = int(D * SR) + SR
mel = np.zeros(N); bas = np.zeros(N); drm = np.zeros(N)
bpm = 112; beat = 60 / bpm; bar = beat * 4
# theme: 2 bars, (beat offset, midi, len in beats); F major, playful staccato with grace notes
theme = [(0, 77, .5), (.5, 79, .25), (.75, 81, .5), (1.5, 77, .5), (2, 72, .5), (3, 74, .25), (3.25, 76, .25), (3.5, 77, .5),
         (4, 81, .5), (4.5, 79, .5), (5, 77, .25), (5.25, 76, .25), (5.5, 74, .5), (6, 72, .5), (6.5, 76, .5), (7, 77, 1)]
theme2 = [(0, 82, .5), (.5, 81, .25), (.75, 79, .5), (1.5, 77, .5), (2, 74, .5), (3, 76, .25), (3.25, 77, .25), (3.5, 79, .5),
          (4, 81, .5), (4.5, 79, .5), (5, 77, .5), (5.5, 76, .5), (6, 74, .25), (6.25, 76, .25), (6.5, 72, .5), (7, 77, 1)]
chords = [53, 53, 58, 60, 53, 50, 58, 60]   # root per half-bar... per bar: F F Bb C | F Dm Bb C
sneak_pat = [(0, 50, .25), (1, 52, .25), (2, 53, .25), (3, 54, .25), (4, 55, .25), (5, 54, .25), (6, 53, .25), (7, 50, .5)]

def in_any(t, rng_list):
    return any(s <= t < e for s, e in rng_list)

t = 0.0; barno = 0
while t < D:
    sneaking = in_any(t, a.sneak)
    big = a.big is not None and t >= a.big
    if sneaking:
        for off, m, ln in sneak_pat:
            at = t + off * beat / 2
            add(mel, pl(m + 12, ln * beat * 2, 0.3), at, 0.55)
            add(bas, bassoon(m - 12, ln * beat), at, 0.35)
        for k in range(4):
            add(drm, shaker(), t + k * beat + beat / 2, 0.12)
        t += bar; barno += 1
        continue
    ph = theme if (barno // 2) % 2 == 0 else theme2
    if barno % 2 == 0:
        for off, m, ln in ph:
            add(mel, pl(m, max(0.25, ln * beat * 1.4), 0.6), t + off * beat, 0.5)
            if big: add(mel, pl(m - 12, max(0.25, ln * beat * 1.4), 0.4), t + off * beat, 0.3)
    root = chords[barno % 8]
    for k in range(4):
        m = root if k % 2 == 0 else root + 7
        add(bas, bassoon(m - 12, beat * 0.45), t + k * beat, 0.5)
        add(drm, kick(), t + k * beat, 0.5 if k % 2 == 0 else 0.0)
        if k % 2 == 1 and big: add(drm, clap(), t + k * beat, 0.35)
        if k % 2 == 1 and not big: add(drm, clap(), t + k * beat, 0.18)
        add(drm, shaker(), t + k * beat + beat / 2, 0.14)
        # offbeat chord plucks (the "oom-pah")
        for ci in (0, 4, 7):
            add(mel, pl(root + 12 + ci, beat * 0.4, 0.3), t + k * beat + beat / 2, 0.12)
    t += bar; barno += 1

mus = mel * 1.5 + onepole(bas, 900) * 1.1 + drm * 0.55
mus = mus[:int(D * SR)]
# stop windows: 60 ms fade out, silent, 120 ms fade back in
g = np.ones(len(mus)); tt = np.arange(len(mus)) / SR
for s, e in a.stop:
    g = np.minimum(g, np.clip(np.maximum((s - tt) / 0.06, (tt - e) / 0.12), 0, 1))
mus = mus * g
# global fade in/out
mus *= np.clip(tt / 0.15, 0, 1) * np.clip((D - tt) / 1.2, 0, 1)
L = mus + 0.15 * np.concatenate([np.zeros(int(0.011 * SR)), mel[:len(mus) - int(0.011 * SR)]])
R = mus + 0.15 * np.concatenate([np.zeros(int(0.017 * SR)), mel[:len(mus) - int(0.017 * SR)]])
save("music.wav", np.vstack([L, R]), 0.8)

# ---------- SFX ----------
def sweep(f0, f1, dur, shape="sin", curve=1.0):
    tt = t_(dur); u = (tt / dur) ** curve
    f = f0 * (f1 / f0) ** u
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) if shape == "sin" else np.sign(np.sin(ph)) * 0.5


tt = t_(0.55)
boing = np.sin(2 * np.pi * np.cumsum(180 + 90 * np.sin(2 * np.pi * 14 * tt) * np.exp(-tt * 4) + 120 * np.exp(-tt * 9)) / SR) * env(len(tt), 0.002, 0.25)
save("boing.wav", boing)
tt = t_(0.12); save("pop.wav", np.sin(2 * np.pi * np.cumsum(900 * np.exp(-tt * 25) + 300) / SR) * env(len(tt), 0.001, 0.03))
# record scratch: noisy band, pitch wobble back-forth
tt = t_(0.5); n = rng.uniform(-1, 1, len(tt)); wob = np.sin(2 * np.pi * 6 * tt)
car = np.sin(2 * np.pi * np.cumsum(400 + 900 * (wob > 0) * np.abs(wob)) / SR)
save("scratch.wav", (0.6 * car * (n * 0.5 + 0.5) + 0.4 * (n - onepole(n, 1500))) * np.exp(-tt * 3) * (np.abs(wob) + 0.2))
tt = t_(0.45); n = rng.uniform(-1, 1, len(tt))
w = n - onepole(n, 300); save("whoosh.wav", onepole(w, 3000) * np.sin(np.pi * tt / 0.45) ** 2)
tt = t_(0.3); n = rng.uniform(-1, 1, len(tt)); save("swoosh.wav", (n - onepole(n, 2000)) * np.sin(np.pi * tt / 0.3) ** 3)
tt = t_(1.2); save("ding.wav", (np.sin(2 * np.pi * 1568 * tt) + 0.5 * np.sin(2 * np.pi * 3136 * tt) + 0.3 * np.sin(2 * np.pi * 4704 * tt)) * env(len(tt), 0.002, 0.35))
tt = t_(0.06); n = rng.uniform(-1, 1, len(tt)); save("tap.wav", (n - onepole(n, 2500)) * np.exp(-tt * 90), 0.6)
# rimshot: two tom hits + snare + crash (ba-dum-tss)
def tom(f, dur=0.25):
    tt = t_(dur); return np.sin(2 * np.pi * np.cumsum(f * (1 + 0.5 * np.exp(-tt * 30))) / SR) * np.exp(-tt * 12)
def cymbal(dur=1.2):
    tt = t_(dur); n = rng.uniform(-1, 1, len(tt)); return (n - onepole(n, 6000)) * np.exp(-tt * 3.2)
rs = np.zeros(int(1.6 * SR))
add(rs, mix(tom(220), 0.4 * clap()), 0.0); add(rs, mix(tom(160), 0.4 * clap()), 0.16); add(rs, mix(cymbal() * 0.8, kick() * 0.7), 0.38)
save("rimshot.wav", rs)
# dramatic "dun dun duuun": three brassy stabs, low
def brass(m, dur):
    tt = t_(dur); f = hz(m) * (1 + 0.004 * np.sin(2 * np.pi * 5 * tt) * (tt > 0.3))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(k * ph) / k for k in range(1, 12))
    return onepole(x, 1800) * env(len(tt), 0.02, dur * 0.7) * np.minimum(1, (dur - tt) / 0.05)
dd = np.zeros(int(2.4 * SR))
for at, m, ln in [(0, 50, .32), (.4, 49, .32), (.8, 46, 1.5)]:
    add(dd, mix(brass(m, ln) + 0.5 * brass(m + 12, ln), 0.6 * kick(0.4)), at)
save("dundun.wav", dd)
save("slideup.wav", sweep(500, 1800, 0.5, curve=1.3) * env(int(0.5 * SR), 0.03, 0.6) * (1 + 0.1 * np.sin(2 * np.pi * 7 * t_(0.5))))
save("slidedown.wav", sweep(1800, 400, 0.6, curve=0.8) * env(int(0.6 * SR), 0.03, 0.8) * (1 + 0.1 * np.sin(2 * np.pi * 7 * t_(0.6))))
tt = t_(1.4); f = 60 * np.exp(-tt * 1.5) + 32
boom = np.tanh(2.5 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-tt * 2.2)
n = rng.uniform(-1, 1, len(tt)); boom += 0.3 * onepole(n, 400) * np.exp(-tt * 9)
save("boom.wav", boom)
# door latch: metal click + short clack
cl = np.zeros(int(0.35 * SR)); tt = t_(0.04)
for at, f in [(0, 2400), (0.13, 1700)]:
    n = rng.uniform(-1, 1, len(tt)); add(cl, (n * 0.6 + np.sin(2 * np.pi * f * tt)) * np.exp(-tt * 140), at)
save("click.wav", cl)
sh = np.zeros(int(0.3 * SR)); tt = t_(0.05)
for at in (0, 0.09):
    n = rng.uniform(-1, 1, len(tt)); add(sh, (n - onepole(n, 1200)) * np.exp(-tt * 80), at)
save("shutter.wav", sh)
cr = np.zeros(int(0.5 * SR))
for k in range(9):
    d = 0.02 + 0.03 * rng.random(); tt = t_(d); n = rng.uniform(-1, 1, len(tt))
    add(cr, (n - onepole(n, 1800)) * np.exp(-tt * 60) * (0.5 + 0.5 * rng.random()), k * 0.045 + 0.01 * rng.random())
save("crunch.wav", cr)
tt = t_(0.22); n = rng.uniform(-1, 1, len(tt))
save("zip.wav", (sweep(300, 3000, 0.22, curve=0.7) * 0.6 + 0.4 * (n - onepole(n, 3000))) * np.sin(np.pi * tt / 0.22))
ww = np.zeros(int(2.6 * SR))
for at, m, ln in [(0, 58, .45), (.5, 57, .45), (1.0, 56, .45), (1.5, 55, 1.1)]:
    tt = t_(ln); f = hz(m) * (1 + 0.03 * np.sin(2 * np.pi * 6 * tt) * (tt > 0.15) * (1 if ln > 1 else 0.3))
    f = f * (1 - 0.05 * (tt / ln) * (ln > 1))
    ph = 2 * np.pi * np.cumsum(f) / SR; x = sum(np.sin(k * ph) / k ** 0.9 for k in range(1, 10))
    wahfilt = onepole(x, 700 + 900 * np.sin(np.pi * min(1, ln) * 0.5))
    add(ww, wahfilt * env(len(tt), 0.04, ln) * np.minimum(1, (ln - tt) / 0.05), at)
save("wahwah.wav", ww)
tt = t_(0.35); save("bonk.wav", (np.sin(2 * np.pi * 330 * tt) + 0.7 * np.sin(2 * np.pi * 517 * tt) + 0.3 * np.sin(2 * np.pi * 901 * tt)) * np.exp(-tt * 14))
sp = np.zeros(int(1.2 * SR))
for k in range(10):
    tt = t_(0.4); m = 84 + [0, 4, 7, 12, 16][k % 5]
    add(sp, np.sin(2 * np.pi * hz(m) * tt) * env(len(tt), 0.002, 0.12), k * 0.07, 0.6)
save("sparkle.wav", sp)
td = np.zeros(int(1.6 * SR))
for at, ms, ln in [(0, (65, 69, 72), .15), (.16, (65, 69, 72, 77), 1.2)]:
    for m in ms: add(td, brass(m, ln), at, 0.4)
add(td, cymbal(1.3) * 0.5, 0.16)
save("tada.wav", td)
# punch: body hit (thump + slap noise)
tt = t_(0.3); n = rng.uniform(-1, 1, len(tt))
save("punch.wav", np.sin(2 * np.pi * np.cumsum(90 * np.exp(-tt * 20) + 55) / SR) * np.exp(-tt * 16) + 0.7 * (n - onepole(n, 1200)) * np.exp(-tt * 45))
# boxing bell: three strikes of a bright inharmonic bell
bl = np.zeros(int(1.8 * SR))
for k in range(3):
    tt = t_(1.2); x = sum(g * np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, g, d in [(880, 1, 3), (2310, .6, 5), (3520, .4, 7), (1320, .5, 4)])
    add(bl, x, k * 0.22)
save("bell.wav", bl)
# error beep (two-tone)
tt = t_(0.4); save("error.wav", np.sign(np.sin(2 * np.pi * np.where(tt < 0.2, 660, 440) * tt)) * 0.4 * np.minimum(1, (0.4 - tt) / 0.03))
print("ok", a.out)
