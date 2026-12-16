#!/usr/bin/env python3
"""Step 4 (horror variant) - original spooky score + sound effects for scary-story reels.
Music: low D-minor drone with slow tremolo, swept wind, and a sparse detuned music-box tune.
SFX:   rewind (VHS tape scrub, 0.6 s), thunder, creak (door), payal (anklet bells), heartbeat (2 beats), hit (scare boom),
       buzz (flickering light), riser (tension swell, 3 s), sting (ending chord).
Everything is synthesised here, so there are no licence issues.
Usage: 04g_ghost_music_sfx.py OUT_DIR DURATION_SECONDS [--seed 13]
Writes OUT_DIR/music.wav + OUT_DIR/{tap,ding,swoosh,powerdown,knock,bats,scratch,slam,fire,rewind,thunder,creak,payal,heartbeat,hit,buzz,riser,sting}.wav (48 kHz stereo 16-bit).
"""
import argparse, os, wave
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("out"); ap.add_argument("duration", type=float)
ap.add_argument("--seed", type=int, default=13)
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


def lowpass(x, cutoff):
    """one-pole low-pass; cutoff may be an array (sweeps)"""
    c = np.broadcast_to(np.asarray(cutoff, float), x.shape)
    k = 1 - np.exp(-2 * np.pi * c / SR); y = np.empty_like(x); s = 0.0
    for i in range(len(x)):
        s += k[i] * (x[i] - s); y[i] = s
    return y


def bandpass(x, lo, hi):
    return lowpass(x, hi) - lowpass(x, lo)


def env(n, attack, release):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / release)


def t_(sec):
    return np.arange(int(sec * SR)) / SR


def reverb(x, wet=0.35, decay=1.8):
    """cheap stereo reverb: a few feedback-free delayed, darkened copies"""
    out_l, out_r = x.copy(), x.copy()
    for i, d in enumerate([0.031, 0.047, 0.071, 0.103, 0.149, 0.211, 0.293, 0.41]):
        n = int(d * SR); g = wet * np.exp(-d * 3 / decay)
        sh = np.concatenate([np.zeros(n), x[:-n] if n < len(x) else np.zeros(0)])[:len(x)]
        (out_l if i % 2 else out_r)[:] += g * lowpass(sh, 3500)
    return np.vstack([out_l, out_r])


# ---------------- music ----------------
D = a.duration + 3
t = t_(D); n = len(t)
fade = np.minimum(1, t / 0.6) * np.minimum(1, (D - t) / 2.5)
# drone: D2 + A2 + a slightly sour Eb3 that comes and goes
drone = (np.sin(2 * np.pi * hz(38) * t) + 0.6 * np.sin(2 * np.pi * hz(38) * 1.003 * t)
         + 0.45 * np.sin(2 * np.pi * hz(45) * t) + 0.25 * np.sign(np.sin(2 * np.pi * hz(38) * 0.5 * t)) * 0.3)
drone += 0.18 * np.sin(2 * np.pi * hz(51) * t) * (0.5 + 0.5 * np.sin(2 * np.pi * t / 11))
drone = lowpass(drone, 260 + 140 * np.sin(2 * np.pi * t / 9)) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.23 * t))
# wind: noise through a slowly wandering band
noise = rng.standard_normal(n)
wind = bandpass(noise, 300 + 200 * np.sin(2 * np.pi * t / 7), 900 + 600 * np.sin(2 * np.pi * t / 5.3 + 1))
wind *= 0.35 + 0.65 * (0.5 + 0.5 * np.sin(2 * np.pi * t / 6.1)) ** 2
# music box: D minor tune, slightly detuned, one note every 0.75 s with rests
tune = [74, 77, 81, 79, 77, 76, 74, None, 73, 76, 79, 77, 76, 74, None, None,
        74, 77, 81, 82, 81, 79, 77, 76, 74, None, 70, 69, None, None, None, None]
box = np.zeros(n)
step = 0.75
for i in range(int(D / step)):
    m = tune[i % len(tune)]
    if m is None or i * step < 1.5: continue
    s = int(i * step * SR); seg = t_(2.2); f0 = hz(m) * (1 + 0.004 * np.sin(i))
    note = (np.sin(2 * np.pi * f0 * seg) + 0.3 * np.sin(2 * np.pi * f0 * 2.76 * seg) * np.exp(-seg * 9)
            + 0.12 * np.sin(2 * np.pi * f0 * 5.4 * seg) * np.exp(-seg * 20)) * env(len(seg), 0.002, 0.55)
    e = min(n, s + len(seg)); box[s:e] += note[:e - s]
music_l = 0.55 * drone + 0.22 * wind + 0.16 * box
music_r = 0.55 * drone + 0.22 * np.roll(wind, 2400) + 0.16 * np.roll(box, 300)
rv = reverb(0.16 * box, wet=0.5)
save("music.wav", np.vstack([(music_l + rv[0]) * fade, (music_r + rv[1]) * fade]))

# ---------------- SFX ----------------
# creak: a slowly gliding, rough resonant squeak
c = t_(1.6)
f = 180 + 260 * np.sin(np.pi * c / 1.6) ** 1.5 + 30 * np.sin(2 * np.pi * 7 * c)
ph = 2 * np.cumsum(np.pi * f / SR)
grain = (np.sin(2 * np.pi * 38 * c) > 0.3).astype(float) * 0.6 + 0.4
creak = (np.sign(np.sin(ph)) * 0.5 + np.sin(ph * 2) * 0.5) * grain
creak = bandpass(creak, 250, 2400) * env(len(c), 0.08, 0.9) * np.minimum(1, (1.6 - c) / 0.3)
save("creak.wav", reverb(creak, 0.45))

# payal: clusters of tiny inharmonic bells, a few shakes
p = np.zeros(int(1.4 * SR))
for k in range(26):
    s = int((rng.random() ** 1.3) * 0.9 * SR); seg = t_(0.45); f0 = rng.uniform(3800, 7200)
    b = sum(np.sin(2 * np.pi * f0 * r * seg + rng.random() * 6) / (j + 1) for j, r in enumerate([1, 1.52, 2.41, 3.3]))
    b *= env(len(seg), 0.0008, rng.uniform(0.06, 0.14)) * rng.uniform(0.3, 1)
    e = min(len(p), s + len(seg)); p[s:e] += b[:e - s]
save("payal.wav", reverb(p, 0.5, 2.5))

# heartbeat: lub-dub twice
hb = np.zeros(int(1.7 * SR))
for s0 in (0.0, 0.85):
    for d, amp in ((0.0, 1.0), (0.22, 0.7)):
        seg = t_(0.25)
        thump = np.sin(2 * np.pi * (55 - 25 * seg / 0.25) * seg) * env(len(seg), 0.004, 0.07) * amp
        s = int((s0 + d) * SR); hb[s:s + len(seg)] += thump
save("heartbeat.wav", lowpass(hb, 180))

# hit: sub boom + noise slam + dissonant high cluster, long tail
h = t_(3.0)
boom = np.sin(2 * np.pi * (70 * np.exp(-h * 3) + 32) * h) * env(len(h), 0.002, 0.9)
slam = lowpass(rng.standard_normal(len(h)), 1800) * env(len(h), 0.001, 0.12)
clus = sum(np.sin(2 * np.pi * hz(m) * h) for m in (86, 87, 92)) * env(len(h), 0.01, 1.2) * 0.12
save("hit.wav", reverb(boom + 0.6 * slam + clus, 0.4, 2.5))

# buzz: mains hum + crackle that stutters (flickering tube light)
b = t_(1.8)
gate = (rng.random(int(1.8 * 30)) > 0.45).repeat(SR // 30)[:len(b)].astype(float)
buzz = (np.sign(np.sin(2 * np.pi * 100 * b)) * 0.4 + np.sin(2 * np.pi * 200 * b) * 0.3) * gate
buzz += (rng.random(len(b)) > 0.9985) * rng.standard_normal(len(b)) * 2
save("buzz.wav", bandpass(buzz, 90, 3000) * np.minimum(1, (1.8 - b) / 0.2))

# riser: noise + rising detuned tones, 3 s, ends abruptly
r = t_(3.0)
sweep = lowpass(rng.standard_normal(len(r)), 300 + 5000 * (r / 3) ** 2)
tone = sum(np.sin(2 * np.pi * np.cumsum(hz(m) * (1 + (r / 3) ** 2)) / SR) for m in (50, 51, 57))
rise = (0.6 * sweep + 0.25 * tone) * (r / 3) ** 2
save("riser.wav", rise)

# sting: low minor chord + high glass, for the ending
s_ = t_(3.5)
sting = sum(np.sin(2 * np.pi * hz(m) * s_) for m in (38, 50, 53, 57)) * env(len(s_), 0.01, 1.1)
sting += 0.3 * sum(np.sin(2 * np.pi * hz(m) * s_) for m in (93, 94)) * env(len(s_), 0.05, 1.5)
save("sting.wav", reverb(sting, 0.45, 3))
# rewind: VHS tape scrub - warbling, falling squeal over hiss
w = t_(0.6)
fw = 2400 * np.exp(-w * 2.2) + 400 + 300 * np.sin(2 * np.pi * 23 * w)
squeal = np.sin(2 * np.pi * np.cumsum(fw) / SR) * 0.6 + np.sin(2 * np.pi * np.cumsum(fw * 1.5) / SR) * 0.3
hiss = bandpass(rng.standard_normal(len(w)), 1500, 7000) * 0.5
save("rewind.wav", (squeal + hiss) * env(len(w), 0.01, 0.5) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 31 * w))))

# thunder: crack + long rolling rumble
th = t_(4.0)
crack = bandpass(rng.standard_normal(len(th)), 400, 6000) * env(len(th), 0.002, 0.08)
roll = lowpass(rng.standard_normal(len(th)), 140 + 100 * np.exp(-th)) * env(len(th), 0.15, 1.4)
roll *= 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 1.7 * th))
save("thunder.wav", reverb(0.7 * crack + 3.0 * roll, 0.35, 2.5))
# bats: fast leathery wing flaps, panned across
bt = t_(1.6); flaps = np.zeros(len(bt))
for k in range(22):
    s0 = int((k * 0.07 + rng.random() * 0.02) * SR); seg = t_(0.05)
    fl = bandpass(rng.standard_normal(len(seg)), 300, 2500) * env(len(seg), 0.003, 0.015)
    flaps[s0:s0 + len(seg)] += fl[: max(0, min(len(seg), len(bt) - s0))]
pan = np.linspace(0, 1, len(bt))
save("bats.wav", np.vstack([flaps * (1 - pan), flaps * pan]) * np.minimum(1, (1.6 - bt) / 0.4))

# scratch: three fast claw swipes (bright noise sweeps)
sc = t_(0.9); scr = np.zeros(len(sc))
for k in range(3):
    s0 = int(k * 0.16 * SR); seg = t_(0.22)
    sw = bandpass(rng.standard_normal(len(seg)), 1200 + 3000 * seg / 0.22, 7000) * np.sin(np.pi * seg / 0.22) ** 2
    scr[s0:s0 + len(seg)] += sw
save("scratch.wav", reverb(scr, 0.3, 1.2))

# slam: short door slam (wood thump + rattle)
sl = t_(1.2)
slam = np.sin(2 * np.pi * (90 * np.exp(-sl * 8) + 45) * sl) * env(len(sl), 0.001, 0.18)
slam += 0.5 * bandpass(rng.standard_normal(len(sl)), 200, 3000) * env(len(sl), 0.001, 0.05)
save("slam.wav", reverb(slam, 0.4, 1.6))

# fire: crackle + low roar, 3 s
fr = t_(3.0)
roar = lowpass(rng.standard_normal(len(fr)), 250) * 2.5
crack = (rng.random(len(fr)) > 0.9993) * rng.standard_normal(len(fr)) * 6
fire = (roar + bandpass(crack, 800, 6000)) * np.minimum(1, fr / 0.3) * np.minimum(1, (3.0 - fr) / 0.6)
save("fire.wav", fire)
# powerdown: electrical hum sliding down and dying, with a click
pd = t_(1.4)
fpd = 120 * np.exp(-pd * 2.2) + 20
hum = (np.sign(np.sin(2 * np.pi * np.cumsum(fpd) / SR)) * 0.4 + np.sin(2 * np.pi * np.cumsum(fpd * 2) / SR) * 0.4)
hum = lowpass(hum, 1500) * np.exp(-pd * 1.8)
click = np.zeros(len(pd)); click[:200] = rng.standard_normal(200) * np.linspace(1, 0, 200) * 2
save("powerdown.wav", hum + click)

# knock: three knocks on a wooden gate
kn = t_(1.6); knock = np.zeros(len(kn))
for s0 in (0.0, 0.42, 0.84):
    seg = t_(0.25)
    k1 = (np.sin(2 * np.pi * 180 * seg) + 0.6 * np.sin(2 * np.pi * 410 * seg)) * env(len(seg), 0.001, 0.035)
    k1 += 0.4 * bandpass(rng.standard_normal(len(seg)), 300, 2500) * env(len(seg), 0.0005, 0.012)
    i0 = int(s0 * SR); knock[i0:i0 + len(seg)] += k1
save("knock.wav", reverb(knock, 0.45, 1.4))
# tap: soft UI click/pop
tp = t_(0.15)
tap = np.sin(2 * np.pi * (900 * np.exp(-tp * 40) + 300) * tp) * env(len(tp), 0.001, 0.03)
save("tap.wav", tap)

# ding: notification bell
dg = t_(1.5)
ding = sum(np.sin(2 * np.pi * f * dg) * g for f, g in ((1318.5, 1), (2637, 0.35), (3956, 0.15))) * env(len(dg), 0.002, 0.45)
save("ding.wav", reverb(ding, 0.3, 1.5))

# swoosh: soft air whoosh for the final card
sw = t_(0.7)
swoosh = bandpass(rng.standard_normal(len(sw)), 300 + 2500 * np.sin(np.pi * sw / 0.7), 4000) * np.sin(np.pi * sw / 0.7) ** 2
save("swoosh.wav", swoosh)
print(f"music + 18 SFX -> {a.out}")
