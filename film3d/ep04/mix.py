#!/usr/bin/env python3
"""Sound for Episode 4. Usage: ep04/mix.py WORK_DIR SOUNDS_DIR OUT.wav (from film3d/, after data.py). A deep bed while it is scary, the fun tune when it turns funny, the chase tune on the plate, silence before each big moment."""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
sys.path[:0] = [os.getcwd()]; from inst import *
E, B, OUT = sys.argv[1:4]; d = json.load(open(f"{E}/data.json")); c, e, D = d["c"], d["e"], d["end"]; N = int(D*SR); t = np.arange(N)/SR; V = .124; dB = lambda v: 10**(v/20)
q = lambda *p: np.interp(t, *zip(*p))[:, None]; rg = np.random.default_rng(3)
def load(n): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{B}/{n}.mp3", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, "<f4").reshape(-1, 2).astype(float)
def env(x, h=.06): h = int(h*SR); return np.sqrt(np.maximum(0, np.convolve((x**2).mean(1), np.ones(h)/h, "same")))
def band(x, lo, hi): X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1/SR); w = 1/np.sqrt((1 + (lo/np.maximum(f, 1))**6)*(1 + (f/hi)**6)); return np.fft.irfft(X*(w if x.ndim == 1 else w[:, None]), len(x), axis=0)
voc = np.load(f"{E}/voc.npy")*V/.155; fx = np.zeros((N, 2))
def hit(n, at, g, out=.3, cut=None, start=0, peak=True, rate=1):
    x = band(load(n), 30, 6500)[int(start*SR):]; x = x[:int(cut*SR)] if cut else x.copy()
    if rate != 1: i = np.arange(0, len(x) - 1, rate); x = np.stack([np.interp(i, np.arange(len(x)), x[:, k]) for k in (0, 1)], 1)
    m = env(x); x = x/m.max()*V*dB(g); k = min(len(x), int(out*SR)); x[-k:] *= np.linspace(1, 0, k)[:, None]; f = min(len(x), 480); x[:f] *= np.linspace(0, 1, f)[:, None]; k = int(at*SR) - (int(m.argmax()) if peak else 0)
    if k < 0: x = x[-k:]; k = 0
    y = x[:max(0, N - k)]; fx[k:k + len(y)] += y
def pop(at, f, g=-10):
    """A round cartoon "bloop"."""
    x = np.arange(int(.13*SR))/SR; y = np.sin(2*np.pi*np.cumsum(f*(1 + 1.3*x/.13))/SR)*np.sin(np.pi*x/.13)**.7*V*1.6*dB(g); k = int(at*SR); y = y[:max(0, N - k)]; fx[k:k + len(y)] += y[:, None]
f = lambda i, k: c[i] + (e[i] - c[i])*k
pk = c["k1"] - .2; land = c["p1"] - .62; magic = c["u4"] - .3; slide = e["u4"] + .1; leap = e["u3"] + .12; bell = e["h1"] - .1; dark = e["h1"] + 1.25; giant = c["x1"] - .45; cta = c["s6"] - .2
for at, g in ((.0, -7), (e["s1"] + .05, -5)): hit("ring", at, g, .15, 1.3, 0, False)
hit("thunder", .3, -6, 1); hit("tick", c["f1"] + .2, -13, .2, 3.6, 0, False); hit("bonk", f("f1", .42), -9); hit("thunder", f("f1", .66), -4, 1.2); hit("reveal", c["k1"] - .15, -2, .8); pop(c["s2"] - .05, 620, -5); pop(e["s2"] + .05, 380, -8); hit("stamp", e["b1"] + .05, -5); hit("reveal", c["d1"] - .05, -7, .5, 1.2)
hit("swing", c["s3"] - .25, -6, .2); pop(c["u1"] - .1, 520, -7); pop(f("u1", .5), 640, -9); pop(c["s4"] - .05, 760, -8); hit("bonk", e["u2"] + .05, -7)
hit("plates", c["k2"] - .1, -9, .5, 1.3); hit("drip", f("k2", .55), -8); pop(f("k2", .74), 900, -5); pop(c["u3"] - .05, 480, -7); hit("swing", leap + .1, -2, .2); hit("rush", leap + .6, -4, .4); hit("plates", leap + .5, -5, .6)
hit("power", magic + .38, 0, .8); hit("burst", magic + .4, -5, .5); hit("rush", slide, -1, .4); hit("slide", slide, -5, .4, land - slide, 0, False); hit("fly", c["u5"] - .1, -6, .5); hit("fly", f("u5", .8), -5, .5)
hit("slam", land + .03, 5, .6); hit("plates", land + .25, -3, .6); hit("gate", land + .1, -6, 1, 1.6); pop(f("p1", .34), 560, -6); pop(f("p1", .64), 420, -6); hit("reveal", c["u6"] - .1, -5, .8); hit("thunder", f("u6", .62), 1, 1.3); hit("bonk", c["b2"] - .05, -8); hit("stamp", e["b2"] + .1, -3)
pop(c["u7"] - .05, 560, -9); pop(f("u7", .8), 760, -6)
for i in range(3): hit("bell", bell + .1 + i*.62, 1 - i, 1.5, None, 0, False)
hit("tick", dark + .1, -9, .2, c["g1"] - dark - .2, 0, False); hit("thunder", giant + .1, 3, 1.4); hit("growl", giant + .2, -7, .8, 2); hit("rush", cta, -5, .3); pop(f("s6", .5), 640, -4); pop(f("s6", .72), 820, -4); hit("growl", e["x2"] - .1, -4, .3); hit("ring", e["x2"] + .25, -5, .1, 1.0, 0, False)
def loop(n): x = load(n); f = SR; o = x[:-f].copy(); r = np.linspace(0, 1, f)[:, None]; o[:f] = o[:f]*np.sqrt(r) + x[-f:]*np.sqrt(1 - r); x = np.tile(o, (N//len(o) + 2, 1))[:N]; return x/np.sqrt((x**2).mean())
def hush(*S):
    y = np.ones(N)
    for a, b, back in S: y = np.minimum(y, np.interp(t, [a - .15, a, b, b + back], [1, 0, 0, 1]))
    return y[:, None]
sp = np.clip(np.sqrt(np.convolve((voc**2).mean(1), np.ones(9600)/9600, "same"))/.05, 0, 1)[:, None]
def ride(src, a, b, g):
    x = load("music2"); x /= np.sqrt((x[:int(10*SR)]**2).mean()); a, b = int(a*SR), int(b*SR); x = x[int(src*SR):][:b - a].copy(); n = 12000; x[:n] *= np.linspace(0, 1, n)[:, None]; x[-n:] *= np.linspace(1, 0, n)[:, None]; y = np.zeros((N, 2)); y[a:a + len(x)] = x; return y*V*dB(g)*(1 - .5*sp)
fun = np.interp(t, [0, e["s2"] - 1.1, e["s2"] - .9, c["b1"] - .2, c["b1"], c["d1"] - .1, c["d1"], c["u1"] - .1, c["u1"] + .1, leap, leap + .2, land + .9, land + 1.3, c["u6"] - .2, c["u6"] - .1, c["b2"] - .1, c["b2"] + .1, bell - .3, bell, D], [0, 0, 1, 1, .6, .6, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0])[:, None]
mus = loop("music")*V*dB(-7)*fun*(1 - .68*sp) + ride(0, magic + .3, land - .02, -6)
mus = mus + ride(0, cta + .1, c["x2"] - .25, -9)
bed = loop("bed")*V*q((0, dB(-5)), (c["k1"] - .5, dB(-3)), (c["s2"], dB(-16)), (c["d1"], dB(-8)), (c["u1"], dB(-20)), (magic, dB(-14)), (land, dB(-14)), (c["p1"] + 1, dB(-18)), (c["u6"], dB(-7)), (c["b2"], dB(-18)), (bell, dB(-16)), (dark, dB(-5)), (giant, dB(-3)), (cta, dB(-8)), (D, dB(-5)))*(1 - .6*sp)*hush((pk - .25, pk, .3), (magic + .1, magic + .33, .1), (land - .12, land, .2), (giant - .3, giant, .1))
wet = voc*0; hall = q((0, .4), (magic, .3), (slide, .9), (land, .9), (c["p2"] - .5, .9), (c["p2"] - .4, .2), (bell, .3), (dark, .9), (D, 1))
for d_, g in ((.09, .13), (.17, .08), (.29, .05)): k = int(d_*SR); wet[k:] += voc[:-k, ::-1]*g
y = voc + wet*hall + fx*(1 - .7*sp) + bed + mus; y = np.tanh(y*1.15)/1.15; y *= .85/abs(y).max(); y[-2400:] *= np.linspace(1, 0, 2400)[:, None]; sf.write(OUT, y, SR)
act = (sp[:, 0] > .9); w = 9600; r = [20*np.log10(np.sqrt((voc[k:k+w]**2).mean())/np.sqrt(((y - 0)[k:k+w]**2).mean()*0 + ((fx*(1 - .7*sp) + bed + mus)[k:k+w]**2).mean() + 1e-12)) for k in range(0, N - w, w) if act[k:k+w].all()]; print("voice over the rest dB: median %.1f, 10%% %.1f" % (np.median(r), np.percentile(r, 10)))
for n, x in (("voice", voc), ("bed", bed), ("music", mus), ("effects", fx)): print(f"{n:8}", *(f"{20*np.log10(np.sqrt((x[int(k*SR):int((k + 2)*SR)]**2).mean()) + 1e-5):.0f}" for k in range(0, int(D) - 1, 2)))
