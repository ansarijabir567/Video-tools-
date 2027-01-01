#!/usr/bin/env python3
"""Episode 3: mouth levels and caption times. Usage: ep03/data.py WORK_DIR  (run from film3d/); writes data.json and voc.npy"""
import json, sys, os
import numpy as np, soundfile as sf
sys.path[:0] = [os.getcwd(), "ep03"]; from inst import *; from edit import film
E = sys.argv[1]; plan = json.load(open("ep03/plan.json")); D = film(plan, plan["end"]); N = int(D*SR)
v, a = sf.read(f"{E}/audio/voice.wav"); L = {l["id"]: l for l in json.load(open(f"{E}/timeline.json"))["lines"]}
voc = np.zeros((N, 2)); env = {}; lines = []; S = []
for i, at, who, txt in plan["lines"]:
    at = film(plan, at)
    x = rs(v[int((L[i]["start"] - .03)*a):int((L[i]["end"] + .05)*a)], a); x = x/np.sqrt(np.mean(x[abs(x) > .02*abs(x).max()]**2))*.155
    if i in ("a1", "a2"): x = x*.8
    put(voc, x, at, .8, {"a1": -.45, "a2": .45}.get(i, {"papa": -.15, "papa2": .15}.get(who, 0))); d = len(x)/SR; S.append((i, at, at + d))
    if txt: lines.append(dict(text=txt, start=at, end=at + d - .2))
    h = SR//60; m = np.sqrt(np.mean(x[:len(x)//h*h].reshape(-1, h)**2, 1)); m = np.convolve(m, [.25, .5, .25], "same"); m = np.clip(m/np.percentile(m, 92), 0, 1)**.75; o = round(at*60); z = env.setdefault(who, [0]*int(D*60 + 1))
    for j, q in enumerate(m[:len(z) - o]): z[o + j] = round(float(q), 3)
json.dump(dict(env=env, lines=lines, cue=plan["cue"], edit=plan["edit"], end=D), open(f"{E}/data.json", "w"), ensure_ascii=False); np.save(f"{E}/voc.npy", voc)
print(*(f"{p[0]} {p[1]:.2f}-{p[2]:.2f} gap {q[1] - p[2]:.2f}" for p, q in zip(S, S[1:])), sep=" | ")
