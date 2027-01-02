#!/usr/bin/env python3
"""Sound for "पापा का जुगाड़" 1. Usage: jugaad01/mix.py WORK_DIR SOUNDS_DIR OUT.wav (from film3d/, after data.py). Effects are the Masti Nagar files, reused; the machine is made here."""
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
dh = e["h3"] - c["h3"]; suck = c["h3"] + dh*.74; comp = c["h4"] + 1; sq = e["h4"] - .25; out = c["h5"] + 1.5; boom = e["a4"] - .3
pop(c["h1"] - .12, 420, -4); pop(c["h1"] - .02, 620, -5); hit("fly", c["h2"] + .9, -6, .4); [pop(x, f, -12) for x, f in ((c["h2"] - .2, 700), (c["a2"] + .9, 560), (c["h6"] - .1, 760), (c["h8"] - .25, 480), (c["h8"] + 1.1, 620), (c["h8"] + 1.7, 760))]
hit("rush", suck + .05, -1, .4); hit("comet", suck + .9, -7, .4); hit("slam", comp, -3, .4); hit("power", sq - .1, -3, .5); hit("burst", out - .9, -5, .5); hit("fly", out + .5, -3, .5); hit("bonk", e["h5"] - 1.3, -8); hit("fly", c["h7"] + 1.9, -3, .5); hit("comet", e["h7"] - .6, -5, .5)
hit("swing", c["m1"] - .3, -6, .2); hit("slam", c["m1"], -4, .4); hit("rush", boom - .5, -6, .3); hit("slam", boom, 6, .7); hit("gate", boom + .1, 1, 1.2, 2.6); hit("bonk", boom + .9, -6); hit("swing", c["m2"] + .5, -4, .2); hit("reveal", c["h8"] + .3, -9, .8)
# the machine: liquid boiling in the pipe, the motor, the squeeze
bub = np.zeros(N)
for a in np.sort(rg.uniform(c["h3"] - .8, c["h4"] + .8, 150)):
    w = .5 + np.clip((a - c["h3"] - dh*.35)/(dh*.3), 0, 1)*.9; x = np.arange(int(.05*SR))/SR; f = rg.uniform(350, 950); y = np.sin(2*np.pi*(f*x + f*7*x**2))*np.exp(-x*70)*w; k = int(a*SR); bub[k:k + len(y)] += y
fx += bub[:, None]*V*.55
near = np.interp(t, [0, 1, c["h4"] - 1, comp, sq, c["h5"] + 1.5, out + 1.2, D], [.12, .12, .2, 1, 1.25, .5, .1, .08]); pit = np.interp(t, [comp, sq, sq + .5], [1, 1.5, 1]); ph = 2*np.pi*np.cumsum(50*pit)/SR; mot = (np.sin(ph) + .6*np.sin(2*ph) + .3*np.sin(4*ph) + .15*np.sin(7*ph))*(.75 + .25*np.sin(ph/5)); fx += (mot*near*V*.34)[:, None]
wind = band(rg.standard_normal((N, 2)), 300, 1600); fx += wind/np.sqrt((wind**2).mean())*V*q((0, dB(-22)), (c["h2"] + 1, dB(-20)), (c["h3"], dB(-15)), (suck, dB(-9)), (comp, dB(-22)), (out, dB(-26)), (c["h7"] + 2, dB(-20)), (e["h7"], dB(-24)), (D, dB(-40)))
def loop(n): x = load(n); f = SR; o = x[:-f].copy(); r = np.linspace(0, 1, f)[:, None]; o[:f] = o[:f]*np.sqrt(r) + x[-f:]*np.sqrt(1 - r); x = np.tile(o, (N//len(o) + 2, 1))[:N]; return x/np.sqrt((x**2).mean())
def hush(*S):
    y = np.ones(N)
    for a, b, back in S: y = np.minimum(y, np.interp(t, [a - .15, a, b, b + back], [1, 0, 0, 1]))
    return y[:, None]
sp = np.clip(np.sqrt(np.convolve((voc**2).mean(1), np.ones(9600)/9600, "same"))/.05, 0, 1)[:, None]; still = .1 + .9*hush((e["a1"] + .02, c["h1"] + .1, .1), (sq - .12, sq + .02, .05), (boom - .28, boom, .8), (e["a2"] - .9, c["h6"], .4))
mus = loop("music")*V*dB(-8)*still*hush((c["h3"] - .6, e["h4"], .6), (c["h7"] + 1.0, e["h7"], .5), (boom - .3, boom + 1, .6))*(1 - .55*sp)
def ride(src, a, b, g):
    x = load("music2"); x /= np.sqrt((x[:int(10*SR)]**2).mean()); a, b = int(a*SR), int(b*SR); x = x[int(src*SR):][:b - a].copy(); n = 12000; x[:n] *= np.linspace(0, 1, n)[:, None]; x[-n:] *= np.linspace(1, 0, n)[:, None]; y = np.zeros((N, 2)); y[a:a + len(x)] = x; return y*V*dB(g)*(1 - .5*sp)
mus = mus + ride(3, comp - .2, c["a2"] - .2, -7)*still + ride(0, c["h7"] + .9, c["m1"] - .3, -6)
bed = loop("bed")*V*q((0, dB(-18)), (c["h3"] - .8, dB(-16)), (c["h3"], dB(-8)), (suck, dB(-7)), (comp + .5, dB(-12)), (out, dB(-20)), (D, dB(-20)))*(1 - .3*sp)
wet = voc*0; inside = q((c["h3"] - .5, .1), (c["h3"] + .2, .9), (comp, 1.3), (c["h5"] + .8, 1.2), (out + .4, .1))
for x, g in ((.05, .2), (.09, .14), (.16, .09), (.27, .05)): k = int(x*SR); wet[k:] += voc[:-k, ::-1]*g
y = voc + wet*inside + fx*(1 - .35*sp) + bed + mus; y = np.tanh(y*1.15)/1.15; y *= .85/abs(y).max(); y[-4800:] *= np.linspace(1, 0, 4800)[:, None]; sf.write(OUT, y, SR)
for n, x in (("voice", voc), ("bed", bed), ("music", mus), ("effects", fx), ("all", y)): print(f"{n:8}", *(f"{20*np.log10(np.sqrt((x[int(k*SR):int((k + 2)*SR)]**2).mean()) + 1e-5):.0f}" for k in range(0, int(D) - 1, 2)))
