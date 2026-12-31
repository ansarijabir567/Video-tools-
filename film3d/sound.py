#!/usr/bin/env python3
"""Sound for the 3D sample. Usage: sound.py EP01_WORK_DIR OUT_DIR
Cuts the finished ElevenLabs lines out of EP01_WORK_DIR/audio/voice.wav, adds OUT_DIR/scream.mp3, and synthesises music and effects.
Writes OUT_DIR/mix.wav and OUT_DIR/data.json (mouth levels at 60 per second, caption lines) for src/film.js."""
import json, sys
import numpy as np, soundfile as sf
E, O = sys.argv[1:3]; SR = 48000; D = 21.3; N = int(D * SR); rng = np.random.default_rng(3)
def rs(x, a): return np.interp(np.arange(0, len(x) * SR / a) * a / SR, np.arange(len(x)), x)
v, a = sf.read(f"{E}/audio/voice.wav"); v = v if v.ndim == 1 else v.mean(1); L = {l["id"]: l for l in json.load(open(f"{E}/timeline.json"))["lines"]}
take = lambda i: rs(v[int((L[i]["start"] - .03) * a):int((L[i]["end"] + .05) * a)], a)
s, b = sf.read(f"{O}/scream.mp3"); s = rs(s if s.ndim == 1 else s.mean(1), b); e = np.convolve(abs(s), np.ones(480) / 480, "same"); k = np.where(e > .04 * e.max())[0]; s = s[k[0]:k[-1]]
PLAN = [("n1", .3, "fx", "रात के बारह बजे|जो हँसता है,|उसकी खिड़की से|ये आता है!"), ("m3", 5.45, "laugh", ""), ("s0", 10.2, "devil", "मु हा हा हा!"), ("s1", 13.0, "devil", "तू हँसा!|अब तेरा आधा|शरीर मेरा!"), ("yell", 15.93, "mastu", "दादाजीईई!"), ("d2", 18.72, "dada", "चुप! सो जा!")]
voc = np.zeros((N, 2)); env = {}; lines = []
def put(B, x, at, g=1., pan=0.):
    i = int(at * SR); x = x[:max(0, len(B) - i)]; p = (pan + 1) * np.pi / 4; B[i:i + len(x)] += np.outer(x, [np.cos(p), np.sin(p)]) * g * 1.414
for i, at, who, txt in PLAN:
    x = s if i == "yell" else take(i); x = x / np.sqrt(np.mean(x[abs(x) > .02 * abs(x).max()] ** 2)) * (.13 if i == "yell" else .115); print(i, at, round(at + len(x) / SR, 2))
    if i == "d2": x = np.convolve(x, np.ones(5) / 5, "same")
    put(voc, x, at, .8, {"dada": -.45}.get(who, 0)); lines.append(dict(text=txt, start=at, end=at + len(x) / SR - .05))
    h = SR // 60; m = np.sqrt(np.mean(x[:len(x) // h * h].reshape(-1, h) ** 2, 1)); m = np.convolve(m, [.25, .5, .25], "same"); m = np.clip(m / np.percentile(m, 92), 0, 1) ** .75; z = env.setdefault(who, [0] * int(D * 60)); o = round(at * 60)
    for j, q in enumerate(m[:len(z) - o]): z[o + j] = round(float(q), 3)
json.dump(dict(env=env, lines=lines), open(f"{O}/data.json", "w"), ensure_ascii=False)
# ---- instruments
T = lambda d: np.arange(int(d * SR)) / SR; hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def noise(d, lo, hi): n = int(d * SR); X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); X[(f < lo) | (f > hi)] = 0; y = np.fft.irfft(X, n); return y / abs(y).max()
def bell(m, d=2., r=2.5): t = T(d); return sum(q * np.sin(2*np.pi*hz(m)*k*t) * np.exp(-t*r*k**.6) for k, q in ((1, 1), (2.01, .5), (2.76, .4), (5.4, .12)))
def pluck(m, d=.5): t = T(d); return (np.sin(2*np.pi*hz(m)*t) + .35*np.sin(4*np.pi*hz(m)*t)) * np.exp(-t*9) * np.minimum(1, t/.004)
def boom(d=2.2, f=40, r=2.4): t = T(d); return np.sin(2*np.pi*(f*t + 4*(1 - np.exp(-t*26)))) * np.exp(-t*r) + .45*noise(d, 40, 900)*np.exp(-t*13)
def stab(ms, d, att=.02, rel=.5, trem=0):
    t = T(d); y = sum(sum(np.sin(k*(2*np.pi*hz(m + c)*t + .2*np.sin(33*t + m))) / k**1.5 for k in range(1, 9)) for m in ms for c in (-.07, 0, .08)); return y / (3*len(ms)) * np.minimum(1, t/att) * np.minimum(1, (d - t)/rel) * (1 - trem*.5*(1 + np.sin(2*np.pi*11*t)))
def whoosh(d, lo=300, hi=5000, pk=.6): t = T(d)/d; return noise(d, lo, hi) * np.where(t < pk, (t/pk)**2.5, ((1 - t)/(1 - pk))**1.5)
def creak(d): t = T(d); f = 310 + 160*np.sin(2*np.pi*.8*t) + 60*np.sin(2*np.pi*7*t); return np.sign(np.sin(2*np.pi*np.cumsum(f)/SR)) * (.4 + .6*(np.sin(2*np.pi*31*t) > 0)) * np.sin(np.pi*t/d)
def flap(d, r=9): t = T(d); return noise(d, 90, 1800) * np.maximum(0, np.sin(2*np.pi*r*t))**3 * np.sin(np.pi*t/d)
mu = np.zeros((N, 2)); fx = np.zeros((N, 2)); amb = np.zeros((N, 2)); t = np.arange(N) / SR
g = np.interp(t, [0, 2, 3.2, 4.8, 5.0, 7.3, 7.93, 7.96, 9.4, 12, 18.5, 21.0, 21.3], [.6, .6, 1.2, .8, .1, .12, .35, 1.6, .9, .5, .28, .25, 0])
for c in (0, 1): amb[:, c] += noise(D, 80, 750)[:N] * g * (.6 + .4*np.sin(2*np.pi*(.21 + .05*c)*t + c)) * .17
put(amb, np.sin(2*np.pi*4200*t) * (np.sin(2*np.pi*17*t) > .2) * (np.sin(2*np.pi*.9*t) > 0) * np.interp(t, [0, 4.8, 5, 19.5, 19.7, 21.1, 21.3], [1, 1, .12, .12, 1.5, 1.5, 0]), 0, .02, .5)
# roof: low drone, music box; lift through the lane; hit on the cut
put(mu, stab((33, 40, 45), 5.0, .3, .3), 0, .42); put(mu, boom(), .02, .5); put(fx, flap(1.2, 7), .7, .28); put(mu, stab((57, 60, 63, 68), 1.0, .01, .8), 1.12, .22); put(fx, boom(1.2, 60, 5), 1.15, .35)
for i, m in enumerate((76, 72, 71, 68, 76, 77, 75, 68)): put(mu, bell(m), .35 + i*.56, .085, -.4 + .1*i)
put(fx, whoosh(1.5, 200, 3500, .55), 2.55, .5, .1); put(fx, flap(2.2, 6), 2.6, .3, -.2); put(mu, stab((57, 60, 64, 69), 2.7, 2.2, .25, .5), 2.15, .3); put(fx, whoosh(.5, 300, 7000, .8), 4.05, .6); put(mu, stab((56, 62, 68, 74), .55, .01, .3, .5), 4.42, .45); put(fx, boom(.7, 60, 6), 4.42, .5)
# laugh: cheeky plucks, then silence before the window
for i, m in enumerate((57, 64, 60, 64, 57, 63, 60, 56, 57, 64)): put(mu, pluck(m), 5.05 + i*.2, .16, -.3 if i % 2 else .3)
for i in range(6): put(amb, noise(.03, 2500, 7000) * np.exp(-T(.03)*150), 5.0 + i*.5, .09, .4)
put(mu, stab((33, 34), 1.0, .5, .05), 7.0, .3); put(fx, creak(.5), 7.36, .03)
for k in np.arange(7.42, 7.93, .055): put(fx, noise(.05, 200, 2600) * np.exp(-T(.05)*70), k, .3, rng.uniform(-.4, .4))
put(fx, boom(2.4, 46, 2.6), 7.95, .95); put(fx, noise(.5, 700, 7000) * np.exp(-T(.5)*11), 7.95, .5); put(fx, whoosh(1.3, 200, 4000, .15), 7.95, .55); put(mu, stab((45, 51, 57, 60, 63), 1.35, .01, .9, .4), 7.96, .5); put(fx, flap(1.6, 9), 8.0, .3, .3)
put(fx, whoosh(.7, 300, 6000, .85), 8.32, .6); put(fx, boom(.7, 75, 8), 9.0, .55); put(fx, creak(.3), 9.05, .025); put(mu, stab((44, 45), .75, .5, .05, .6), 8.72, .28)
put(fx, whoosh(.36, 400, 6000, .7), 9.4, .5); put(fx, boom(2.6, 36, 2.2), 9.72, 1.15); put(mu, stab((33, 39, 45, 51), 1.3, .01, 1.), 9.72, .55); put(fx, noise(.7, 90, 700) * np.exp(-T(.7)*6), 9.74, .35); put(fx, flap(.7, 10), 10.3, .25)
# menace: pulsing low strings under the laugh and the threat
for i in range(11): put(mu, stab((33, 45) if i % 4 else (32, 44), .3, .01, .15), 10.25 + i*.5, .4)
for at, ms in ((10.2, (57, 60, 63)), (13.0, (56, 59, 62)), (14.1, (57, 60, 63, 66))): put(mu, stab(ms, 1.6, .25, .7, .5), at, .22)
put(fx, whoosh(.3, 500, 6000), 13.0, .4, .2); put(mu, stab((69, 70, 75), 1.0, .85, .05, .7), 15.0, .3); put(fx, boom(.6, 52, 9), 15.1, .4); put(fx, boom(.6, 52, 9), 15.45, .4); put(fx, boom(.6, 52, 9), 15.7, .45)
put(mu, stab((57, 63, 69, 72, 75), 2.5, .01, .15, .6), 15.93, .4); put(fx, boom(1.4, 50, 4), 15.93, .6)
# the gag: everything stops dead, two plucks, crickets
put(fx, noise(.12, 300, 5000) * np.linspace(1, 0, int(.12*SR)), 18.45, .3); put(mu, pluck(52), 19.8, .3, -.2); put(mu, pluck(45), 20.1, .32, .2); put(mu, pluck(33, .9), 20.85, .45)
ms = np.sqrt(np.convolve(voc.mean(1)**2, np.ones(4800)/4800, "same")); duck = 1 - .5*np.clip(ms/.05, 0, 1); wet = voc*0
for d, q in ((.09, .16), (.17, .1), (.29, .06)): k = int(d*SR); wet[k:] += voc[:-k, ::-1] * q
y = voc*1.35 + wet + (mu*.5 + fx*.42)*duck[:, None] + amb*duck[:, None]; y = np.tanh(y*1.1); y *= .9/abs(y).max(); y[-int(.15*SR):] *= np.linspace(1, 0, int(.15*SR))[:, None]; sf.write(f"{O}/mix.wav", y, SR)
