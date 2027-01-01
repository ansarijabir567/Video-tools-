"""Small synth kit shared by the 3D sound scripts."""
import numpy as np
SR = 48000; rng = np.random.default_rng(3)
def rs(x, a): return np.interp(np.arange(0, len(x) * SR / a) * a / SR, np.arange(len(x)), x)
def put(B, x, at, g=1., pan=0.):
    i = int(at * SR); x = x[:max(0, len(B) - i)]; p = (pan + 1) * np.pi / 4; B[i:i + len(x)] += np.outer(x, [np.cos(p), np.sin(p)]) * g * 1.414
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
