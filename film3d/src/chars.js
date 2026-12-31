// Mastu and the devil as jointed 3D puppets: IK limbs, posable fingers, faces painted every frame, a live cape.
import { THREE, V, clamp, mix, toon, ink, mesh, ball, group, Tube, bez, spike, paint } from './kit.js';
const HR = .5;
const LOOK = {
  mastu: { skin: '#c98250', skin2: '#a35f3c', arm: '#ff8a1f', leg: '#3f6fe0', shoe: '#c98250', sh: .185, hip: .13, armL: .3, legL: .34, ra: .098, ra2: .078, rl: .12, rl2: .09, neck: .74, hand: 1 },
  devil: { skin: '#9a45dc', skin2: '#6420a4', arm: '#9a45dc', leg: '#8a3acb', shoe: '#8a3acb', sh: .245, hip: .13, armL: .43, legL: .5, ra: .088, ra2: .058, rl: .115, rl2: .062, neck: .86, hand: 1.22 },
  half: { skin: '#c98250', skin2: '#a35f3c', arm: '#ff8a1f', leg: '#3f6fe0', shoe: '#c98250', sh: .185, hip: .13, armL: .3, legL: .34, ra: .098, ra2: .078, rl: .12, rl2: .09, neck: .74, hand: 1, d: { skin: '#9a45dc', arm: '#5a2bb0', leg: '#4a2a9c', shoe: '#8a3acb', hair: '#4a1f86' } },
  dada: { skin: '#cf9468', skin2: '#a8683f', arm: '#f6efe0', leg: '#efe6d4', shoe: '#7c4127', sh: .21, hip: .14, armL: .36, legL: .42, ra: .105, ra2: .085, rl: .13, rl2: .1, neck: .78, hand: 1.08 },
  papa: { skin: '#c98250', skin2: '#a35f3c', arm: '#c98250', leg: '#4f86d8', shoe: '#3f8fe0', sh: .225, hip: .14, armL: .36, legL: .4, ra: .1, ra2: .07, rl: .135, rl2: .11, neck: .78, hand: 1.06 },
  mummy: { skin: '#c47f50', skin2: '#9c5a36', arm: '#d8285a', leg: '#d8285a', shoe: '#c47f50', sh: .19, hip: .1, armL: .37, legL: .5, ra: .08, ra2: .058, rl: .1, rl2: .08, neck: .82, hand: 1.0 },
};
/** The hell clerk and the junior devils: options for new Puppet('devil', …). */
export const BABU = { office: '#f2e6c4', glasses: 1, look: { skin: '#3fae7a', skin2: '#1f6e52', arm: '#f2e6c4', leg: '#5a4a78', shoe: '#2f8a62', dk: '#0f4a3a', ink: '#0c2a28', legL: .46 } };
export const IMP = { office: '#ff9a3a', plain: 1, look: { skin: '#e8506a', skin2: '#a02048', arm: '#ff9a3a', leg: '#3a4a9c', shoe: '#c03a58', dk: '#7a1038', ink: '#3a0a20', legL: .46 } };
function headGeo(kind) {
  const g = new THREE.SphereGeometry(HR, 56, 42), p = g.attributes.position, uv = g.attributes.uv, dv = kind === 'devil', kx = { mummy: .98, dada: 1.0 }[kind] || 1.09, ky = kind === 'dada' ? 1.06 : 1;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) / HR, y = p.getY(i) / HR, z = p.getZ(i) / HR; const lo = clamp(-y), hi = clamp(y);
    x *= (dv ? 1.0 : kx) * (1 - lo ** 1.6 * (dv ? .5 : .24)) * (1 - hi * hi * .03); z *= (1 - lo * lo * .16) * (z > 0 ? .93 : 1); y *= y < 0 ? (dv ? 1.13 : .95 * ky) : .98;
    p.setXYZ(i, x * HR, y * HR, z * HR); uv.setXY(i, x / 2.3 + .5, y / 2.3 + .5);
  }
  // faces behind the ears use plain skin, so the painted face never wraps round
  const ix = [...g.index.array], F = [], B = []; for (let i = 0; i < ix.length; i += 3) (ix.slice(i, i + 3).every(k => p.getZ(k) > -.05 * HR) ? F : B).push(...ix.slice(i, i + 3));
  g.setIndex([...F, ...B]); g.addGroup(0, F.length, 0); g.addGroup(F.length, B.length, 1); g.computeVertexNormals(); return g;
}
const FACE = { open: 1, brow: 0, ang: 0, eyeS: 1, lx: 0, ly: 0, pupil: 1, mouth: 0, wide: 1, smile: .4, teeth: 1, sweat: 0, blush: .5, shut: 0, half: 0 };
/** Face canvas: 1024 px spans 2.3 head radii. */
function drawFace(x, e, kind, L, f) {
  const W = 1024, R = W / 2.3, dv = kind === 'devil', hf = kind === 'half', mum = kind === 'mummy', dvS = s => dv || (hf && s > 0); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = L.skin; x.fillRect(0, 0, W, W); if (hf) { x.fillStyle = L.d.skin; x.beginPath(); x.moveTo(W, 0); x.lineTo(W / 2 + 18, 0); for (let i = 1; i <= 12; i++) x.lineTo(W / 2 + (i % 2 ? -17 : 17), W * i / 12); x.lineTo(W, W); x.fill(); } e.setTransform(1, 0, 0, 1, 0, 0); e.fillStyle = '#000'; e.fillRect(0, 0, W, W);
  x.translate(W / 2, W / 2); e.translate(W / 2, W / 2); x.lineCap = x.lineJoin = 'round'; const DK = L.dk || '#42106e', INK = dv ? L.ink || '#1a0a38' : '#2a1220';
  const glow = (cx, cy, r, c, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, c); g.addColorStop(1, c + '00'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); x.globalAlpha = 1; };
  glow(0, R * .75, R * .75, hf ? '#7a3a6a' : L.skin2, hf ? .25 : .55); if (hf) glow(R * .4, -R * .02, R * .4, '#42106e', .8); if (!dv) { glow(-R * .56, R * .3, R * .24, '#ff5a4a', f.blush); glow(R * .56, R * .3, R * .24, '#ff5a4a', f.blush); }
  else { glow(-R * .4, -R * .05, R * .42, DK, .85); glow(R * .4, -R * .05, R * .42, DK, .85); }
  const K0 = { dada: .84, mummy: 1.0 }[kind] || 1;
  for (const s of [-1, 1]) {
    const dv = dvS(s), ex = R * (dv && !hf ? .37 : .385), ey = R * (dv ? -.02 : .0), rw = R * (dv ? .23 : .205) * f.eyeS * K0, rh = R * (dv ? (hf ? .22 : .17) : .265) * f.eyeS * K0;
    const o = clamp(f.open * (1 - f.shut)); x.save(); x.translate(s * ex, ey);
    if (o < .12) { x.strokeStyle = INK; x.lineWidth = 15; x.beginPath(); x.arc(0, rh * .35, rw * .95, Math.PI * 1.14, Math.PI * 1.86); x.stroke(); }
    else {
      x.save(); x.rotate(dv ? s * -.3 : 0);
      const eye = c => { c.beginPath(); if (dv) { c.moveTo(-s * rw * 1.12, rh * .12); c.quadraticCurveTo(-s * rw * .2, -rh * 1.15 * o, s * rw * 1.12, -rh * .75 * o); c.quadraticCurveTo(s * rw * .75, rh * 1.0, -s * rw * .1, rh * .85); c.quadraticCurveTo(-s * rw * .8, rh * .7, -s * rw * 1.12, rh * .12); } else c.ellipse(0, 0, rw, rh, 0, 0, 7); };
      eye(x); x.fillStyle = dv ? '#ffd21f' : '#fffdf6'; x.fill(); x.save(); x.clip();
      const px = f.lx * rw * .5, py = f.ly * rh * .45, ir = rw * (dv ? .5 : .66);
      if (dv) { const g = x.createRadialGradient(px, py, 0, px, py, rw); g.addColorStop(0, '#fff6a0'); g.addColorStop(.45, '#ffd21f'); g.addColorStop(1, '#ff7a10'); x.fillStyle = g; x.fillRect(-rw * 1.3, -rh * 1.3, rw * 2.6, rh * 2.6); x.fillStyle = '#1a0a20'; x.beginPath(); x.ellipse(px, py, rw * .13 * f.pupil, rh * .78, 0, 0, 7); x.fill(); }
      else {
        x.fillStyle = 'rgba(90,60,120,.28)'; x.beginPath(); x.ellipse(0, -rh * .95, rw * 1.1, rh * .55, 0, 0, 7); x.fill();
        const g = x.createRadialGradient(px, py + ir * .4, ir * .1, px, py, ir); g.addColorStop(0, '#d98a3a'); g.addColorStop(.7, '#7a3d18'); g.addColorStop(1, '#3a1808'); x.fillStyle = g; x.beginPath(); x.arc(px, py, ir * mix(.62, 1, f.pupil), 0, 7); x.fill();
        x.fillStyle = '#120608'; x.beginPath(); x.arc(px, py, ir * .52 * f.pupil, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(px - ir * .32, py - ir * .38, ir * .25, 0, 7); x.arc(px + ir * .3, py + ir * .3, ir * .12, 0, 7); x.fill();
        if (o < .98) { x.fillStyle = L.skin; x.fillRect(-rw * 1.2, -rh * 1.2, rw * 2.4, rh * 2.4 * (1 - o) * .95); x.fillStyle = INK; x.fillRect(-rw * 1.2, -rh * 1.2 + rh * 2.4 * (1 - o) * .95, rw * 2.4, 11); }
      }
      x.restore(); eye(x); x.strokeStyle = INK; x.lineWidth = dv ? 15 : 10; x.stroke(); if (!dv) { x.lineWidth = 21; x.beginPath(); x.ellipse(0, 0, rw, rh, 0, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
      if (dv) { e.save(); e.translate(s * ex, ey); e.rotate(s * -.3); eye(e); e.fillStyle = '#ffb010'; e.fill(); e.fillStyle = '#000'; e.beginPath(); e.ellipse(px, py, rw * .13 * f.pupil, rh * .78, 0, 0, 7); e.fill(); e.restore(); }
      x.restore();
    }
    if (mum && o > .12) { x.strokeStyle = INK; x.lineWidth = 11; for (const q of [.55, .8, 1.05]) { x.beginPath(); x.moveTo(s * rw * q * .86, -rh * (1.12 - q * .5)); x.lineTo(s * rw * (q + .32), -rh * (1.32 - q * .5)); x.stroke(); } } x.strokeStyle = dv ? L.ink || '#2a0d5c' : kind === 'dada' ? '#fbf8f0' : '#1d1016'; x.lineWidth = dv ? 34 : kind === 'dada' ? 50 : mum ? 20 : 27; const by = -rh * 1.32 - f.brow * R * .12 - (dv ? R * .06 : 0), a = f.ang * R * .13; x.beginPath(); x.moveTo(-s * rw * .95, by + a); x.quadraticCurveTo(0, by - R * .07, s * rw * 1.15, by - a * .8 + R * .03); x.stroke(); x.restore();
  }
  if (dv) { x.strokeStyle = L.ink || '#3a1a80'; x.lineWidth = 11; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * R * .06, R * .22); x.quadraticCurveTo(s * R * .13, R * .27, s * R * .09, R * .32); x.stroke(); x.beginPath(); x.moveTo(s * R * .06, -R * .2); x.lineTo(s * R * .1, -R * .36); x.stroke(); } }
  else { x.strokeStyle = L.skin2; x.lineWidth = 13; x.beginPath(); x.arc(0, R * .24, R * .055, .2, 2.7); x.stroke(); }
  if (mum) { x.fillStyle = '#d01238'; x.beginPath(); x.arc(0, -R * .4, R * .058, 0, 7); x.fill(); }
  if (kind === 'dada') { x.strokeStyle = L.skin2; x.lineWidth = 9; for (const y of [-.62, -.74]) { x.beginPath(); x.moveTo(-R * .28, R * y); x.quadraticCurveTo(0, R * (y - .05), R * .28, R * y); x.stroke(); } }
  if (kind === 'papa') { x.fillStyle = '#5a4038'; x.globalAlpha = .16; x.beginPath(); x.ellipse(0, R * .62, R * .52, R * .36, 0, 0, 7); x.fill(); x.globalAlpha = 1; }
  // mouth
  const my = R * (dv ? .5 : .5), mw = R * (dv ? .43 : .27) * f.wide, op = f.mouth * R * (dv ? .34 : .42), c = f.smile * R * .16;
  const lip = () => { x.beginPath(); x.moveTo(-mw, my - c); x.quadraticCurveTo(0, my + c * 1.1 - op * .28, mw, my - c); x.quadraticCurveTo(mw * .82, my + c + op * .95, 0, my + c * 1.1 + op); x.quadraticCurveTo(-mw * .82, my + c + op * .95, -mw, my - c); x.closePath(); };
  if (op > 7) {
    lip(); x.fillStyle = '#4a0a1e'; x.fill(); x.save(); x.clip(); x.fillStyle = '#e8506a'; x.beginPath(); x.ellipse(0, my + c + op * 1.05, mw * .6, op * .45, 0, 0, 7); x.fill();
    x.fillStyle = '#fffaf0';
    if (dv) { const n = 9; for (let i = 0; i < n; i++) { const a = -mw + 2 * mw * i / n, w = 2 * mw / n, k = 1 - ((i + .5) / n * 2 - 1) ** 2, y = my - c + (c * 2.1 - op * .28) * k * .5 - 6, h = (i === 2 || i === 6 ? .75 : .42) * Math.min(op, R * .22) + 14; x.beginPath(); x.moveTo(a, y - 30); x.lineTo(a, y); x.lineTo(a + w / 2, y + h); x.lineTo(a + w, y); x.lineTo(a + w, y - 30); x.fill(); } for (let i = 0; i < 6; i++) { const a = -mw * .62 + mw * 1.24 * i / 6, w = mw * 1.24 / 6; x.beginPath(); x.moveTo(a, my + c + op * 1.15); x.lineTo(a + w / 2, my + c + op * .66); x.lineTo(a + w, my + c + op * 1.15); x.fill(); } }
    else if (f.teeth) { x.beginPath(); x.moveTo(-mw, my - c - 20); x.quadraticCurveTo(0, my + c * 1.1 - op * .28 + op * .34, mw, my - c - 20); x.lineTo(mw, my - c - 60); x.lineTo(-mw, my - c - 60); x.fill(); }
    x.restore(); if (hf) { x.fillStyle = '#fffaf0'; for (const q of [.3, .62]) { x.beginPath(); x.moveTo(mw * (q - .13), my - c * .6 - 6); x.lineTo(mw * q, my - c + op * .42 + 26); x.lineTo(mw * (q + .13), my - c * .8 - 6); x.fill(); } } lip(); x.strokeStyle = mum ? '#b3123a' : INK; x.lineWidth = mum ? 19 : 12; x.stroke();
  } else { x.strokeStyle = mum ? '#b3123a' : INK; x.lineWidth = mum ? 21 : 15; x.beginPath(); x.moveTo(-mw, my - c); x.quadraticCurveTo(0, my + c * 1.3, mw, my - c); x.stroke(); if (dv || hf) { x.fillStyle = '#fffaf0'; for (const s of hf ? [1] : [-1, 1]) { x.beginPath(); x.moveTo(s * mw * .7, my - c * .3); x.lineTo(s * mw * .58, my + R * .13); x.lineTo(s * mw * .42, my + c * .12); x.fill(); } } }
  if (f.sweat > 0) for (const [sx, sy, k] of [[.78, -.38, 1], [-.72, -.5, .7], [.6, -.62, .55]]) { x.fillStyle = '#bfe8ff'; x.strokeStyle = '#3a6fae'; x.lineWidth = 6; x.globalAlpha = f.sweat; const X = sx * R, Y = (sy + f.sweat * .1) * R, r = R * .06 * k; x.beginPath(); x.moveTo(X, Y - r * 2.2); x.quadraticCurveTo(X + r * 1.5, Y, X, Y + r); x.quadraticCurveTo(X - r * 1.5, Y, X, Y - r * 2.2); x.fill(); x.stroke(); x.globalAlpha = 1; }
}

class Hand {
  constructor(m, L, claw) {
    this.k = L.hand; this.g = group(); this.palm = ball(.085, m, { s: [1.0, 1.05, .58] }); this.palm.position.y = .05; this.g.add(this.palm); this.f = [];
    for (let i = 0; i < 5; i++) { const t = new Tube(m, { seg: 7, rad: 8, px: 4 }); this.g.add(t.mesh); let c; if (claw) { c = mesh(new THREE.ConeGeometry(.02, .085, 7), toon('#fff3d8'), { px: 3 }); this.g.add(c); } this.f.push([t, c]); }
    this.g.scale.setScalar(L.hand);
  }
  /** curl 0 = spread open, 1 = fist, point = index straight. Local +y runs along the forearm, +z out of the palm. */
  set(curl, side, point = 0) {
    this.f.forEach(([t, claw], i) => {
      const th = i === 4, c = i === 0 ? curl * (1 - point) : curl, x = th ? -.075 : -.058 + i * .039, sp = (1 - c) * (th ? -.75 : (i - 1.4) * .17), len = th ? .1 : [.115, .13, .12, .095][i], a = V(x * side, th ? .035 : .105, th ? .02 : 0), d = V(Math.sin(sp) * side, Math.cos(sp), .12);
      const m = a.clone().addScaledVector(d, len * .55).add(V(0, -c * .015, c * .05)), e = a.clone().addScaledVector(d, len * (1 - c * .95)).add(V(th ? c * .07 * side : 0, -c * .03, c * .085));
      t.set(bez(a, m, e), u => .0265 * (1 - .22 * u) * Math.sqrt(1 - u ** 7)); if (claw) { const q = e.clone().sub(m).normalize(); claw.position.copy(e).addScaledVector(q, .025); claw.quaternion.setFromUnitVectors(V(0, 1, 0), q); }
    });
  }
}

export class Puppet {
  constructor(kind, o = {}) {
    this.kind = kind; this.o = o; const L = this.L = { ...LOOK[kind], ...(o.look || {}) }, office = o.office, papa = kind === 'papa', dv = kind === 'devil', hf = kind === 'half', kid = kind === 'mastu' || hf, R = 1; this.g = group(); this.torso = group(); this.head = group(); this.g.add(this.torso); this.torso.add(this.head);
    const fc = this.fc = document.createElement('canvas'), ec = this.ec = document.createElement('canvas'); fc.width = fc.height = ec.width = ec.height = 1024; this.fx = fc.getContext('2d'); this.exx = ec.getContext('2d');
    this.ft = new THREE.CanvasTexture(fc); this.et = new THREE.CanvasTexture(ec); this.ft.colorSpace = this.et.colorSpace = THREE.SRGBColorSpace; this.ft.anisotropy = 4;
    this.fm = toon('#fff', { map: this.ft, rim: R, ...(dv || hf ? { emissive: '#fff', emissiveMap: this.et, emissiveIntensity: 1 } : {}) }); const skin = toon(L.skin, { rim: R }), two = (a, b) => toon('#fff', { rim: R, map: paint(64, 8, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = b; x.fillRect(w / 2, 0, w, h); }) }), back = hf ? two(L.skin, L.d.skin) : skin; this.head.add(this.skull = mesh(headGeo(kind), [this.fm, back], {}), mesh(headGeo(kind), skin, { cast: false })); const hull = this.head.children[1]; hull.geometry.clearGroups(); ink(hull, 6); hull.material = new THREE.MeshBasicMaterial({ visible: false });
    const top = toon(L.arm, { rim: R }), leg = toon(L.leg, { rim: R });
    // torso: lathe profile, front texture by planar projection
    const prof = office ? [[0, -.12], [.2, -.11], [.25, .0], [.26, .16], [.235, .36], [.23, .5], [.2, .62], [.12, .7], [.09, .8], [0, .82]] : papa ? [[0, -.14], [.25, -.13], [.31, .0], [.325, .14], [.28, .34], [.225, .52], [.12, .63], [.085, .74], [0, .76]] : dv ? [[0, -.09], [.15, -.08], [.17, 0], [.135, .16], [.17, .34], [.25, .5], [.235, .62], [.12, .7], [.09, .8], [0, .82]] : kind === 'mummy' ? [[0, -.1], [.17, -.09], [.19, 0], [.145, .17], [.19, .38], [.2, .5], [.1, .63], [.07, .72], [0, .8]] : kind === 'dada' ? [[0, -.12], [.24, -.11], [.29, .02], [.29, .2], [.25, .4], [.21, .54], [.11, .64], [.08, .74], [0, .76]] : [[0, -.12], [.2, -.11], [.235, .0], [.225, .2], [.215, .4], [.185, .54], [.1, .62], [.08, .7], [0, .72]];
    const tg = new THREE.LatheGeometry(new THREE.SplineCurve(prof.map(q => new THREE.Vector2(...q))).getPoints(40).map(q => new THREE.Vector2(Math.max(0, q.x), q.y)), 32), P = tg.attributes.position, U = tg.attributes.uv;
    for (let i = 0; i < P.count; i++) { U.setXY(i, hf || P.getZ(i) > -.02 ? P.getX(i) / .64 + .5 : .01, P.getY(i) + .15); P.setZ(i, P.getZ(i) * .78); if (dv && !office) P.setX(i, P.getX(i) * 1.12); } tg.computeVertexNormals();
    const tt = paint(512, 800, (x, w, h) => {
      const Y = y => h - (y + .15) * h, X = q => (q / .64 + .5) * w; x.fillStyle = L.arm; x.fillRect(0, 0, w, h); x.lineCap = 'round';
      if (office) { x.fillStyle = o.office; x.fillRect(0, 0, w, h); x.strokeStyle = '#0003'; x.lineWidth = 5; for (let i = -9; i < 10; i++) { x.beginPath(); x.moveTo(X(i * .035), 0); x.lineTo(X(i * .035), h); x.stroke(); } x.fillStyle = '#fffaf0'; x.beginPath(); x.moveTo(X(-.13), Y(.72)); x.lineTo(X(0), Y(.5)); x.lineTo(X(.13), Y(.72)); x.fill(); if (!o.plain) { x.fillStyle = '#d8203a'; x.strokeStyle = '#1a0a20'; x.lineWidth = 6; x.beginPath(); x.moveTo(X(-.03), Y(.58)); x.lineTo(X(.03), Y(.58)); x.lineTo(X(.055), Y(.16)); x.lineTo(X(0), Y(.08)); x.lineTo(X(-.055), Y(.16)); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.fillRect(X(.1), Y(.44), 66, 74); x.strokeRect(X(.1), Y(.44), 66, 74); x.fillStyle = '#2f6fe0'; x.fillRect(X(.12), Y(.49), 11, 66); x.fillStyle = '#d8203a'; x.fillRect(X(.16), Y(.49), 11, 66); } x.fillStyle = '#4a2a1c'; x.fillRect(0, Y(.0), w, 60); x.fillStyle = '#ffc62e'; x.fillRect(X(-.04), Y(.005), 64, 56); }
      else if (papa) { x.fillStyle = L.skin; x.fillRect(0, 0, w, h); x.fillStyle = '#fffdf6'; x.beginPath(); x.moveTo(0, Y(.38)); x.quadraticCurveTo(X(-.2), Y(.4), X(-.17), Y(.62)); x.lineTo(X(-.1), Y(.62)); x.quadraticCurveTo(X(0), Y(.3), X(.1), Y(.62)); x.lineTo(X(.17), Y(.62)); x.quadraticCurveTo(X(.2), Y(.4), w, Y(.38)); x.lineTo(w, h); x.lineTo(0, h); x.fill(); x.strokeStyle = '#d9d2e4'; x.lineWidth = 5; for (let i = -8; i < 9; i++) { x.beginPath(); x.moveTo(X(i * .037), Y(.36)); x.lineTo(X(i * .037), h); x.stroke(); } x.strokeStyle = L.skin2; x.lineWidth = 7; for (const q of [-.04, 0, .04]) { x.beginPath(); x.moveTo(X(q), Y(.52)); x.lineTo(X(q + .012), Y(.47)); x.stroke(); } x.fillStyle = '#3a68b8'; x.fillRect(0, Y(-.03), w, h); }
      else if (dv) { x.strokeStyle = '#5c1f96'; x.lineWidth = 9; const l = (...p) => { x.beginPath(); x.moveTo(X(p[0]), Y(p[1])); x.quadraticCurveTo(X(p[2]), Y(p[3]), X(p[4]), Y(p[5])); x.stroke(); }; l(-.19, .47, -.1, .36, -.01, .43); l(.19, .47, .1, .36, .01, .43); l(0, .42, .005, .2, 0, .06); for (const y of [.3, .21, .12]) { l(-.085, y, -.045, y - .025, -.012, y); l(.085, y, .045, y - .025, .012, y); } }
      else if (kind === 'dada') { x.fillStyle = '#7a4a2c'; x.beginPath(); x.moveTo(0, 0); x.lineTo(X(-.13), 0); x.quadraticCurveTo(X(-.06), Y(.35), X(-.09), Y(-.02)); x.lineTo(0, Y(-.05)); x.fill(); x.beginPath(); x.moveTo(w, 0); x.lineTo(X(.13), 0); x.quadraticCurveTo(X(.06), Y(.35), X(.09), Y(-.02)); x.lineTo(w, Y(-.05)); x.fill(); x.fillStyle = '#c9a05a'; for (const y of [.42, .3, .18]) { x.beginPath(); x.arc(X(0), Y(y), 11, 0, 7); x.fill(); } }
      else if (kind === 'mummy') { x.fillStyle = L.skin; x.beginPath(); x.ellipse(X(0), Y(.68), 92, 120, 0, 0, 7); x.fill(); x.fillStyle = L.skin; x.fillRect(0, Y(.24), w, Y(.1) - Y(.24)); x.strokeStyle = '#ffc62e'; x.lineWidth = 13; x.strokeRect(-20, Y(.25), w + 40, 1); x.beginPath(); x.ellipse(X(0), Y(.62), 66, 78, 0, .2, 2.94); x.stroke(); x.fillStyle = '#ffc62e'; x.beginPath(); x.arc(X(0), Y(.52), 17, 0, 7); x.fill(); }
      else { if (hf) { x.fillStyle = L.d.arm; x.beginPath(); x.moveTo(w, 0); for (let i = 0; i <= 12; i++) x.lineTo(w / 2 + (i % 2 ? -15 : 15), h * i / 12); x.lineTo(w, h); x.fill(); } x.fillStyle = '#ffd93b'; x.strokeStyle = '#a8480a'; x.lineWidth = 7; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 36 : 82; x.lineTo(X(0) + Math.cos(a) * r, Y(.3) + Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); x.strokeStyle = '#ffd93b'; x.lineWidth = 26; x.beginPath(); x.moveTo(0, Y(.555)); x.lineTo(w, Y(.555)); x.stroke(); }
    });
    this.torso.add(this.belly = mesh(tg, toon('#fff', { map: tt, rim: R }), { px: 5.5 }));
    if (dv) {
      if (!office) this.torso.add(mesh(new THREE.TorusGeometry(.172, .035, 10, 30), toon('#ffc62e'), { r: [Math.PI / 2, 0, 0], s: [1.13, .85, 1.2], px: 4 }), ball(.05, toon('#ff2a48', { emissive: '#ff1030', emissiveIntensity: .5 }), { p: [0, 0, .15], s: [1, 1.15, .6], px: 4 }));
      const hm = toon('#ff4b5c', { rim: R }), ridge = u => (.105 * (1 - u ** 1.35) + .006) * (1 + .11 * (Math.sin(u * 40) > .2 ? 1 : 0));
      for (const s of [-1, 1]) { this.head.add(spike(V(s * .2, .36, .06), V(s * .5, .62, .08), V(s * .34, .98, .02), .1, hm, { seg: 44, r: ridge })); this.head.add(spike(V(s * .4, .02, -.02), V(s * .72, .02, -.04), V(s * .98, .3, -.14), .16, toon(L.skin, { rim: R }), { flat: .42, r: u => .15 * Math.sin(Math.PI * (.2 + .5 * Math.min(1, u * 1.6))) * (1 - u ** 1.7) + .004 })); }
      this.tail = new Tube(skin, { seg: 26, rad: 8 }); this.g.add(this.tail.mesh); this.tip = mesh(new THREE.ConeGeometry(.09, .2, 4), hm, { px: 4 }); this.g.add(this.tip);
      if (!office) this.buildCape();
      if (o.glasses) { for (const s of [-1, 1]) this.head.add(mesh(new THREE.TorusGeometry(.13, .02, 8, 30), toon('#1c1420'), { p: [s * .19, -.03, .52], r: [.1, s * .2, 0], px: 2.5 })); this.head.add(mesh(new THREE.CylinderGeometry(.015, .015, .12, 6), toon('#1c1420'), { p: [0, 0, .55], r: [0, 0, Math.PI / 2] })); const hr = toon('#241226', { rim: 1.2 }); for (const s of [-1, 1]) this.head.add(spike(V(s * .02, .49, .2), V(s * .3, .56, .3), V(s * .43, .26, .22), .085, hr)); this.torso.add(spike(V(.1, .42, .2), V(.12, .5, .24), V(.13, .56, .23), .02, toon('#2f6fe0'))); }
    } else if (papa) {
      const hr = toon('#241722', { rim: 1.4, side: THREE.DoubleSide }), cap = new THREE.SphereGeometry(HR * 1.05, 40, 26, 0, Math.PI * 2, 0, Math.PI * .52); cap.rotateX(-.95); cap.scale(1.08, 1.0, 1.02); this.head.add(mesh(cap, hr, { px: 5 }));
      for (const [a, b, c2, d, e, f, r] of [[-.3, .42, .24, .1, .54, .42, .11], [-.34, .4, .14, .3, .56, .32, .12], [-.3, .44, .0, .42, .5, .14, .12], [-.1, .5, -.1, .26, .72, -.1, .07]]) this.head.add(spike(V(a, b, c2), V((a + d) / 2, Math.max(b, e) + .1, (c2 + f) / 2 + .06), V(d, e - .06, f), r, hr));
      for (const s of [-1, 1]) { this.head.add(spike(V(s * .47, .2, .12), V(s * .56, .06, .16), V(s * .5, -.16, .18), .07, hr), ball(.105, skin, { p: [s * .52, -.03, 0], s: [.6, 1.15, .85] }), spike(V(s * .0, -.13, .485), V(s * .17, -.07, .55), V(s * .33, -.2, .42), .075, hr, { r: u => .078 * Math.sin(Math.PI * (.3 + .45 * u)) * (1 - u ** 3) + .004 })); }
      this.head.add(ball(.09, skin, { p: [0, -.04, .5], s: [1, .9, .9] }));
      this.legTex = toon('#fff', { rim: R, map: paint(128, 256, (x, w, h) => { x.fillStyle = '#4f86d8'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8f0ff'; for (let i = 0; i < 8; i++) x.fillRect(i * w / 8, 0, 5, h); x.fillStyle = '#2f5cae'; for (let j = 0; j < 7; j++) x.fillRect(0, j * h / 7, w, 5); }) });
    } else if (kind === 'dada') {
      const w = toon('#f7f4ee', { rim: R }); for (const s of [-1, 1]) {
        for (const [y, z, l] of [[.2, -.05, .34], [.06, -.16, .36], [.12, .08, .26], [-.08, -.2, .3], [.24, -.24, .3]]) this.head.add(spike(V(s * .4, y, z), V(s * .56, y + .06, z - .04), V(s * (.44 + l), y + .02 + z * .5, z - .14), .13, w));
        this.head.add(spike(V(s * .0, -.115, .47), V(s * .2, -.06, .56), V(s * .43, -.2, .4), .085, w, { r: u => .085 * Math.sin(Math.PI * (.3 + .45 * u)) * (1 - u ** 3) + .004 })); this.head.add(ball(.105, skin, { p: [s * .5, -.02, 0], s: [.6, 1.2, .85] }));
        this.head.add(mesh(new THREE.TorusGeometry(.135, .016, 8, 30), toon('#3a2a30'), { p: [s * .192, 0, .5], r: [0, s * .22, 0], px: 2.5 }), mesh(new THREE.CylinderGeometry(.012, .012, .42, 6), toon('#3a2a30'), { p: [s * .42, .03, .27], r: [Math.PI / 2, 0, s * -.0 ], px: 2 }));
      }
      this.head.add(ball(.085, skin, { p: [0, -.05, .5], s: [1, .9, .9] }), mesh(new THREE.CylinderGeometry(.013, .013, .12, 6), toon('#3a2a30'), { p: [0, .02, .53], r: [0, 0, Math.PI / 2] }));
    } else if (kind === 'mummy') {
      const hair = toon('#2a1620', { rim: 1.4, side: THREE.DoubleSide }), cap = new THREE.SphereGeometry(HR * 1.06, 40, 26, 0, Math.PI * 2, 0, Math.PI * .57); cap.rotateX(-.72); cap.scale(1.0, 1.02, 1.03); this.head.add(mesh(cap, hair, { px: 5 }), ball(.25, hair, { p: [0, .5, -.3], s: [1.05, .95, .9] }), mesh(new THREE.TorusGeometry(.2, .035, 8, 26), '#ffc62e', { p: [0, .38, -.24], r: [1.1, 0, 0], px: 3 }), mesh(new THREE.SphereGeometry(.03, 8, 8), '#e01230', { p: [0, .44, .3], s: [.7, 1, 1.9] }));
      for (const s of [-1, 1]) { this.head.add(spike(V(s * .06, .46, .26), V(s * .4, .42, .38), V(s * .5, .04, .16), .1, hair, { r: u => .1 * Math.sin(Math.PI * (.15 + .5 * u)) * (1 - u ** 3) + .004 }), ball(.085, skin, { p: [s * .485, -.04, .02], s: [.6, 1.1, .85] }), mesh(new THREE.TorusGeometry(.06, .018, 8, 18), '#ffc62e', { p: [s * .52, -.2, .04], r: [0, .5, 0], px: 3 })); }
      const st = paint(512, 512, (x, w, h) => { x.fillStyle = '#d8285a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#a81848'; x.lineWidth = 7; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(i * w / 12, h); x.lineTo(i * w / 12 + 8, 0); x.stroke(); } x.fillStyle = '#ffc62e'; x.fillRect(0, h * .9, w, h * .07); for (let i = 0; i < 24; i++) { x.beginPath(); x.arc(i * w / 24 + 10, h * .82, 8, 0, 7); x.fill(); } for (let i = 0; i < 40; i++) { x.beginPath(); x.arc((i * 97) % w, (i * 61) % (h * .75), 5, 0, 7); x.fill(); } });
      const sg = new THREE.LatheGeometry([[0, -.95], [.31, -.95], [.33, -.93], [.27, -.6], [.24, -.3], [.215, -.06], [.17, .05], [0, .06]].map(q => new THREE.Vector2(...q)), 40), sp = sg.attributes.position, su = sg.attributes.uv; for (let i = 0; i < sp.count; i++) { const a = Math.atan2(sp.getZ(i), sp.getX(i)), k = 1 + .045 * Math.sin(a * 9) * clamp(-sp.getY(i)); sp.setX(i, sp.getX(i) * k); sp.setZ(i, sp.getZ(i) * k * .86); su.setXY(i, su.getX(i) * 2, clamp(1 + sp.getY(i) / .95)); } sg.computeVertexNormals(); st.wrapS = THREE.RepeatWrapping; this.skirt = mesh(sg, toon('#fff', { map: st, rim: R }), { px: 5.5 }); this.g.add(this.skirt);
      const cloth = toon('#fff', { rim: R, map: paint(256, 256, (x, w, h) => { x.fillStyle = '#f4b52c'; x.fillRect(0, 0, w, h); for (const q of [.25, .75]) { x.fillStyle = '#c4163e'; x.fillRect(w * (q - .075), 0, w * .15, h); x.fillStyle = '#ffe07a'; x.fillRect(w * (q - .092), 0, 5, h); x.fillRect(w * (q + .076), 0, 5, h); } x.fillStyle = '#d8285a'; for (const q of [0, .5, 1]) for (let j = 0; j < 7; j++) { x.beginPath(); x.ellipse(w * q, h * (j + .5) / 7, 9, 6, 0, 0, 7); x.fill(); } }) }), pal = (a, b, c, w) => { const T = new Tube(cloth, { seg: 26, rad: 20, flat: .16 }); this.torso.add(T.mesh); T.set(bez(a, b, c), w, V(0, 0, 1)); };
      pal(V(-.17, -.03, .14), V(.0, .2, .31), V(.2, .6, .05), u => .055 + .055 * Math.sin(Math.PI / 2 * Math.min(1, u * 1.7))); pal(V(.2, .58, .06), V(.26, .5, -.28), V(.16, -.5, -.3), u => .11 + .05 * u);
      this.head.add(ball(.017, '#ffd84a', { p: [.052, -.115, .462], px: 1.8, cast: false }));
      if (o.queen) { const gm = toon('#ffc62e', { rim: 1, emissive: '#a86a00', emissiveIntensity: .35 }), rb = toon('#ff2a48', { emissive: '#ff1030', emissiveIntensity: .7 }), gr = toon('#2fd08a', { emissive: '#0a8a50', emissiveIntensity: .5 });
        for (let i = 0; i <= 10; i++) { const a = (i / 10 - .5) * 2.3, d = 1 - (i / 5 - 1) ** 2; this.torso.add(ball(.026 + .014 * d, i % 2 ? gm : i === 5 ? rb : gr, { p: [Math.sin(a) * .185, .63 - .13 * d, .075 + Math.cos(a) * .125], px: 2.5 })); } this.torso.add(ball(.05, rb, { p: [0, .44, .185], s: [1, 1.3, .6], px: 3 })); for (const s of [-1, 1]) this.head.add(mesh(new THREE.ConeGeometry(.05, .1, 12), gm, { p: [s * .52, -.31, .04], px: 2.5 }), ball(.022, rb, { p: [s * .52, -.38, .04], px: 2 }));
        const cr = group(mesh(new THREE.CylinderGeometry(.36, .33, .14, 30, 1), gm, { px: 4 })); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, f = Math.cos(a) > .9 ? 1.5 : 1; cr.add(mesh(new THREE.ConeGeometry(.075, .26 * f, 10), gm, { p: [Math.sin(a) * .33, .13 + .1 * f, Math.cos(a) * .33], px: 3.5 }), ball(.035, rb, { p: [Math.sin(a) * .33, .13 + .23 * f, Math.cos(a) * .33], px: 2.5 })); } cr.add(ball(.06, rb, { p: [0, .0, .36], s: [1, 1.2, .6], px: 3 })); cr.position.set(0, .5, .02); cr.rotation.x = -.12; this.crown = cr; this.head.add(cr);
        const hm = toon('#c4163e', { rim: 1 }), ridge = u => (.1 * (1 - u ** 1.35) + .006) * (1 + .11 * (Math.sin(u * 40) > .2 ? 1 : 0)); for (const s of [-1, 1]) this.head.add(spike(V(s * .34, .34, .08), V(s * .78, .5, .1), V(s * .6, 1.0, .02), .1, hm, { seg: 44, r: ridge })); this.buildCape('#5a1a8c', '#3a0f66'); }
      this.limbTop = toon('#fff', { rim: R, map: paint(8, 128, (x, w, h) => { x.fillStyle = L.skin; x.fillRect(0, 0, w, h); x.fillStyle = '#d8285a'; x.fillRect(0, h * .58, w, h); x.fillStyle = '#ffc62e'; x.fillRect(0, h * .55, w, h * .04); }) });
    } else {
      const hair = toon('#2b1a22', { rim: 1.5 }), hair2 = hf ? toon(L.d.hair, { rim: 1.5 }) : hair, cap = new THREE.SphereGeometry(HR * 1.07, 40, 26, 0, Math.PI * 2, 0, Math.PI * .56); cap.rotateX(-.62); cap.scale(1.1, 1.0, 1.02); if (hf) { const q = cap.attributes; for (let i = 0; i < q.uv.count; i++) q.uv.setXY(i, clamp(q.position.getX(i) / 1.3 + .5, .02, .98), .5); } this.head.add(mesh(cap, hf ? Object.assign(two('#2b1a22', L.d.hair), { side: THREE.DoubleSide }) : hair, { px: 5 })); hair.side = THREE.DoubleSide;
      const S = [[-.42, .16, .26, -.52, .0, .3, .12], [-.3, .36, .36, -.44, .2, .5, .14], [-.12, .43, .39, -.24, .25, .58, .14], [.06, .44, .4, .0, .23, .6, .14], [.22, .4, .37, .26, .2, .55, .13], [.36, .28, .3, .47, .06, .4, .12], [.46, .1, .1, .56, -.12, .16, .11], [-.47, .08, .1, -.57, -.14, .14, .11],
        [-.2, .46, .1, -.42, .74, .16, .15], [.02, .5, .1, -.1, .86, .22, .17], [.2, .47, .06, .32, .82, .1, .16], [.36, .36, -.02, .64, .6, .02, .14], [-.38, .34, -.04, -.66, .5, -.02, .14], [0, .46, -.2, .12, .74, -.42, .17], [.28, .3, -.3, .5, .4, -.52, .16], [-.28, .3, -.3, -.48, .38, -.54, .16], [.2, .0, -.46, .32, -.18, -.6, .15], [-.2, .0, -.46, -.3, -.18, -.6, .15], [0, .1, -.48, .02, -.1, -.68, .16]];
      this.locks = S.map(([a, b, c, d, e, f, r]) => { const A = V(a, b, c), E = V(d, e, f), m = A.clone().lerp(E.sub(V(0, .1, 0)).multiplyScalar(1.13).add(V(0, .1, 0)), .5).add(A.clone().multiplyScalar(.28)), T = new Tube(a + d > .1 ? hair2 : hair, { seg: 12, rad: 9 }), rr = u => r * Math.sin(Math.PI * Math.min(.5, .24 + u * .6)) * (1 - u ** 1.7) + .004; this.head.add(T.mesh); return { T, A, m, E, rr }; });
      if (hf) { const ds = toon(L.d.skin, { rim: R }), ridge = u => (.1 * (1 - u ** 1.35) + .006) * (1 + .11 * (Math.sin(u * 40) > .2 ? 1 : 0)); this.head.add(spike(V(.24, .4, .1), V(.52, .66, .14), V(.42, 1.0, .06), .1, toon('#ff4b5c', { rim: R }), { seg: 44, r: ridge }), spike(V(.44, .0, 0), V(.76, 0, -.02), V(1.0, .27, -.12), .16, ds, { flat: .42, r: u => .14 * Math.sin(Math.PI * (.2 + .5 * Math.min(1, u * 1.6))) * (1 - u ** 1.7) + .004 })); }
      for (const s of hf ? [-1] : [-1, 1]) this.head.add(ball(.1, skin, { p: [s * .535, -.04, .0], s: [.6, 1.1, .85] }));
    }
    this.limb = {}; for (const s of ['l', 'r']) { const D = hf && s === 'l' ? L.d : 0, m = (c, d) => D ? toon(D[c], { rim: R }) : d, a = new Tube(this.limbTop || m('arm', top), { rad: 14 }), l = new Tube(this.legTex || m('leg', leg), { rad: 14 }), claw = dv || !!D, h = new Hand(m('skin', skin), L, claw); if (papa && s === 'l') h.g.add(mesh(new THREE.TorusGeometry(.068, .018, 8, 22), '#5a3018', { p: [0, -.07, 0], r: [Math.PI / 2, 0, 0], px: 2.5 }), mesh(new THREE.CylinderGeometry(.045, .045, .025, 18), '#ffe9a8', { p: [0, -.07, -.075], r: [Math.PI / 2, 0, 0], px: 2.5 })); if (kind === 'mummy') for (const y of [-.05, -.085, -.12]) h.g.add(mesh(new THREE.TorusGeometry(.066, .014, 7, 20), y < -.08 && y > -.1 ? '#2fae7a' : '#ffc62e', { p: [0, y, 0], r: [Math.PI / 2, 0, 0], px: 2.5 })); this.g.add(a.mesh, l.mesh, h.g); const ft = group(ball(.13, toon((D || L).shoe, { rim: R }), { s: claw ? [.75, .55, 1.35] : [.8, .6, 1.25] })); if (claw) for (const q of [-1, 0, 1]) ft.add(mesh(new THREE.ConeGeometry(.024, .1, 7), toon('#fff3d8'), { p: [q * .055, -.015, .2], r: [Math.PI / 2, 0, 0], px: 3 })); this.g.add(ft); this.limb[s] = { a, l, h, ft }; }
  }
  buildCape(c1 = '#c4163e', c2 = '#a01034') {
    const nx = this.nx = 22, ny = this.ny = 20, n = (nx + 1) * (ny + 1), g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    const id = (l, i, j) => l * n + j * (nx + 1) + i; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = l => [id(l, i, j), id(l, i + 1, j), id(l, i, j + 1), id(l, i + 1, j + 1)]; let [a, b, c, d] = q(0); ix.push(a, b, c, b, d, c); [a, b, c, d] = q(1); ix.push(a, c, b, b, c, d); }
    const side = (a, b) => { for (let k = 0; k < a.length - 1; k++) ix.push(a[k], b[k], a[k + 1], a[k + 1], b[k], b[k + 1]); }, line = (l, f, m) => [...Array(m + 1).keys()].map(k => f(l, k));
    side(line(0, (l, k) => id(l, k, ny), nx), line(1, (l, k) => id(l, k, ny), nx)); side(line(0, (l, k) => id(l, 0, k), ny), line(1, (l, k) => id(l, 0, k), ny)); side(line(1, (l, k) => id(l, nx, k), ny), line(0, (l, k) => id(l, nx, k), ny));
    g.setIndex(ix); this.cape = mesh(g, toon(c1, { rim: 1, side: THREE.DoubleSide }), { px: 0 }); this.cape.frustumCulled = false; g.computeVertexNormals(); ink(this.cape, 5); this.g.add(this.cape);
    for (const s of [-1, 1]) this.torso.add(spike(V(s * .06, .68, -.12), V(s * .3, .74, -.12), V(s * .34, .98, -.02), .13, toon(c2, { rim: 1 }), { flat: .4, r: u => .13 * (1 - u ** 1.6) + .004 }));
  }
  /** p: pos, ry, s, hip, lean, twist, side, head [pitch, yaw, roll], hl/hr (chest space) or hlW/hrW (world), fl/fr, curl, palm, wind, spread, legs, face */
  set(p, t) {
    const L = this.L, dv = this.kind === 'devil', g = this.g; g.position.set(...(p.pos || [0, 0, 0])); g.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0, 'YXZ'); g.scale.setScalar(p.s || 1); g.updateMatrixWorld(true);
    const inv = g.matrixWorld.clone().invert(), hip = V(p.hx || 0, p.hip ?? (dv || this.kind === 'mummy' ? .95 : this.kind === 'dada' ? .78 : this.kind === 'papa' ? .76 : .62), p.hz || 0), sq = p.sq || 0; this.torso.position.copy(hip); this.torso.rotation.set(p.lean || 0, p.twist || 0, p.side || 0, 'YXZ'); this.torso.scale.set(1 - sq * .4, 1 + sq, 1 - sq * .4); this.torso.updateMatrix();
    const [hp, hy, hr] = p.head || [0, 0, 0]; this.head.position.set(0, L.neck + (dv ? .4 : .37), .03); this.head.rotation.set(hp, hy, hr, 'YXZ');
    const M = this.torso.matrix, put = (k, def) => p[k + 'W'] ? V(...p[k + 'W']).applyMatrix4(inv) : V(...(p[k] || def)).applyMatrix4(M);
    for (const [s, q] of [[-1, 'r'], [1, 'l']]) {
      const o = this.limb[q], S = V(s * L.sh, dv ? .6 : .5, 0).applyMatrix4(M), H = put('h' + q, [s * .38, .08, .1]), rot = this.torso.rotation;
      const reach = (A, B, len, pole) => { const d = B.clone().sub(A); let D = d.length(); if (D > len * 1.98) { B.copy(A).addScaledVector(d, len * 1.98 / D); D = len * 1.98; } const dir = B.clone().sub(A).normalize(); pole.addScaledVector(dir, -pole.dot(dir)).normalize(); return A.clone().lerp(B, .5).addScaledVector(pole, Math.sqrt(Math.max(0, len * len - D * D / 4))); };
      const E = reach(S, H, L.armL, V(...(p['p' + q] || [s * 1, -.8, -.35])).applyEuler(rot)), C = E.clone().add(E.clone().sub(S.clone().lerp(H, .5)).multiplyScalar(.75)), c = bez(S, C, H); o.a.set(c, u => mix(L.ra, L.ra2, u) * (dv ? 1 + .22 * Math.sin(Math.PI * clamp(u * 2.1)) - .1 * Math.sin(Math.PI * clamp(u * 2 - .5)) : u > .9 ? 1.16 : 1));
      const f = H.clone().sub(c(.85)).normalize(), pal = V(...(p['palm' + q] || p.palm || [0, 0, 1])).applyEuler(rot); if (p['dir' + q]) f.copy(V(...p['dir' + q])).applyEuler(rot).normalize(); pal.addScaledVector(f, -pal.dot(f)).normalize(); o.h.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.clone().cross(pal), f, pal)); o.h.g.position.copy(H); o.h.set(p['curl' + q] ?? p.curl ?? .25, s, p['point' + q] || 0);
      const on = p.legs !== false && !this.skirt; o.l.mesh.visible = o.ft.visible = on;
      if (on) { const Hp = V(s * L.hip, .0, 0).applyMatrix4(M), F = p['f' + q + 'W'] ? V(...p['f' + q + 'W']).applyMatrix4(inv) : V(...(p['f' + q] || [s * .16, .07, 0])), kn = reach(Hp, F, L.legL, V(s * .45, .15, 1)), kc = kn.clone().add(kn.clone().sub(Hp.clone().lerp(F, .5)).multiplyScalar(.75)); o.l.set(bez(Hp, kc, F), u => mix(L.rl, L.rl2, u) * (dv ? 1 + .15 * Math.sin(Math.PI * clamp(u * 1.8 - .7)) : 1), V(1, 0, 0)); o.ft.position.copy(F).add(V(0, .0, .05)); o.ft.rotation.set(p['a' + q] || 0, s * .25, 0); }
    }
    if (this.tail) { const w = t * 3, b = hip.clone().add(V(0, .02, -.14).applyEuler(this.torso.rotation)), at = u => V(b.x + .95 * Math.sin(u * 1.5) + Math.sin(w - u * 3.4) * .13 * u, b.y - .16 * Math.sin(u * 3.1) + .62 * u ** 2.4 + Math.cos(w - u * 3) * .07 * u, b.z - .2 * u); this.tail.set(at, u => .038 * (1 - u * .45)); this.tip.position.copy(at(1)); this.tip.quaternion.setFromUnitVectors(V(0, 1, 0), at(1).sub(at(.94)).normalize()); }
    if (this.skirt) { this.skirt.position.copy(hip); this.skirt.scale.y = hip.y / .95; this.skirt.rotation.set(0, (p.twist || 0) * .6, (p.sway || 0)); }
    if (this.cape) this.setCape(p, t, M);
    if (this.locks) for (const [i, k] of this.locks.entries()) { const w = (p.wind || 0) * (.6 + .4 * Math.sin(t * 13 + i * 1.7)), b = (p.bounce || 0) * Math.sin(i * 2.1 + t * 25) * .3, e = k.E.clone().add(V(b * .06, w * .09 + (p.hairUp || 0) * .2 * (k.E.y > .3 ? 1 : 0), -w * .2)); k.T.set(bez(k.A, k.m, e), k.rr); }
    drawFace(this.fx, this.exx, this.kind, L, { ...FACE, ...(p.face || {}) }); this.ft.needsUpdate = this.et.needsUpdate = true; if (dv || this.kind === 'half') this.fm.emissiveIntensity = p.glow ?? 1;
  }
  setCape(p, t, M) {
    const { nx, ny } = this, n = (nx + 1) * (ny + 1), P = this.cape.geometry.attributes.position, w = p.wind ?? .3, sp = p.spread || 0, len = p.capeLen || 1.25, fall = p.fall ?? 1, v = V();
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const a = i / nx * 2 - 1, u = j / ny, W = mix(.29, mix(.52, 1.35, sp), u ** .8), wave = Math.sin(a * 7 + t * 5 * (1 + w) - u * 3) * .05 * u + Math.sin(u * 7 - t * 9 + a * 2) * .11 * w * u, scal = .06 * Math.abs(Math.sin(a * Math.PI * 2.5)) * (u > .85 ? (u - .85) / .15 : 0);
      v.set(a * W, .66 - .02 * a * a, -.17 + a * a * .16 * (1 - u)).applyMatrix4(M); v.y -= (u * len * fall - scal) * (1 - .55 * w) - sp * .55 * u * Math.abs(a) ** 1.5 + (1 - fall) * -.0; v.z -= u * (.1 + w * .85 * len) + wave; v.x += wave * .5 + (p.capeX || 0) * u; if (p.floor !== undefined && v.y < p.floor) { v.z -= (p.floor - v.y) * .6; v.y = p.floor + .01; }
      const k = j * (nx + 1) + i; P.setXYZ(k, v.x, v.y, v.z + .012); P.setXYZ(n + k, v.x, v.y, v.z - .012);
    }
    P.needsUpdate = true; this.cape.geometry.computeVertexNormals();
  }
}

/** The house cat, and Dadaji's false teeth. */
export class Cat {
  constructor() {
    const f = toon('#8f93a8', { rim: 1 }), w = toon('#eceef6', { rim: 1 }), d = toon('#5a5e76'); this.g = group(); this.head = group(); this.head.position.set(0, .62, .1); this.g.add(ball(.3, f, { p: [0, .28, 0], s: [.95, 1.1, .9] }), ball(.2, w, { p: [0, .28, .13], s: [.9, 1.2, .8], px: 0 }), this.head);
    for (const s of [-1, 1]) this.g.add(ball(.08, w, { p: [s * .11, .06, .24], s: [1, .75, 1.3] }));
    this.head.add(ball(.29, f, { s: [1.15, .92, .95] }), ball(.12, w, { p: [0, -.09, .21], s: [1.35, .8, .7], px: 0 }), ball(.03, toon('#ff8a9a'), { p: [0, -.02, .3], s: [1.3, .8, .8], px: 2 }));
    for (const s of [-1, 1]) this.head.add(mesh(new THREE.ConeGeometry(.12, .22, 4), f, { p: [s * .2, .26, 0], r: [0, .78, s * -.25], px: 4 }), mesh(new THREE.ConeGeometry(.065, .13, 4), '#ff9aa8', { p: [s * .2, .25, .06], r: [0, .78, s * -.25] }));
    this.eyes = [-1, 1].map(s => { const e = group(ball(.085, new THREE.MeshBasicMaterial({ color: '#c8f03a' }), { p: [0, 0, 0], s: [1, 1.1, .45], px: 3 }), ball(.04, new THREE.MeshBasicMaterial({ color: '#12121a' }), { p: [0, 0, .035], s: [.55, 1.6, .3], px: 0 })); e.position.set(s * .13, .07, .235); e.rotation.y = s * .3; this.head.add(e); return e; });
    for (const x of [-.09, 0, .09]) this.head.add(mesh(new THREE.CapsuleGeometry(.014, .09, 3, 6), d, { p: [x, .235, .13], r: [-.8, 0, 0] }));
    this.tail = new Tube(f, { seg: 18, rad: 8 }); this.g.add(this.tail.mesh);
  }
  set({ pos, ry = 0, s = 1, head = [0, 0, 0], wide = 1, sq = 0 }, t) { this.g.position.set(...pos); this.g.rotation.y = ry; this.g.scale.set(s * (1 - sq * .4), s * (1 + sq), s); this.head.rotation.set(...head, 'YXZ'); this.eyes.forEach(e => e.scale.set(wide, wide, 1)); this.tail.set(u => V(.2 + .32 * Math.sin(u * 2.2), .08 + .55 * u * u, -.2 - .1 * u + Math.sin(t * 2.4 + u * 3) * .12 * u), u => .06 * (1 - .3 * u)); }
}
export function dentures() {
  const g = group(), gum = toon('#ff6f86', { rim: .6 }), th = toon('#fffdf4', { rim: .4 }), jaw = k => { const j = group(), a = new Tube(gum, { seg: 16, rad: 8, px: 3 }).set(u => V(Math.cos(Math.PI * u) * .15, 0, Math.sin(Math.PI * u) * .13), () => .034, V(0, 1, 0)); j.add(a.mesh); for (let i = 0; i < 8; i++) { const q = Math.PI * (.08 + .84 * i / 7); j.add(mesh(new THREE.CapsuleGeometry(.021, .03, 3, 8), th, { p: [Math.cos(q) * .155, -k * .035, Math.sin(q) * .14], r: [0, Math.PI / 2 - q, 0], s: [1.1, 1, .7], px: 2.5 })); } return j; };
  g.up2 = jaw(1); g.lo = jaw(-1); g.add(g.up2, g.lo); g.open = o => { g.up2.position.y = .04 + o * .05; g.lo.position.y = -.04 - o * .05; g.up2.rotation.x = -o * .5; g.lo.rotation.x = o * .5; }; g.open(.2); return g;
}
