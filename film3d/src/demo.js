// A two-second look behind the scenes: wire, clay, finished picture of the same Papa in the same kitchen. t < 0: stills (-1 finished, -2 soft skin).
import { THREE, V, K, clamp, mix, smooth, RIM, FOGR, group } from './kit.js'; import { Puppet } from './chars.js'; import { kitchen } from './sets.js'; import { fridge } from './sets2.js'; import { S, open, shot, words } from './stage.js';
let A, F, papa, blue, red, fill, flat = [], soft = new Map();
const dark = new THREE.MeshBasicMaterial({ color: '#0a1030', polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), wire = new THREE.MeshBasicMaterial({ color: '#48d8ff', wireframe: true, transparent: true, opacity: .55 }), clay = new THREE.MeshStandardMaterial({ color: '#c9c2ba', roughness: .85 });
export async function init(cv, dt) {
  open(cv, dt); papa = new Puppet('papa'); A = kitchen({ fridge: 1 }); F = fridge(); F.g.position.set(-1.75, 0, -3); A.s.add(F.g, papa.g);
  blue = new THREE.DirectionalLight('#4a78ff', 0); blue.position.set(4, 3, 2); red = new THREE.PointLight('#ff3a20', 0, 9, 1.4); red.position.set(-1.5, 1.7, -.3); fill = new THREE.DirectionalLight('#fff0e0', 0); fill.position.set(-2, 4, 6); A.s.add(blue, blue.target, red, fill, fill.target);
}
function pose(n, t) {
  FOGR.value.set(1e4, 2e4); RIM.color.value.set('#ff9a5a'); RIM.dir.value.set(-.6, .35, -1); RIM.amt.value = 1.3; A.set(n, { open: .5, jp: [1.5, .95, -2.4] }); A.sp.intensity = 0; A.L.intensity = 2; A.hemi.intensity = 1.6; A.key.intensity = 2.2; A.key.color.set('#ff9a60'); A.key.position.set(-1.2, 2.2, .4); F.set(n, 1); blue.intensity = red.intensity = fill.intensity = 0;
  const w = Math.sin(t * 11) * .22, a = mix(-.42, .3, t / 2); papa.set({ pos: [0, Math.abs(Math.sin(t * 5.5)) * .03, .6], ry: .05, hip: .76, lean: .03, side: Math.sin(t * 5.5) * .04, head: [-.04, .05, Math.sin(t * 5.5) * .07], hl: [.4, .42, .32], hr: [-.55 + w * .5, 1.12, .3], curl: .1, palm: [0, 0, 1], face: { mouth: .55 + .3 * Math.abs(Math.sin(t * 9)), smile: 1.1, brow: .9, ang: -.2, eyeS: 1.08, pupil: 1.1, blush: .8 } }, n);
  shot([Math.sin(a) * 4.0, 1.75, .6 + Math.cos(a) * 4.0], [0, 1.45, .5], 50);
}
const swap = (fn, run) => { const old = []; A.s.traverse(o => { if (o.isSprite || (o.isMesh && (o.material.isShaderMaterial || o.material.transparent))) { if (fn(o, 1)) { old.push([o, o.material, o.visible]); o.visible = false; } } else if (o.isMesh) { const m = fn(o, 0); if (m) { old.push([o, o.material, o.visible]); o.material = m; } } }); run(); for (const [o, m, v] of old) { o.material = m; o.visible = v; } };
/** Toon paint to soft skin: same colours and textures, real shading, no ink. */
const real = o => { const m = o.material; if (!m.isMeshToonMaterial) return null; if (!soft.has(m)) soft.set(m, new THREE.MeshPhysicalMaterial({ color: m.color, map: m.map, side: m.side, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, roughness: .5, sheen: .5, sheenRoughness: .5, sheenColor: new THREE.Color('#ff8a60') })); return soft.get(m); };
const R = { 
  wire() { const bg = A.s.background; A.s.background = new THREE.Color('#050a20'); S.R.setRenderTarget(null); swap((o, x) => x, () => { A.s.overrideMaterial = dark; S.R.render(A.s, S.cam); S.R.autoClear = false; A.s.background = null; A.s.overrideMaterial = wire; S.R.render(A.s, S.cam); S.R.autoClear = true; A.s.overrideMaterial = null; }); A.s.background = bg; },
  clay() { const k = A.key.color.clone(); A.key.color.set('#fff'); fill.intensity = 1.6; A.L.intensity = .8; A.hemi.intensity = 1.1; F.g.traverse(o => { if (o.isPointLight) { o.userData.c = o.color.clone(); o.color.set('#fff'); } }); swap((o, x) => x || clay, () => S.P.render(A.s, S.cam, { t: S.now, vig: .5, bloom: .1 })); F.g.traverse(o => { if (o.userData.c) o.color.copy(o.userData.c); }); A.key.color.copy(k); },
  done() { S.P.render(A.s, S.cam, { t: S.now, focus: 3.7, ap: .6, vig: .6, bloom: .42 }); },
  soft() { A.L.intensity = .5; A.hemi.intensity = .35; A.key.intensity = 1.2; fill.intensity = .9; blue.intensity = 2.6; red.intensity = 5; F.g.traverse(o => { if (o.isPointLight) o.intensity *= .5; }); swap((o, x) => x ? o.material.isShaderMaterial : real(o), () => S.P.render(A.s, S.cam, { t: S.now, focus: 3.5, ap: .8, vig: .9, bloom: .22 })); } };
export function draw(t) {
  const still = t < 0, x = S.x2, W = S.out.width, H = S.out.height, k = W / 1080, u = still ? 1.45 : t; S.now = u;
  const L = still ? [[t < -1.5 ? 'soft' : 'done', 1]] : [['wire', 1, '1. ढाँचा'], ['clay', smooth(.45, .75, t), '2. मिट्टी का मॉडल'], ['done', smooth(1.0, 1.3, t), '3. रंग और रोशनी']]; let name = '';
  L.forEach(([id, s, txt], i) => { if (s <= 0 || (L[i + 1] && L[i + 1][1] >= 1)) return; pose(u, u); R[id](); const X = W * s; x.save(); x.beginPath(); x.rect(0, 0, X, H); x.clip(); x.drawImage(S.R.domElement, 0, 0); x.restore(); if (i && s < 1) { x.fillStyle = '#fff'; x.shadowColor = '#ffd92e'; x.shadowBlur = 30 * k; x.fillRect(X - 4 * k, 0, 8 * k, H); x.shadowBlur = 0; } if (s > .5) name = txt; });
  if (!still) words(name, 1660, 96, 1, 1, '#ffd92e'); return S.out;
}
