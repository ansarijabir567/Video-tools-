#!/usr/bin/env python3
"""Step 4 (comedy, sampled) - comedy score + SFX played on REAL recorded instruments.
Writes MIDI with mido and renders it with FluidSynth + the FluidR3 General-MIDI soundfont (MIT licence),
so it sounds like actual pizzicato strings, bassoon, marimba, clarinet, glockenspiel and a drum kit.
Music: 112 BPM F major bouncy theme. --sneak A B (tiptoe: low pizzicato + bassoon staccato + woodblock),
       --stop A B (music drops out, repeatable), --big A (fuller ending: marimba + glockenspiel + tambourine).
SFX (overwrite the synth ones from 04c with sampled versions):
       wahwah (muted trombone, real), dundun (brass + timpani), rimshot (real kit: tom-tom-crash),
       slideup / slidedown (whistle with pitch bend), boing (jaw-harp-ish pitch bend), tada (brass + cymbal),
       applause (real), sparkle (glockenspiel run), bell (tubular bell x3), hit (orchestra hit), ding (celesta).
Needs: apt install fluidsynth fluid-soundfont-gm; pip install mido
Usage: 04m_gm_music_sfx.py OUT_DIR DURATION [--sneak A B] [--stop A B]... [--big A]
"""
import argparse, os, subprocess, tempfile, wave
import numpy as np
import mido

ap = argparse.ArgumentParser()
ap.add_argument("out"); ap.add_argument("duration", type=float)
ap.add_argument("--sneak", nargs=2, type=float, action="append", default=[])
ap.add_argument("--stop", nargs=2, type=float, action="append", default=[])
ap.add_argument("--big", type=float, default=None)
ap.add_argument("--sf2", default="/usr/share/sounds/sf2/FluidR3_GM.sf2")
a = ap.parse_args()
SR = 48000; TPB = 480
os.makedirs(a.out, exist_ok=True)


class Song:
    """absolute-time note list -> MIDI file (one track per channel)"""
    def __init__(self, bpm=112):
        self.bpm = bpm; self.ev = []   # (sec, order, channel, msg)
        self.prog = {}

    def program(self, ch, prog):
        self.prog[ch] = prog

    def note(self, ch, t, pitch, dur, vel=90):
        self.ev.append((t, 1, ch, mido.Message("note_on", channel=ch, note=int(pitch), velocity=int(vel))))
        self.ev.append((t + dur, 0, ch, mido.Message("note_off", channel=ch, note=int(pitch), velocity=0)))

    def bend(self, ch, t, value):   # value -8192..8191
        self.ev.append((t, 0, ch, mido.Message("pitchwheel", channel=ch, pitch=int(max(-8192, min(8191, value))))))

    def cc(self, ch, t, ctl, val):
        self.ev.append((t, 0, ch, mido.Message("control_change", channel=ch, control=ctl, value=int(val))))

    def render(self, path, tail=2.0):
        mid = mido.MidiFile(ticks_per_beat=TPB); tr = mido.MidiTrack(); mid.tracks.append(tr)
        tempo = mido.bpm2tempo(self.bpm); tr.append(mido.MetaMessage("set_tempo", tempo=tempo))
        for ch, p in self.prog.items():
            tr.append(mido.Message("program_change", channel=ch, program=p))
            # pitch-bend range 12 semitones (RPN 0)
            for c, v in ((101, 0), (100, 0), (6, 12), (38, 0)):
                tr.append(mido.Message("control_change", channel=ch, control=c, value=v))
        sec2tick = lambda s: int(round(s * 1e6 / tempo * TPB))
        last = 0
        end = max([e[0] for e in self.ev] + [0]) + tail
        self.ev.append((end, 0, 0, mido.Message("control_change", channel=0, control=7, value=100)))
        for t, _, ch, msg in sorted(self.ev, key=lambda e: (e[0], e[1])):
            tk = sec2tick(t); tr.append(msg.copy(time=tk - last)); last = tk
        with tempfile.TemporaryDirectory() as d:
            mp = os.path.join(d, "x.mid"); mid.save(mp)
            subprocess.run(["fluidsynth", "-ni", "-q", "-g", "0.6", "-r", str(SR), "-F", path, a.sf2, mp], check=True,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def read(path):
    with wave.open(path) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float32) / 32768
        return x.reshape(-1, w.getnchannels()).T


def write(path, x, peak=None):
    if peak: x = x / (np.max(np.abs(x)) + 1e-9) * peak
    x = np.clip(x, -1, 1)
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x.T * 32767).astype("<i2").tobytes())


def trim(x, thr=1e-3):
    nz = np.where(np.max(np.abs(x), axis=0) > thr)[0]
    if not len(nz): return x
    x = x[:, max(0, nz[0] - 40): nz[-1] + 2000]
    return x


# ---------------- music ----------------
D = a.duration
inwin = lambda t, wins: any(s <= t < e for s, e in wins)
s = Song(112); beat = 60 / 112; bar = 4 * beat
PIZZ, BSN, MAR, CLA, GLK, WOOD, DR = 0, 1, 2, 3, 4, 5, 9
s.program(PIZZ, 45); s.program(BSN, 70); s.program(MAR, 12); s.program(CLA, 71); s.program(GLK, 9); s.program(WOOD, 115)
theme = [(0, 77, .5), (.5, 79, .25), (.75, 81, .5), (1.5, 77, .5), (2, 72, .5), (3, 74, .25), (3.25, 76, .25), (3.5, 77, .5),
         (4, 81, .5), (4.5, 79, .5), (5, 77, .25), (5.25, 76, .25), (5.5, 74, .5), (6, 72, .5), (6.5, 76, .5), (7, 77, 1)]
theme2 = [(0, 82, .5), (.5, 81, .25), (.75, 79, .5), (1.5, 77, .5), (2, 74, .5), (3, 76, .25), (3.25, 77, .25), (3.5, 79, .5),
          (4, 81, .5), (4.5, 79, .5), (5, 77, .5), (5.5, 76, .5), (6, 74, .25), (6.25, 76, .25), (6.5, 72, .5), (7, 77, 1)]
counter = [(1, 69, 1), (3, 70, 1), (5, 72, 1), (7, 69, 1)]
roots = [53, 53, 58, 60, 53, 50, 58, 60]
triad = {53: (0, 4, 7), 58: (0, 4, 7), 60: (0, 4, 7, 10), 50: (0, 3, 7)}
sneak = [(0, 50), (1, 52), (2, 53), (3, 54), (4, 55), (5, 54), (6, 53), (7, 49)]
t = 0.0; n = 0
while t < D:
    big = a.big is not None and t >= a.big
    if inwin(t, a.sneak):
        for k, (off, m) in enumerate(sneak):
            at = t + off * beat / 2
            s.note(PIZZ, at, m, 0.18, 70); s.note(BSN, at, m - 12, 0.12, 60)
            s.note(WOOD, at + beat / 4, 76 if k % 2 else 77, 0.05, 45)
        t += bar; n += 1; continue
    ph = theme if (n // 2) % 2 == 0 else theme2
    if n % 2 == 0:
        for off, m, ln in ph:
            s.note(PIZZ, t + off * beat, m, ln * beat * 0.7, 96)
            if big:
                s.note(MAR, t + off * beat, m, ln * beat, 92)
                s.note(GLK, t + off * beat, m + 12, ln * beat * 0.5, 55)
    elif n % 4 == 1:
        for off, m, ln in counter:
            s.note(CLA, t + off * beat, m, ln * beat * 0.9, 62)
    r = roots[n % 8]
    for k in range(4):
        at = t + k * beat
        s.note(BSN, at, (r if k % 2 == 0 else r + 7) - 12, beat * 0.4, 88)
        for iv in triad[r][:3]:
            s.note(PIZZ, at + beat / 2, r + 12 + iv, beat * 0.25, 52)
        if k % 2 == 0: s.note(DR, at, 36, 0.1, 78)
        else: s.note(DR, at, 39 if not big else 38, 0.1, 60 if not big else 75)
        s.note(DR, at + beat / 2, 42, 0.05, 40)
        if big: s.note(DR, at + beat / 2, 54, 0.05, 50)
    t += bar; n += 1
tmp = os.path.join(a.out, "_music_raw.wav"); s.render(tmp)
x = read(tmp)[:, :int(D * SR)]; os.remove(tmp)
if x.shape[1] < int(D * SR): x = np.pad(x, ((0, 0), (0, int(D * SR) - x.shape[1])))
tt = np.arange(x.shape[1]) / SR; g = np.ones_like(tt)
for s0, e0 in a.stop:
    g = np.minimum(g, np.clip(np.maximum((s0 - tt) / 0.06, (tt - e0) / 0.12), 0, 1))
g *= np.clip(tt / 0.15, 0, 1) * np.clip((D - tt) / 1.2, 0, 1)
write(os.path.join(a.out, "music.wav"), x * g, 0.8)


# ---------------- sampled SFX ----------------
def sfx(name, build, peak=0.89):
    q = Song(120); build(q)
    tmp = os.path.join(a.out, f"_{name}.wav"); q.render(tmp, tail=1.5)
    write(os.path.join(a.out, f"{name}.wav"), trim(read(tmp)), peak); os.remove(tmp)


def wah(q):
    q.program(0, 57)   # trombone
    for i, (st, m, ln) in enumerate([(0, 58, .42), (.48, 57, .42), (.96, 56, .42), (1.44, 55, 1.3)]):
        q.note(0, st, m, ln, 100)
    for k in range(40):  # wobble on the last note
        q.bend(0, 1.6 + k * 0.025, int(-500 * np.sin(k * 0.9) * min(1, k / 10)))
    q.bend(0, 2.75, -1200)
sfx("wahwah", wah)


def dun(q):
    q.program(0, 61); q.program(1, 47); q.program(2, 48)   # brass section, timpani, strings
    for st, m, ln in [(0, 50, .3), (.42, 49, .3), (.84, 46, 1.4)]:
        for o in (0, 12): q.note(0, st, m + o, ln, 115)
        q.note(1, st, m - 12, ln, 120); q.note(2, st, m, ln, 90)
sfx("dundun", dun)


def rim(q):
    q.note(9, 0.0, 45, 0.1, 110); q.note(9, 0.15, 41, 0.1, 115); q.note(9, 0.34, 38, 0.1, 120)
    q.note(9, 0.34, 49, 0.5, 115); q.note(9, 0.34, 36, 0.1, 110)
sfx("rimshot", rim)


def slide(up):
    def b(q):
        q.program(0, 78)   # whistle
        q.note(0, 0, 79, 0.55, 100)
        for k in range(23):
            v = k / 22; q.bend(0, k * 0.022, int((v - 0.5) * 2 * 8000 * (1 if up else -1)))
    return b
sfx("slideup", slide(True)); sfx("slidedown", slide(False))


def boing(q):
    q.program(0, 105)   # banjo-ish twang
    q.note(0, 0, 50, 0.5, 120)
    for k in range(30): q.bend(0, k * 0.015, int(3000 * np.sin(k * 1.3) * np.exp(-k / 12)))
sfx("boing", boing)


def tada(q):
    q.program(0, 61)
    for m in (65, 69, 72): q.note(0, 0, m, 0.12, 110)
    for m in (65, 69, 72, 77): q.note(0, 0.16, m, 1.0, 120)
    q.note(9, 0.16, 49, 1, 110); q.note(9, 0.16, 36, 0.1, 110)
sfx("tada", tada)


def clap(q):
    q.program(0, 126)  # applause
    q.note(0, 0, 60, 2.6, 110)
sfx("applause", clap)


def sparkle(q):
    q.program(0, 9)
    for i, m in enumerate([84, 88, 91, 96, 100, 103, 108]): q.note(0, i * 0.06, m, 0.3, 90)
sfx("sparkle", sparkle)


def bell(q):
    q.program(0, 14)   # tubular bells
    for k in range(3): q.note(0, k * 0.22, 84, 0.2, 120)
sfx("bell", bell)


def hit(q):
    q.program(0, 55)   # orchestra hit
    q.note(0, 0, 53, 0.5, 125); q.note(0, 0, 41, 0.5, 125); q.note(9, 0, 57, 1, 110); q.note(9, 0, 35, 0.2, 127)
sfx("hit", hit)


def ding(q):
    q.program(0, 8)    # celesta
    q.note(0, 0, 91, 0.6, 110); q.note(0, 0.1, 96, 0.8, 100)
sfx("ding", ding)
print("ok", a.out)
