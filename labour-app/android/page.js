// node android/page.js <out.html>: APK के अंदर जाने वाला एक पन्ना
const fs = require('fs'), path = require('path'), f = n => fs.readFileSync(path.join(__dirname, n), 'utf8');
const html = f('../Index.html').replace(/<link rel="stylesheet"[^>]*>\n/, '')
  .replace('<script>\n{', () => '<script>\n' + [f('../demo/shim.js'), f('../Code.gs'), f('boot.js')].join('\n') + '\n</script>\n<script>\n{');
fs.writeFileSync(process.argv[2], html);
