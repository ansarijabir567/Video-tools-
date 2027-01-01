#!/usr/bin/env python3
"""Episode 3 sound: one deep bed, one tune, few real effects, silence before each big moment.
Usage: ep03/mix.py WORK_DIR SOUNDS_DIR OUT.wav  (run from film3d/, after ep03/data.py)"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
sys.path[:0] = [os.getcwd(), "ep03"]; from inst import *; from edit import film, total
E, B, OUT = sys.argv[1:4]; plan = json.load(open("ep03/plan.json")); F = lambda x: film(plan, x); D = total(plan); c = plan["cue"]; N = int(D*SR); t = np.arange(N)/SR; V = .124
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
hit("thunder", .12, 2, 1.2); hit("thunder", 1.8, -5, 1.2); hit("slam", 8.45, -3, .6, 1.2); hit("tick", 23.9, -8, .2, .9, 0, False)
hit("bonk", c["lamp"] + .08, -7); hit("tick", 36.1, -7, .3, 2.2, 0, False); hit("drip", "drop+0.8", 1)
hit("reveal", c["horns"], 1, 1.5, 3); hit("rush", 51.05, 0, .4); hit("power", 51.8, 1, .5)
hit("fly", "dive+1.0", 0, .5); hit("rush", "dive+2.1", -2, .3)
hit("bonk", "sky+0.28", -9); hit("burst", "sky+1.58", 3, .5); hit("fly", "sky+2.5", -2, .5); hit("power", "sky+3.3", -5, .5); hit("fly", "sky+4.5", -4, .5); hit("rush", "sky+6.7", -5, .4); hit("fly", "sky+7.1", -8, .5)
hit("swing", "sky+11.67", 2, .1); hit("bonk", "sky+11.77", 7); hit("thunder", "sky+11.78", -1, 1); hit("comet", "sky+13.2", -3, .3); hit("burst", "sky+14.2", 0, .4); hit("slam", c["slam"], 6, .5); hit("bonk", 56.05, -9)
hit("ring", c["ring"], -2, .15, 1.75, 0, False); hit("thunder", 70.0, -1, 1.5); hit("reveal", c["eyes"], 2, .6)
hit("bonk", "cta+2.15", -10); hit("bonk", "cta+3.05", -10); hit("reveal", "cta+5.5", -1, .6, 1.6); hit("swing", "cta+5.9", -6, .1)
def loop(n):
    x = load(n); f = SR; o = x[:-f].copy(); r = np.linspace(0, 1, f)[:, None]; o[:f] = o[:f]*np.sqrt(r) + x[-f:]*np.sqrt(1 - r); x = np.tile(o, (N//len(o) + 2, 1))[:N]; return x/np.sqrt((x**2).mean())
def hush(*spans):
    y = np.ones(N)
    for a, b, back in spans: a, b = F(a), F(b); y = np.minimum(y, np.interp(t, [a - .15, a, b, b + back], [1, 0, 0, 1]))
    return y[:, None]
mus = load("music"); k0 = int((F(plan["end"]))*SR); mus = np.concatenate([np.pad(mus, ((0, max(0, k0 - len(mus))), (0, 0)))[:k0], mus[int(8*SR):int(16*SR)]]); mus = np.pad(mus, ((0, max(0, N - len(mus))), (0, 0)))[:N]; mus /= np.sqrt((mus**2).mean())
still = .22 + .78*hush((36.1, 38.3, .5), (47.95, c["horns"] - .03, .1), ("sky+11.45", "sky+11.73", .1), (c["slam"] + .75, 56.5, .8), (61.6, 63.9, .7), (67.15, 67.9, .6), (c["eyes"] - .55, c["eyes"] - .02, .08))
tune = np.minimum(still, hush((46.6, 56.6, 1.5), (61.5, plan["end"] - .1, .4)))
sp = np.sqrt(np.convolve((voc**2).mean(1), np.ones(9600)/9600, "same")); sp = np.clip(sp/.05, 0, 1)[:, None]
bed = loop("bed")*V*q((0, dB(-9)), (2, dB(-12)), (15.5, dB(-13)), (47, dB(-10)), (48.4, dB(-5)), ("sky+12", dB(-8)), (55.3, dB(-8)), (56.6, dB(-16)), (61, dB(-15)), (64, dB(-9)), (71, dB(-7)), (75, dB(-5)), (plan["end"], dB(-5)), ("cta+0.3", dB(-15)))*still*(1 - .3*sp)
mus = mus*V*q((0, dB(-9)), (47, dB(-9)), (56, dB(-9)), (plan["end"], dB(-9)))*tune*(1 - .6*sp)
m2 = load("music2"); m2 /= np.sqrt((m2[:int(10*SR)]**2).mean()); k = int((F("sky+11.75") - 10.52)*SR); ch = np.zeros((N, 2)); ch[k:k + len(m2)] = m2[:N - k]; ch[k:k + 4800] *= np.linspace(0, 1, 4800)[:, None]; mus = mus + ch*V*dB(-5)*(1 - .5*sp)*hush(("sky+11.45", "sky+11.73", .04))  # the chase: its last hit lands on the blow
wet = voc*0; hall = q((0, .35), (48.3, .35), (48.5, 1.3), ("sky+1.5", .9), ("sky+14", .9), (55.5, .35), (67, .5), (71.3, 1.2), (plan["end"] - .1, 1.4), ("cta+0.05", .35))
for d, g in ((.09, .13), (.17, .08), (.29, .05)): k = int(d*SR); wet[k:] += voc[:-k, ::-1]*g
y = voc + wet*hall + fx*(1 - .4*sp) + bed + mus; y = np.tanh(y*1.15)/1.15; y *= .85/abs(y).max(); y[-2400:] *= np.linspace(1, 0, 2400)[:, None]; sf.write(OUT, y, SR)
for n, s in (("voice", voc), ("bed", bed), ("music", mus), ("effects", fx)): print(f"{n:8}", *(f"{20*np.log10(np.sqrt((s[int(k*SR):int((k + 4)*SR)]**2).mean()) + 1e-5):4.0f}" for k in range(0, int(D) - 3, 4)))
