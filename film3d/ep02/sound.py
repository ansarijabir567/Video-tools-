#!/usr/bin/env python3
"""Episode 2 sound. Usage: ep02/sound.py WORK_DIR OUT_DIR   (run from film3d/)"""
import base64, json, sys, os
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); from inst import *
E, O = sys.argv[1:3]; plan = json.load(open("ep02/plan.json")); D = plan["end"]; c = plan["cue"]; N = int(D*SR); t = np.arange(N)/SR
v, a = sf.read(f"{E}/audio/voice.wav"); v = v if v.ndim == 1 else v.mean(1); L = {l["id"]: l for l in json.load(open(f"{E}/timeline.json"))["lines"]}
voc, mu, fx, amb = (np.zeros((N, 2)) for _ in range(4)); env = {}; lines = []; S = []
for i, at, who, txt in plan["lines"]:
    x = rs(v[int((L[i]["start"] - .03)*a):int((L[i]["end"] + .05)*a)], a); x = x/np.sqrt(np.mean(x[abs(x) > .02*abs(x).max()]**2))*(.1 if i == "p4" else .115); put(voc, x, at, .8, {"babu": -.25, "mummy": .15}.get(who, 0)); d = len(x)/SR; S.append((i, at, at + d)); lines.append(dict(text=txt, start=at, end=at + d - .05))
    h = SR//60; m = np.sqrt(np.mean(x[:len(x)//h*h].reshape(-1, h)**2, 1)); m = np.convolve(m, [.25, .5, .25], "same"); m = np.clip(m/np.percentile(m, 92), 0, 1)**.75; o = round(at*60); z = env.setdefault(who, [0]*int(D*60 + 1))
    for j, q in enumerate(m[:len(z) - o]): z[o + j] = round(float(q), 3)
json.dump(dict(logo="data:image/png;base64," + base64.b64encode(open("../remotion/brand/logo.png", "rb").read()).decode(), env=env, lines=lines, cue=c, end=D), open(f"{O}/data.json", "w"), ensure_ascii=False)
print(*(f"{p[0]} {p[1]:.2f}-{p[2]:.2f} gap {q[1] - p[2]:.2f}" for p, q in zip(S, S[1:])), sep=" | ")

# ---- ambience: night kitchen, then the hum of the office
K0, K1, K2 = c["fall"], c["land"], c["back"]; q = lambda *p: np.interp(t, *zip(*p))
for k in (0, 1): amb[:, k] += (noise(D, 50, 220)[:N]*q((0, .5), (K0, .5), (K0 + .1, .1), (K2, .1), (K2 + .1, .5), (D, .5)) + noise(D, 40, 420)[:N]*q((0, 0), (K1, 0), (K1 + .2, .8), (K2 - .2, .8), (K2, 0)))*.12
for k in np.arange(.3, K0, 1.0): put(amb, noise(.025, 2600, 7000)*np.exp(-T(.025)*160), k, .1, .4)                    # clock
def sneak(x, y, g=.15, bpm=104, root=45, pat=(0, 12, 15, 12, 7, 12, 14, 11, 0, 12, 15, 19, 18, 14, 11, 7)):
    b = 30/bpm; i = 0
    while x + i*b < y: put(mu, pluck(root + pat[i % len(pat)]), x + i*b, g*(1 if i % 2 == 0 else .7), -.3 if i % 2 else .25); i += 1
def slide(a_, b_, d): z = T(d); return np.sin(2*np.pi*np.cumsum(np.interp(z, [0, d], [a_, b_]))/SR)*np.sin(np.pi*z/d)
def ding(m=88, g=.14, at=0): put(mu, bell(m, .9, 5), at, g)
def steps(x, y, n, g=.16): [put(fx, boom(.12, 150, 40), x + (y - x)*i/n, g, -.2 + .4*(i % 2)) for i in range(n)]
# 1 kitchen
put(mu, stab((33, 40, 45), 3.6, .02, .6), 0, .24); put(mu, stab((57, 60, 63, 68), 1.2, .01, 1.), 0, .16); steps(.3, 2.6, 5, .12); [put(mu, bell(m, 1.4, 2.5), .5 + i*.55, .07, -.4 + .2*i) for i, m in enumerate((76, 72, 71, 68, 76))]
put(fx, creak(.9), 2.0, .035, -.4); put(fx, boom(.5, 85, 11), 3.08, .4, -.4); sneak(3.75, c["door"] - .1, .15, 120, 45); steps(c["creep"], c["creep"] + 1.4, 6)
d = c["door"]; put(fx, whoosh(.7, 200, 5000, .25), d - .05, .5, -.3); put(fx, boom(1.6, 45, 3.5), d + .1, .7); put(mu, stab((45, 51, 57, 60, 63), 1.7, .01, 1.3, .4), d + .1, .42); sneak(7.4, 9.4, .13, 126, 43)
p = c["pop"]; put(fx, slide(300, 1000, .14), p, .28); put(mu, stab((56, 62, 68), .5, .01, .3), p + .08, .3); put(fx, boom(.4, 90, 10), p + .1, .4); put(mu, stab((33, 34, 45), 2.4, .4, .4, .6), 9.9, .24); ding(83, .1, 12.45); sneak(12.7, 14.6, .11, 108, 47); [ding(m, .1, 16.35 + i*.11) for i, m in enumerate((76, 80, 83))]
steps(16.45, 16.95, 5, .1); put(fx, slide(500, 1300, .3), 16.9, .12); h = c["push"]; put(fx, noise(.1, 400, 5000)*np.exp(-T(.1)*34), h, .8, -.3); put(fx, boom(.5, 80, 10), h, .6); put(fx, slide(1200, 300, .7), h + .15, .14); ding(93, .12, h + .5); ding(97, .1, h + .62)
# 2 the fall
put(fx, whoosh(2.7, 150, 5000, .8), K0 - .15, .7); put(mu, stab((45, 51, 57, 63), 2.4, .1, .1, .9), K0, .3); [put(mu, pluck(93 - i, .3), K0 + .05 + i*.085, .1, np.sin(i)) for i in range(27)]
# 3 the office
put(fx, boom(1.6, 42, 3), K1, 1.1); put(fx, noise(.4, 200, 4000)*np.exp(-T(.4)*12), K1, .5); [ding(86 + (i % 3)*3, .06, K1 + .15 + i*.16) for i in range(5)]; put(fx, bell(96, 1.4, 3), c["token"] - .12, .16); sneak(21.4, c["alarm"] - .15, .1, 96, 43, (0, 7, 12, 7, 3, 7, 12, 7, 0, 7, 11, 7, 2, 7, 11, 7))
for k in np.concatenate([np.arange(21.0, 21.6, .13), np.arange(24.0, 26.7, .15), np.arange(27.9, 29.2, .17)]): put(fx, noise(.025, 1500, 6000)*np.exp(-T(.025)*170), k + rng.uniform(0, .03), .16, -.5)   # typing
put(fx, noise(.09, 900, 7000)*np.exp(-T(.09)*40), 23.85, .4); ding(91, .1, 26.75)
A = c["alarm"]; x = T(2.6); put(fx, np.sign(np.sin(2*np.pi*np.cumsum(520 + 210*np.sin(2*np.pi*2.05*x))/SR))*np.interp(x, [0, .05, 1.6, 2.6], [1, 1, .5, 0]), A, .07); put(mu, stab((33, 45), 2.2, .01, .3, .9), A, .36); steps(A + .2, A + 1.9, 16, .22); put(fx, boom(.8, 60, 6), A, .6)
G = c["gate"]; put(fx, creak(.9), G, .05, .2); put(fx, boom(2.4, 38, 2.2), G + .1, 1.); put(mu, stab((33, 40, 45, 51, 57), 2.8, .05, 1.2, .4), G + .1, .5); [put(fx, boom(.9, 46, 6), k, .75) for k in (32.6, 33.05, 33.5, 33.95)]; put(mu, stab((44, 50, 56, 62), 1.0, .7, .1, .7), 33.4, .26)
put(mu, stab((38, 45, 50, 53, 57), .7, .01, .5), 36.6, .3); ding(88, .1, 37.95); [put(mu, stab((m, m + 3), .4, .02, .3), 38.0 + i*.2, .15) for i, m in enumerate((57, 56, 55))]
for i, ms in enumerate(((57, 60, 64), (53, 57, 60), (48, 55, 64), (55, 59, 62), (57, 60, 64))): put(mu, stab(ms, 1.15, .15, .4), 41.2 + i*1.05, .07)                                   # proud
[put(fx, whoosh(.32, 400, 7000, .6), k - .16, .5) for k in (c['night'],)]; [put(mu, pluck(m, .4), 41.3 + i*.2, .08, .3) for i, m in enumerate((69, 73, 76, 73, 69, 73, 76, 81))]; put(fx, boom(1.2, 45, 4), c['night'], .6); put(mu, bell(64, 1.2, 3), 28.7, .12); [put(fx, noise(.02, 1200, 5000)*np.exp(-T(.02)*200), 28.8 + i*.05, .3) for i in range(5)]
[put(fx, boom(.14, 140, 32), 39.9 + i*.13, .1, .5) for i in range(9)]; [put(mu, stab((m, m + 3), .5, .02, .4), 46.6 + i*.45, .13) for i, m in enumerate((60, 59, 57))]; sneak(48.3, c["swat"] - .15, .12, 118, 45)
put(fx, bell(100, .4, 9), c["phone"] + .15, .14); s_ = c["swat"]; put(fx, whoosh(.3, 500, 7000, .85), s_ - .24, .6); put(fx, noise(.12, 400, 6000)*np.exp(-T(.12)*32), s_, 1.); put(fx, boom(.5, 95, 9), s_, .7); put(fx, slide(700, 1900, .6), s_ + .05, .1); [put(fx, bell(92 + k*2, .4, 9), s_ + .95 + k*.06, .09, -.5) for k in range(4)]; sneak(52.0, 54.1, .1, 100, 47)
R = c["drop"]; put(fx, whoosh(.55, 300, 6000, .85), R - .05, .7); put(fx, flap(.6, 9), R, .4, .4); put(mu, stab((45, 57, 61, 64, 69, 73), 1.9, .01, 1.5), R + .42, .5); put(fx, boom(1.2, 55, 5), R + .42, .7); [put(mu, bell(m, 1.3, 3), R + .45 + i*.07, .1, -.5 + .15*i) for i, m in enumerate((81, 85, 88, 93, 97, 100))]; [put(fx, noise(.05, 1200, 8000)*np.exp(-T(.05)*60), R + .5 + k, .35, rng.uniform(-.7, .7)) for k in (0, .12, .3)]
[put(mu, bell(m, 2., 2), 57.9 + i*.42, .09, -.3 + .12*i) for i, m in enumerate((76, 71, 72, 68, 69, 64))]; put(mu, stab((33, 40, 45), 2.9, 1.2, .2), 57.9, .3); put(fx, whoosh(.95, 300, 8000, .9), 60.05, .55); put(mu, stab((69, 72, 75, 81), .8, .7, .05, .7), 60.1, .3); put(fx, noise(.05, 1500, 7000)*np.exp(-T(.05)*70), c["snap"], .9); put(fx, boom(1., 60, 6), c["snap"], .6)
# the crowd: pattering feet, giggles, stampede, popcorn, gasps, cheers
def pip(k, m, g=.06, pan=0): put(fx, slide(m, m*1.35, .09), k, g, pan)
[put(fx, boom(.05, 420, 60), k, .07, .6*np.sin(k*3)) for k in np.arange(21.2, A, .11)]; [put(fx, boom(.05, 460, 60), A + .1 + i*.045, .13, np.sin(i)) for i in range(34)]; [pip(A + .15 + i*.12, 900 + 260*(i % 4), .1, np.sin(i*2)) for i in range(11)]
[pip(k + j*.1, 1000 + 170*((j*3) % 5), .05, .5*np.sin(k)) for k in (23.95, 26.9, 40.4, 48.15, 53.95) for j in range(4)]; 0
[put(fx, noise(.03, 1800, 7000)*np.exp(-T(.03)*150), k + rng.uniform(0, .06), .13, rng.uniform(-.7, .7)) for k in np.arange(46.8, 55.5, .19) if not s_ - .1 < k < 52]
[pip(s_ + .06 + i*.03, 700 + 90*i, .1, np.sin(i*2)) for i in range(7)]; [pip(k + j*.07, 900 + 150*((j*2) % 5), .09, np.sin(j)) for k in (42.75, 43.6, 44.4, 56.3, 57.1) for j in range(7)]; [put(fx, noise(.03, 900, 5000)*np.exp(-T(.03)*120), R + .5 + i*.055 + rng.uniform(0, .03), .2, rng.uniform(-.8, .8)) for i in range(32)]
put(fx, slide(1500, 700, .3), 35.1, .09); ding(91, .1, 35.15); [put(fx, boom(.09, 900, 40), 32.35 + i*.075, .14, -.5) for i in range(20)]; [put(fx, slide(500, 950, .3), 56.0 + i*.6, .07, .4) for i in range(4)]
[put(fx, slide(1300, 800, .35), 19.45, .1, -.4), ding(91, .11, 19.8), ding(95, .09, 19.95)]   # the cat and its umbrella
put(fx, whoosh(.25, 400, 6000, .8), 26.7, .45); put(fx, boom(.5, 110, 9), 26.92, 1.1); put(fx, noise(.09, 300, 5000)*np.exp(-T(.09)*40), 26.92, 1.); put(fx, slide(900, 1500, .25), 27.02, .1); [ding(88 + (i % 3)*3, .06, 27.1 + i*.13) for i in range(4)]   # rubber stamp
ding(93, .12, 51.7); [put(fx, slide(1500, 1900, .05), k, .06, .2) for k in (52.4, 52.9, 53.3)]
[put(fx, boom(.05, 440, 60), 35.4 + i*.09, .08, -.6 + i*.08) for i in range(16)]
# 4 and again: runs into the first chord
[put(mu, bell(m, 1.8, 2.2), K2 + .35 + i*.4, .1, -.3 + .1*i) for i, m in enumerate((69, 68, 64, 69, 71, 68))]; put(mu, stab((33, 40), 2.7, 2.2, .03), K2 + .3, .3); put(fx, slide(400, 900, .2), K2 + 1.75, .1)
# 5 the second Papa
X = c["loop"]; put(mu, stab((33, 40), 2.4, .1, .4), X, .24); [put(mu, bell(m, 1.5, 2.4), X + .1 + i*.4, .07, -.3 + .1*i) for i, m in enumerate((76, 75, 71))]; steps(X + 1.15, X + 2.25, 9, .28); put(fx, whoosh(.5, 200, 5000, .7), X + 1.8, .5, -.4); put(fx, boom(1., 60, 6), X + 2.25, .8); put(mu, stab((45, 51, 57, 60, 63), 1.6, .01, 1.2, .4), X + 2.25, .4)
sneak(X + 3.0, X + 4.6, .09, 120, 45); put(fx, slide(300, 1000, .14), X + 4.85, .2); put(fx, boom(.3, 110, 12), X + 5.05, .3); [put(mu, pluck(m, .4), X + 6.2 + i*.13, .12, .3) for i, m in enumerate((69, 73, 76, 81, 76, 81, 85, 88, 85, 88))]; ding(93, .14, X + 7.35); ding(97, .12, X + 7.5)
Y = X + 3.6; put(fx, slide(320, 160, .7), Y + 4.2, .14); put(mu, stab((32, 38, 44, 50), 4.4, .6, 1.6, .6), Y + 4.2, .3); put(fx, boom(2.2, 38, 2.4), Y + 5.0, 1.); put(fx, bell(99, 1.2, 4), Y + 5.0, .16); put(mu, stab((56, 62, 68, 74), 1.6, .02, .8, .7), Y + 5.0, .22); [put(fx, boom(.16, 62, 14), Y + k, .5) for k in (5.8, 6.0, 6.7, 6.9, 7.6, 7.8, 8.4, 8.6)]
ms = np.sqrt(np.convolve(voc.mean(1)**2, np.ones(4800)/4800, "same")); duck = 1 - .55*np.clip(ms/.05, 0, 1); wet = voc*0; hall = q((0, .5), (K0, .5), (K0 + .05, 1.6), (K2 - .1, 1.6), (K2, .5))[:, None]
for d_, g in ((.09, .13), (.17, .08), (.29, .05)): k = int(d_*SR); wet[k:] += voc[:-k, ::-1]*g
y = voc*1.35 + wet*hall + (mu*.5 + fx*.42)*duck[:, None] + amb*duck[:, None]; y = np.tanh(y*1.1); y *= .9/abs(y).max(); y[-240:] *= np.linspace(1, 0, 240)[:, None]; sf.write(f"{O}/mix.wav", y, SR)
