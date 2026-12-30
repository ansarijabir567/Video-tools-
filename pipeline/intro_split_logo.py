#!/usr/bin/env python3
"""Cut remotion/brand/logo.png into animatable layers: face_left.png, face_right.png, board.png.
The part of the face hidden behind the name board is redrawn, so the face is complete before the board lands.
Coordinates are specific to the current 1000x1000 logo. Usage: intro_split_logo.py  (needs numpy, pillow)
"""
import os
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

B = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "remotion", "brand")
INK = (21, 10, 43)
K = 4  # supersampling for drawn shapes
im = Image.open(f"{B}/logo.png").convert("RGB")
a = np.array(im).astype(int)

# Silhouette: flood the background from the corners; the ink outline stops it.
dist = abs(a - INK).sum(-1)
ink = dist < np.where(np.arange(1000) < 500, 230, 26)
bg = Image.fromarray(np.where(ink, 0, 128).astype("uint8")).copy()
for p in [(0, 0), (0, 999), (490, 999), (510, 999), (999, 0), (999, 999), (490, 0), (510, 0), (0, 500)]:
    if bg.getpixel(p) == 128: ImageDraw.floodfill(bg, p, 255)
solid = Image.fromarray(np.where(np.array(bg) == 255, 0, 128).astype("uint8")).copy()
ImageDraw.floodfill(solid, (400, 230), 255)          # keep the character only (drops bats)
sil = np.array(solid) == 255

# Name board outline
def board_mask():
    m = Image.new("L", (1000 * K, 1000 * K)); d = ImageDraw.Draw(m)
    xs = np.linspace(-354, 354, 80)
    top = [(500 + x, 672.5 + 2.8e-4 * x * x) for x in xs]
    bot = [(500 + x, 834 + 2.8e-4 * x * x) for x in np.linspace(336, -336, 80)]
    d.polygon([(x * K, y * K) for x, y in top + bot], fill=255)
    d.ellipse([407 * K, 644 * K, 495 * K, 732 * K], fill=255)      # vowel sign that rises above the board
    return m
bm = board_mask().resize((1000, 1000), Image.LANCZOS)
board = np.array(bm)

# Face: original pixels above the board, redrawn circle and mouth behind it
p = Image.new("RGBA", (1000 * K, 1000 * K)); d = ImageDraw.Draw(p)
def circ(r, f, a0=0, a1=360, cx=500, cy=467): d.pieslice([(cx - r) * K, (cy - r) * K, (cx + r) * K, (cy + r) * K], a0, a1, fill=f)
circ(287, INK + (255,)); circ(270, (255, 200, 32, 255), 90, 270); circ(270, (106, 44, 212, 255), 270, 450)
circ(189, INK + (255,), cy=518); circ(174, (104, 14, 42, 255), cy=518)      # lower half of the mouth
tongue = Image.new("L", p.size); ImageDraw.Draw(tongue).ellipse([403 * K, 645 * K, 546 * K, 725 * K], fill=255)
inside = Image.new("L", p.size); ImageDraw.Draw(inside).ellipse([326 * K, 344 * K, 674 * K, 692 * K], fill=255)
p.paste((255, 107, 129, 255), (0, 0), ImageChops.multiply(tongue, inside))
patch = p.resize((1000, 1000), Image.LANCZOS)

def outline_edges(rgb, alpha):
    """Every silhouette edge is ink, so paint the rim ink to remove background fringes."""
    inner = np.array(Image.fromarray(alpha).filter(ImageFilter.MinFilter(7)))
    rgb = rgb.copy(); rgb[inner < 250] = INK
    return rgb

hide = np.array(bm.filter(ImageFilter.MaxFilter(15))) > 0
rgb = np.where(hide[..., None], np.array(patch)[..., :3], a).astype("uint8")
hard = np.where(hide, np.array(patch)[..., 3], sil * 255).astype("uint8")
soft = np.array(Image.fromarray(hard).filter(ImageFilter.GaussianBlur(1.1)))
soft = np.clip((soft.astype(int) - 128) * 1.6 + 128, 0, 255).astype("uint8")
face = np.dstack([outline_edges(rgb, soft), soft])
for name, keep in (("face_left", np.arange(1000) < 500), ("face_right", np.arange(1000) >= 500)):
    f = face.copy(); f[..., 3] = f[..., 3] * keep
    Image.fromarray(f).save(f"{B}/{name}.png")
Image.fromarray(np.dstack([outline_edges(a.astype("uint8"), board), board])).save(f"{B}/board.png")
