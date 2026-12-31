// Toon rendering kit: two-tone materials with rim light, ink outlines, tubes, painted textures, depth-of-field + bloom post.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { THREE };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const rng = (s = 1) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const wob = (t, s = 0) => (Math.sin(t * 1.7 + s) + Math.sin(t * 2.9 + s * 2.3) * .6 + Math.sin(t * 5.3 + s * 4.1) * .25) / 1.85;
const EASE = { s: k => k * k * (3 - 2 * k), l: k => k, i: k => k * k * k, o: k => 1 - (1 - k) ** 3, b: k => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; }, h: () => 0 };
/** Keyframes [[time, value|array, ease of the move INTO this key]]. */
export function K(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) {
    const [a, x] = keys[i - 1], [b, y, e = 's'] = keys[i], k = EASE[e]((t - a) / (b - a));
    return Array.isArray(x) ? x.map((v, j) => mix(v, y[j], k)) : mix(x, y, k);
  }
  return keys[keys.length - 1][1];
}

export const RES = new THREE.Vector2(1080, 1920), FOG = { value: new THREE.Color('#1d2358') }, FOGR = { value: new THREE.Vector2(1e4, 2e4) };
const ramp = new THREE.DataTexture(new Uint8Array([30, 30, 36, 150, 255, 255, 255, 255]), 8, 1, THREE.RedFormat); ramp.needsUpdate = true;
export const RIM = { color: { value: new THREE.Color('#8fb2ff') }, dir: { value: V(0, .5, -1) }, amt: { value: .9 } };
export function toon(color, o = {}) {
  const { rim = 0, ...rest } = o, m = new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...rest });
  if (rim) m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { rC: RIM.color, rD: RIM.dir, rA: RIM.amt, rK: { value: rim } });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rC,rD; uniform float rA,rK;')
      .replace('#include <opaque_fragment>', `vec3 rv=normalize(vViewPosition); float rf=1.-max(dot(normal,rv),0.); vec3 rd=normalize((viewMatrix*vec4(rD,0.)).xyz);
        outgoingLight+=rC*rA*rK*smoothstep(.56,.62,rf)*smoothstep(.05,.3,dot(normal,rd)); #include <opaque_fragment>`.replace('; #include', ';\n#include'));
  };
  return m;
}
const inkMats = {};
function inkMat(px) {
  return inkMats[px] ||= new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { px: { value: px }, res: { value: RES }, fogC: FOG, fogR: FOGR },
    vertexShader: `uniform float px; uniform vec2 res; varying float d; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vec4 p=projectionMatrix*mv; vec3 n=normalize(normalMatrix*normal);
      d=-mv.z; float w=px*clamp(4.2/p.w,.16,1.7)*res.y/1920.; p.xy+=n.xy/max(length(n.xy),.35)*w*2./res*p.w; gl_Position=p; }`,
    fragmentShader: `uniform vec3 fogC; uniform vec2 fogR; varying float d; void main(){ gl_FragColor=vec4(mix(vec3(.010,.006,.022),fogC,smoothstep(fogR.x,fogR.y,d)),1.); }` });
}
/** Add an ink hull. Hard-edged geometry gets welded, smooth normals so corners stay closed. */
export function ink(mesh, px = 5, hard = false) {
  let g = mesh.geometry;
  if (hard) { g = g.clone(); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.clearGroups(); g = mergeVertices(g, 1e-3); g.computeVertexNormals(); }
  const o = new THREE.Mesh(g, inkMat(px)); o.frustumCulled = mesh.frustumCulled; mesh.add(o); return mesh;
}
export function mesh(g, m, { p, r, s, px = 0, hard = false, cast = true, recv = true } = {}) {
  const x = new THREE.Mesh(g, typeof m === 'string' ? toon(m) : m); x.castShadow = cast; x.receiveShadow = recv;
  if (p) x.position.set(...p); if (r) x.rotation.set(...r); if (s) Array.isArray(s) ? x.scale.set(...s) : x.scale.setScalar(s);
  return px ? ink(x, px, hard) : x;
}
export const box = (w, h, d, m, o = {}) => mesh(new THREE.BoxGeometry(w, h, d), m, { px: 3.5, hard: true, ...o });
export const ball = (r, m, o = {}) => mesh(new THREE.SphereGeometry(r, 28, 20), m, { px: 5, ...o });
export const group = (...c) => { const g = new THREE.Group(); c.length && g.add(...c); return g; };

/** Tube whose path and radius can be rewritten every frame; ends are closed. */
export class Tube {
  constructor(m, { seg = 14, rad = 12, px = 5, flat = 1 } = {}) {
    this.seg = seg; this.rad = rad; this.flat = flat; const n = (seg + 1) * (rad + 1), g = new THREE.BufferGeometry(), ix = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const uv = new Float32Array(n * 2); for (let i = 0; i <= seg; i++) for (let j = 0; j <= rad; j++) uv.set([j / rad, i / seg], (i * (rad + 1) + j) * 2); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setIndex(ix); this.mesh = mesh(g, m, {}); this.mesh.frustumCulled = false; if (px) ink(this.mesh, px);
  }
  /** at(u) -> Vector3, r(u) -> radius */
  set(at, r, up = V(0, 0, 1)) {
    const { seg, rad, flat } = this, P = this.mesh.geometry.attributes.position, N = this.mesh.geometry.attributes.normal; let nrm = up.clone();
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, p = at(u), T = at(Math.min(1, u + .01)).sub(at(Math.max(0, u - .01))).normalize();
      nrm.addScaledVector(T, -nrm.dot(T)); if (nrm.lengthSq() < 1e-6) nrm.set(T.y, -T.x, .01); nrm.normalize(); const B = T.clone().cross(nrm);
      const R = i === 0 || i === seg ? 1e-4 : r(u), dr = (r(Math.min(1, u + .03)) - r(Math.max(0, u - .03))) * 2, end = i === 0 ? -1 : i === seg ? 1 : 0;
      for (let j = 0; j <= rad; j++) {
        const a = j / rad * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = i * (rad + 1) + j, d = nrm.clone().multiplyScalar(c * flat).addScaledVector(B, -s);
        P.setXYZ(k, p.x + d.x * R, p.y + d.y * R, p.z + d.z * R);
        const q = end ? T.clone().multiplyScalar(end) : nrm.clone().multiplyScalar(c).addScaledVector(B, -s * flat).addScaledVector(T, -dr).normalize(); N.setXYZ(k, q.x, q.y, q.z);
      }
    }
    P.needsUpdate = N.needsUpdate = true; return this;
  }
}
export const bez = (a, b, c) => u => a.clone().multiplyScalar((1 - u) ** 2).addScaledVector(b, 2 * u * (1 - u)).addScaledVector(c, u * u);
export const spike = (a, b, c, r, m, o = {}) => new Tube(m, { seg: 12, rad: 9, px: 5, ...o }).set(bez(a, b, c), o.r || (u => r * Math.sin(Math.PI * Math.min(.5, .22 + u * .6)) * (1 - u ** 2.2) + .004)).mesh;

/** Painted canvas texture. */
export function paint(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t;
}
/** Dry-brush blotches so flat colours look hand painted. */
export function brush(x, w, h, col, n, seed, a = .12, sx = 1, sy = 1) { const r = rng(seed); for (let i = 0; i < n; i++) { x.globalAlpha = a * r(); x.fillStyle = col; x.beginPath(); x.ellipse(r() * w, r() * h, (20 + r() * w * .16) * sx, (6 + r() * h * .07) * sy, 0, 0, 7); x.fill(); } x.globalAlpha = 1; }

export class Post {
  constructor(R) {
    this.R = R; const w = RES.x, h = RES.y, rt = (a, b, o = {}) => new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, ...o });
    this.a = rt(w, h, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); this.b1 = rt(w >> 3, h >> 3); this.b2 = rt(w >> 3, h >> 3);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const vs = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', M = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, depthTest: false });
    this.blur = M({ T: { value: null }, d: { value: new THREE.Vector2() }, th: { value: 0 } }, `varying vec2 v; uniform sampler2D T; uniform vec2 d; uniform float th; void main(){ vec3 c=vec3(0.); float s=0.; for(int i=-6;i<=6;i++){ float w=exp(-float(i*i)/14.); vec3 q=min((th>0.?textureLod(T,v+d*float(i),3.):texture2D(T,v+d*float(i))).rgb,4.); if(th>0.) q*=smoothstep(th,th+.5,max(q.r,max(q.g,q.b))); c+=q*w; s+=w; } gl_FragColor=vec4(c/s,1.); }`);
    this.fin = M({ T: { value: this.a.texture }, D: { value: this.a.depthTexture }, B: { value: this.b1.texture }, nf: { value: new THREE.Vector2() }, foc: { value: 5 }, ap: { value: 0 }, res: { value: RES }, t: { value: 0 }, vig: { value: .5 }, bloom: { value: .7 }, tint: { value: new THREE.Color(1, 1, 1) }, flash: { value: 0 }, dark: { value: 0 }, smear: { value: new THREE.Vector2() } }, `
      varying vec2 v; uniform sampler2D T,D,B; uniform vec2 nf,res,smear; uniform float foc,ap,t,vig,bloom,flash,dark; uniform vec3 tint;
      float dep(vec2 p){ float z=texture2D(D,p).r*2.-1.; return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x)); }
      float coc(float z){ return clamp(abs(1./foc-1./z)*ap,0.,1.)*24.; }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+t*3.1)*43758.5); }
      void main(){ vec3 c=textureLod(T,v,0.).rgb; 
        if(ap>0.){ float z0=dep(v),c0=coc(z0),s=1.; float a0=h(floor(v*res))*.6; for(int i=1;i<40;i++){ float f=float(i),r=sqrt(f/40.)*24.; vec2 o=vec2(cos(f*2.39996+a0),sin(f*2.39996+a0))*r*res.y/1920.; vec2 q=v+o/res; float z=dep(q),k=coc(z); if(z>z0) k=min(k,c0*2.); float w=smoothstep(r-1.5,r+1.5,k); c+=min(textureLod(T,q,0.).rgb,3.)*w; s+=w; } c/=s; }
        if(dot(smear,smear)>0.){ vec3 m=c; for(int i=1;i<14;i++) m+=texture2D(T,v+smear*(float(i)/13.-.5)).rgb; c=m/14.; }
        c+=texture2D(B,v).rgb*bloom; c*=tint;
        vec2 q=(v-.5)*vec2(.82,1.); c*=mix(1.,smoothstep(.78,.2,length(q)),vig);
        c=c/(1.+max(max(c.r,max(c.g,c.b))-.8,0.)*.55); float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.14); c=mix(c,vec3(.75,.85,1.),flash)*(1.-dark);
        c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); c+=(h(v*res)-.5)*.018; gl_FragColor=vec4(c,1.); }`);
  }
  pass(m, t) { this.quad.material = m; this.R.setRenderTarget(t); this.R.render(this.sc, this.cam); }
  render(scene, cam, o = {}) {
    const R = this.R, u = this.fin.uniforms, B = this.blur.uniforms; R.setRenderTarget(this.a); R.render(scene, cam);
    B.T.value = this.a.texture; B.d.value.set(1.6 / this.b1.width, 0); B.th.value = o.th ?? .85; this.pass(this.blur, this.b2); B.T.value = this.b2.texture; B.d.value.set(0, 1.6 / this.b1.height); B.th.value = 0; this.pass(this.blur, this.b1);
    u.nf.value.set(cam.near, cam.far); u.foc.value = o.focus ?? 5; u.ap.value = o.ap ?? 0; u.t.value = o.t ?? 0; u.vig.value = o.vig ?? .55; u.bloom.value = o.bloom ?? .7; u.tint.value.set(...(o.tint || [1, 1, 1])); u.flash.value = o.flash ?? 0; u.dark.value = o.dark ?? 0; u.smear.value.set(...(o.smear || [0, 0])); this.pass(this.fin, null);
  }
}

/** Let a character be cut by one world plane (ink included). Returns the plane; constant 1e3 = whole. */
export function clippable(g) {
  const p = new THREE.Plane(new THREE.Vector3(1, 0, 0), 1e3), seen = new Map(); g.traverse(o => { if (!o.material) return; const one = m => { if (seen.has(m)) return seen.get(m); let q = m; if (m.isShaderMaterial) { q = m.clone(); q.clipping = true; q.vertexShader = m.vertexShader.replace('void main(){', '\n#include <clipping_planes_pars_vertex>\nvoid main(){').replace('gl_Position=p; }', 'gl_Position=p; vec4 mvPosition=mv;\n#include <clipping_planes_vertex>\n}'); q.fragmentShader = m.fragmentShader.replace('void main(){', '\n#include <clipping_planes_pars_fragment>\nvoid main(){\n#include <clipping_planes_fragment>\n'); } q.clippingPlanes = [p]; seen.set(m, q); return q; }; o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); }); return p;
}
