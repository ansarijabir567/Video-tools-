#!/usr/bin/env python3
"""Step 2 - cut the video and join the pieces with smooth transitions.
- Every other piece gets a gentle punch-in zoom so jump cuts look intentional.
- Pieces are joined with short cross-dissolves (video xfade + audio acrossfade).
- Fade in from black at the start and out at the end.
Writes the edited video plus timeline.json (where each piece and each transition
lands on the new timeline; used for sound effects).
- Colour grade (contrast + saturation) on the picture only, so captions added later stay clean.
Usage: 02_cut_and_transition.py source.mp4 cuts.json edited.mp4 timeline.json [--xfade 0.25] [--zoom 1.1] [--grade FILTER] [--lossless]
       [--hard-cut-last N] [--fade-in 0]   (hard cuts are joined with concat; pieces are snapped to whole frames)
"""
import argparse, json, subprocess

ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("cuts"); ap.add_argument("out"); ap.add_argument("timeline")
ap.add_argument("--xfade", type=float, default=0.25, help="transition length (s)")
ap.add_argument("--zoom", type=float, default=1.10, help="punch-in zoom for alternate pieces")
ap.add_argument("--transition", default="fade", help="xfade type: fade, smoothleft, circleopen, ...")
ap.add_argument("--size", default="1080x1920")
ap.add_argument("--fps", type=int, default=30)
ap.add_argument("--grade", default="eq=contrast=1.12:saturation=1.3",
                help="FFmpeg colour grade applied to the picture ('' = none). Default: +12%% contrast, +30%% saturation")
ap.add_argument("--hard-cut-last", type=int, default=0,
                help="make the last N joins clean hard cuts (no dissolve, no whoosh). Use where pieces are short:"
                     " dissolving a zoomed and an unzoomed shot shows a double image")
ap.add_argument("--fade-in", type=float, default=0.4, help="fade from black at the start (s); 0 = start on a full frame (for hooks)")
ap.add_argument("--lossless", action="store_true", help="lossless H.264 (qp 0) + ALAC audio intermediate")
a = ap.parse_args()

W, H = map(int, a.size.split("x"))
cuts = json.load(open(a.cuts))
for c in cuts:   # whole frames per piece, so picture and sound stay in sync across many cuts
    c["end"] = round(c["start"] + round((c["end"] - c["start"]) * a.fps) / a.fps, 4)
T, n = a.xfade, len(cuts)
f = []
for i, c in enumerate(cuts):
    z = a.zoom if i % 2 else 1.0
    zoom = f",scale={int(W*z)//2*2}:{int(H*z)//2*2},crop={W}:{H}" if z != 1.0 else ""
    f.append(f"[0:v]trim={c['start']}:{c['end']},setpts=PTS-STARTPTS,"
             f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}{zoom},"
             f"fps={a.fps},format=yuv420p,setsar=1[v{i}]")
    f.append(f"[0:a]atrim={c['start']}:{c['end']},asetpts=PTS-STARTPTS,aresample=48000[a{i}]")

timeline, t, transitions = [], 0.0, []
vprev, aprev = "v0", "a0"
for i, c in enumerate(cuts):
    d = c["end"] - c["start"]
    timeline.append({"src_start": c["start"], "src_end": c["end"], "start": round(t, 3), "end": round(t + d, 3)})
    if i == 0:
        t += d; continue
    hard = i > n - 1 - a.hard_cut_last    # last N joins are hard cuts
    if hard:
        # clean cut: plain concat, no overlap (a 1-frame xfade drifts and can truncate long chains);
        # 10 ms audio fades at the join stop clicks
        offset = t
        transitions.append({"at": round(offset, 3), "type": "cut", "dur": 0})
        f.append(f"[{vprev}][v{i}]concat=n=2:v=1:a=0[vx{i}]")
        f.append(f"[{aprev}]afade=t=out:st={max(0, t - 0.01):.3f}:d=0.01[ap{i}];"
                 f"[a{i}]afade=t=in:st=0:d=0.01[ai{i}];[ap{i}][ai{i}]concat=n=2:v=0:a=1[ax{i}]")
    else:
        offset = t - T                   # overlap the previous piece
        transitions.append({"at": round(offset, 3), "type": "dissolve", "dur": T})
        f.append(f"[{vprev}][v{i}]xfade=transition={a.transition}:duration={T:.4f}:offset={offset:.3f}[vx{i}]")
        f.append(f"[{aprev}][a{i}]acrossfade=d={T}:c1=tri:c2=tri[ax{i}]")
    vprev, aprev = f"vx{i}", f"ax{i}"
    timeline[-1]["start"] = round(offset, 3); timeline[-1]["end"] = round(offset + d, 3)
    t = offset + d

total = t
grade = f"{a.grade}," if a.grade else ""
fin = f"fade=t=in:st=0:d={a.fade_in}," if a.fade_in > 0 else ""
f.append(f"[{vprev}]{grade}{fin}fade=t=out:st={total-0.5:.3f}:d=0.5,format=yuv420p[vout]")
f.append(f"[{aprev}]afade=t=in:st=0:d={min(0.2, a.fade_in) or 0.01},afade=t=out:st={total-0.5:.3f}:d=0.5[aout]")

subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", a.src, "-filter_complex", ";".join(f),
                "-map", "[vout]", "-map", "[aout]", "-c:v", "libx264", "-preset", "medium"]
               + (["-qp", "0", "-g", str(a.fps), "-c:a", "alac"] if a.lossless else ["-crf", "16", "-c:a", "aac", "-b:a", "256k"])
               + ["-movflags", "+faststart", a.out], check=True)
json.dump({"duration": round(total, 3), "fps": a.fps, "pieces": timeline,
           "transitions": [x["at"] for x in transitions if x["type"] == "dissolve"],   # where a whoosh goes
           "joins": transitions},
          open(a.timeline, "w"), indent=1)
print(f"edited video: {total:.2f}s, {n} pieces, {sum(x['type'] == 'dissolve' for x in transitions)} dissolves, "
      f"{sum(x['type'] == 'cut' for x in transitions)} hard cuts")
