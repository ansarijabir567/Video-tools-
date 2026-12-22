/* मोबाइल ऐप की शुरुआत। दो तरीके:
   फोन: असली Code.gs फोन में ही चलता है, डेटा फोन की फ़ाइल में।
   टीम: वही पन्ना Google Sheet वाले लिंक (doPost) से बात करता है। */
{
  const ls = localStorage, URLRE = /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/;
  const mode = ls.getItem('mode'), $ = s => document.querySelector(s);
  Utilities.getUuid = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => ('0' + b.toString(16)).slice(-2)).join('');
  window.NATIVE = true; window.LOCAL = mode === 'phone';

  const dump = () => JSON.stringify({ app: 'labour', v: 1, sheets: Object.fromEntries(Object.keys(MEM).map(k => [k, MEM[k].d])), keys: { SECRET: store_.SECRET } });
  const fill = t => {
    const j = JSON.parse(t);
    if (j.app !== 'labour' || !j.sheets || !Object.keys(j.sheets).every(k => TABLES[k] && Array.isArray(j.sheets[k]) && j.sheets[k].every(Array.isArray))) throw new Error('यह इस ऐप का बैकअप नहीं है');
    Object.keys(MEM).forEach(k => { delete MEM[k]; });
    Object.keys(j.sheets).forEach(k => { MEM[k] = new MemSheet(); MEM[k].d = j.sheets[k]; MEM[k].max = Math.max(1000, j.sheets[k].length + 200); });
    store_.SECRET = j.keys.SECRET;
  };
  const save = () => { if (!Native.writeData(dump())) throw new Error('फोन में जगह नहीं है। सेव नहीं हुआ।'); };

  const local = (a, t, d) => {
    const before = WRITES.indexOf(a) >= 0 ? dump() : null, out = api(a, t, JSON.parse(JSON.stringify(d)));
    if (before && out.ok) try { save(); } catch (e) { fill(before); return { ok: false, error: e.message }; }
    return JSON.parse(JSON.stringify(out));
  };
  const remote = async (a, t, d) => {
    const c = new AbortController(), timer = setTimeout(() => c.abort(), 45000);
    try { const r = await fetch(ls.getItem('url'), { method: 'POST', body: JSON.stringify({ action: a, token: t, data: d }), signal: c.signal }); if (!r.ok) throw new Error(); return await r.json(); }
    finally { clearTimeout(timer); }
  };
  window.google = { script: { get run() {
    let ok, no; const r = { withFailureHandler(f) { no = f; return r; }, withSuccessHandler(f) { ok = f; return r; }, api(a, t, d) { Promise.resolve().then(() => LOCAL ? local(a, t, d) : remote(a, t, d)).then(ok, no); } }; return r;
  } } };

  const set = (m, url) => { ls.setItem('mode', m); if (url) { if (url !== ls.getItem('url')) ['token', 'boot'].forEach(k => ls.removeItem('labour.' + k)); ls.setItem('url', url); } location.reload(); };
  const team = () => {
    APP.open('<h2>टीम के साथ चलाएँ</h2><form id="tf"><p>Google Sheet वाले ऐप का लिंक डालें, जो /exec पर खत्म होता है। सबके फोन में यही लिंक डालना है।</p><label>लिंक<input id="tu" type="url" required></label><p class="err" id="te" hidden></p><div class="row"><button class="go">जोड़ें</button><button type="button" data-x>रहने दें</button></div></form>');
    $('#tu').value = ls.getItem('url') || '';
    $('#tf').onsubmit = e => { e.preventDefault(); const u = $('#tu').value.trim(); if (!URLRE.test(u)) { $('#te').textContent = 'लिंक सही नहीं है। https://script.google.com/ से शुरू और /exec पर खत्म होना चाहिए।'; $('#te').hidden = false; return; } set('team', u); };
  };
  const pick = f => { const i = document.createElement('input'); i.type = 'file'; i.onchange = async () => { try { if (i.files[0]) f(await i.files[0].text()); } catch (e) { APP.say(e.message); } }; i.click(); };
  const rowsOf = () => { memo_ = {}; return Object.fromEntries(Object.keys(TABLES).filter(k => k !== 'Users').map(k => [k, read_(k)])); };
  const push = async t => { fill(t); try { await APP.call('importAll', { tables: rowsOf() }); ls.removeItem('labour.boot'); APP.say('डेटा टीम वाली Sheet में आ गया'); setTimeout(() => location.reload(), 1500); } catch (e) { APP.say(e.message); } };

  const DO = {
    team: team,
    phone: () => set('phone'),
    backup: () => { const t = new TextEncoder().encode(dump()); let s = ''; for (let i = 0; i < t.length; i += 8192) s += String.fromCharCode.apply(null, t.subarray(i, i + 8192)); Native.saveFile('labour-backup-' + today_() + '.json', btoa(s)); },
    restore: () => pick(t => { JSON.parse(t); APP.ask('अभी का सारा डेटा हटाकर बैकअप वाला डेटा डालें?', async () => { const old = dump(); try { fill(t); save(); } catch (e) { fill(old); throw e; } location.reload(); }); }),
    push: () => { const t = Native.readData(); if (t && t !== 'ERROR' && JSON.parse(t).sheets.Sites.length > 1) push(t); else pick(push); }
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-nat]'); if (b) try { DO[b.dataset.nat](); } catch (x) { APP.say('यह फ़ाइल सही नहीं है'); } });
  window.NATIVE = { link: () => LOCAL ? '' : ls.getItem('url'), settings: empty => '<h2>फोन और डेटा</h2>' + (LOCAL
    ? '<p class="soft">डेटा सिर्फ़ इसी फोन में है। फोन खोने से पहले बैकअप ज़रूरी है: हर हफ़्ते बैकअप लेकर WhatsApp या Drive में रखें।</p><p class="row"><button data-nat="backup">बैकअप भेजें</button><button data-nat="restore">बैकअप वापस डालें</button><button data-nat="team">टीम के साथ चलाएँ</button></p>'
    : '<p class="soft">डेटा आपकी Google Sheet में है।</p><p class="row">' + (empty ? '<button data-nat="push">फोन वाला डेटा यहाँ लाएँ</button>' : '') + '<button data-nat="team">लिंक बदलें</button></p>') };

  window.BOOT = () => {
    const main = $('#main'), fail = m => { main.innerHTML = '<h2></h2><p>ऐप बंद करके दोबारा खोलें।</p>'; main.firstChild.textContent = m; };
    if (mode === 'phone') {
      const t = Native.readData();
      if (t === 'ERROR') return fail('फोन का डेटा पढ़ा नहीं गया');
      try { if (t) fill(t); else { createOwner_('मालिक', '000000'); save(); } } catch (e) { return fail('डेटा खुला नहीं: ' + e.message); }
      const o = read_('Users').find(u => u.role === 'owner'), body = o.id + '.' + (Date.now() + 365 * 864e5);
      return APP.enter(body + '.' + hash_(body, o.pin)).catch(e => fail(e.message));
    }
    if (mode === 'team') {
      const t = ls.getItem('labour.token');
      return t ? APP.enter(t).catch(e => { if (ls.getItem('labour.token')) { main.innerHTML = '<p class="err"></p><button>दोबारा कोशिश करें</button>'; main.firstChild.textContent = e.message; main.lastChild.onclick = () => location.reload(); } }) : APP.login();
    }
    main.innerHTML = '<h2>ऐप कैसे चलाना है?</h2><p><button class="go" data-nat="phone" style="width:100%">सिर्फ़ इसी फोन पर</button></p><p>अभी शुरू हो जाएगा, बिना इंटरनेट भी चलेगा। हाज़िरी आप खुद भरेंगे।</p><p style="margin-top:26px"><button data-nat="team" style="width:100%">टीम के साथ</button></p><p>हर सुपरवाइज़र अपने फोन से अपनी साइट भरेगा। इसके लिए पहले Google Sheet वाला लिंक बनाना होता है।</p><p class="soft">पहले फोन पर शुरू करके बाद में टीम पर ले जा सकते हैं।</p>';
  };
}
