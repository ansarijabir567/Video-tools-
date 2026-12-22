// node demo/build.js <output.html>: Index.html + असली Code.gs + नमूना डेटा = एक पेज का डेमो
const fs = require('fs'), path = require('path'), f = n => fs.readFileSync(path.join(__dirname, n), 'utf8');
const run = `
window.google = { script: { get run() { let ok = () => {}; const r = { withFailureHandler() { return r; }, withSuccessHandler(f) { ok = f; return r; }, api(a, t, d) { const out = JSON.stringify(api(a, t, JSON.parse(JSON.stringify(d)))); setTimeout(() => ok(JSON.parse(out)), 0); } }; return r; } } };
window.DEMO = () => {
  seed();
  const b = document.querySelector('#demo'); b.hidden = false;
  b.innerHTML = 'यह डेमो है। नाम और रकम नमूना हैं, और पेज दोबारा खोलने पर बदलाव मिट जाते हैं।<br><button data-n="मालिक" data-p="111111">मालिक बनकर देखें</button><button data-n="सुपरवाइज़र 1" data-p="222222">सुपरवाइज़र बनकर देखें</button>';
  const go = (n, p) => APP.enter(login_({ name: n, pin: p }).token);
  b.onclick = e => { if (e.target.dataset.n) go(e.target.dataset.n, e.target.dataset.p); };
  go('मालिक', '111111');
};`;
const meta = '<meta name="claude:search" content="लेबर हाज़िरी, एडवांस, महीने का हिसाब और बिल बनाने वाले ऐप का डेमो। साइट चुनकर हाज़िरी भरें, लेबर का कार्ड देखें और बिल बनाएँ। Labour attendance muster roll, wage ledger and contractor billing app demo with sample data, in Hindi, green header.">';
const html = f('../Index.html').replace('</title>', () => ' डेमो</title>\n' + meta).replace("get(k) { try { return localStorage", () => "get(k) { return null; try { return localStorage")
  .replace('<script>\n{', () => '<script>\n' + [f('shim.js'), f('../Code.gs'), f('seed.js'), run].join('\n') + '\n</script>\n<script>\n{');
fs.writeFileSync(process.argv[2], html);
