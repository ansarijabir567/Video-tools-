// Character turnaround: t = 0..5 picks a pose.
import { THREE, V, RES, Post, toon, mesh, RIM } from './kit.js'; import { Puppet, Cat, dentures } from './chars.js';
let R, P, sc, cam, A, cat, dn;
export function init(c) { RES.set(c.width, c.height); R = new THREE.WebGLRenderer({ canvas: c, preserveDrawingBuffer: true }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; P = new Post(R); sc = new THREE.Scene(); sc.background = new THREE.Color('#2b3a86'); cam = new THREE.PerspectiveCamera(34, c.width / c.height, .1, 100);
  const s = new THREE.DirectionalLight('#fff0d8', 2.6); s.position.set(-4, 6, 6); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.normalBias = .02; const q = s.shadow.camera; q.left = q.bottom = -4; q.right = q.top = 4; sc.add(s, new THREE.HemisphereLight('#a0a8ff', '#704a80', 2), mesh(new THREE.PlaneGeometry(20, 20), '#6a5aa8', { r: [-Math.PI / 2, 0, 0] }));
  A = ['half', 'dada', 'mummy'].map(k => { const p = new Puppet(k); sc.add(p.g); return p; }); cat = new Cat(); dn = dentures(); sc.add(cat.g); cat.head.add(dn); dn.position.set(0, -.13, .27); RIM.dir.value.set(.6, .6, -.6); }
export function draw(t) { const a = [0, .7, 1.57, 3.14][t % 4 | 0], b = t >= 4;
  A.forEach((p, i) => p.set({ pos: [(i - 1) * 1.3, 0, 0], ry: a, hl: b ? [.4, .62, .3] : undefined, hr: b ? [-.36, .7, .3] : undefined, curl: b ? 0 : .3, face: b ? { mouth: .8, brow: 1, ang: [-.5, .8, .9][i], smile: [.6, 0, -.3][i], teeth: i !== 1 } : {} }, t));
  cat.set({ pos: [-.6, 0, 1.4], ry: a }, t); dn.visible = b; cam.position.set(0, 1.9, 8.6); cam.lookAt(0, 1.35, 0); P.render(sc, cam, { t }); return R.domElement; }
