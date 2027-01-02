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
f = lambda i, k: c[i] + (e[i] - c[i])*k
door = c["p0"] + 1.05; sit = c["a1"] - .12; hot = e["a1"] + .1; touch = c["n3"] - .08; ins = c["n4"] - .15; wat = c["n5"] - .12; ac = c["n9"] - .15; boom = e["a4"] - .3
start = c["p0"] - .45; hit("reveal", .12, -5, .6); hit("burst", f("s0", .33), -6, .5); hit("swing", start - .05, -4, .3); hit("rush", start - .1, -8, .3); hit("door", door + .1, -4, .4, 1.4); hit("rush", door + .55, -13, .6); hit("comet", door + .9, -14, .6); pop(sit + .1, 420, -8)
[hit("tick", hot + .25 + i*.17, -13, .05, .12) for i in range(8)]; hit("bonk", c["n1"] - .08, -9); hit("swing", c["n2"] - .55, -9, .2)
hit("burst", touch, -7, .5); hit("bonk", touch + .12, -8); pop(ins + .1, 520, -6); pop(f("n4", .02), 640, -9); [pop(f("n4", .24) + i*.1, 420 - 60*i, -7) for i in range(3)]
a4 = f("n4", .5); cyc = (c["k1"] - .14 - a4)/2
for i in (0, 1): [pop(a4 + cyc*(i + .1 + .05*j), 600 + 90*j, -12) for j in range(3)]; hit("fly", a4 + cyc*(i + .45), -12, .3); hit("swing", a4 + cyc*(i + .74), -7, .3)
hit("rush", wat + .5, -11, .6); pop(c["n6"] - .1, 380, -6); hit("reveal", c["n7"] + .1, -11, .6); hit("power", f("n7", .6), -14, .5); pop(c["a3"] - .15, 560, -9); [pop(x, 95, 0) for b in range(5) for x in (c["k1"] + .05 + b*.667, c["k1"] + .24 + b*.667)]; hit("fly", f("k1", .5), -10, .5); pop(f("s0", .34), 760, -6); pop(f("s0", .52), 420, -6); pop(c["r1"] - .1, 640, -8); pop(hot + .05, 500, -7); pop(hot + .75, 820, -6); pop(c["n7"] + .1, 600, -8); hit("rush", ac + .6, -11, .7); pop(c["n9"] + 1.3, 380, -7); pop(c["n9"] + 2.05, 700, -6); hit("fly", ac + 1.2, -8, .5)
pop(c["a4"] - .05, 760, -6); hit("rush", boom - .5, -6, .3); hit("slam", boom, 6, .7); hit("gate", boom + .1, 1, 1.2, 2.6); hit("bonk", boom + .9, -6); pop(c["m2"] - .02, 820, -7); hit("swing", c["m2"] + .5, -4, .2); [pop(x, w, -12) for x, w in ((c["h8"] - .25, 480), (f("h8", .45), 620), (f("h8", .66), 760))]
# water: filling, sloshing, pouring, draining
def noise(lo, hi): w = band(rg.standard_normal((N, 2)), lo, hi); return w/np.sqrt((w**2).mean())
bub = np.zeros(N)
for A, Z, m, g in ((wat, f("n5", .26), 60, 1), (f("n5", .36), f("n5", .46), 22, 1), (f("n5", .6), f("n5", .82), 70, 1.3), (c["n7"], c["a3"], 60, .5), (ac + .3, e["n9"] + .3, 90, 1)):
    for a in rg.uniform(A, Z, m): x = np.arange(int(.06*SR))/SR; z = rg.uniform(300, 900); y = np.sin(2*np.pi*(z*x + z*6*x**2))*np.exp(-x*60)*g; k = int(a*SR); bub[k:k + len(y)] += y[:N - k]
fx += bub[:, None]*V*.3
fx += noise(500, 3200)*V*q((0, 0), (wat - .01, 0), (wat + .2, .1), (f("n5", .24), .03), (f("n5", .6), .03), (f("n5", .64), .13), (f("n5", .78), .12), (f("n5", .84), .02), (ac + .2, .02), (ac + .5, .14), (e["n9"], .12), (e["n9"] + .4, 0), (D, 0))
fx += noise(250, 1500)*V*q((0, 0), (door, 0), (door + .5, .2), (sit, .08), (hot, .06), (touch - .9, .04), (touch - .8, 0), (ins, .06), (wat - .1, .05), (wat, 0), (D, 0))
near = np.interp(t, [0, door, door + .3, touch - 1, touch - .9, ins, c["k1"] - .2, c["k1"], wat - .1, wat, f("n7", .5), f("n7", .6), e["n7"], e["n7"] + .4, D], [.05, .05, .1, .1, .5, .3, .3, .5, .35, .05, .05, .3, .3, .08, .05]); ph = 2*np.pi*50*t; fx += ((np.sin(ph) + .6*np.sin(2*ph) + .3*np.sin(4*ph) + .15*np.sin(7*ph))*(.75 + .25*np.sin(ph/5))*near*V*.3)[:, None]
def loop(n): x = load(n); f = SR; o = x[:-f].copy(); r = np.linspace(0, 1, f)[:, None]; o[:f] = o[:f]*np.sqrt(r) + x[-f:]*np.sqrt(1 - r); x = np.tile(o, (N//len(o) + 2, 1))[:N]; return x/np.sqrt((x**2).mean())
def hush(*S):
    y = np.ones(N)
    for a, b, back in S: y = np.minimum(y, np.interp(t, [a - .15, a, b, b + back], [1, 0, 0, 1]))
    return y[:, None]
sp = np.clip(np.sqrt(np.convolve((voc**2).mean(1), np.ones(9600)/9600, "same"))/.05, 0, 1)[:, None]; still = .08 + .92*np.interp(t, [0, start, start + .3], [0, 0, 1])[:, None]*hush((hot + .1, c["n1"] + .2, .2), (touch - .25, touch + .5, .3), (e["n5"] + .02, e["n6"] + .1, .1), (boom - .28, boom, .8), (c["h8"] - .3, D, .1))
mus = loop("music")*V*dB(-7)*still*hush((ins, wat - .2, .5), (ac, e["n9"], .5), (boom - .3, boom + 1, .6))*(1 - .55*sp)
def ride(src, a, b, g):
    x = load("music2"); x /= np.sqrt((x[:int(10*SR)]**2).mean()); a, b = int(a*SR), int(b*SR); x = x[int(src*SR):][:b - a].copy(); n = 12000; x[:n] *= np.linspace(0, 1, n)[:, None]; x[-n:] *= np.linspace(1, 0, n)[:, None]; y = np.zeros((N, 2)); y[a:a + len(x)] = x; return y*V*dB(g)*(1 - .5*sp)
mus = mus + ride(3, ins - .1, wat - .1, -10) + ride(0, ac - .1, c["a4"] - .2, -8)
mus = mus + ride(0, c["h8"] - .25, D, -4); [hit("swing", c["h8"] + .3 + .84*i, -11, .15) for i in range(6) if c["h8"] + .5 + .84*i < D]
bed = loop("bed")*V*q((0, dB(-6)), (start - .1, dB(-5)), (start + .2, dB(-20)), (hot, dB(-18)), (hot + .5, dB(-10)), (c["n1"], dB(-14)), (touch, dB(-14)), (ins, dB(-22)), (D, dB(-22)))*(1 - .3*sp)
y = voc + fx*(1 - .5*sp) + bed + mus; y = np.tanh(y*1.15)/1.15; y *= .85/abs(y).max(); y[-4800:] *= np.linspace(1, 0, 4800)[:, None]; sf.write(OUT, y, SR)
for n, x in (("voice", voc), ("bed", bed), ("music", mus), ("effects", fx), ("all", y)): print(f"{n:8}", *(f"{20*np.log10(np.sqrt((x[int(k*SR):int((k + 2)*SR)]**2).mean()) + 1e-5):.0f}" for k in range(0, int(D) - 1, 2)))
