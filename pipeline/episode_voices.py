#!/usr/bin/env python3
"""Voice an episode with Kokoro (Apache-2.0, runs offline, free for monetised videos).
Usage: episode_voices.py EPISODE_DIR OUT_DIR MODEL_DIR
MODEL_DIR holds kokoro.onnx and voices.bin (github.com/thewh1teagle/kokoro-onnx, release model-files-v1.0).
Writes OUT_DIR/audio/voice.wav and OUT_DIR/timeline.json: line times plus a mouth-opening value per frame (30 fps).
"""
import json, os, subprocess, sys, tempfile, wave
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ep, out, models = sys.argv[1:4]
SR, FPS = 48000, 30
# character -> (voice, speed, pitch in semitones, extra ffmpeg filter)
CAST = {
    "dada":    ("hm_psi",   0.95, -1.5, "vibrato=f=6:d=0.12,"),
    "mastu":   ("hf_beta",  1.02,  4.5, ""),
    "shaitan": ("hm_omega", 1.02, -4.0, "aecho=0.8:0.6:28:0.28,bass=g=4,"),
    "mummy":   ("hf_alpha", 0.98, -0.5, ""),
}
k = Kokoro(f"{models}/kokoro.onnx", f"{models}/voices.bin")

def speak(who, text):
    voice, speed, semi, fx = CAST[who]
    x, sr = k.create(text, voice=voice, speed=speed, lang="hi")
    r = 2 ** (semi / 12)
    with tempfile.TemporaryDirectory() as d:
        sf.write(f"{d}/a.wav", x, sr)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{d}/a.wav", "-af",
            f"aresample={SR},asetrate={int(SR * r)},aresample={SR},atempo={1 / r:.5f},{fx}highpass=f=70,"
            f"acompressor=threshold=-20dB:ratio=3:attack=5:release=80", "-ac", "1", f"{d}/b.wav"], check=True)
        y, _ = sf.read(f"{d}/b.wav")
    loud = np.where(abs(y) > 0.02 * abs(y).max())[0]
    y = y[max(0, loud[0] - 960): loud[-1] + 2400]
    return y / np.sqrt(np.mean(y[abs(y) > 0.02] ** 2)) * 0.13

def laugh(f0, n, size, step):
    """Cartoon "ha ha ha": buzzy source through 'aa' formants. The TTS model cannot laugh."""
    out = np.zeros(int((n * step + .3) * SR)); rng = np.random.default_rng(2)
    for i in range(n):
        d = step * .95; m = int(d * SR); t = np.arange(m) / SR
        f = f0 * (1.12 - .05 * i) * (1 + .22 * np.exp(-t * 14)); ph = np.cumsum(f) / SR
        src = 2 * (ph % 1) - 1; h = rng.standard_normal(m) * .5
        env = np.clip((t - .035) / .02, 0, 1) * np.exp(-np.maximum(0, t - .07) * 13)
        x = src * env + h * np.exp(-((t - .03) / .022) ** 2) * .5 + h * env * .08
        X = np.fft.rfft(x, m * 2); fr = np.fft.rfftfreq(m * 2, 1 / SR)
        H = sum(g / (1 + ((fr - c * size) / (b * size)) ** 2) for c, b, g in ((800, 90, 1), (1250, 110, .7), (2700, 170, .28), (3600, 250, .12)))
        y = np.fft.irfft(X * H, m * 2)[:m]; k = int(i * step * SR); out[k:k + m] += y * (1 - .06 * i)
    out = out[: int((n * step) * SR)]
    return out / np.sqrt(np.mean(out[abs(out) > .1 * abs(out).max()] ** 2)) * .12

s = json.load(open(f"{ep}/script.json")); t = 0.0; items = []; clips = []
for l in s["lines"]:
    if l["who"] == "both":
        a, b = speak("mastu", l["text"]), speak("shaitan", l["text"]); y = np.zeros(max(len(a), len(b)))
        y[:len(a)] += a * .8; y[:len(b)] += b * .8
    elif l.get("laugh"): y = laugh(*l["laugh"])       # [pitch Hz, count, vocal size, seconds per "ha"]
    else: y = speak(l["who"], l["text"])
    t += l["gap"]; clips.append((t, y)); d = len(y) / SR
    n = int(np.ceil(d * FPS)); rms = np.array([np.sqrt(np.mean(y[int(i * SR / FPS): int((i + 1) * SR / FPS)] ** 2 + 1e-12)) for i in range(n)])
    items.append({**{q: l[q] for q in ("id", "who", "text")}, "start": round(t, 3), "end": round(t + d, 3),
                  "mouth": [round(float(v), 2) for v in np.clip(rms / 0.17, 0, 1)]})
    t += d
total = t + s["end"]
mix = np.zeros(int(total * SR) + SR)
for at, y in clips: i = int(at * SR); mix[i:i + len(y)] += y
mix = np.tanh(mix[: int(total * SR)] * 1.5) / 1.5
os.makedirs(f"{out}/audio", exist_ok=True); sf.write(f"{out}/audio/voice.wav", mix, SR, subtype="PCM_16")
json.dump({"title": s["title"], "duration": round(total, 3), "lines": items}, open(f"{out}/timeline.json", "w"), ensure_ascii=False)
for i in items: print(f'{i["start"]:6.2f} {i["end"]:6.2f} {i["id"]} {i["text"]}')
print("total", round(total, 2))
