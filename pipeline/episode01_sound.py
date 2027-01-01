#!/usr/bin/env python3
"""Episode 1 score, ambience and effects, all synthesised (no licence issues), mixed in stereo under the voice.
Usage: episode01_sound.py OUT_DIR [--cues]    reads audio/voice.wav + timeline.json from episode_voices.py;
adds the shared cue times ("cues") to timeline.json for remotion/src/ep01/Film.tsx and writes audio/mix.wav."""
import json, sys
import numpy as np
import soundfile as sf
P = sys.argv[1]; SR = 48000; rng = np.random.default_rng(5)
tl = json.load(open(f"{P}/timeline.json")); L = {l["id"]: l for l in tl["lines"]}; D = tl["duration"]
S = lambda i: L[i]["start"]; E = lambda i: L[i]["end"]
c = {"into": E("n1")+.6, "sleep": E("d2")+.2, "teeth": E("d2")+1.05, "land": E("d2")+1.6, "chime1": E("m3")+.1, "chime2": E("m3")+.6, "lampoff": E("m3")+1.05,
     "burst": E("m3")+1.5, "grip": E("m3")+2.85, "sill": E("m3")+4.0, "leap": E("m3")+4.6, "land3": E("m3")+4.95, "morph": E("s1")+.08, "merge": E("s1")+1.0,
     "kitchen": S("s4")-.8, "crash": E("s5")+.5, "step1": E("s5")+1.0, "step2": E("s5")+1.3, "step3": E("s5")+1.6, "door": E("s5")+1.8, "slap": E("s6")+.4,
     "bed2": S("m7")-.55, "horns": S("p3")+.1, "outside": E("p3")+.45}
c = {k: round(v, 3) for k, v in c.items()}; tl["cues"] = c
json.dump(tl, open(f"{P}/timeline.json", "w"), ensure_ascii=False)
if "--cues" in sys.argv: sys.exit()
N = int(D * SR); PAD = 6 * SR; fx = np.zeros((N + PAD, 2)); mu = np.zeros((N + PAD, 2)); amb = np.zeros((N + PAD, 2))
def T(d): return np.arange(int(d * SR)) / SR
def put(b, x, at, g=1.0, pan=0.0):                       # pan -1..1, constant power
    i = max(0, int(at * SR)); x = x[:len(b) - i]; a = (pan + 1) * np.pi / 4; b[i:i + len(x)] += np.outer(x, [np.cos(a), np.sin(a)]) * g * 1.414
def noise(d, lo, hi):
    n = int(d * SR); X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); X[(f < lo) | (f > hi)] = 0; y = np.fft.irfft(X, n); return y / (abs(y).max() + 1e-9)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def pluck(m, d=.6): t = T(d); return (np.sin(2*np.pi*hz(m)*t) + .35*np.sin(4*np.pi*hz(m)*t) + .12*np.sin(6*np.pi*hz(m)*t)) * np.exp(-t * 8) * np.minimum(1, t / .004)
def bell(m, d=2.2, r=2.0): t = T(d); return sum(a*np.sin(2*np.pi*hz(m)*k*t)*np.exp(-t*r*k**.6) for k, a in ((1, 1), (2.01, .5), (2.76, .4), (5.4, .15)))
def thud(f=60, r=9, d=.7): t = T(d); return np.sin(2*np.pi*(f*t + 4*(1 - np.exp(-t*28)))) * np.exp(-t * r)
def strings(ms, d, att=.5, rel=.6, trem=0):              # detuned saws, softened: a small string section
    t = T(d); y = np.zeros(len(t))
    for m in ms:
        for dt in (-.07, .0, .08):
            f = hz(m + dt); ph = 2*np.pi*f*t + .25*np.sin(2*np.pi*5.2*t + m); y += sum(np.sin(k*ph) / k**1.7 for k in range(1, 8))
    e = np.minimum(1, t / att) * np.minimum(1, np.maximum(0, d - t) / rel); return y / (3*len(ms)) * e * ((1 - trem) + trem * (.5 + .5*np.sin(2*np.pi*11*t)))
def riser(d): t = T(d); return noise(d, 300, 7000) * (t/d)**2.4 + .5*np.sin(2*np.pi*(110*t + 260*t*t/d)) * (t/d)**2
def boom(g=1): return thud(42, 2.6, 2.0) + .5*np.pad(noise(.3, 40, 900) * np.exp(-T(.3)*14), (0, int(2.0*SR) - int(.3*SR)))
def whoosh(d, lo=500, hi=5000): t = T(d); return noise(d, lo, hi) * np.sin(np.pi*t/d)**2
def thunder(d=2.4): t = T(d); return noise(d, 30, 420) * np.exp(-t*1.8) * (1 + .6*np.sin(2*np.pi*5*t)) + np.pad(noise(.14, 1500, 9000) * np.exp(-T(.14)*28), (0, int(d*SR) - int(.14*SR))) * .5

# ambience: night wind and crickets; muffled inside, loud again when the window bursts open
t = np.arange(N) / SR; w1 = noise(D, 90, 700)[:N]; w2 = noise(D, 90, 700)[:N]; gust = .55 + .45*np.sin(2*np.pi*.17*t + 1)
inside = np.interp(t, [0, c["into"]-.2, c["into"]+.3, c["burst"]-.02, c["burst"]+.08, c["land3"]+1, c["kitchen"]-.1, c["kitchen"]+.1, c["outside"]-.1, c["outside"]+.3, D], [1, 1, .15, .2, 2.6, 1.0, .6, .1, .12, 1, 1])
amb[:N, 0] += w1 * gust * inside * .5; amb[:N, 1] += w2 * gust * inside * .5
cr = np.sin(2*np.pi*4300*t) * (np.sin(2*np.pi*17*t) > .2) * (np.sin(2*np.pi*.9*t) > -.1); cr2 = np.sin(2*np.pi*3850*t) * (np.sin(2*np.pi*14*t) > .3) * (np.sin(2*np.pi*.63*t + 2) > 0)
amb[:N, 0] += cr * .045 * np.minimum(1, inside); amb[:N, 1] += cr2 * .045 * np.minimum(1, inside)
k = .9
while k < E("m3"):                                       # clock tick inside the bedroom
    if k > c["into"]: put(amb, pluck(96 if int(k / .5) % 2 else 91, .05), k, .1, .4)
    k += .5

# score. Opening: low strings and a music-box tune in A minor
put(mu, strings((33, 45, 48, 52), E("n1") + .4, .15, .5), 0, 1.0); put(mu, boom(), .5, .9)
for i, m in enumerate((76, 72, 71, 69, 76, 77, 76, 68)): put(mu, bell(m, 1.6, 3), .9 + i*.5, .2, -.3 + .09*i)
put(mu, riser(1.1), E("n1") - .5, .35)
def sneaky(a, b, vol=1.0, bpm=112):                      # pizzicato bass and wood for the comedy
    riff = [45, 57, 60, 57, 52, 57, 59, 56, 45, 57, 60, 64, 63, 59, 56, 52]; beat = 30 / bpm; i = 0
    while a + i*beat < b:
        put(mu, pluck(riff[i % 16]), a + i*beat, (.8 if i % 2 == 0 else .5) * vol, -.25 if i % 2 else .2)
        if i % 4 == 2: put(mu, noise(.04, 5000, 12000) * np.exp(-T(.04)*90), a + i*beat, .2 * vol, .4)
        if i % 32 in (12, 13, 14): put(mu, pluck(riff[i % 16] + 24, .35), a + i*beat, .25 * vol, .5)
        i += 1
sneaky(c["into"] + .3, S("m2") - .3, .75); put(mu, strings((57, 60, 64, 68), S("m3") - S("m2") + .1, .4, .1, .8), S("m2") - .1, .5)
# the entrance: tremolo builds, hits land on grip, sill and floor
put(mu, strings((33, 45, 51), c["land3"] - c["chime2"], .8, .15), c["chime2"], 1.0); put(mu, strings((57, 60, 63, 66), c["leap"] - c["burst"] + .2, 1.6, .1, .8), c["burst"], .8)
put(mu, riser(.95), c["land3"] - .95, .5); put(mu, boom(), c["burst"], .8); put(mu, boom(), c["land3"], 1.3); put(mu, strings((33, 40, 45, 51), 2.6, .02, 1.8), c["land3"], 1.3)
for q in range(8): put(mu, thud(48, 16, .4), c["burst"] + .35 + q*.42, .55 * (.6 + q*.06)); put(mu, thud(44, 18, .35), c["burst"] + .49 + q*.42, .35)
put(mu, strings((45, 51, 57, 60, 63), .95, .5, .05, .9), c["morph"], 1.0); put(mu, boom(), c["merge"], 1.1); put(mu, riser(.9), c["merge"] - .9, .5)
sneaky(S("m4") - .15, S("s3") - .1, 1.0, 118); sneaky(c["kitchen"], E("s5") + .05, .9, 122)
put(mu, strings((69, 70), c["door"] - c["crash"], .6, .1, .6), c["crash"] + .05, .4)
put(mu, boom(), c["door"] + .02, 1.1); put(mu, strings((45, 48, 51, 57), 1.7, .05, .9), c["door"], 1.2)
sneaky(S("b1") - .05, S("s6") - .2, .7, 118); put(mu, strings((57, 60, 63, 69), c["slap"] - S("s6"), .1, .04, .9), S("s6"), .7)
sneaky(S("m7") - .2, E("s7"), .6, 104); put(mu, strings((33, 45, 46, 51, 52), c["outside"] - E("s7") + .6, 1.6, .3, .35), E("s7") + .05, 1.1)
put(mu, boom(), c["outside"] + 1.55, 1.3); put(mu, strings((33, 45, 48, 52), D - c["outside"] - .1, .2, 1.4), c["outside"], .9)
for i, m in enumerate((76, 72, 71, 68, 69)): put(mu, bell(m, 1.7, 2.6), c["outside"] + .35 + i*.42, .22, -.3 + .15*i)

# effects
put(fx, thunder(), .48, .75, .3); put(fx, thunder(1.4), .72, .3, -.4); put(fx, whoosh(.95, 250, 3500), 2.35, .5); put(fx, thud(70, 12), 3.3, .8); put(fx, thunder(), E("n1") - .04, .6)
t = T(.8); put(fx, noise(.8, 200, 2500) * (.4 + .6*(rng.random(len(t)) > .985)) * .4, c["into"] - .1, .1)
for k in range(5 if True else 0):                        # snoring until the window bursts
    a = c["sleep"] + .3 + k*1.61; t = T(.75)
    if a < c["burst"] and not (S("m2") - .3 < a < E("m3")): put(fx, noise(.75, 90, 700) * (.5 + .5*np.sign(np.sin(2*np.pi*26*t))) * np.sin(np.pi*t/.75), a, .32, -.5); put(fx, np.sin(2*np.pi*(820*t - 260*t*t)) * np.sin(np.pi*t/.75), a + .8, .05, -.5)
t = T(.55); put(fx, np.sin(2*np.pi*(350*t + 560*t*t)) * np.sin(np.pi*t/.55), c["teeth"], .2)
for q in (0, .09, .17): put(fx, pluck(88, .15), c["land"] + q, .55)
put(fx, bell(96, .9, 5), c["land"] + .3, .16)
for q in ("chime1", "chime2"): put(fx, bell(45, 2.6, 1.3), c[q], .6, .3); put(fx, bell(57, 2.0, 2), c[q], .25, .3)
for q in range(4): put(fx, noise(.03, 1500, 9000) * np.exp(-T(.03)*90), c["lampoff"] - .42 + q*.11, .3, -.4)
put(fx, thud(120, 30, .15), c["lampoff"], .5, -.4)
for q in range(6): put(fx, thud(170, 32, .1) + .3*np.resize(noise(.1, 500, 4000), int(.1*SR)) * np.exp(-T(.1)*40), c["lampoff"] + .08 + q*.055, .35)     # shutters rattle
put(fx, noise(.4, 200, 7000) * np.exp(-T(.4)*12), c["burst"] + .02, 1.0); put(fx, thud(75, 9), c["burst"] + .04, 1.0); put(fx, thud(95, 12), c["burst"] + .16, .8); put(fx, whoosh(1.5, 200, 2600), c["burst"], .7)
for q in range(5): put(fx, whoosh(.17, 200, 1500), c["burst"] + .25 + q*.21, .28 + .1*q, .3 - .1*q)                    # cape beats, coming closer
for q in (0, .09): put(fx, thud(130, 26, .2) + np.pad(noise(.06, 1500, 8000)*np.exp(-T(.06)*50), (0, int(.2*SR) - int(.06*SR)))*.7, c["grip"] + q, .75, -.3 if q == 0 else .3)
t = T(.7); put(fx, np.sign(np.sin(2*np.pi*(55*t + 30*t*t))) * noise(.7, 300, 2400) * np.sin(np.pi*t/.7), c["grip"] + .45, .28)
put(fx, whoosh(.3, 200, 2500), c["sill"] - .06, .45); put(fx, thud(85, 14), c["sill"] + .16, .7); put(fx, whoosh(.42, 300, 5000), c["leap"] - .05, .8); put(fx, thud(38, 5, 1.2), c["land3"], 1.3); put(fx, thunder(1.8), c["land3"], .7)
t = T(1.0); put(fx, noise(1.0, 400, 5000) * (.3 + .7*t) * (.5 + .5*np.sin(2*np.pi*(4*t + 8*t*t))), c["morph"], .5); put(fx, thunder(1.4), c["merge"], .8); put(fx, thud(80, 16, .4), c["merge"] + .54, .8)
for q, m in enumerate((81, 85, 88, 93, 97)): put(fx, bell(m, .8, 5), c["merge"] + q*.05, .12, -.4 + .2*q)
t = T(.5); put(fx, np.sin(2*np.pi*180*t + 4*np.sin(2*np.pi*9*t)) * np.exp(-t*6), S("s2") - .05, .28); put(fx, whoosh(.16, 2000, 9000), S("m5") - .1, .4, -.4)
for m, q in ((58, 0), (57, .18), (56, .36), (55, .54)): put(fx, pluck(m, .7), E("s3") + q - .02, .6)
wd = S("s4") - c["kitchen"]
for q in range(4): put(fx, thud(110, 24, .16), c["kitchen"] + .1 + q*wd/4.2, .35, .4 - .15*q)
put(fx, whoosh(.25), S("s5") - .08, .3); t = T(.35); put(fx, np.sin(2*np.pi*(900*t - 1000*t*t)) * np.sin(np.pi*t/.35), E("s5") + .15, .16)
put(fx, noise(.6, 1800, 11000) * np.exp(-T(.6)*8), c["crash"], .85); put(fx, thud(80, 14), c["crash"], .8)
for q, m in enumerate((90, 95, 86, 93, 98, 91)): put(fx, bell(m, .5, 8), c["crash"] + q*.05, .16, -.5 + .2*q)
for q in range(5): put(fx, thud(210, 40, .08), c["crash"] + .25 + q*.13, .22 - .03*q, .3)
for q, k in enumerate(("step1", "step2", "step3")): put(fx, noise(.07, 700, 5000) * np.exp(-T(.07)*45), c[k], .5 + .2*q, .6); put(fx, thud(75, 20, .3), c[k], .55 + .2*q, .5)
t = T(.4); put(fx, np.sign(np.sin(2*np.pi*(60*t + 80*t*t))) * noise(.4, 300, 2600) * np.sin(np.pi*t/.4), c["door"] - .05, .3, .4); put(fx, thud(60, 8), c["door"] + .12, .9, .3)
for q in range(2): put(fx, thud(120, 24, .16), c["door"] + .3 + q*.24, .3, .4); put(fx, bell(100, .25, 14), c["door"] + .3 + q*.24, .06, .4)    # anklets
put(fx, whoosh(.18), S("b1") - .09, .3); put(fx, whoosh(.3, 500, 2800), c["slap"] - .3, .6, .3); put(fx, noise(.14, 600, 8000) * np.exp(-T(.14)*32), c["slap"], 1.3); put(fx, thud(110, 16, .35), c["slap"], .9)
for m, q in ((91, .12), (95, .22), (98, .32), (103, .42)): put(fx, bell(m, .8, 4.5), c["slap"] + q, .12, .2)
for q in range(3): put(fx, bell(100, .25, 14), E("s7") + .2 + q*.27, .07, -.5); put(fx, thud(110, 24, .16), E("s7") + .2 + q*.27, .3, -.5)
t = T(1.4); put(fx, sum(np.sin(2*np.pi*hz(m)*t*(1 + .004*np.sin(2*np.pi*6*t))) for m in (57, 58, 63, 64)) * np.minimum(1, t/.7) * np.exp(-np.maximum(0, t - .8)*4), c["horns"], .13)
put(fx, thud(150, 34, .12), c["outside"] + .76, .7, -.2); put(fx, thunder(), c["outside"] + 1.53, .8)

v, _ = sf.read(f"{P}/audio/voice.wav"); v = v[:N]; v = np.pad(v, (0, N - len(v)))
# small room around the voice
ir = rng.standard_normal((int(.32*SR), 2)) * np.exp(-np.arange(int(.32*SR)) / SR * 17)[:, None]; ir /= np.sqrt((ir**2).sum(0)); n2 = 1 << int(np.ceil(np.log2(N + len(ir))))
V = np.fft.rfft(v, n2); room = np.stack([np.fft.irfft(V * np.fft.rfft(ir[:, k], n2), n2)[:N] for k in (0, 1)], 1)
w = int(.12*SR); env = np.sqrt(np.convolve(v**2, np.ones(w)/w, "same")); duck = (1 - .6*np.clip(env/.06, 0, 1))[:, None]
y = v[:, None]*1.55 + room*.13 + (mu[:N]*.17 + fx[:N]*.42 + amb[:N]*.1) * duck
y = np.tanh(y*1.1) * .86; y[-int(.5*SR):] *= np.linspace(1, 0, int(.5*SR))[:, None]
sf.write(f"{P}/audio/mix.wav", y, SR, subtype="PCM_16"); print(c)
