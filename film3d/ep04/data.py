#!/usr/bin/env python3
"""Line times follow the voices: each starts `gap` after the one before. Usage: ep04/data.py WORK_DIR  (from film3d/); writes data.json, voc.npy"""
import json, os, sys
import numpy as np, soundfile as sf
sys.path[:0] = [os.getcwd()]; from inst import *
E = sys.argv[1]; plan = json.load(open("ep04/plan.json")); v, a = sf.read(f"{E}/audio/voice.wav"); L = {l["id"]: l for l in json.load(open(f"{E}/timeline.json"))["lines"]}
t = 0; X = []
for i, gap, who, txt in plan["lines"]:
    x = rs(v[int((L[i]["start"] - .03)*a):int((L[i]["end"] + .05)*a)], a); x = x/np.sqrt(np.mean(x[abs(x) > .02*abs(x).max()]**2))*.155; t += gap; X.append((i, who, txt, t, x)); t += len(x)/SR
D = round(t + plan["end"], 2); voc = np.zeros((int(D*SR), 2)); env = {}; lines = []; c = {}; e = {}
for i, who, txt, at, x in X:
    put(voc, x, at, .8, {"mummy": -.12, "papa": .12, "devil": .08}.get(who, 0)); d = len(x)/SR; c[i] = round(at, 3); e[i] = round(at + d, 3); lines.append(dict(text=txt, start=at, end=at + d - .1))
    h = SR//60; m = np.sqrt(np.mean(x[:len(x)//h*h].reshape(-1, h)**2, 1)); m = np.convolve(m, [.25, .5, .25], "same"); m = np.clip(m/np.percentile(m, 92), 0, 1)**.75; o = round(at*60); z = env.setdefault(who, [0]*int(D*60 + 1))
    for j, q in enumerate(m[:len(z) - o]): z[o + j] = round(float(q), 3)
json.dump(dict(env=env, lines=lines, c=c, e=e, end=D), open(f"{E}/data.json", "w"), ensure_ascii=False); np.save(f"{E}/voc.npy", voc); print(D, c)
