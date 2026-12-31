#!/usr/bin/env python3
"""Episode 2 sound, calm version: one low bed, one tune, a few real effects, silence before each big moment.
Usage: ep02/mix.py WORK_DIR SOUNDS_DIR OUT.wav   (run from film3d/; WORK_DIR as for sound.py, SOUNDS_DIR from pipeline/episode_sounds.py)"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); from inst import *
E, B, OUT = sys.argv[1:4]; plan = json.load(open("ep02/plan.json")); D = plan["end"]; c = plan["cue"]; N = int(D*SR); t = np.arange(N)/SR
dB = lambda v: 10**(v/20); q = lambda *p: np.interp(t, *zip(*p))[:, None]
def load(n):
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{B}/{n}.mp3", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, "<f4").reshape(-1, 2).astype(float); return x
def level(x, h=.1): h = int(h*SR); m = (x**2).mean(1); return np.sqrt(np.convolve(m, np.ones(h)/h, "same").max())
v, a = sf.read(f"{E}/audio/voice.wav"); v = v if v.ndim == 1 else v.mean(1); L = {l["id"]: l for l in json.load(open(f"{E}/timeline.json"))["lines"]}
voc, fx = np.zeros((N, 2)), np.zeros((N, 2)); V = .124
for i, at, who, _ in plan["lines"]:
    x = rs(v[int((L[i]["start"] - .03)*a):int((L[i]["end"] + .05)*a)], a); x = x/np.sqrt(np.mean(x[abs(x) > .02*abs(x).max()]**2))*(.135 if i == "p4" else V/.8); put(voc, x, at, .8, {"babu": -.25, "mummy": .15}.get(who, 0))
def hit(n, at, g, out=.3, cut=None, start=0):
    """One effect with its loudest moment g dB above the voice; `out` is the fade at its end."""
    x = load(n)[int(start*SR):]; x = x[:int(cut*SR)] if cut else x; x = x/level(x)*V*dB(g); k = int(out*SR); x[-k:] *= np.linspace(1, 0, k)[:, None]; k = int(at*SR); y = x[:max(0, N - k)]; fx[k:k + len(y)] += y
hit("door", c["door"] - .1, 3, .3, .7); hit("door", c["door"] + .1, 1, .9, None, 1.2); hit("thud", c["door"], 0); hit("thud", c["push"], -3); hit("fall", c["fall"] - .1, 1); hit("thud", c["land"] - .02, 6); hit("stamp", 26.92, 5)
hit("gate", c["gate"], 6, 1.5); hit("slap", c["swat"] - .3, 4); hit("snap", c["drop"] + .42, -8); hit("snap", c["snap"], 3); hit("run", c["loop"] + .95, -1); hit("thud", c["loop"] + 2.25, 2); hit("evil", c["loop"] + 8.55, 6, 1)
# the bed never stops, except for the breath before a big moment
bed = load("bed"); f = SR; one = bed[:-f].copy(); r = np.linspace(0, 1, f)[:, None]; one[:f] = one[:f]*np.sqrt(r) + bed[-f:]*np.sqrt(1 - r); bed = np.tile(one, (int(D*SR/len(one)) + 2, 1))[:N]; bed /= np.sqrt((bed**2).mean())
mus = load("music"); mus = np.pad(mus, ((0, max(0, N - len(mus))), (0, 0)))[:N]; mus /= np.sqrt((mus**2).mean())
def hush(*spans):
    """1 everywhere, 0 inside the spans: (from, to, fade back)."""
    y = np.ones(N)
    for x0, x1, back in spans: y = np.minimum(y, np.interp(t, [x0 - .12, x0, x1, x1 + back], [1, 0, 0, 1]))
    return y[:, None]
X = c["loop"]; silent = hush((c["door"] - .4, c["door"], .5), (c["gate"] - .45, c["gate"], .6), (c["snap"] + .05, c["back"] + .55, .7), (X + 2.3, X + 4.75, .6), (X + 8.1, X + 8.55, .3))
tune = np.minimum(silent, hush((c["alarm"], c["arrive"], 2.5), (X + 8.05, D + 1, 1)))
speak = np.sqrt(np.convolve((voc**2).mean(1), np.ones(9600)/9600, "same")); speak = np.clip(speak/.05, 0, 1)[:, None]
bed = bed*V*q((0, dB(-13)), (c["door"], dB(-13)), (c["door"] + .5, dB(-9)), (c["alarm"], dB(-10)), (c["gate"] + 1, dB(-7)), (c["night"], dB(-12)), (c["back"], dB(-13)), (X + 8.4, dB(-13)), (X + 8.6, dB(-7)), (D, dB(-7)))*silent*(1 - .3*speak)
mus = mus*V*dB(-10)*tune*(1 - .62*speak)
wet = voc*0; hall = q((0, .4), (c["land"], .4), (c["land"] + .05, 1.3), (c["back"] - .1, 1.3), (c["back"], .4))
for d_, g in ((.09, .13), (.17, .08), (.29, .05)): k = int(d_*SR); wet[k:] += voc[:-k, ::-1]*g
y = voc + wet*hall + fx*(1 - .5*speak) + bed + mus; y *= .8/abs(y).max(); y[-4800:] *= np.linspace(1, 0, 4800)[:, None]; sf.write(OUT, y, SR)
for n, s in (("voice", voc), ("bed", bed), ("music", mus), ("effects", fx)): print(n, *(f"{20*np.log10(np.sqrt((s[int(k*SR):int((k + 4)*SR)]**2).mean()) + 1e-6):.0f}" for k in range(0, int(D) - 3, 4)))
