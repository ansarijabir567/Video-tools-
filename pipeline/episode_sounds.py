#!/usr/bin/env python3
"""Sound effects and music of an episode from ElevenLabs. Usage: episode_sounds.py episodes/epNN OUT_DIR
One paid take per prompt, cached. Reads episodes/epNN/sounds.json."""
import hashlib, json, os, sys, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
spec = json.load(open(f"{sys.argv[1]}/sounds.json")); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
def take(name, url, body):
    p = f"{out}/{name}.mp3"; k = hashlib.sha1(json.dumps(body, sort_keys=True).encode()).hexdigest(); f = p + ".key"
    if os.path.exists(p) and os.path.exists(f) and open(f).read() == k: return
    r = urllib.request.Request(f"https://api.elevenlabs.io/v1/{url}?output_format=mp3_44100_128", method="POST", data=json.dumps(body).encode(), headers={"xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "placeholder"), "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(r, timeout=280) as a: open(p, "wb").write(a.read()); open(f, "w").write(k); print(name, "credits", a.headers.get("character-cost"))
    except urllib.error.HTTPError as x: print(name, "FAILED", x.code, x.read().decode()[:300])
with ThreadPoolExecutor(2) as e:
    for n, d, text, *loop in spec["effects"]: e.submit(take, n, "sound-generation", dict(text=text, duration_seconds=d, prompt_influence=.5, **({"loop": True} if loop else {})))
    for m in ("music", "music2"):
        if m in spec: e.submit(take, m, "music", dict(prompt=spec[m]["prompt"], music_length_ms=spec[m]["ms"], force_instrumental=True))
