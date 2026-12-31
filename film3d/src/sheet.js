// Character turnaround: t = 0..n picks a pose.
import { THREE, V, RES, Post, toon, mesh, RIM } from './kit.js'; import { Puppet } from './chars.js';
let R, P, sc, cam, m, d;
export function init(c) { RES.set(c.width, c.height); R = new THREE.WebGLRenderer({ canvas: c, preserveDrawingBuffer: true }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; P = new Post(R); sc = new THREE.Scene(); sc.background = new THREE.Color('#2b3a86'); cam = new THREE.PerspectiveCamera(30, c.width / c.height, .1, 100);
  const s = new THREE.DirectionalLight('#fff0d8', 2.6); s.position.set(-4, 6, 6); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.normalBias = .02; const q = s.shadow.camera; q.left = q.bottom = -3; q.right = q.top = 3; sc.add(s, new THREE.HemisphereLight('#8090ff', '#503070', 1.5), mesh(new THREE.PlaneGeometry(20, 20), '#6a5aa8', { r: [-Math.PI / 2, 0, 0] }));
  m = new Puppet('mastu'); d = new Puppet('devil'); sc.add(m.g, d.g); RIM.dir.value.set(.6, .6, -.6); }
export function draw(t) { const a = [0, .7, 1.57, 3.14][t % 4 | 0], b = t >= 4;
  m.set({ pos: [-.62, 0, 0], ry: a, head: b ? [.1, .2, .1] : [0, 0, 0], hl: b ? [.35, .7, .3] : undefined, hr: b ? [-.3, .75, .25] : undefined, curl: b ? 0 : .3, face: b ? { mouth: .9, brow: 1, ang: -.6, pupil: .6, sweat: 1, smile: -.3 } : {} }, t);
  d.set({ pos: [.62, 0, 0], ry: a, hl: b ? [.6, .75, .2] : undefined, hr: b ? [-.6, .7, .2] : undefined, curl: .15, wind: b ? .6 : .1, spread: b ? .7 : 0, floor: .02, face: b ? { mouth: .8, smile: 1 } : { smile: .8 } }, t);
  cam.position.set(0, 1.5, 8.4); cam.lookAt(0, 1.05, 0); P.render(sc, cam, { t }); return R.domElement; }
