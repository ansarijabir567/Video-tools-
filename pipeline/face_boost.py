#!/usr/bin/env python3
"""Face/subject colour boost for a cut-out PNG (from cover_cutout.py): vibrance + contrast on the subject,
warmer skin, exposure lift and clarity inside a soft face ellipse. Set the ellipse to the face position.
Usage: face_boost.py CUT.png OUT.png LEVEL   (1.6 = strong but natural; >2 starts to look fake)"""
import numpy as np
from PIL import Image, ImageFilter
cut, out, level = sys.argv[1], sys.argv[2], float(sys.argv[3])
cx, cy, rx, ry = 580, 735, 175, 215          # face ellipse (cover coordinates)
im = Image.open(cut).convert("RGBA"); alpha = im.split()[3]
rgb = np.asarray(im.convert("RGB")).astype(np.float32) / 255
H, W = rgb.shape[:2]
yy, xx = np.mgrid[0:H, 0:W]
d = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
face = np.clip(1.3 - d, 0, 1) ** 1.5                      # soft face mask
skin = ((rgb[..., 0] > rgb[..., 1] + 0.04) & (rgb[..., 0] > rgb[..., 2] + 0.08)).astype(np.float32)
skin = np.asarray(Image.fromarray((skin * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))).astype(np.float32) / 255
# global subject boost: contrast + vibrance
def vib(x, amt):
    m = x.mean(-1, keepdims=True); s = x.max(-1, keepdims=True) - x.min(-1, keepdims=True)
    return np.clip(m + (x - m) * (1 + amt * (1 - s)), 0, 1)
x = vib(rgb, 0.35 * level)
x = np.clip((x - 0.5) * (1 + 0.12 * level) + 0.5 + 0.02 * level, 0, 1)
# skin: warmer + a bit more saturated
warm = np.array([1 + 0.04 * level, 1 + 0.015 * level, 1 - 0.03 * level])
x = x * (1 - skin[..., None] * 0.6) + np.clip(x * warm, 0, 1) * skin[..., None] * 0.6
# face: lift exposure (key light) with highlight protection
lift = 0.16 * level * face[..., None]
x = np.clip(x + lift * (1 - x) * 0.9, 0, 1)
# clarity on the face (eyes, lashes): unsharp from a blurred copy
blur = np.asarray(Image.fromarray((x * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32) / 255
x = np.clip(x + (x - blur) * (0.9 * level) * (0.4 + 0.6 * face[..., None]), 0, 1)
o = Image.fromarray((x * 255).astype(np.uint8)).convert("RGBA"); o.putalpha(alpha); o.save(out)
