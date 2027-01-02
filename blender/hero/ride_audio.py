"""Synthesised soundtrack for the ride short. Usage: python ride_audio.py out.wav (15 s, 48 kHz stereo)."""
import sys, wave, numpy as np
from scipy.signal import butter, sosfilt
SR, T = 48000, 15.0; t = np.arange(int(SR * T)) / SR; rng = np.random.default_rng(5)
filt = lambda x, f, k: sosfilt(butter(2, f, k, fs=SR, output="sos"), x)
ss = lambda a, b: (lambda u: u * u * (3 - 2 * u))(np.clip((t - a) / (b - a), 0, 1))
# single-cylinder engine: firing rate follows the picture, switched off once the stand is down
rate = 31 + 5 * ss(.3, 2.5) + 3 * np.sin(t * .9) + 4 * ss(5, 7) - 27 * ss(10.1, 11.7); ph = np.cumsum(rate) / SR; p = ph % 1
thump = np.exp(-p * 7) * np.sin(2 * np.pi * 2.1 * p) + .5 * np.exp(-p * 13) * np.sin(2 * np.pi * 5.3 * p); thump *= 1 + .18 * np.sin(2 * np.pi * ph / 2)
eng = filt(np.tanh(2.2 * thump), 1500, "low") + .22 * filt(rng.normal(size=len(t)), [180, 1300], "band") * np.exp(-p * 5)
eng *= (.62 - .30 * ss(10.1, 11.7)) * (1 - ss(14.0, 14.25)) * np.where(t < 5, .85, np.where(t < 10, 1, .9)) * ss(0, .25)
wind = filt(rng.normal(size=len(t)), [250, 1700], "band") * (.055 + .02 * np.sin(t * 2.3)) * (1 - ss(10.2, 11.6))
out = np.zeros((2, len(t))); out += .55 * eng + wind
def add(x, at, g=1., pan=0.): i = int(at * SR); n = min(len(x), len(t) - i); out[0, i:i + n] += x[:n] * g * (1 - pan); out[1, i:i + n] += x[:n] * g * (1 + pan)
# foot scuff, stand swing and metallic clunk, suspension settling
n = np.arange(int(.5 * SR)) / SR
clank = sum(a * np.exp(-n * d) * np.sin(2 * np.pi * f * n) for f, a, d in ((730, .6, 26), (1610, .5, 30), (2890, .35, 38), (4320, .2, 50))) + .5 * np.exp(-n * 60) * rng.normal(size=len(n))
scuff = filt(rng.normal(size=len(n)), [500, 3500], "band") * np.exp(-((n - .1) / .07) ** 2)
add(scuff, 11.62, .2, .1); add(scuff, 12.62, .14, .1); add(clank, 13.2, .55, .12); add(np.exp(-n * 16) * np.sin(2 * np.pi * 68 * n), 14.05, .7); add(clank, 14.08, .18, .1)
# birds once it is quiet
for at in (10.9, 12.2, 13.7, 14.35):
    for k in range(3): m = np.arange(int(.09 * SR)) / SR; add(np.sin(2 * np.pi * (3300 * m + 5200 * m ** 2 * (1 - 2 * (k % 2)))) * np.sin(np.pi * m / .09) ** 2, at + k * .13, .05, .5 - at % 1)
# warm plucked groove, 96 bpm: C G Am F
beat = 60 / 96; mus = np.zeros(len(t))
def note(f, at, L, g, kind):
    i = int(at * SR); m = np.arange(int(L * SR)) / SR
    x = sum(np.sin(2 * np.pi * f * h * m) * np.exp(-m * (3.2 + 2.2 * h)) / h ** 1.25 for h in range(1, 7)) if kind == "pluck" else np.sin(2 * np.pi * f * m + .25 * np.sin(4 * np.pi * f * m)) * np.exp(-m * 2.4)
    x *= np.minimum(1, m / .004) * np.minimum(1, (L - m) / .03); j = min(len(x), len(t) - i)
    if j > 0: mus[i:i + j] += g * x[:j]
mid = lambda k: 440 * 2 ** ((k - 69) / 12); ch = [(48, (60, 64, 67, 72)), (43, (59, 62, 67, 71)), (45, (60, 64, 69, 72)), (41, (60, 65, 69, 72))]
b = 0
while b * beat < T:
    root, c = ch[int(b // 4) % 4]; note(mid(root), b * beat, beat * .95, .34, "bass") if b % 2 == 0 or b % 4 == 3 else None
    for k, off in enumerate((0, .5)): note(mid(c[int(b * 2 + k) % 4]), (b + off) * beat, .9, .17, "pluck"); 
    note(mid(c[3] + (12 if b % 8 == 6 else 0)), (b + .75) * beat, .8, .10, "pluck") if b % 2 else None
    m = np.arange(int(.18 * SR)) / SR; i = int(b * beat * SR); k_ = np.sin(2 * np.pi * (48 * m + 9 * (1 - np.exp(-m * 30)))) * np.exp(-m * 20) * .4 if b % 2 == 0 else filt(rng.normal(size=len(m)), 1800, "high") * np.exp(-m * 32) * .12
    j = min(len(k_), len(t) - i); mus[i:i + j] += k_[:j]; b += 1
mus *= .55 * (1 - .9 * ss(14.1, 15.0)); out += mus
out *= (1 - ss(14.75, 15)); out = np.tanh(out * .9); out *= .86 / np.abs(out).max()
with wave.open(sys.argv[1], "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out.T * 32767).astype("<i2").tobytes())
