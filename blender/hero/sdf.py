"""Small signed-distance toolkit (units: cm) used to sculpt the character."""
import numpy as np
from skimage import measure

def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)

def smax(a, b, k):
    return -smin(-a, -b, k)

def sphere(p, c, r):
    return np.sqrt(sum((p[i] - c[i]) ** 2 for i in range(3))) - r

def ellipsoid(p, c, r):
    q = [(p[i] - c[i]) / r[i] for i in range(3)]
    k0 = np.sqrt(sum(v * v for v in q)) + 1e-6
    k1 = np.sqrt(sum((q[i] / r[i]) ** 2 for i in range(3))) + 1e-6
    return k0 * (k0 - 1) / k1

def capsule(p, a, b, ra, rb=None, flat=(1, 1, 1)):
    """Tapered capsule; flat scales space per axis around the segment."""
    rb = ra if rb is None else rb
    a, b = np.asarray(a, float), np.asarray(b, float)
    ba = b - a
    t = np.clip(sum((p[i] - a[i]) * ba[i] for i in range(3)) / (ba @ ba), 0, 1)
    d = np.sqrt(sum(((p[i] - a[i] - t * ba[i]) / flat[i]) ** 2 for i in range(3)))
    return d - (ra + (rb - ra) * t)

def box(p, c, h, r):
    q = [np.abs(p[i] - c[i]) - (h[i] - r) for i in range(3)]
    out = np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q))
    return out + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r

def rot(p, c, axis, deg):
    """Rotate sample space about c (so the shape turns by +deg)."""
    a = np.radians(-deg); co, s = np.cos(a), np.sin(a)
    i, j = [(1, 2), (2, 0), (0, 1)][axis]
    q = [p[0], p[1], p[2]]
    u, v = p[i] - c[i], p[j] - c[j]
    q[i] = co * u - s * v + c[i]
    q[j] = s * u + co * v + c[j]
    return q

def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def bump(x, c, w):
    return np.exp(-((x - c) / w) ** 2)

def mesh(f, lo, hi, res):
    """Polygonise f over a box. Returns vertices (cm) and triangles."""
    ax = [np.arange(lo[i], hi[i] + res, res, dtype=np.float32) for i in range(3)]
    p = np.meshgrid(*ax, indexing="ij", sparse=False)
    vol = np.asarray(f(p), dtype=np.float32)
    v, t, _, _ = measure.marching_cubes(vol, 0.0, spacing=(res,) * 3)
    return v + np.array(lo), t[:, ::-1]

def project(f, pts, n=6):
    """Pull points onto the zero surface; returns points and normals."""
    pts = np.array(pts, float); e = 0.05
    for _ in range(n):
        d = f(pts.T)
        g = np.stack([f((pts + np.eye(3)[i] * e).T) - f((pts - np.eye(3)[i] * e).T)
                      for i in range(3)], 1) / (2 * e)
        g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9
        pts -= g * d[:, None] * 0.9
    return pts, g
