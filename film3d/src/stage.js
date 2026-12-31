// Shared stage tools for episodes: camera takes, walk cycle, mouth levels, captions.
import { THREE, V, K, clamp, mix, wob, RES, Post } from './kit.js';
export const S = { now: 0 }; let data;
export function open(cv, dt) {
  data = dt; S.out = cv; S.x2 = cv.getContext('2d'); const g = document.createElement('canvas'); g.width = cv.width; g.height = cv.height; RES.set(cv.width, cv.height);
  S.R = new THREE.WebGLRenderer({ canvas: g, preserveDrawingBuffer: true }); S.R.shadowMap.enabled = true; S.R.shadowMap.type = THREE.PCFShadowMap; S.P = new Post(S.R); S.cam = new THREE.PerspectiveCamera(40, cv.width / cv.height, .08, 700); return S;
}
export const lv = w => data.env[w]?.[Math.max(0, Math.round(S.now * 60))] || 0, m3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), bl = (s = 0) => ((S.now + s) % 3.1) < .12 ? 1 : 0, bump = (t, a, w) => Math.exp(-(((t - a) / w) ** 2)), decay = (t, a, k) => t > a ? Math.exp(-(t - a) * k) : 0;
export function shot(pos, look, fov, roll = 0, shake = 0) { const q = .011, n = S.now, c = S.cam; c.position.set(pos[0] + wob(n, 1) * q * 2 + Math.sin(n * 71) * shake, pos[1] + wob(n, 5) * q * 2 + Math.cos(n * 83) * shake, pos[2]); c.fov = fov; c.up.set(Math.sin(roll), Math.cos(roll), 0); c.lookAt(look[0] + wob(n, 9) * q, look[1] + wob(n, 3) * q, look[2]); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
/** Camera path: keys [t, x,y,z, lookx,looky,lookz, fov, focus, roll, ease]. Returns the focus distance. */
export const take = (t, keys, shake = 0) => { const k = K(t, keys.map(q => [q[0], [...q.slice(1, 9), q[9] || 0], q[10] || 's'])); shot(k.slice(0, 3), k.slice(3, 6), k[6], k[8], shake); return k[7]; };
export const step = (ph, st = .24, up = .13, wd = .13) => ({ fl: [wd, .07 + Math.max(0, Math.sin(ph)) * up, -Math.cos(ph) * st], fr: [-wd, .07 + Math.max(0, -Math.sin(ph)) * up, Math.cos(ph) * st], al: Math.max(0, Math.sin(ph)) * .4, ar: Math.max(0, -Math.sin(ph)) * .4 });
export function words(txt, y, size, s = 1, a = 1, col, hot) {
  const k = S.out.width / 1080, x = S.x2, W = txt.split(' '); x.save(); x.translate(540 * k, y * k); x.scale(k * s, k * s); x.globalAlpha = a; x.font = `${size}px F0, F1`; x.lineJoin = 'round'; x.textBaseline = 'middle'; x.textAlign = 'left'; const sp = x.measureText(' ').width, w = W.map(q => x.measureText(q).width), tot = w.reduce((p, q) => p + q, 0) + sp * (W.length - 1);
  if (tot > 980) x.scale(980 / tot, 980 / tot); for (const pass of [0, 1]) { let X = -tot / 2; W.forEach((q, j) => { if (!pass) { x.strokeStyle = '#150a26'; x.lineWidth = size * .3; x.strokeText(q, X, 6); } else { x.fillStyle = col || (hot?.test(q) ? '#ffd92e' : '#fff'); x.fillText(q, X, 0); } X += w[j] + sp; }); } x.restore();
}
export function captions(hot, y = 1510) { const n = S.now, l = data.lines.find((l, i) => l.text && n >= (i ? l.start - .03 : 0) && n < l.end + .15); if (!l) return; const G = l.text.split('|'), c = G.map(g => g.length + 2), T = c.reduce((a, b) => a + b); let a = l.start, i = 0; for (; i < G.length - 1; i++) { const b = a + (l.end - l.start) * c[i] / T; if (n < b) break; a = b; } const u = l === data.lines[0] && !i ? 1 : clamp((n - a) / .16); words(G[i], y, 82, K(u, [[0, .7], [1, 1, 'b']]), clamp(u * 2.5), undefined, hot); }
export const present = () => { S.x2.drawImage(S.R.domElement, 0, 0); };
/** Text painted on a card or board: rows of [text, y 0..1, size px, colour]. */
export const board = (w, h, bg, rows, o = {}) => (x, W, H) => { x.fillStyle = bg; x.fillRect(0, 0, W, H); if (o.edge) { x.strokeStyle = o.edge; x.lineWidth = o.lw || 18; x.strokeRect(14, 14, W - 28, H - 28); } x.textAlign = 'center'; x.textBaseline = 'middle'; for (const [t, y, s, c] of rows) { x.font = `${s}px F0, F1`; const m = x.measureText(t).width, k = Math.min(1, W * .9 / m); x.save(); x.translate(W / 2, y * H); x.scale(k, k); x.fillStyle = c || '#1d1a3a'; x.fillText(t, 0, 0); x.restore(); } };
