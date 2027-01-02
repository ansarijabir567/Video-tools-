// node render.mjs ENTRY OUT --t=0,1.5 [--scale=.5]        stills: OUT/<n>.jpg
// node render.mjs ENTRY OUT.mp4 --from=0 --to=10 --fps=30  silent video segment
// ENTRY exports init(canvas, data) and draw(t) -> canvas. --data=file.json --font=a.woff2,b.woff2 are optional.
import { build } from 'esbuild'; import { createRequire } from 'module'; import { spawn } from 'child_process'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright'), [entry, out] = process.argv.slice(2), A = Object.fromEntries(process.argv.slice(4).map(a => a.slice(2).split('=')));
const js = (await build({ stdin: { contents: `import * as F from ${JSON.stringify(fs.realpathSync(entry))}; window.F=F;`, resolveDir: process.cwd() }, bundle: true, write: false, format: 'iife', nodePaths: [process.cwd() + '/node_modules'] })).outputFiles[0].text;
const k = +(A.scale || 1), W = Math.round((+A.w || 1080) * k / 2) * 2, H = Math.round((+A.h || 1920) * k / 2) * 2, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } });
p.on('console', m => /error|warn/i.test(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && console.error(m.text().slice(0, 900))); p.on('pageerror', e => { console.error(e.stack.slice(0, 600)); process.exit(1); });
const font = A.font ? A.font.split(',').map((f, i) => `@font-face{font-family:F${i};src:url(data:font/woff2;base64,${fs.readFileSync(f, 'base64')})}`).join('') : '';
await p.setContent(`<style>${font} body{margin:0}</style><canvas id=c width=${W} height=${H}></canvas>`); await p.evaluate(async f => { if (f) await Promise.all([...document.fonts].map(q => q.load())); }, font); await p.addScriptTag({ content: js });
await p.evaluate(d => window.F.init(document.getElementById('c'), d), A.data ? JSON.parse(fs.readFileSync(A.data)) : null);
const shot = async (t, q = .95) => Buffer.from((await p.evaluate(([t, q]) => window.F.draw(t).toDataURL('image/jpeg', q), [t, q])).split(',')[1], 'base64');
if (A.t) { fs.mkdirSync(out, { recursive: true }); let i = 0, t0 = Date.now(); for (const t of A.t.split(',')) fs.writeFileSync(`${out}/${String(i++).padStart(3, '0')}.jpg`, await shot(+t, .9)); console.log(`${i} stills, ${((Date.now() - t0) / i / 1000).toFixed(2)} s each`); }
else {
  const fps = +(A.fps || 30), a = Math.round(A.from * fps), z = Math.round(A.to * fps), ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', fps, '-i', '-', '-c:v', 'libx264', '-crf', '14', '-preset', 'veryfast', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now(); for (let f = a; f < z; f++) { if (!ff.stdin.write(await shot(f / fps))) await new Promise(r => ff.stdin.once('drain', r)); if ((f - a) % 20 === 19) console.log(`${f - a + 1}/${z - a} ${((Date.now() - t0) / (f - a + 1)).toFixed(0)} ms/frame`); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log('done', out);
}
await b.close();
