#!/usr/bin/env python3
"""Episode 2 sound: one deep bed, one tune, few real effects, silence before each big moment.
Usage: ep02/mix.py WORK_DIR SOUNDS_DIR OUT.wav  (run from film3d/, after ep02/data.py)"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
sys.path[:0] = [os.getcwd(), "ep02"]; from inst import *; from edit import film, total
E, B, OUT = sys.argv[1:4]; plan = json.load(open("ep02/plan.json")); F = lambda x: film(plan, x); D = total(plan); c = plan["cue"]; N = int(D*SR); t = np.arange(N)/SR; V = .124
dB = lambda v: 10**(v/20); q = lambda *p: np.interp(t, *zip(*((F(x), y) for x, y in p)))[:, None]
def load(n): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{B}/{n}.mp3", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, "<f4").reshape(-1, 2).astype(float)
def env(x, h=.06): h = int(h*SR); return np.sqrt(np.maximum(0, np.convolve((x**2).mean(1), np.ones(h)/h, "same")))
def soft(x, hz=6500):
    """Take the sting out: gentle roll-off of the top."""
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1/SR); return np.fft.irfft(X/np.sqrt(1 + (f/hz)**4)[:, None], len(x), axis=0)
voc = np.load(f"{E}/voc.npy"); voc *= V/.155; fx = np.zeros((N, 2))
def hit(n, at, g, out=.3, cut=None, start=0, peak=True):
    """One effect g dB above the voice; with peak=True its loudest moment falls on `at`, else it starts there."""
    x = soft(load(n))[int(start*SR):]; x = x[:int(cut*SR)] if cut else x.copy(); e = env(x); x = x/e.max()*V*dB(g); k = min(len(x), int(out*SR)); x[-k:] *= np.linspace(1, 0, k)[:, None]
    f = min(len(x), 480); x[:f] *= np.linspace(0, 1, f)[:, None]; k = int(F(at)*SR) - (int(e.argmax()) if peak else 0)
    if k < 0: x = x[-k:]; k = 0
    y = x[:max(0, N - k)]; fx[k:k + len(y)] += y
# the opening in the air
hit("thunder", "hook+0.1", -1, .8); hit("fly", "hook+1.2", -3, .5); hit("fly", "hook+3.3", 0, .4); hit("comet", "hook+4.9", -2, .3); hit("slam", "hook+5.5", -3, .5)
# the kitchen and the fall
hit("tick", .2, -9, .3, 2.4, 0, False); hit("slam", 3.1, -5, .4); hit("door", c["door"] + .1, 1, .6); hit("rush", c["door"] + .6, -4, .5); hit("bonk", c["pop"] + .1, -7); hit("bonk", c["push"], 3); hit("fly", c["fall"] + .5, 0, .5); hit("comet", c["fall"] + 1.6, -1, .3)
x = T(.55); put(fx, np.sin(2*np.pi*np.cumsum(np.interp(x, [0, .12, .2, .36, .55], [300, 1500, 500, 1300, 90]))/SR)*.25*np.exp(-x*3) + noise(.55, 500, 3500)[:len(x)]*np.interp(x, [0, .1, .2, .33, .55], [.3, 1, .25, .9, 0])*.5, F("stop+0"), .28)  # the record scratch: time stops
# the office
hit("slam", c["land"], 5, .6); hit("bonk", c["token"], -10); hit("stamp", 26.92, 5); hit("rush", c["alarm"] + .3, -3, .5); hit("gate", c["gate"] + .25, 4, 1)
for x in (32.6, 33.05, 33.5, 33.95): hit("slam", x, -4, .3, .9)
hit("swing", c["swat"] - .08, 0, .1); hit("bonk", c["swat"], 3); hit("power", c["drop"] + .3, -3, .6)
# the ride home
hit("burst", "sky+0.45", 3, .6); hit("fly", "sky+1.4", -1, .5); hit("fly", "sky+3.6", -6, .5); hit("rush", "sky+5.4", -5, .4); hit("fly", "sky+6.5", -2, .5); hit("snap", "sky+11.25", 3, .5); hit("comet", "sky+12.6", -1, .3); hit("slam", "sky+13.35", 2, .5)
# the next night
hit("rush", c["loop"] + 1.9, -2, .3); hit("slam", c["loop"] + 2.25, -1, .5); hit("bonk", c["loop"] + 5.0, -9); hit("reveal", c["loop"] + 8.55, 2, 1)
hit("bonk", "cta+2.1", -9); hit("bonk", "cta+3.1", -9); hit("stamp", "cta+6.15", 2)
def loop(n):
    x = load(n); f = SR; o = x[:-f].copy(); r = np.linspace(0, 1, f)[:, None]; o[:f] = o[:f]*np.sqrt(r) + x[-f:]*np.sqrt(1 - r); x = np.tile(o, (N//len(o) + 2, 1))[:N]; return x/np.sqrt((x**2).mean())
def hush(*spans):
    y = np.ones(N)
    for a, b, back in spans: a, b = F(a), F(b); y = np.minimum(y, np.interp(t, [a - .15, a, b, b + back], [1, 0, 0, 1]))
    return y[:, None]
S0, S1, X, Z = F("sky+0"), F("sky+13.4"), c["loop"], plan["end"]
mus = load("music"); mus = np.tile(mus, (int(D*SR/len(mus)) + 2, 1)); n0 = int(5.6*SR); mus = np.concatenate([np.zeros((n0, 2)), mus])[:N]; mus /= np.sqrt((mus**2).mean())
still = .22 + .78*hush((c["door"] - .45, c["door"], .4), (17.0, c["push"] - .03, .1), ("stop+0", "stop+0.35", .3), ("stop+3.6", "stop+3.95", .05), (c["gate"] - .5, c["gate"], .5), (c["swat"] + .1, 51.6, .5), ("sky+10.9", "sky+11.2", .1), (X + 2.35, X + 3.0, .5), (X + 8.05, X + 8.5, .1))
tune = np.minimum(still, hush(("hook+0", "hook+5.55", .5), (c["fall"] - .1, c["land"] + .1, .8), (c["alarm"] - .1, 34.3, 1.5), (57.0, X, .9), (X + 8.0, Z - .1, .5)))
sp = np.sqrt(np.convolve((voc**2).mean(1), np.ones(9600)/9600, "same")); sp = np.clip(sp/.05, 0, 1)[:, None]
bed = loop("bed")*V*q(("hook+0", dB(-9)), (0, dB(-12)), (c["door"], dB(-12)), (c["door"] + .5, dB(-8)), (c["land"], dB(-10)), (c["gate"] + 1, dB(-6)), (36, dB(-11)), (57, dB(-10)), (X, dB(-13)), (X + 8.4, dB(-10)), (X + 8.6, dB(-5)), (Z, dB(-5)), ("cta+0.3", dB(-15)))*still*(1 - .3*sp)
mus = mus*V*dB(-9)*tune*(1 - .6*sp)
def ride(src, at, end, g):
    """The chase tune from `src` seconds in, between two film times."""
    x = load("music2"); x /= np.sqrt((x[:int(10*SR)]**2).mean()); x = x[int(src*SR):].copy(); a, b = int(at*SR), int(end*SR); x = x[:b - a]; n = 2400; x[:n] *= np.linspace(0, 1, n)[:, None]; n = 12000; x[-n:] *= np.linspace(1, 0, n)[:, None]; y = np.zeros((N, 2)); y[a:a + len(x)] = x; return y*V*dB(g)*(1 - .5*sp)
mus = mus + ride(5.0, 0, 5.6, -5) + ride(0, S0 + 11.25 - 10.52, S1, -5)*hush(("sky+10.95", "sky+11.2", .04))  # its last hit lands on the snap
wet = voc*0; hall = q(("hook+0", .8), (0, .35), (c["fall"], .35), (c["fall"] + .1, 1.4), (57.1, 1.2), ("sky+0.1", .8), ("sky+13.3", .8), (X, .35), (Z - .1, .5), ("cta+0.05", 1.1))
for d, g in ((.09, .13), (.17, .08), (.29, .05)): k = int(d*SR); wet[k:] += voc[:-k, ::-1]*g
y = voc + wet*hall + fx*(1 - .4*sp) + bed + mus; y = np.tanh(y*1.15)/1.15; y *= .85/abs(y).max(); y[-2400:] *= np.linspace(1, 0, 2400)[:, None]; sf.write(OUT, y, SR)
for n, s in (("voice", voc), ("bed", bed), ("music", mus), ("effects", fx)): print(f"{n:8}", *(f"{20*np.log10(np.sqrt((s[int(k*SR):int((k + 4)*SR)]**2).mean()) + 1e-5):4.0f}" for k in range(0, int(D) - 3, 4)))
