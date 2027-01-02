"""Sculpt, shade and groom the hero. Usage: python build.py out.blend [--draft]"""
import sys, bpy, numpy as np
from mathutils import Vector
from scipy.spatial import cKDTree
import shapes as S
import face
from sdf import *

DRAFT = "--draft" in sys.argv
OUT = sys.argv[1]
K = 1.7 if DRAFT else 1.0
rng = np.random.default_rng(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = bpy.data.collections.new("Hero"); scene.collection.children.link(col)

def lin(r, g, b):
    c = np.array([r, g, b]) / 255
    return tuple(np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)) + (1,)

def add_mesh(name, v, f, mat, colors=None, uv=None, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata((np.asarray(v) * .01).tolist(), [], np.asarray(f).tolist())
    me.update()
    if smooth: me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    if colors is not None:
        a = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
        a.data.foreach_set("color", np.c_[colors, np.ones(len(colors))].astype(np.float32).ravel())
    if uv is not None:
        l = me.uv_layers.new(name="UVMap")
        l.data.foreach_set("uv", np.asarray(uv, np.float32).ravel())
    o = bpy.data.objects.new(name, me); col.objects.link(o)
    for m in (mat if isinstance(mat, (list, tuple)) else [mat]): me.materials.append(m)
    return o

def sculpt(name, f, lo, hi, res, mat, mirror=False, offset=(0, 0, 0), **kw):
    v, t = mesh(f, lo, hi, res * K)
    v = v + np.array(offset)
    if mirror: v = v * [-1, 1, 1]; t = t[:, ::-1]
    return add_mesh(name, v, t, mat, **kw), v, t

# ---------------------------------------------------------------- materials
def mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes["Principled BSDF"]

def node(nt, kind, **kw):
    n = nt.nodes.new(kind)
    for k, v in kw.items():
        if k in n.inputs: n.inputs[k].default_value = v
        else: setattr(n, k, v)
    return n

def simple(name, c, rough, **kw):
    m, nt, b = mat(name); b.inputs["Base Color"].default_value = c; b.inputs["Roughness"].default_value = rough
    for k, v in kw.items(): b.inputs[k.replace("_", " ")].default_value = v
    return m

def skin_mat():
    m, nt, b = mat("Skin"); L = nt.links
    a = node(nt, "ShaderNodeVertexColor", layer_name="Col")
    L.new(a.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = .52
    b.inputs["Subsurface Weight"].default_value = .28
    b.inputs["Subsurface Radius"].default_value = (1, .35, .18)
    b.inputs["Subsurface Scale"].default_value = .009
    b.inputs["Specular IOR Level"].default_value = .42
    co = node(nt, "ShaderNodeTexCoord")
    n = node(nt, "ShaderNodeTexNoise", Scale=420., Detail=3.)
    bp = node(nt, "ShaderNodeBump", Strength=.10, Distance=.0006)
    L.new(co.outputs["Object"], n.inputs["Vector"]); L.new(n.outputs[0], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"])
    return m

def cloth_mats():
    # shirt: fine weave with staggered printed diamonds, as on the sheet
    m, nt, b = mat("Shirt"); L = nt.links
    uv = node(nt, "ShaderNodeUVMap", uv_map="UVMap")
    def dots(shift, size):
        mp = node(nt, "ShaderNodeVectorMath", operation="ADD"); mp.inputs[1].default_value = (*shift, 0)
        fr = node(nt, "ShaderNodeVectorMath", operation="FRACTION")
        sb = node(nt, "ShaderNodeVectorMath", operation="SUBTRACT"); sb.inputs[1].default_value = (.5, .5, 0)
        ab = node(nt, "ShaderNodeVectorMath", operation="ABSOLUTE")
        sp = node(nt, "ShaderNodeSeparateXYZ"); ad = node(nt, "ShaderNodeMath", operation="MULTIPLY_ADD")
        ad.inputs[1].default_value = 1.35
        mr = node(nt, "ShaderNodeMapRange"); mr.inputs[1].default_value = size; mr.inputs[2].default_value = size + .05
        mr.inputs[3].default_value = 1; mr.inputs[4].default_value = 0
        L.new(uv.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], fr.inputs[0]); L.new(fr.outputs[0], sb.inputs[0])
        L.new(sb.outputs[0], ab.inputs[0]); L.new(ab.outputs[0], sp.inputs[0])
        L.new(sp.outputs[0], ad.inputs[0]); L.new(sp.outputs[1], ad.inputs[2]); L.new(ad.outputs[0], mr.inputs[0])
        return mr.outputs[0]
    base = node(nt, "ShaderNodeMix", data_type="RGBA"); base.inputs[6].default_value = lin(222, 219, 222); base.inputs[7].default_value = lin(160, 170, 204)
    two = node(nt, "ShaderNodeMix", data_type="RGBA"); two.inputs[7].default_value = lin(212, 202, 190)
    L.new(dots((0, 0), .17), base.inputs[0]); L.new(base.outputs[2], two.inputs[6]); L.new(dots((.5, .5), .14), two.inputs[0])
    L.new(two.outputs[2], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = .85; b.inputs["Sheen Weight"].default_value = .25
    weave(nt, b, uv, 42, .12)
    # denim: twill plus fading stored in the vertex colour
    j, nj, bj = mat("Denim"); L = nj.links
    uv2 = node(nj, "ShaderNodeUVMap", uv_map="UVMap")
    vc = node(nj, "ShaderNodeVertexColor", layer_name="Col")
    nz = node(nj, "ShaderNodeTexNoise", Scale=5.5, Detail=12., Roughness=.86)
    mx = node(nj, "ShaderNodeMix", data_type="RGBA", blend_type="OVERLAY"); mx.inputs[0].default_value = 1.
    L.new(uv2.outputs[0], nz.inputs["Vector"]); L.new(vc.outputs[0], mx.inputs[6]); L.new(nz.outputs[0], mx.inputs[7])
    L.new(mx.outputs[2], bj.inputs["Base Color"])
    bj.inputs["Roughness"].default_value = .8; bj.inputs["Sheen Weight"].default_value = .15
    weave(nj, bj, uv2, 30, .3, twill=True)
    return m, j

def weave(nt, b, uv, scale, strength, twill=False):
    L = nt.links
    w = node(nt, "ShaderNodeTexWave", Scale=float(scale) * .35, Distortion=.6, bands_direction="DIAGONAL" if twill else "X")
    bp = node(nt, "ShaderNodeBump", Strength=strength, Distance=.0006)
    L.new(uv.outputs[0], w.inputs["Vector"]); L.new(w.outputs[1], bp.inputs["Height"])
    if not twill:
        w2 = node(nt, "ShaderNodeTexWave", Scale=float(scale) * .35, Distortion=.6, bands_direction="Y")
        ad = node(nt, "ShaderNodeMath", operation="ADD"); L.new(uv.outputs[0], w2.inputs["Vector"])
        L.new(w.outputs[1], ad.inputs[0]); L.new(w2.outputs[1], ad.inputs[1]); L.new(ad.outputs[0], bp.inputs["Height"])
    L.new(bp.outputs[0], b.inputs["Normal"])

def box_uv(v, t, scale):
    """Per-corner box projection in rest pose, so prints stick to the cloth."""
    p = v[t]; n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    side = np.abs(n[:, 0]) > np.abs(n[:, 1]) * 1.05
    u = np.where(side[:, None], p[:, :, 1], p[:, :, 0])
    return np.stack([u, p[:, :, 2]], -1).reshape(-1, 2) / scale

def hair_mat(name, c, rough=.32):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = node(nt, "ShaderNodeOutputMaterial"); h = node(nt, "ShaderNodeBsdfHairPrincipled")
    h.parametrization = "COLOR"; h.inputs["Color"].default_value = c
    h.inputs["Roughness"].default_value = rough; h.inputs["Radial Roughness"].default_value = .4
    h.inputs["Random Roughness"].default_value = .2
    nt.links.new(h.outputs[0], o.inputs[0]); return m

SKIN = skin_mat(); SHIRT, DENIM = cloth_mats()
HAIR = hair_mat("Hair", (.0032, .0021, .0016, 1)); BEARD = hair_mat("Beard", (.006, .0036, .0026, 1), .42)
NAVY = simple("ShoeKnit", lin(38, 44, 92), .75, Sheen_Weight=.3)
WHITE = simple("ShoeSole", lin(228, 224, 220), .5); PINK = simple("ShoeHeel", lin(238, 108, 116), .4)
CORAL = simple("ShoeAccent", lin(226, 88, 80), .5); LACE = simple("Laces", lin(32, 36, 78), .7)
BUTTON = simple("Button", lin(196, 192, 190), .22); STEEL = simple("Silver", (.72, .7, .68, 1), .22, Metallic=1.)
STITCH = simple("Stitch", lin(176, 128, 78), .7)
TEETH = simple("Teeth", lin(240, 234, 222), .2, Subsurface_Weight=.2, Subsurface_Scale=.003)
MOUTH = simple("MouthInside", lin(92, 28, 28), .4)

# ---------------------------------------------------------------- skin
def grad(f, p, e=.05):
    g = np.stack([f((p + np.eye(3)[i] * e).T) - f((p - np.eye(3)[i] * e).T) for i in range(3)], 1)
    return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)

def skin_colors(v):
    x, y, z = v.T; ax = np.abs(x); H = S.HZ
    base = np.array(lin(204, 132, 88)[:3]); c = np.tile(base, (len(v), 1))
    def tint(w, rgb): c[:] = c * (1 - w[:, None]) + np.array(lin(*rgb)[:3]) * w[:, None]
    fr = smoothstep(-3, -6, y)
    tint(.22 * np.exp(-(((ax - 5) / 2.4) ** 2 + ((z - H + 3.4) / 2.0) ** 2)) * fr, (200, 92, 54))
    tint(.24 * np.exp(-((x / 1.9) ** 2 + ((z - H + 3.3) / 1.3) ** 2)) * smoothstep(-8, -9.5, y), (194, 88, 54))
    tint(.50 * smoothstep(8.2, 9.6, ax) * (z > H - 6) * (z < H + 4), (206, 104, 70))
    r = np.sqrt(((ax - S.EYE[0]) / 3.0) ** 2 + ((z - S.EYE[2]) / 1.9) ** 2)
    tint(.16 * smoothstep(1.25, .8, r) * fr, (140, 74, 44))
    up = np.exp(-((z - S.MOUTH_Z - .38 + .03 * ax ** 2) / .38) ** 4); lo = np.exp(-((z - S.MOUTH_Z + .55 - .07 * ax ** 2) / .52) ** 4)
    tint(.75 * np.maximum(up, lo) * smoothstep(3.1, 2.3, ax) * smoothstep(-8.3, -8.9, y), (188, 88, 74))
    lid = S.eye_opening(ax, z); tint(.85 * smoothstep(.16, .04, lid) * (z > S.EYE[2] - .1) * (lid > -.2) * (y < -5.5), (44, 22, 14))
    inside = (np.abs(z - .018 * ax ** 2 - S.MOUTH_Z) < .32) * (ax < 3.3) * smoothstep(-8.95, -8.55, y) * (y < -4)
    tint(inside, (70, 20, 20))
    tint(.8 * np.exp(-((z - .018 * ax ** 2 - S.MOUTH_Z) / .10) ** 2) * (ax < 2.9) * (y < -8), (84, 34, 28))
    n = grad(S.head, v); oc = 1 - np.clip(S.head((v + n * .8).T) / .8, 0, 1)      # cavities read darker
    tint(np.clip(oc * 1.1, 0, .75) * (z > H - 14), (128, 58, 34))
    return c

print("head"); head, hv, ht = sculpt("Head", S.head, (-15.8, -12.3, 127.2), (15.8, 13, 174), .125, SKIN)
c = skin_colors(hv); a = head.data.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
a.data.foreach_set("color", np.c_[c, np.ones(len(c))].astype(np.float32).ravel())

print("hands")
for side in (1, -1):
    o, v, t = sculpt("Hand." + "LR"[side < 0], S.hand, (18, -11, 58.5), (29, 6, 91), .13, SKIN, mirror=side < 0)
    c = np.tile(np.array(lin(202, 130, 88)[:3]), (len(v), 1))
    w = smoothstep(75, 68, v[:, 2])[:, None] * .4; c = c * (1 - w) + np.array(lin(208, 116, 80)[:3]) * w
    a = o.data.color_attributes.new("Col", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.c_[c, np.ones(len(c))].astype(np.float32).ravel())

NAIL = simple("Nail", lin(226, 158, 132), .25, Coat_Weight=.4)
for side in (1, -1):
    for a_, b_, r_, nrm_ in S.TIPS:
        d_ = (b_ - a_) / np.linalg.norm(b_ - a_); n_ = nrm_ - d_ * (nrm_ @ d_); n_ /= np.linalg.norm(n_); s_ = np.cross(d_, n_)
        g1, g2 = np.meshgrid(np.linspace(-1, 1, 15), np.linspace(-1, 1, 15), indexing="ij")
        sq = np.sqrt(1 - g2 ** 2 / 2); e1 = g1 * sq; e2 = g2 * np.sqrt(1 - g1 ** 2 / 2)
        ctr = b_ - d_ * .05
        v = ctr + d_ * (e1[..., None] * r_ * .78) + s_ * (np.sin(e2 * .85)[..., None] * r_ * .86) + n_ * ((np.cos(e2 * .85) * np.cos(np.clip(e1, 0, 1) * .55))[..., None] * r_ * 1.05)
        j_, k_ = np.meshgrid(np.arange(14), np.arange(14), indexing="ij"); q_ = (j_ * 15 + k_).ravel()
        o = add_mesh("Nail", v.reshape(-1, 3) * [side, 1, 1], np.stack([q_, q_ + 15, q_ + 16, q_ + 1], 1), NAIL)
        m_ = o.modifiers.new("t", "SOLIDIFY"); m_.thickness = .0006; m_.offset = 0

# ---------------------------------------------------------------- eyes
def eye_mat():
    m, nt, b = mat("Eye"); L = nt.links
    co = node(nt, "ShaderNodeVertexColor", layer_name="Col"); L.new(co.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = .12; b.inputs["Coat Weight"].default_value = 1.; b.inputs["Coat Roughness"].default_value = .01
    return m
EYEM = eye_mat()
for side in (1, -1):
    n1, n2 = 180, 160
    th = np.linspace(0, np.pi, n1); ph = np.linspace(0, 2 * np.pi, n2, endpoint=False)
    T, P = np.meshgrid(th, ph, indexing="ij"); T = T ** 1.35 / np.pi ** .35
    r = S.EYE_R * np.sin(T); rad = r
    bulge = .10 * smoothstep(1.35, .5, r) * (T < 1.5)
    dimple = -.12 * smoothstep(1.2, .2, r) * (T < 1.5) * 0
    R = S.EYE_R + bulge + dimple
    v = np.stack([R * np.sin(T) * np.cos(P), -R * np.cos(T), R * np.sin(T) * np.sin(P)], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(n1 - 1), np.arange(n2), indexing="ij"); a0 = i * n2 + j; a1 = i * n2 + (j + 1) % n2
    f = np.stack([a0, a1, a1 + n2, a0 + n2], -1).reshape(-1, 4)
    rr = np.where(T < 1.5, rad, 9).ravel(); pp = P.ravel()
    white = np.array(lin(238, 232, 226)[:3]); c = np.tile(white, (len(rr), 1))
    def tint(w, rgb): c[:] = c * (1 - w[:, None]) + np.array(lin(*rgb)[:3]) * w[:, None]
    IR = 1.13
    fib = .5 + .5 * np.sin(pp * 37 + 2 * np.sin(pp * 11)) * np.sin(pp * 23 + 1)
    tint(smoothstep(IR + .06, IR - .05, rr), (66, 34, 18))
    tint(smoothstep(IR, .5, rr) * (.25 + .5 * fib + .35 * (np.sin(pp) < -.1) * -np.sin(pp)) * smoothstep(.5, .75, rr), (134, 74, 36))
    tint(.8 * np.exp(-((rr - IR) / .11) ** 2), (22, 12, 9))
    tint(smoothstep(.60, .52, rr), (4, 3, 3))
    ctr = S.EYE * [side, 1, 1]
    o = add_mesh("Eye." + "LR"[side < 0], v, f, EYEM, colors=c)
    o.location = Vector(ctr * .01)

# teeth and mouth interior sit behind the lips
def teeth(p):
    x, y, z = p; arc = np.sqrt((x / 1.0) ** 2 + ((y + 5.5) / 1.18) ** 2)
    low = S.MOUTH_Z - .50 + .018 * x ** 2
    d = smax(np.abs(arc - 2.95) - .22, np.maximum(z - low - 1.5, low - z), .12)
    gap = np.abs(((x + .0) / .78) % 1 - .5) * .78
    return smax(d + .05 * np.exp(-((.39 - gap) / .05) ** 2), y + 6.1, .05)
sculpt("Teeth", teeth, (-3.4, -9.6, S.MOUTH_Z - 1), (3.4, -5.6, S.MOUTH_Z + 2), .06, TEETH)
v, t = mesh(lambda p: ellipsoid(p, (0, -5.9, S.MOUTH_Z - 2.6), (1.7, 1.7, .5)), (-2, -9, S.MOUTH_Z - 3.3), (2, -4.5, S.MOUTH_Z - 1.9), .08)
add_mesh("Tongue.Mouth", v, t, simple("TongueMouth", lin(186, 84, 84), .35))

# ---------------------------------------------------------------- clothes
print("shirt")
o, v, t = sculpt("Shirt", S.shirt, (-31, -13.5, 77), (31, 15.5, 147), .2, SHIRT)
me = o.data; l = me.uv_layers.new(name="UVMap"); l.data.foreach_set("uv", box_uv(v, t, 1.35).astype(np.float32).ravel())
for side in (1, -1):
    o, v, t = sculpt("Cuff." + "LR"[side < 0], S.cuff, (18, -6, 82.5), (29.5, 6, 91), .15, SHIRT, mirror=side < 0)
    l = o.data.uv_layers.new(name="UVMap"); l.data.foreach_set("uv", box_uv(v, t, 1.35).astype(np.float32).ravel())

def collar():
    """Stand-and-fall collar: u runs round the neck, w runs up the stand then over the fall."""
    nu, nw = 97, 22
    rows = []
    for iu in range(nu):
        u = iu / (nu - 1) * 2 - 1; au, su = abs(u), np.sign(u)
        th = u * np.radians(152); fr = smoothstep(.45, 1, au); g = smoothstep(.62, 1, au)
        out = np.array([np.sin(th), np.cos(th), 0.])
        fold = np.array([out[0] * 6.75, 2.1 + out[1] * 6.7 - 2.4 * fr, 147.2 - 6.6 * fr ** 1.35])
        fall = (out * 1.35 + [0, 0, -4.3]) * (1 - g) + np.array([su * 4.3, -.3, -4.7]) * g
        row = []
        for iw in range(nw):
            w = iw / (nw - 1)
            if w < .38: p = fold + np.array([0, 0, -3.4 * (1 - .75 * g) * (1 - w / .38)]) - out * .1
            elif w < .52:
                a_ = (w - .38) / .14 * np.pi
                p = fold + np.array([0, 0, .34 * np.sin(a_)]) + out * (-.1 + .36 * (1 - np.cos(a_)))
            else:
                s = (w - .52) / .48; p = fold + out * .62 + fall * s + np.array([0, 0, .35 * np.sin(np.pi * s)])
            row.append(p)
        rows.append(row)
    v = np.array(rows).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(nu - 1), np.arange(nw - 1), indexing="ij"); a = i * nw + j
    f = np.stack([a, a + nw, a + nw + 1, a + 1], -1).reshape(-1, 4)
    # rest the fall on the shirt instead of passing through it
    fallv = (np.tile(np.arange(nw), nu) / (nw - 1)) > .6
    for _ in range(4):
        q = v[fallv]; d = S.shirt_solid(q.T); e = .1
        g = np.stack([S.shirt_solid((q + np.eye(3)[k] * e).T) - S.shirt_solid((q - np.eye(3)[k] * e).T) for k in range(3)], 1)
        g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9
        v[fallv] += g * np.clip(.42 - d, 0, 4)[:, None] * .8
    gr = v.reshape(nu, nw, 3)
    for _ in range(14): gr[1:-1] = .5 * gr[1:-1] + .25 * (gr[:-2] + gr[2:])
    v = gr.reshape(-1, 3)
    uvw = np.stack([np.repeat(np.linspace(0, 44, nu), nw), np.tile(np.linspace(0, 10, nw), nu)], 1) / 1.35
    o = add_mesh("Collar", v, f, SHIRT, uv=uvw[f].reshape(-1, 2))
    cv = o.data.attributes.new("crease_vert", "FLOAT", "POINT"); val = np.zeros(nu * nw, np.float32); val[[nw - 1, nu * nw - 1]] = 1.; cv.data.foreach_set("value", val)
    m = o.modifiers.new("Thick", "SOLIDIFY"); m.thickness = .0032; m.offset = 0
    m = o.modifiers.new("Soft", "SUBSURF"); m.levels = m.render_levels = 2
collar()

def disc(name, ctr, n, r, h, material):
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=r * .01, depth=h * .01, location=Vector(ctr) * .01)
    o = bpy.context.object; o.name = name
    for c_ in o.users_collection: c_.objects.unlink(o)
    col.objects.link(o); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector(n).to_track_quat("Z", "Y")
    b = o.modifiers.new("b", "BEVEL"); b.width = .0006; b.segments = 3; o.data.materials.append(material)
    o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons)); return o
zs = [126.5, 117.5, 108.5, 99.5, 90.5]
pts, nrm = project(S.shirt_solid, [(0, -12, z) for z in zs])
for p, n in zip(pts, nrm): disc("Button", p + n * .3, n, .68, .3, BUTTON)

print("jeans")
o, v, t = sculpt("Jeans", S.jeans, (-20.5, -11, 6), (20.5, 15, 92), .3, DENIM)
x, y, z = v.T
c = np.tile(np.array(lin(50, 88, 126)[:3]), (len(v), 1))
def jt(w, rgb): c[:] = c * (1 - w[:, None]) + np.array(lin(*rgb)[:3]) * w[:, None]
jt(.50 * np.exp(-((z - 62) / 20) ** 2) * smoothstep(0, -6, y), (84, 128, 168))
jt(.55 * smoothstep(12, 7, z), (40, 66, 104)); jt(.35 * (np.abs(y - 1.2) < .5) * (np.abs(x) > 10), (36, 60, 98))
a = o.data.color_attributes.new("Col", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.c_[c, np.ones(len(c))].astype(np.float32).ravel())
l = o.data.uv_layers.new(name="UVMap"); l.data.foreach_set("uv", box_uv(v, t, 1.).astype(np.float32).ravel())

def tube(name, pts, r, material, cyclic=False):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r * .01; cu.bevel_resolution = 4
    sp = cu.splines.new("NURBS"); sp.points.add(len(pts) - 1); sp.order_u = 4; sp.use_endpoint_u = True; sp.use_cyclic_u = cyclic
    for q, p in zip(sp.points, pts): q.co = (*(np.asarray(p) * .01), 1)
    o = bpy.data.objects.new(name, cu); col.objects.link(o); cu.materials.append(material); return o

print("shoes"); SS = 1.09
for side in (1, -1):
    off = (12.1, 1.2, 0); tag = "." + "LR"[side < 0]
    def place(f, toe=9):
        return lambda p: f(rot([(p[0] - off[0]) / SS, (p[1] - off[1]) / SS, p[2] / SS], (0, 0, 0), 2, toe)) * SS
    lo, hi = (2, -22, -.5), (22.5, 17, 15)
    for nm, f, m in (("Sole", S.sole, WHITE), ("Heel", S.heel, PINK), ("Upper", S.upper, NAVY), ("Tongue", S.tongue, NAVY)):
        sculpt(nm + tag, place(f), lo, hi, .2, m, mirror=side < 0)
    fu = lambda p: np.minimum(S.upper(p), S.tongue(p))
    def onshoe(q, lift=.1):
        q, n = project(fu, q); q = q + n * lift
        a = np.radians(9); R = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]])
        return (q @ R.T * SS + off) * [side, 1, 1]
    for k in range(5):
        y0 = -8.3 + k * 1.75; z0 = 8.0 + k * 1.0
        s = np.linspace(-1, 1, 11)
        q = np.stack([s * 2.9, np.full(11, y0) + .55 * s * (-1) ** k, z0 + 1.0 - 1.4 * np.abs(s) ** 2], 1)
        tube("Lace" + tag, onshoe(q, .22), .26, LACE)
    for s in (-1, 1):
        q = [(s * 2.9, -9.5, 7), (s * 3.3, -6, 8.4), (s * 3.5, -2.5, 9.7), (s * 3.5, 1, 11)]
        tube("Accent" + tag, onshoe(q), .17, CORAL)
        q = [(s * 5, 5, 4.4), (s * 5, 1, 6.5), (s * 5, -3, 5.9), (s * 5, -7, 4.2)]
        tube("Accent" + tag, onshoe(q), .15, CORAL)
    tube("PullTab" + tag, onshoe([(0, 11.5, 5), (0, 11.5, 8), (0, 11.3, 10.5), (0, 10.8, 12)], .15), .55, PINK)

# contrast stitching on the denim
def stitch(pts_, r=.05):
    q, n = project(S.jeans, pts_, 25); q = q + n * .01
    for s_ in (1, -1):
        for i in range(0, len(q) - 1, 2): tube("Stitch", q[i:i + 2] * [s_, 1, 1], r, STITCH)
zz = np.linspace(10, 78, 190)
xx = np.interp(zz, [8, 47, 84], [17.6, 16.6, 16.0]); stitch(np.stack([xx, 0 * zz + .55, zz], 1))
e_ = [(3.9, 13, 82), (3.9, 13, 71.3), (8, 13, 69.9), (12.1, 13, 71.3), (12.1, 13, 82)]
pk = np.concatenate([np.linspace(e_[i], e_[i + 1], 30)[:-1] for i in range(4)]); stitch(pk)
an = np.linspace(0, 2 * np.pi, 110); stitch(np.stack([11.9 + 6 * np.cos(an), 2.2 + 6.4 * np.sin(an), 0 * an + 10.4], 1))

# ring on the wearer's right hand
a = np.linspace(0, 2 * np.pi, 25)[:-1]
tube("Ring", np.stack([-23.95 - .02 + 1.17 * np.cos(a), -2.3 + 1.17 * np.sin(a), np.full(24, 70.8)], 1), .24, STEEL, True)

# ---------------------------------------------------------------- groom
def strands(name, P, radius, material):
    n, k, _ = P.shape
    hc = bpy.data.hair_curves.new(name); hc.add_curves([k] * n)
    hc.attributes["position"].data.foreach_set("vector", (P * .01).astype(np.float32).ravel())
    r = hc.attributes.new("radius", "FLOAT", "POINT")
    taper = 1 - .85 * np.linspace(0, 1, k) ** 2.2
    r.data.foreach_set("value", (np.outer(rng.uniform(.75, 1.2, n), taper) * radius * .01).astype(np.float32).ravel())
    o = bpy.data.objects.new(name, hc); col.objects.link(o); hc.materials.append(material); return o

PART = 5.4                                        # parting, on the wearer's right (-X)
def hairline(p):
    """>0 inside the scalp hair region."""
    x, y, z = p.T; ax = np.abs(x); H = S.HZ
    front = H + 8.3 - .050 * ax ** 2 + .12 * np.sin(x * 2.1)
    side = np.interp(y, [-4.6, -3.0, -1.5, -.4, .2, 1.7, 2.5, 6.8, 8.0], [H + 6.4, H + 4.4, H + 1.9, H - 1.2, H - 3.2, H - 3.2, H + .7, H + .5, H - 7.6])
    lim = np.where(y < -4.6, np.maximum(front, H + 4), np.where(y > 8, H - 7.6 + .03 * ax ** 2, side)) + .18 * np.sin(y * 5.1 + z * 3)
    return z - lim

def scalp_samples(n):
    d = rng.normal(size=(n * 4, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True)
    p = d * [8.6, 9.5, 9.5] + [0, 1, S.HZ + 1]
    p, g = project(S.skull, p); ok = hairline(p) > 0
    return p[ok][:n], g[ok][:n]

def groom_head():
    n = 9000 if DRAFT else 52000; k = 15
    roots, nr = scalp_samples(n); n = len(roots)
    def grow(r, seed_depth, jitter):
        x, y, z = r.T; H = S.HZ
        top = smoothstep(H + 4.8, H + 7.4, z)                      # long top vs tapered sides
        sx = 2 * smoothstep(-PART - 1.3, -PART + 1.0, x) - 1       # combed away from the parting
        fore = smoothstep(-2.5, -7.5, y) * top                     # quiff
        length = 2.1 + 7.6 * top + 1.6 * fore + 2.0 * smoothstep(2, 8, y) * (1 - top)
        pos = r.copy(); out = [pos.copy()]; st = length / (k - 1)
        for i in range(1, k):
            t = i / (k - 1); g = grad(S.skull, pos)
            wave = .16 * np.sin(5.2 * t + .55 * y)
            sweep = np.stack([sx * (.95 - .35 * t), .55 + .35 * t - 1.5 * fore * (1 - t) ** 2 + 1.1 * (1 - np.abs(sx)) + wave * .6, .15 - .7 * t + wave], 1)
            down = np.stack([0 * x, .75 - .35 * smoothstep(3, 9, y), -.9 + 0 * x], 1)
            w = top[:, None]; dr = sweep * w + down * (1 - w) + jitter
            dr = dr - g * (dr * g).sum(1, keepdims=True); dr /= np.linalg.norm(dr, axis=1, keepdims=True) + 1e-9
            pos = pos + dr * st[:, None]
            base = pos - grad(S.skull, pos) * S.skull(pos.T)[:, None]
            thick = np.clip(-S.hair_volume(base.T), .25, 7)
            arch = smoothstep(0, .34, t) * (1 - .30 * smoothstep(.72, 1, t))
            target = thick * seed_depth * arch + .05
            d = S.skull(pos.T); pos = pos + grad(S.skull, pos) * (target - d)[:, None]
            out.append(pos.copy())
        return np.stack(out, 1)
    # clumps give the thick combed locks of the design
    nc = 330; ci = rng.choice(n, nc, replace=False)
    cj = rng.normal(0, .17, (nc, 3)); cd = rng.beta(1.7, 1.1, nc) * .72 + .34
    guides = grow(roots[ci], cd, cj)
    _, own = cKDTree(roots[ci]).query(roots + rng.normal(0, .18, roots.shape))
    P = grow(roots, cd[own] * rng.uniform(.72, 1.04, n), cj[own] + rng.normal(0, .018, (n, 3)))
    t = np.linspace(0, 1, k)[None, :, None]; w = (.35 + .50 * smoothstep(S.HZ + 4, S.HZ + 7, roots[:, 2]))[:, None, None] * smoothstep(.05, .7, t) * rng.uniform(.75, 1, (n, 1, 1))
    offs = (roots - roots[ci][own])[:, None] * .22
    P = P * (1 - w) + (guides[own] + offs) * w
    strands("Hair", P, .030 if not DRAFT else .06, HAIR)
    # dark under-layer so skin never shows through
    v, t_ = mesh(lambda p: S.skull(p) - .16, (-9.6, -10, S.HZ - 9), (9.6, 12, S.HZ + 12), .25)
    keep = (hairline(v) > .55) & (v[:, 2] > S.HZ - 6.2); f = t_[keep[t_].all(1)]
    add_mesh("ScalpCap", v, f, simple("ScalpCap", (.012, .008, .006, 1), .9))

def face_hair(name, mask_fn, n, length, dirfn, radius, lay=.3, k=6, material=BEARD, shade=.62):
    w = mask_fn(hv); p = w / w.sum(); i = rng.choice(len(hv), n, p=p)
    r = hv[i] + rng.normal(0, .05, (n, 3)); r, g = project(S.head, r, 3)
    d = dirfn(r) + rng.normal(0, .12, (n, 3)); d -= g * (d * g).sum(1, keepdims=True); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9
    L = (length(r) if callable(length) else length) * rng.uniform(.7, 1.15, n)
    t = np.linspace(0, 1, k)[None, :, None]
    P = r[:, None] + d[:, None] * t * L[:, None, None] + g[:, None] * (lay * np.sin(t * 2.0)) * L[:, None, None] * .5
    strands(name, P, radius, material)
    at = head.data.color_attributes["Col"].data; cc = np.empty(len(hv) * 4, np.float32); at.foreach_get("color", cc); cc = cc.reshape(-1, 4)
    sh = np.clip(w / w.max(), 0, 1)[:, None] * shade; cc[:, :3] = cc[:, :3] * (1 - sh) + np.array(lin(66, 38, 26)[:3]) * sh; at.foreach_set("color", cc.ravel())

H = S.HZ; M = S.MOUTH_Z; sg = np.sign
q = 3 if DRAFT else 1
soft = lambda d, a, e: smoothstep(a + e, a - e, d)
def brow(v):
    x, y, z = v.T; ax = np.abs(x); t = np.clip((ax - 1.2) / 6.1, 0, 1)
    c0 = H + 2.5 + .5 * np.sin(np.pi * .8 * t) - .75 * t ** 6; hw = .70 * (1 - .72 * t ** 3)
    return soft(np.abs(z - c0) / hw, .78, .38) * smoothstep(1.0, 2.0, ax) * smoothstep(7.5, 6.8, ax) * (y < -2) + 1e-12
face_hair("Brows", brow, 3400 // q, .8, lambda r: np.stack([sg(r[:, 0]), .2 + 0 * r[:, 0], .75 - .24 * np.abs(r[:, 0])], 1), .021, lay=.25)
def stache_d(v):
    x, y, z = v.T; ax = np.abs(x)
    c0 = M + 1.42 - .078 * ax ** 2; hw = .47 * (1 - .45 * np.clip(ax / 4.4, 0, 1) ** 2) * (.9 + .1 * smoothstep(0, .9, ax))
    return soft(np.abs(z - c0) / hw, .80, .42) * smoothstep(3.9, 3.0, ax) * (y < -5)
face_hair("Moustache", lambda v: stache_d(v) + 1e-12, 4200 // q, .42, lambda r: np.stack([sg(r[:, 0]) * (.25 + .12 * np.abs(r[:, 0])), 0 * r[:, 0], -.9 + 0 * r[:, 0]], 1), .019, lay=.25)
def beard_d(v):
    """Short boxed beard: full on the chin, thinning into a strap up the jaw, plus soul patch."""
    x, y, z = v.T; ax = np.abs(x); h = z - H
    jaw = -13.9 + .034 * ax ** 2.35                                  # lower edge of the jaw, front view
    up = 2.9 - 1.75 * smoothstep(1.2, 4.6, ax)
    chin = soft(h - jaw - up, 0, .55) * soft(-(h - jaw), 1.3, .5) * (y < -2.6)
    strap = soft(np.abs(h + 11.6 - .62 * (y + 2.6)) , .95, .75) * (y >= -3.4) * (y < 1.6) * .55 * (ax > 3)
    soul = soft(ax - .35 * np.clip(M - 1.5 - z, 0, 9), .55, .35) * smoothstep(M - 1.3, M - 1.7, z) * (z > M - 5) * (y < -5)
    burn = soft(np.abs(y - .6), 1.0, .6) * (h > -10.5) * (h < -2) * .45 * (ax > 5)
    return np.maximum.reduce([chin, strap, soul, burn]) * (h > -14.3) * (ax < 7.6) * ((y < -4.8) | (h > -12.4))
face_hair("Goatee", lambda v: beard_d(v) ** 1.3 + 1e-12, 15000 // q, lambda r: .30 + .16 * smoothstep(4, 1, np.abs(r[:, 0])) * (r[:, 2] < M - 2), lambda r: np.stack([0 * r[:, 0], .15 * (r[:, 1] > -4) - .1, -1 + 0 * r[:, 0]], 1), .018, lay=.4, k=5)

def lashes():
    out = []
    for s in (-1, 1):
        for top, n, L in ((1, 170, .24),):
            u = rng.uniform(-.95, .98, n); x = S.EYE[0] + u * S.EYE_W; zc = S.EYE[2] + .12 * (x - S.EYE[0])
            h = 1.10 * (1 - np.abs(u) ** 2.3) ** .75 if top > 0 else -.92 * (1 - np.abs(u) ** 2.2) ** .8
            z = zc + h; dx, dz = x - S.EYE[0], z - S.EYE[2]
            y = S.EYE[1] - np.sqrt(np.clip((S.EYE_R + .22) ** 2 - dx ** 2 - dz ** 2, .01, None))
            r = np.stack([x, y, z], 1); t = np.linspace(0, 1, 7)[None, :, None]
            d = np.stack([.45 * u + .15, -1 + 0 * u, .1 * top + 0 * u], 1)[:, None]; c_ = np.stack([.2 * u, 0 * u, top * (.85 + 0 * u)], 1)[:, None]
            ln = L * rng.uniform(.75, 1.1, (n, 1, 1)) * (.75 + .35 * (u > 0))[:, None, None]
            out.append((r[:, None] + d * t * ln + c_ * t ** 2 * ln) * [s, 1, 1])
    strands("Lashes", np.concatenate(out), .030, BEARD)
lashes(); print("hair"); groom_head()

# slightly enlarge the head for the stylised proportions of the sheet
for n_ in ("Head", "ScalpCap", "Teeth", "Tongue.Mouth"):
    vv = col.objects[n_].data.vertices; co = np.empty(len(vv) * 3, np.float32); vv.foreach_get("co", co)
    vv.foreach_set("co", (face.scale_head(co.reshape(-1, 3) * 100.) * .01).astype(np.float32).ravel()); col.objects[n_].data.update()
for o in col.objects:
    if o.type == "CURVES":
        at = o.data.attributes["position"].data; co = np.empty(len(at) * 3, np.float32); at.foreach_get("vector", co)
        at.foreach_set("vector", (face.scale_head(co.reshape(-1, 3) * 100.) * .01).astype(np.float32).ravel())
    if o.name.startswith("Eye."):
        o.location = Vector(face.scale_head(np.array([o.location]) * 100.)[0] * .01); o.scale = [1 + face.SCALE] * 3

bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
print("saved", OUT, "tris", sum(len(o.data.polygons) for o in col.objects if o.type == "MESH"))
