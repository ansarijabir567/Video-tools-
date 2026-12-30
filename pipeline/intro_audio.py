#!/usr/bin/env python3
"""Original 4 s soundtrack for the channel intro (no licence issues). Times match remotion/src/Intro.tsx.
Usage: intro_audio.py OUT.wav"""
import sys, wave
import numpy as np
SR, D = 48000, 4.0
N = int(SR * D); L = np.zeros(N); R = np.zeros(N); rng = np.random.default_rng(3)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def add(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR); sig = sig[:N - i] * gain
    L[i:i + len(sig)] += sig * np.sqrt((1 - pan) / 2); R[i:i + len(sig)] += sig * np.sqrt((1 + pan) / 2)
def T(d): return np.arange(int(d * SR)) / SR
def bandnoise(d, f0, f1):                       # noise swept from f0 to f1 (state-variable band-pass)
    n = int(d * SR); x = rng.standard_normal(n); f = 2 * np.sin(np.pi * np.geomspace(f0, f1, n) / SR)
    lo = bp = 0.0; y = np.empty(n)
    for i in range(n):
        lo += f[i] * bp; bp += f[i] * (x[i] - lo - 0.7 * bp); y[i] = bp
    return y
def note(m, d, kind):
    t = T(d); f = hz(m)
    if kind == "bell": return (np.sin(2*np.pi*f*t) + .4*np.sin(2*np.pi*f*3.01*t)*np.exp(-t*9)) * np.exp(-t * 4) * np.minimum(1, t / .003)
    return sum(np.sin(2*np.pi*f*k*t) / k for k in range(1, 8)) * np.exp(-t * 3.2) * np.minimum(1, t / .006)   # brass-like

# 0.00 halves rush in
t = T(.62); swell = (t / .62) ** 2 * np.minimum(1, (.62 - t) / .04)
add(bandnoise(.62, 300, 3500) * swell, .05, .9, -.7); add(bandnoise(.62, 220, 2600) * swell, .05, .9, .7)
# 0.67 smash
t = T(.7); add(np.sin(2*np.pi*(45*t + 90*(1 - np.exp(-t*22))/22*2)) * np.exp(-t * 6), .667, 1.7)
add(bandnoise(.25, 3000, 500) * np.exp(-T(.25) * 16), .667, .9)
# 0.8 boing while the face wobbles
t = T(.45); add(np.sin(2*np.pi*(210*t + 60*t*t) + 5*np.sin(2*np.pi*11*t)) * np.exp(-t * 6), .78, .35)
# 1.47 board lands: happy brass stab + thud
t = T(.3); add(np.sin(2*np.pi*(70*t + 4*(1 - np.exp(-t*30)))) * np.exp(-t * 12), 1.467, 1.1)
for m in (48, 60, 64, 67): add(note(m, .5, "brass"), 1.467, .16)
# 1.85 letters of ANIMATION: one bell each, climbing C major
for i, m in enumerate((72, 74, 76, 79, 81, 84, 86, 88, 91)): add(note(m, .5, "bell"), 1.85 + i * .05, .24, -.6 + i * .15)
# 2.45 final chord
for m in (48, 55, 60, 64, 67, 72): add(note(m, 1.5, "brass"), 2.45, .15)
t = T(.5); add(np.sin(2*np.pi*(65*t + 4*(1 - np.exp(-t*30)))) * np.exp(-t * 9), 2.45, .9)
# 2.90 wink
add(note(96, .9, "bell"), 2.9, .4, -.3); add(note(100, .9, "bell"), 2.96, .3, -.3)

x = np.vstack([L, R]); x = np.tanh(x * 1.1 / np.max(np.abs(x)) * 1.6)
x *= 10 ** (-1.5 / 20) / np.max(np.abs(x)); x[:, -int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x.T * 32767).astype("<i2").tobytes())
