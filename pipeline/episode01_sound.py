#!/usr/bin/env python3
"""Episode 1 music and effects, all synthesised (no licence issues), mixed under the voice.
Usage: episode01_sound.py OUT_DIR     reads voice.wav + timeline.json from episode_voices.py;
writes audio/mix.wav and adds the shared cue times ("cues") to timeline.json for remotion/src/ep01/Episode01.tsx."""
import json, sys
import numpy as np
import soundfile as sf
P = sys.argv[1]; SR = 48000; rng = np.random.default_rng(5)
tl = json.load(open(f"{P}/timeline.json")); L = {l["id"]: l for l in tl["lines"]}; D = tl["duration"]
S = lambda i: L[i]["start"]; E = lambda i: L[i]["end"]
c = {"back": E("c0") + .05, "teeth": E("m2") + .12, "land": E("m2") + .5, "chime1": E("m3") + .08, "chime2": E("m3") + .42, "morph": E("m3") + .8,
     "crash": E("s5") + .42, "step1": E("s5") + .72, "step2": E("s5") + .92, "step3": E("s5") + 1.12, "door": E("s5") + 1.25,
     "slap": E("s6") + .38, "horns": S("p3") + .05, "endcard": E("p3") + .35}
c = {k: round(v, 3) for k, v in c.items()}; tl["cues"] = c
json.dump(tl, open(f"{P}/timeline.json", "w"), ensure_ascii=False)
N = int(D * SR); fx = np.zeros(N + 6 * SR); mu = np.zeros(N + 6 * SR)
def T(d): return np.arange(int(d * SR)) / SR
def put(b, x, at, g=1.0): i = max(0, int(at * SR)); x = x[:len(b) - i]; b[i:i + len(x)] += x * g
def noise(d, lo, hi):                                   # band-limited noise via FFT
    n = int(d * SR); X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); X[(f < lo) | (f > hi)] = 0
    y = np.fft.irfft(X, n); return y / (abs(y).max() + 1e-9)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def pluck(m, d=.5): t = T(d); return (np.sin(2*np.pi*hz(m)*t) + .35*np.sin(4*np.pi*hz(m)*t)) * np.exp(-t * 9) * np.minimum(1, t / .004)
def bell(m, d=2.0, r=2.2): t = T(d); return sum(a*np.sin(2*np.pi*hz(m)*k*t)*np.exp(-t*r*k**.6) for k, a in ((1, 1), (2.01, .5), (2.76, .4), (5.4, .15)))
def thud(f=60, r=9, d=.6): t = T(d); return np.sin(2*np.pi*(f*t + 4*(1 - np.exp(-t*28)))) * np.exp(-t * r)

# sneaky pizzicato bed in A minor; pauses for the scares and the silence before Mummy
quiet = [(0, c["back"] + .3), (c["chime1"] - .1, S("s0")), (c["crash"] - .05, S("b1") - .1), (c["slap"] - .1, S("m7") - .2), (S("p3") - .5, D)]
beat = 60 / 116 / 2; riff = [45, 57, 60, 57, 52, 57, 59, 56, 45, 57, 60, 64, 63, 59, 56, 52]; i = 0
while i * beat < D:
    at = i * beat
    if not any(a <= at < b for a, b in quiet):
        put(mu, pluck(riff[i % 16]), at, .5 if i % 2 == 0 else .32)
        if i % 4 == 2: put(mu, noise(.04, 5000, 12000) * np.exp(-T(.04) * 90), at, .16)
        if i % 32 in (12, 13, 14): put(mu, pluck(riff[i % 16] + 24, .35), at, .16)
    i += 1
# thunder
def thunder(d=2.0): t = T(d); return noise(d, 30, 380) * np.exp(-t * 2.2) * (1 + .6*np.sin(2*np.pi*5*t)) + np.pad(noise(.12, 1500, 9000) * np.exp(-T(.12) * 30), (0, int(d*SR) - int(.12*SR))) * .5
put(fx, thunder(), 0, .5); put(fx, thunder(), E("d1") - .1, .45)
# snore in / whistle out, matching the dentures
for k in range(1):
    a = E("d2") + .06 + k * .8; t = T(.42)
    put(fx, noise(.42, 90, 700) * (.5 + .5*np.sign(np.sin(2*np.pi*27*t))) * np.sin(np.pi*t/.42), a, .3)
    put(fx, np.sin(2*np.pi*(900*t - 500*t*t)) * np.sin(np.pi*t/.42), a + .4, .07)
t = T(.45); put(fx, np.sin(2*np.pi*(350*t + 700*t*t)) * np.sin(np.pi*t/.45), c["teeth"], .16)
for q in (0, .09): put(fx, pluck(88, .15), c["land"] + q, .5)
put(fx, bell(96, .8, 5), c["land"] + .3, .14)
put(fx, bell(52), c["chime1"], .42); put(fx, bell(52), c["chime2"], .42)
t = T(.5); put(fx, noise(.5, 300, 5000) * (t/.5)**2, c["morph"] - .5, .35); put(fx, thud(45, 5, 1.0), c["morph"], .8); put(fx, thunder(1.2), c["morph"], .45)
t = T(.5); put(fx, np.sin(2*np.pi*(180*t) + 4*np.sin(2*np.pi*9*t)) * np.exp(-t * 6), S("s2") - .05, .25)      # boing: "homework?"
for m, q in ((58, 0), (57, .14), (56, .28), (55, .42)): put(fx, pluck(m, .5), E("s3") + q - .05, .5)            # sad trombone-ish fall
# cold open: tape rewind, then the story; tiptoe exit, door creak, light swishes on energetic moves
t = T(.4); put(fx, np.sin(2*np.pi*(1400*t - 1500*t*t) + 3*np.sin(2*np.pi*38*t)) * np.sin(np.pi*t/.4), c["back"], .14); put(fx, noise(.4, 900, 7000) * np.sin(np.pi*T(.4)/.4), c["back"], .22)
t = T(.45); put(fx, np.sign(np.sin(2*np.pi*(60*t + 70*t*t))) * noise(.45, 300, 2600) * np.sin(np.pi*t/.45), c["door"], .3); put(fx, thud(55, 8), c["door"] + .1, .6)
for q in (S("s1"), S("m4"), S("m5"), S("s4") - .45, S("s6"), S("b1")): put(fx, noise(.2, 700, 4200) * np.sin(np.pi*T(.2)/.2)**2, q - .1, .16)
# jar crash, slipper steps
put(fx, noise(.5, 1800, 11000) * np.exp(-T(.5) * 9), c["crash"], .5); put(fx, thud(80, 14), c["crash"], .7)
for q, m in enumerate((90, 95, 86, 93, 98)): put(fx, bell(m, .4, 9), c["crash"] + q * .05, .12)
for q, k in enumerate(("step1", "step2", "step3")): put(fx, noise(.07, 700, 5000) * np.exp(-T(.07) * 45), c[k], .5 + .15*q); put(fx, thud(75, 22, .25), c[k], .45 + .15*q)
for m in (45, 48, 51, 57): put(fx, bell(m, 1.3, 2.5), S("p1") - .12, .14)
t = T(.4); put(fx, noise(.4, 500, 2500) * np.sin(np.pi*t/.4)**2, c["slap"] - .4, .35)
put(fx, noise(.12, 600, 8000) * np.exp(-T(.12) * 35), c["slap"], 1.0); put(fx, thud(110, 18, .3), c["slap"], .7)
for m, q in ((91, .15), (95, .25), (98, .35)): put(fx, bell(m, .7, 5), c["slap"] + q, .1)
t = T(1.6); put(fx, sum(np.sin(2*np.pi*hz(m)*t*(1 + .004*np.sin(2*np.pi*6*t))) for m in (57, 58, 63, 64)) * np.minimum(1, t/.9) * np.exp(-np.maximum(0, t - .9)*4), c["horns"], .09)
put(fx, thud(40, 3, 1.6), c["endcard"], 1.0)
for m in (45, 52, 57, 60, 64): put(fx, bell(m, 1.7, 1.8), c["endcard"], .12)

v, _ = sf.read(f"{P}/audio/voice.wav"); v = v[:N]; v = np.pad(v, (0, N - len(v)))
w = int(.12 * SR); env = np.sqrt(np.convolve(v ** 2, np.ones(w) / w, "same")); duck = 1 - .55 * np.clip(env / .06, 0, 1)
y = v * 1.5 + (mu[:N] * .16 + fx[:N] * .42) * duck
y = np.tanh(y * 1.15) * .84; y[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))
sf.write(f"{P}/audio/mix.wav", np.column_stack([y, y]), SR, subtype="PCM_16"); print(c)
