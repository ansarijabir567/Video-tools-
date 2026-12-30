#!/usr/bin/env python3
"""Voice an episode with Kokoro (Apache-2.0, runs offline, free for monetised videos).
Usage: episode_voices.py EPISODE_DIR OUT_DIR MODEL_DIR
MODEL_DIR holds kokoro.onnx and voices.bin (github.com/thewh1teagle/kokoro-onnx, release model-files-v1.0).
Writes OUT_DIR/audio/voice.wav and OUT_DIR/timeline.json: line times plus a mouth-opening value per frame (30 fps).
With --eleven the lines come from ElevenLabs instead: script.json "eleven" holds the model and cast, each line's "say" the text
with acting tags. Takes are kept in OUT_DIR/eleven/, so unchanged lines are never paid for twice. Key: ELEVENLABS_API_KEY or a network secret.
"""
import hashlib, json, os, subprocess, sys, tempfile, urllib.request
import numpy as np
import soundfile as sf

ELEVEN = "--eleven" in sys.argv; ep, out, models = [a for a in sys.argv[1:] if a != "--eleven"][:3]
SR, FPS = 48000, 30
# character -> (voice, speed, pitch in semitones, extra ffmpeg filter)
CAST = {
    "dada":    ("hm_psi",   1.02, -1.5, "vibrato=f=6:d=0.10,"),
    "mastu":   ("hf_beta",  1.10,  3.2, ""),
    "shaitan": ("hm_omega", 1.12, -4.0, "aecho=0.8:0.6:28:0.28,bass=g=4,"),
    "mummy":   ("hf_alpha", 1.06, -0.5, ""),
}
script = json.load(open(f"{ep}/script.json"))
if not ELEVEN:
    from kokoro_onnx import Kokoro
    k = Kokoro(f"{models}/kokoro.onnx", f"{models}/voices.bin")

def eleven(who, text):
    """One paid take per text and voice, cached. Returns the mp3 path."""
    e = script["eleven"]; v = e["cast"][who]["voice"]; os.makedirs(f"{out}/eleven", exist_ok=True)
    p = f"{out}/eleven/{hashlib.sha1(f'{e['model']}|{v}|{text}'.encode()).hexdigest()[:16]}.mp3"
    if not os.path.exists(p):
        r = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{v}?output_format=mp3_44100_128", method="POST",
            data=json.dumps({"text": text, "model_id": e["model"], "language_code": "hi", "voice_settings": {"stability": 0.5}}).encode(),
            headers={"xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "placeholder"), "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(r, timeout=90) as a: data = a.read(); print("credits", a.headers.get("character-cost"), text)
        except urllib.error.HTTPError as x: sys.exit(f"ElevenLabs {x.code}: {x.read().decode()[:400]}")
        open(p, "wb").write(data)
    return p

def tighten(x, sr, keep=.16):
    """Shorten every pause inside a take to `keep` seconds."""
    h = int(.01 * sr); n = len(x) // h; e = np.sqrt(np.mean(x[:n * h].reshape(n, h) ** 2, 1)); quiet = e < .03 * np.percentile(e, 95); out = []; run = 0
    for i in range(n):
        run = run + 1 if quiet[i] else 0
        if run * .01 <= keep: out.append(x[i * h:(i + 1) * h])
    y = np.concatenate(out); return y

def speak(who, text):
    if ELEVEN: c = script["eleven"]["cast"][who]; semi, fx = c.get("semi", 0), f'atempo={c.get("tempo", 1)},' + c.get("fx", ""); x, sr = sf.read(eleven(who, text)); x = tighten(x if x.ndim == 1 else x.mean(1), sr)
    else: voice, speed, semi, fx = CAST[who]; x, sr = k.create(text, voice=voice, speed=speed, lang="hi")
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

s = script; t = 0.0; items = []; clips = []
for l in s["lines"]:
    said = l.get("say", l["text"]) if ELEVEN else l["text"]
    if l["who"] == "both":
        a, b = speak("mastu", said), speak("shaitan", said); y = np.zeros(max(len(a), len(b)))
        y[:len(a)] += a * .8; y[:len(b)] += b * .8
    elif l.get("laugh") and not ELEVEN: y = laugh(*l["laugh"])       # [pitch Hz, count, vocal size, seconds per "ha"]
    else: y = speak(l["who"], said)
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
