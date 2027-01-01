#!/usr/bin/env python3
"""Episode 1 (3D) sound. Usage: ep01/sound.py EP01_WORK_DIR OUT_DIR   (run from film3d/)
Places the finished ElevenLabs lines from EP01_WORK_DIR at the times in ep01/plan.json; music and effects are synthesised.
Writes OUT_DIR/mix.wav and OUT_DIR/data.json for src/ep01.js."""
import base64, json, sys, os
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); from inst import *
E, O = sys.argv[1:3]; plan = json.load(open("ep01/plan.json")); D = plan["end"]; c = plan["cue"]; W, G = c["window"], c["merge"]
# story time -> film time: the film skips a little at the start and holds story time for the clock and the change
cut = lambda a: a - c["skip"] + (c["clock"] if a >= W else 0) + (c["morphLen"] if a > G else 0)
WP = np.array(plan["warp"]); film = lambda v: float(np.interp(v, WP[:, 1], WP[:, 0]))      # cut time -> film time (pauses for longer lines)
real = lambda a: film(cut(a))
RD = real(D); N = int(RD*SR); put0 = put
def put(B, x, at, *a, **k):
    q = real(at); put0(B, x[int(max(0, -q)*SR):], max(0, q), *a, **k)
v, a = sf.read(f"{E}/audio/voice.wav"); v = v if v.ndim == 1 else v.mean(1); L = {l["id"]: l for l in json.load(open(f"{E}/timeline.json"))["lines"]}
voc, mu, fx, amb = (np.zeros((N, 2)) for _ in range(4)); env = {}; lines = []; t = np.interp(np.interp(np.arange(N)/SR, WP[:, 0], WP[:, 1]), [cut(0), cut(W - 1e-6), cut(W), cut(G), cut(G + 1e-6), cut(D)], [0, W, W, G, G, D]); S = {}
for i, at, who, txt in plan["lines"]:
    x = rs(v[int((L[i]["start"] - .03)*a):int((L[i]["end"] + .05)*a)], a); x = x/np.sqrt(np.mean(x[abs(x) > .02*abs(x).max()]**2))*.115; at = plan["film"].get(i, real(at)); put0(voc, x, at, .8, {"dada": -.25, "mummy": -.2}.get(who, 0) * (i != "p3")); d = len(x)/SR; S[i] = (at, at + d); lines.append(dict(text=txt, start=at, end=at + d - .05))
    h = SR//60; m = np.sqrt(np.mean(x[:len(x)//h*h].reshape(-1, h)**2, 1)); m = np.convolve(m, [.25, .5, .25], "same"); m = np.clip(m/np.percentile(m, 92), 0, 1)**.75; o = round(at*60)
    for w in (["mastu", "devil"] if who == "both" else [who]):
        z = env.setdefault(w, [0]*int(RD*60 + 1))
        for j, q in enumerate(m[:len(z) - o]): z[o + j] = round(float(q), 3)
json.dump(dict(logo="data:image/png;base64," + base64.b64encode(open("../remotion/brand/logo.png", "rb").read()).decode(), env=env, lines=lines, cue=c, end=D, warp=plan["warp"]), open(f"{O}/data.json", "w"), ensure_ascii=False)
A_ = [(k, *S[k]) for k in S]; print(*(f"{p[0]} {p[1]:.2f}-{p[2]:.2f} gap {q[1] - p[2]:.2f}" for p, q in zip(A_, A_[1:])), sep=" | ")
# ambience
g = np.interp(t, [0, 3, 4.6, 7.1, 7.4, 23.8, 24.58, 24.62, 26.5, 30, 45.3, 45.6, 65.6, 65.8, 73, D], [.7, .9, 1.2, .7, .12, .12, .4, 1.7, .9, .4, .35, .1, .1, .22, .5, .3])
for k in (0, 1): amb[:, k] += noise(RD, 80, 750)[:N]*g*(.6 + .4*np.sin(2*np.pi*(.21 + .05*k)*t + k))*.15
put0(amb, np.sin(2*np.pi*4200*np.arange(N)/SR)*(np.sin(2*np.pi*17*t) > .2)*(np.sin(2*np.pi*.9*t) > 0)*np.interp(t, [0, 7.1, 7.4, 18.0, 18.2, 18.9, 19.0, 65.7, 66, 73, D], [1, 1, .12, .12, 1.4, 1.4, .12, .12, .5, 1, 1]), 0, .02, .5)
for k in np.arange(7.5, 24, .5): put(amb, noise(.03, 2500, 7000)*np.exp(-T(.03)*150), k, .08, .4)
# music helpers
def sneak(x, y, g=.15, bpm=104, root=45):
    x, y = real(x), real(y); r = [0, 12, 15, 12, 7, 12, 14, 11, 0, 12, 15, 19, 18, 14, 11, 7]; b = 30/bpm; i = 0
    while x + i*b < y: put0(mu, pluck(root + r[i % 16]), x + i*b, g*(1 if i % 2 == 0 else .7), -.3 if i % 2 else .25); i += 1
def pulse(x, y, g=.38):
    x, y = real(x), real(y); i = 0
    while x + i*.5 < y: put0(mu, stab((33, 45) if i % 4 else (32, 44), .3, .01, .15), x + i*.5, g); i += 1
def snore(at): d = 1.0; q = T(d); put(fx, noise(d, 90, 520)*(.5 + .5*np.sin(2*np.pi*34*q))*np.sin(np.pi*q/d), at, .13, -.3)
def slide(a_, b_, d): q = T(d); return np.sin(2*np.pi*np.cumsum(np.interp(q, [0, d], [a_, b_]))/SR)*np.sin(np.pi*q/d)
# 1 outside
put(mu, stab((33, 40, 45), 5.3, .3, .3), 0, .42); put(mu, boom(), .02, .5); put(fx, flap(1.3, 7), .5, .28); put(mu, stab((57, 60, 63, 68), 1.1, .01, .9), 1.0, .2)
for i, m in enumerate((76, 72, 71, 68, 76, 77, 75, 68)): put(mu, bell(m), .5 + i*.6, .085, -.4 + .1*i)
put(fx, whoosh(1.8, 200, 3500, .5), c["pull"], .45); put(mu, stab((57, 60, 64, 69), 3.0, 2.4, .2, .5), 2.25, .3); put(fx, flap(1.6, 6), c["leap"], .3, -.2); put(fx, whoosh(.5, 300, 7000, .8), c["drop"] - .42, .6); put(mu, stab((56, 62, 68, 74), 1.1, .01, .7, .5), c["drop"], .45); put(fx, boom(1., 60, 5), c["drop"], .6); put(fx, whoosh(.35, 500, 7000, .5), c["up"], .5); put(mu, bell(69), 6.9, .1)
put0(mu, stab((33, 40, 45), 8.2, .8, .6), 0, .4); put0(fx, boom(2.6, 34, 1.4), .3, .85); put0(fx, noise(1.6, 60, 1400)*np.exp(-T(1.6)*2.2), .32, .7); put0(fx, noise(.12, 1500, 9000)*np.exp(-T(.12)*30), .3, .5)   # lightning
# 2 bedtime comedy
sneak(7.6, 15.4, .13); snore(15.6); snore(16.4 - .15); put(fx, slide(300, 900, .12), c["pop"], .35); put(fx, noise(.05, 900, 5000)*np.exp(-T(.05)*60), c["pop"], .6); put(fx, slide(1200, 420, .75), c["pop"] + .05, .13); put(fx, noise(.07, 1200, 6000)*np.exp(-T(.07)*50), c["catch"], .7); put(fx, thump := boom(.4, 90, 12), c["catch"], .35); put(mu, bell(88, .8, 5), c["look"], .14); put(mu, bell(93, .8, 5), c["look"] + .14, .14); snore(18.6); sneak(19.0, 21.6, .12, 116, 47)
for i, m in enumerate((69, 72, 76, 72, 69, 72, 76, 81)): put(mu, pluck(m), 21.8 + i*.18, .14, -.3 if i % 2 else .3)
for i, m in enumerate((57, 56, 55, 52)): put0(mu, stab((m, m + 3), .42, .02, .3), 20.55 + i*.36, .17)   # a sad little answer
put0(mu, bell(76, 1.2, 4), 18.25, .08)
# 3 the window
put(mu, stab((33, 34), 1.0, .5, .05), 23.6, .32)
for k in np.arange(c["rattle"], c["burst"] - .03, .055): put(fx, noise(.05, 200, 2600)*np.exp(-T(.05)*70), k, .3, rng.uniform(-.4, .4))
B = c["burst"]; put(fx, boom(2.4, 46, 2.6), B, .95); put(fx, noise(.5, 700, 7000)*np.exp(-T(.5)*11), B, .5); put(fx, whoosh(1.5, 200, 4000, .15), B, .55); put(mu, stab((45, 51, 57, 60, 63), 2.0, .01, 1.4, .4), B, .5); put(fx, flap(2.2, 9), B + .1, .3, .3); put(fx, whoosh(1.0, 300, 6000, .85), c["sill"] - .9, .55); put(fx, boom(.7, 75, 8), c["sill"], .55); put(mu, stab((44, 45), .95, .7, .05, .6), c["sill"] - .1, .28); put(fx, whoosh(.36, 400, 6000, .7), c["leap2"], .5)
A = c["land"]; put(fx, boom(2.6, 36, 2.2), A, 1.15); put(mu, stab((33, 39, 45, 51), 1.3, .01, 1.), A, .5); put(fx, noise(.7, 90, 700)*np.exp(-T(.7)*6), A, .35); put(fx, flap(.8, 10), 28.0, .25); pulse(28.2, 31.2); pulse(31.2, 34.3, .2)
for at, ms in ((28.2, (57, 60, 63)), (29.6, (56, 59, 62)), (31.4, (56, 59, 62)), (32.6, (57, 60, 63, 66))): put(mu, stab(ms, 1.7, .25, .7, .5), at, .2 if at < 31 else .1)
M = c["morph"]; put(fx, whoosh(2.3, 200, 6000, .9), M, .75); put(mu, stab((57, 63, 69, 72, 75), 2.25, 2.0, .03, .7), M, .45); put(fx, slide(180, 1400, 2.2), M, .1)
for i in range(18): put(mu, bell(69 + (i*5) % 24, .7, 6), M + .3 + i*.105, .05, np.sin(i))
put(fx, boom(1.6, 50, 4), c["merge"], .85); put(mu, bell(81, 1.5, 3), c["merge"], .16)
# 4 homework bargain
sneak(37.3, 39.4, .13); put(mu, stab((51, 57), .5, .01, .3), 39.55, .2); sneak(41.0, 43.2, .13, 112); [put(mu, stab((m, m + 3), .5, .02, .3), 43.4 + i*.5, .2) for i, m in enumerate((57, 56, 55))]; put(mu, stab((42, 48), 1.0, .02, .7), 44.95, .22)
# 5 kitchen
sneak(45.5, 53.2, .15, 100, 43)
for i in range(7): put(fx, boom(.12, 150, 40), 45.65 + i*.25, .16, -.4 + i*.1)
put(fx, slide(500, 1000, .3), c["lift"] + .2, .06); put(fx, slide(1100, 260, .42), c["slip"], .16); Q = c["crash"]
for k in range(26): put(fx, bell(rng.uniform(92, 116), .5, 9), Q + rng.exponential(.09), .07, rng.uniform(-.6, .6))
put(fx, noise(.35, 1800, 12000)*np.exp(-T(.35)*16), Q, .7); put(fx, boom(.5, 80, 10), Q, .5)
for i in range(3): put(fx, boom(.7, 48, 7), Q + .4 + i*.32, .5 + .15*i, -.6)
R = c["door"]; put(fx, boom(1.4, 55, 4), R, .85, -.4); put(fx, noise(.25, 300, 3000)*np.exp(-T(.25)*18), R, .5, -.4); put(mu, stab((38, 45, 50, 53, 57), 1.2, .01, .9), R, .55); sneak(57.4, 58.8, .12, 120); pulse(58.8, 62.0, .22); put(mu, stab((62, 65, 68, 71), 2.6, .1, .3, .7), 62.3, .26)
put(fx, whoosh(.3, 500, 7000, .8), c["throw"], .6); put(fx, noise(.12, 400, 5000)*np.exp(-T(.12)*32), c["hit"], 1.1); put(fx, boom(.6, 95, 9), c["hit"], .8); [put(mu, bell(84 + k*3, .5, 7), c["hit"] + .08*k, .09) for k in range(4)]
# 6 the shadow
[put(mu, bell(m, 2.2, 2), 65.9 + i*.62, .09, -.3 + .1*i) for i, m in enumerate((69, 68, 64, 69, 71, 68, 64))]; put(mu, stab((33, 40), 5.2, 2.4, .4), 67.8, .36); [put(fx, boom(.5, 50, 9), 70.35 + i*.3, .35, .5) for i in range(3)]; put(mu, stab((45, 51, 57, 63, 66), 2.1, .5, 1.1, .5), c["horns"], .5); put(fx, boom(2.2, 38, 2.4), c["card"], .9); put(mu, stab((33, 45, 48, 52), 1.9, .02, 1.6), c["card"], .5); [put(mu, bell(m, 2., 2), c["card"] + .1 + i*.2, .12) for i, m in enumerate((76, 72, 71, 69))]
# the clock strikes twelve
a = real(W); dong = lambda: sum(g*np.sin(2*np.pi*f*T(2.6) + i)*np.exp(-T(2.6)*d) for i, (f, g, d) in enumerate(((98, .8, 1.1), (196, .7, 1.4), (233, .45, 1.8), (294, .4, 2.2), (392, .3, 3), (587, .2, 4.5))))
for i in range(4): put0(fx, noise(.03, 1800, 8000)*np.exp(-T(.03)*140), a + .25*i + .02, .5)
put0(mu, stab((33, 34, 40), 2.1, 1.6, .1, .4), a, .3)
for d in (1.0, 1.6): put0(fx, dong(), a + d, .62); put0(fx, boom(.5, 60, 8), a + d, .35)
# the change: rising shimmer, crackle, landing chord
a = real(G); put0(fx, whoosh(1.7, 250, 7000, .8), a + .2, .6); put0(mu, stab((45, 52, 57, 60, 64), 1.7, 1.4, .08, .6), a + .1, .34); put0(fx, slide(160, 900, 1.5), a + .3, .09)
for i in range(16): put0(mu, bell([57, 60, 64, 69][i % 4] + 12*(i//4), .9, 4), a + .35 + i*.082, .07, np.sin(i*1.3))
for k in rng.uniform(.35, 1.7, 26): put0(fx, noise(.03, 2500, 11000)*np.exp(-T(.03)*120), a + k, .22, rng.uniform(-.6, .6))
put0(fx, boom(1.4, 52, 4), a + 1.65, .7); put0(mu, stab((45, 57, 61, 64, 69), 1.0, .01, .8), a + 1.65, .36); put0(mu, bell(88, 1.4, 3), a + 1.68, .13)
# thought cloud, stars, closing question
put(fx, slide(300, 800, .16), 39.75, .22); put(fx, boom(.4, 70, 9), 40.0, .3)
for i in range(9): put(mu, bell(86 + (i % 3)*3, .5, 7), c["hit"] + .1 + i*.24, .06, np.sin(i*2))
for k in (75.2, 75.45, 76.1, 76.35, 77.0, 77.2): put(fx, boom(.4, 55, 9), k, .5)
put(mu, stab((33, 45, 51, 57, 60), 2.3, 1.7, .2, .5), 75.15, .34); put(mu, bell(81, 1.5, 3), 75.25, .13); put(mu, bell(80, 1.5, 3), 75.5, .11)
ms = np.sqrt(np.convolve(voc.mean(1)**2, np.ones(4800)/4800, "same")); duck = 1 - .55*np.clip(ms/.05, 0, 1); wet = voc*0
for d, q in ((.09, .13), (.17, .08), (.29, .05)): k = int(d*SR); wet[k:] += voc[:-k, ::-1]*q
y = voc*1.35 + wet + (mu*.5 + fx*.42)*duck[:, None] + amb*duck[:, None]; y = np.tanh(y*1.1); y *= .9/abs(y).max(); y[-int(.25*SR):] *= np.linspace(1, 0, int(.25*SR))[:, None]; sf.write(f"{O}/mix.wav", y, SR)
