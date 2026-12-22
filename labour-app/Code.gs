/**
 * लेबर हाज़िरी, हिसाब और बिल: Google Sheet के अंदर चलने वाला ऐप।
 * सारा डेटा इसी Sheet में रहता है। हर सेल टेक्स्ट के रूप में रखी जाती है,
 * ताकि Sheets तारीख या नंबर को अपने आप न बदले।
 */
const TABLES = {
  Users: ['id', 'name', 'role', 'sites', 'salt', 'pin', 'active'],
  Sites: ['id', 'name', 'client', 'lat', 'lng', 'skilled', 'unskilled', 'active', 'skilledOt', 'unskilledOt'],
  Workers: ['id', 'name', 'cat', 'wage', 'site', 'opening', 'phone', 'active', 'show', 'via'],
  Attendance: ['id', 'date', 'site', 'worker', 'cat', 'p', 'wage', 'by', 'at', 'ot', 'hrs'],
  Payments: ['id', 'date', 'worker', 'site', 'amount', 'note', 'by', 'at', 'deleted', 'giver'],
  Visits: ['id', 'date', 'site', 'lat', 'lng', 'dist', 'by', 'at'],
  Bills: ['id', 'no', 'date', 'from', 'to', 'sites', 'total', 'data', 'deleted'],
  Receipts: ['id', 'bill', 'date', 'amount', 'note', 'by', 'at', 'deleted'],
  Rates: ['id', 'site', 'month', 'S', 'U', 'SO', 'UO'],
  Counts: ['id', 'date', 'site', 'mason', 'carpenter', 'fitter', 'supervisor', 'helper', 'ot', 'by', 'at'],
  Settings: ['id', 'value']
};
const CATS = ['helper', 'mason', 'fitter', 'carpenter', 'supervisor'];
const CAT_HI = { helper: 'हेल्पर', mason: 'मेसन', fitter: 'फिटर', carpenter: 'कारपेंटर', supervisor: 'सुपरवाइज़र' };
const DEFAULTS = {
  company: '', address: '', gstin: '', gst: '0', editDays: '3', dayHours: '8',
  types: JSON.stringify({ helper: 'U', mason: 'S', fitter: 'S', carpenter: 'S', supervisor: 'S' })
};
const WRITES = ['saveDay', 'addPayment', 'deletePayment', 'saveSite', 'saveRates', 'importAll', 'saveWorker', 'saveMsg', 'saveUser', 'saveSettings', 'saveBill', 'deleteBill', 'addReceipt', 'deleteReceipt', 'saveCounts', 'deleteCount', 'claim'];

/* ---------- शुरू करना ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('लेबर ऐप').addItem('पहली बार सेटअप / मालिक का PIN बदलें', 'setup').addItem('इस महीने की शीट अभी बनाएँ', 'autoReport').addToUi();
}

function setup() {
  const ui = SpreadsheetApp.getUi();
  const n = ui.prompt('मालिक का नाम', 'इसी नाम से लॉगिन होगा', ui.ButtonSet.OK_CANCEL);
  if (n.getSelectedButton() !== ui.Button.OK) return;
  const p = ui.prompt('6 अंकों का PIN', 'यह PIN किसी को न दें', ui.ButtonSet.OK_CANCEL);
  if (p.getSelectedButton() !== ui.Button.OK) return;
  try {
    createOwner_(n.getResponseText(), p.getResponseText());
    nightly_();
    ui.alert('सेटअप पूरा हुआ। अब Deploy करके ऐप का लिंक खोलें।');
  } catch (e) { ui.alert(e.message); }
}

function createOwner_(name, pin) {
  memo_ = {};
  Object.keys(TABLES).forEach(sheet_);
  name = text_(name, 60, 'नाम');
  const same = read_('Users').find(u => lower_(u.name) === lower_(name));
  if (same && same.role !== 'owner') throw new Error('यह नाम एक सुपरवाइज़र का है। दूसरा नाम लिखें।');
  put_('Users', [Object.assign({ id: same ? same.id : id_(), name: name, role: 'owner', sites: '', active: '1' }, pinFields_(pin))]);
}

/* ---------- हर रात अपने आप: महीने की लेबर शीट और कंपनी बिल शीट ---------- */

function nightly_() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'autoReport').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('autoReport').timeBased().inTimezone('Asia/Kolkata').everyDays(1).atHour(22).create();
}

function autoReport() {
  memo_ = {};
  const t = today_(), month = t.slice(0, 7);
  monthSheets_(month);
  // महीना बदलने के बाद के कुछ दिन पिछला महीना भी ताज़ा रहे, क्योंकि पुरानी एंट्री बदल सकती है
  if (Number(t.slice(8)) <= 7) monthSheets_(addDays_(month + '-01', -1).slice(0, 7));
}

function monthSheets_(month) {
  const boss = { role: 'owner', sites: '', name: '' }, from = month + '-01', to = monthEnd_(month), q = { from: from, to: to };
  const reg = ACTIONS.register(boss, q), led = ACTIONS.ledger(boss, q), days = reg.days;
  const L = [['लेबर हाज़िरी और हिसाब, ' + month], ['अपने आप बनी: ' + now_() + '। यहाँ कुछ न बदलें, अगली बार मिट जाएगा।'], []];
  reg.sites.forEach(s => {
    L.push([s.name], ['नाम', 'काम', ''].concat(days.map(d => Number(d.slice(8))), ['कुल', 'कमाई']));
    s.rows.forEach(r => {
      L.push([r.name, CAT_HI[r.cat], 'हाज़िरी'].concat(days.map(d => r.marks[d] === undefined ? '' : r.marks[d] === 0 ? 'A' : r.marks[d]), [r.total, r.earned]));
      L.push(['', '', 'OT घंटे'].concat(days.map(d => r.ot[d] || ''), [r.otTotal]));
    });
    L.push(['साइट का कुल', '', ''].concat(days.map(() => ''), [sum_(s.rows, r => r.total), money_(sum_(s.rows, r => r.earned))]), []);
  });
  L.push(['हर लेबर का हिसाब'], ['नाम', 'काम', '', 'हाज़िरी', 'OT घंटे', 'पिछला', 'कमाई', 'लिया', 'बाकी', 'टूट']);
  led.rows.forEach(r => L.push([r.name, CAT_HI[r.cat], '', r.days, r.ot, r.prev, r.earned, r.paid, Math.max(r.bal, 0), Math.max(-r.bal, 0)]));
  report_('लेबर ' + month, L);

  const b = ACTIONS.bill(boss, { from: from, to: to, sites: read_('Sites').map(s => s.id) });
  const B = [[b.company || 'कंपनी बिल'], ['महीना ' + month + ', अपने आप बनी: ' + now_()], [], ['साइट', 'पार्टी', 'काम', 'प्रकार', 'हाज़िरी', 'OT घंटे']];
  b.sites.filter(s => s.lines.length).forEach(s => {
    s.lines.forEach(l => B.push([s.name, s.client, CAT_HI[l.cat], l.type === 'U' ? 'अनस्किल्ड' : 'स्किल्ड', l.days, l.ot]));
    B.push(['', '', 'हिसाब', 'कुल', 'रेट', 'रकम']);
    s.sums.forEach(x => B.push(['', '', x.name, x.qty, x.rate, x.amount]));
    B.push([s.name + ' का कुल', '', '', '', '', s.total], []);
  });
  if (b.gstRate) B.push(['GST ' + b.gstRate + '%', '', '', '', '', b.gst]);
  B.push(['कुल बिल', '', '', '', '', b.total]);
  report_('कंपनी बिल ' + month, B);
}

function report_(name, rows) {
  const ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(name) || ss.insertSheet(name), w = Math.max.apply(null, rows.map(r => r.length));
  if (w > sh.getMaxColumns()) sh.insertColumnsAfter(sh.getMaxColumns(), w - sh.getMaxColumns());
  if (rows.length > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), rows.length - sh.getMaxRows());
  sh.clearContents();
  sh.getRange(1, 1, rows.length, w).setValues(rows.map(r => r.concat(Array(w - r.length).fill('')).map(v => typeof v === 'number' ? v : /^[=+\-@'\d]/.test(v) ? "'" + v : v)));
}

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index').setTitle('लेबर हाज़िरी और बिल')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* मोबाइल ऐप (APK) यहीं से बात करता है। जाँच वही है जो api() में है। */
function doPost(e) {
  let out;
  try { const q = JSON.parse(e.postData.contents); out = api(q.action, q.token, q.data); } catch (x) { out = { ok: false, error: 'गलत अनुरोध' }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- ब्राउज़र से आने वाली हर माँग यहीं से गुज़रती है ---------- */

function api(action, token, data) {
  let lock;
  memo_ = {};
  try {
    data = data || {};
    if (action === 'login') return { ok: true, data: login_(data) };
    if (action === 'status') return { ok: true, data: { ready: read_('Users').length > 0 } };
    if (action === 'claim') {
      // नया लिंक पहली बार खुलने पर मालिक का खाता। एक भी खाता बनने के बाद यह रास्ता बंद है।
      lock = LockService.getScriptLock(); lock.waitLock(20000);
      if (read_('Users').length) throw new Error('मालिक का खाता पहले से बना है');
      createOwner_(data.name, data.pin);
      try { nightly_(); } catch (e) { /* रात वाली शीट बाद में मेनू से चालू हो सकती है */ }
      SpreadsheetApp.flush(); memo_ = {};
      return { ok: true, data: login_(data) };
    }
    if (!Object.prototype.hasOwnProperty.call(ACTIONS, action)) throw new Error('गलत अनुरोध');
    if (WRITES.indexOf(action) >= 0) { lock = LockService.getScriptLock(); lock.waitLock(20000); }
    const u = auth_(token);
    const out = ACTIONS[action](u, data);
    if (lock) SpreadsheetApp.flush();
    return { ok: true, data: out };
  } catch (e) {
    return { ok: false, error: e.message, login: e.message === 'LOGIN' };
  } finally {
    if (lock) lock.releaseLock();
  }
}

const ACTIONS = {
  boot: function (u) {
    const mine = sitesOf_(u);
    const s = settings_();
    const out = {
      me: { id: u.id, name: u.name, role: u.role },
      today: today_(),
      sites: mine.map(x => u.role === 'owner' ? x : { id: x.id, name: x.name, lat: x.lat, lng: x.lng, active: x.active }),
      workers: read_('Workers').filter(w => canWorker_(u, w)),
      editDays: num_(s.editDays), dayHours: num_(s.dayHours)
    };
    if (u.role === 'owner') {
      out.settings = s;
      out.users = read_('Users').map(x => ({ id: x.id, name: x.name, role: x.role, sites: x.sites, active: x.active }));
    }
    return out;
  },

  /* एक दिन, एक साइट: हाज़िरी, आज और कल का एडवांस, अब तक का बाकी */
  day: function (u, d) {
    const date = date_(d.date), mine = sitesOf_(u), att = read_('Attendance'), pay = payments_();
    const visits = read_('Visits').filter(v => v.date === date);
    const overview = mine.filter(s => s.active === '1').map(s => {
      const a = att.filter(x => x.site === s.id && x.date === date && x.p !== '');
      const v = visits.find(x => x.site === s.id);
      return { site: s.id, marked: a.length, present: a.filter(x => num_(x.p) > 0).length, dist: v ? v.dist : '', lat: v ? v.lat : '', lng: v ? v.lng : '', by: a.length ? a[a.length - 1].by : '' };
    });
    const giver = giver_(u, d);
    if (!d.site) return { overview: overview, rows: [] };
    needSite_(u, d.site);
    const m0 = date.slice(0, 7);
    const y = addDays_(date, -1), bal = balances_(att, pay);
    const rows = read_('Workers').filter(w => (w.site === d.site && w.active === '1') || att.some(a => a.worker === w.id && a.site === d.site && a.date === date && a.p !== ''))
      .map(w => {
        const get = dt => att.find(a => a.worker === w.id && a.site === d.site && a.date === dt);
        const t = get(date), k = get(y);
        const adv = advance_(pay, date, d.site, w.id, giver), adv2 = advance_(pay, date, d.site, w.id, giver === 'O' ? 'S' : 'O');
        const mine = att.filter(a => a.worker === w.id && a.p !== '' && a.date.slice(0, 7) === m0 && a.date <= date);
        return {
          id: w.id, name: w.name, cat: w.cat, p: t ? t.p : '', ot: t ? num_(t.ot) : 0, adv: adv ? num_(adv.amount) : 0, adv2: adv2 ? num_(adv2.amount) : 0, wage: num_(t ? t.wage : w.wage), hrs: num_(t && t.hrs ? t.hrs : settings_().dayHours),
          mdays: sum_(mine, a => num_(a.p)), mot: sum_(mine, a => num_(a.ot)), mpay: money_(sum_(mine, pay1_)),
          yp: k ? k.p : '', yot: k ? num_(k.ot) : 0, yadv: sum_(pay.filter(p => p.worker === w.id && p.date === y), p => num_(p.amount)),
          bal: money_(num_(w.opening) + (bal[w.id] || 0))
        };
      });
    return { overview: overview, rows: rows, giver: giver };
  },

  saveDay: function (u, d) {
    const date = date_(d.date);
    needSite_(u, d.site); needDate_(u, date);
    const workers = index_(read_('Workers')), att = read_('Attendance'), old = index_(att), allPay = read_('Payments'), giver = giver_(u, d);
    const A = [], P = [], at = now_(), hrs = settings_().dayHours;
    if (!Array.isArray(d.rows) || d.rows.length > 1000) throw new Error('गलत सूची');
    d.rows.forEach(r => {
      const w = workers[r.id], key = date + '|' + d.site + '|' + r.id, had = old[key];
      if (!w || (w.site !== d.site && !had)) throw new Error('यह लेबर इस साइट पर नहीं है');
      if (r.p !== undefined || r.ot !== undefined) {
        const p = String(r.p !== undefined ? r.p : had ? had.p : '');
        const ot = p === '' ? 0 : num_(r.ot !== undefined ? r.ot : had ? had.ot : 0);
        if (!(ot >= 0 && ot <= 16) || (r.ot && isNaN(Number(r.ot)))) throw new Error('ओवरटाइम 0 से 16 घंटे के बीच लिखें: ' + w.name);
        if (p === '' && num_(r.ot)) throw new Error('पहले हाज़िरी लगाएँ: ' + w.name);
        if (['', '0', '0.5', '1', '1.5', '2'].indexOf(p) < 0) throw new Error('हाज़िरी गलत है: ' + w.name);
        const other = sum_(att.filter(a => a.worker === w.id && a.date === date && a.site !== d.site), a => num_(a.p));
        if (num_(p) > 0 && other > 0 && other + num_(p) > 1.5) throw new Error(w.name + ' की इस दिन दूसरी साइट पर ' + other + ' हाज़िरी लगी है');
        if (p !== '' || had) A.push({ id: key, date: date, site: d.site, worker: w.id, cat: had ? had.cat : w.cat, p: p, wage: had ? had.wage : w.wage, by: u.name, at: at, ot: ot, hrs: had && had.hrs ? had.hrs : hrs });
      }
      if (r.adv !== undefined) {
        const had = advance_(allPay, date, d.site, w.id, giver), id = had ? had.id : advId_(date, d.site, w.id) + '|' + giver, amount = amount_(r.adv, true);
        if (had) needPay_(u, had);
        if (amount || had) P.push({ giver: giver, id: id, date: date, worker: w.id, site: d.site, amount: amount, note: 'एडवांस', by: u.name, at: at, deleted: amount ? '' : '1' });
      }
    });
    put_('Attendance', A); put_('Payments', P);
    if (d.loc) {
      const lat = coord_(d.loc.lat, 90), lng = coord_(d.loc.lng, 180), s = index_(read_('Sites'))[d.site];
      if (lat !== '' && lng !== '') put_('Visits', [{ id: date + '|' + d.site, date: date, site: d.site, lat: lat, lng: lng, dist: s.lat !== '' && s.lng !== '' ? Math.round(distance_(num_(lat), num_(lng), num_(s.lat), num_(s.lng))) : '', by: u.name, at: at }]);
    }
    return ACTIONS.day(u, d);
  },

  /* महीने का हिसाब: पिछला + कमाई - लिया = बाकी (माइनस हो तो टूट) */
  ledger: function (u, d) {
    const from = date_(d.from), to = date_(d.to);
    if (d.site) needSite_(u, d.site);
    const att = read_('Attendance'), pay = payments_();
    const aBy = group_(att, 'worker'), pBy = group_(pay, 'worker');
    const rows = read_('Workers').filter(w => canWorker_(u, w)).map(w => {
      const a = aBy[w.id] || [], p = pBy[w.id] || [];
      const r = { id: w.id, name: w.name, cat: w.cat, site: w.site, days: 0, ot: 0, present: 0, absent: 0, prev: num_(w.opening), earned: 0, paid: 0, paidO: 0, paidS: 0 };
      let here = w.site === d.site || !d.site, moved = false;
      a.forEach(x => {
        if (x.p === '' || x.date > to) return;
        const v = pay1_(x);
        if (x.date < from) { r.prev += v; return; }
        if (x.site === d.site) here = true;
        moved = true; r.days += num_(x.p); r.ot += num_(x.ot); r.earned += v;
        if (num_(x.p) > 0) r.present++; else r.absent++;
      });
      p.forEach(x => { if (x.date > to) return; if (x.date < from) r.prev -= num_(x.amount); else { r.paid += num_(x.amount); r['paid' + x.giver] += num_(x.amount); moved = true; } });
      ['prev', 'earned', 'paid', 'paidO', 'paidS'].forEach(k => { r[k] = money_(r[k]); });
      r.bal = money_(r.prev + r.earned - r.paid);
      return here && (w.active === '1' || moved || r.bal) ? r : null;
    }).filter(Boolean);
    /* साइट के हिसाब से जोड़: काम और पैसा जिस साइट पर लगा, बाकी/टूट लेबर की अभी की साइट पर */
    const inRange = x => x.date >= from && x.date <= to;
    const sites = sitesOf_(u).map(s => {
      const a = att.filter(x => x.site === s.id && x.p !== '' && inRange(x)), l = rows.filter(r => r.site === s.id);
      return {
        id: s.id, days: sum_(a, x => num_(x.p)), ot: sum_(a, x => num_(x.ot)), earned: money_(sum_(a, pay1_)),
        paid: money_(sum_(pay.filter(x => x.site === s.id && inRange(x)), x => num_(x.amount))),
        paidO: money_(sum_(pay.filter(x => x.site === s.id && x.giver === 'O' && inRange(x)), x => num_(x.amount))),
        paidS: money_(sum_(pay.filter(x => x.site === s.id && x.giver === 'S' && inRange(x)), x => num_(x.amount))),
        due: money_(sum_(l, r => Math.max(r.bal, 0))), short: money_(sum_(l, r => Math.max(-r.bal, 0)))
      };
    });
    if (u.role === 'owner') {
      const cfg = settings_(), by = index_(read_('Sites'));
      sites.forEach(s => {
        s.bill = siteBill_(billAtt_(att, s.id, from, to, cfg), siteAt_(by[s.id], to), cfg).total;
        s.save = money_(s.bill - s.earned);
      });
    }
    return { rows: rows, sites: sites };
  },

  /* रोज़ की हाज़िरी का रजिस्टर, साइट के हिसाब से, लेबर के अपने रेट पर */
  register: function (u, d) {
    const from = date_(d.from), to = date_(d.to), days = [], workers = index_(read_('Workers'));
    if (from > to || addDays_(from, 92) < to) throw new Error('तारीख 3 महीने के अंदर रखें');
    for (let x = from; x <= to; x = addDays_(x, 1)) days.push(x);
    const att = read_('Attendance').filter(a => a.p !== '' && a.date >= from && a.date <= to);
    return { days: days, sites: sitesOf_(u).map(s => ({ id: s.id, name: s.name, rows: roster_(att.filter(a => a.site === s.id), workers) })).filter(s => s.rows.length) };
  },

  /* एक लेबर का कार्ड, रोज़ का हिसाब */
  card: function (u, d) {
    const w = needWorker_(u, d.worker), from = date_(d.from), to = date_(d.to), sites = index_(read_('Sites'));
    const a = read_('Attendance').filter(x => x.worker === w.id && x.p !== '' && x.date <= to);
    const p = payments_().filter(x => x.worker === w.id && x.date <= to);
    const prev = num_(w.opening) + sum_(a.filter(x => x.date < from), pay1_) - sum_(p.filter(x => x.date < from), x => num_(x.amount));
    const name = id => sites[id] ? sites[id].name : '';
    return {
      worker: w, prev: money_(prev),
      att: a.filter(x => x.date >= from).map(x => ({ date: x.date, p: x.p, ot: num_(x.ot), pay: pay1_(x), site: name(x.site), siteId: x.site })),
      pay: p.filter(x => x.date >= from).map(x => ({ id: x.id, date: x.date, amount: num_(x.amount), note: x.note, by: x.by, giver: x.giver }))
    };
  },

  addPayment: function (u, d) {
    const w = needWorker_(u, d.worker), date = date_(d.date);
    needDate_(u, date);
    if (!/^[a-z0-9]{8,40}$/.test(d.id || '')) throw new Error('गलत अनुरोध');
    if (index_(read_('Payments'))[d.id]) return true;
    put_('Payments', [{ id: d.id, date: date, worker: w.id, site: w.site, amount: amount_(d.amount), note: text_(d.note, 100), by: u.name, at: now_(), deleted: '', giver: giver_(u, d) }]);
    return true;
  },

  deletePayment: function (u, d) {
    const p = index_(read_('Payments'))[d.id];
    if (!p) throw new Error('पेमेंट नहीं मिला');
    needWorker_(u, p.worker); needDate_(u, p.date); needPay_(u, p);
    p.deleted = '1'; p.by = u.name; p.at = now_();
    put_('Payments', [p]);
    return true;
  },

  bill: function (u, d) {
    owner_(u);
    const from = date_(d.from), to = date_(d.to), s = settings_();
    if (from > to || addDays_(from, 92) < to) throw new Error('तारीख 3 महीने के अंदर रखें');
    const workers = index_(read_('Workers')), att = read_('Attendance').filter(a => a.p !== '' && a.date >= from && a.date <= to);
    const sites = read_('Sites').filter(x => (d.sites || []).indexOf(x.id) >= 0).map(x => {
      const all = billAtt_(att, x.id, from, to, s), mine = all.filter(a => !a.count), t = siteBill_(all, siteAt_(x, to), s);
      return { id: x.id, name: x.name, client: x.client, lines: t.lines, sums: t.sums, own: t.own, total: t.total, rows: roster_(mine, workers), hours: num_(s.dayHours),
        counts: read_('Counts').filter(c => c.site === x.id && c.date >= from && c.date <= to).sort((a, b) => a.date < b.date ? -1 : 1).map(c => ({ id: c.id, date: c.date, ot: num_(c.ot), n: { mason: num_(c.mason), carpenter: num_(c.carpenter), fitter: num_(c.fitter), supervisor: num_(c.supervisor), helper: num_(c.helper) } })) };
    });
    const sub = money_(sum_(sites, x => x.total)), gst = money_(sub * num_(s.gst) / 100);
    const saved = read_('Bills').filter(b => b.deleted !== '1');
    return {
      from: from, to: to, sites: sites, sub: sub, gstRate: num_(s.gst), gst: gst, total: money_(sub + gst),
      company: s.company, address: s.address, gstin: s.gstin,
      overlap: saved.filter(b => b.from <= to && b.to >= from && b.sites.split(',').some(i => (d.sites || []).indexOf(i) >= 0)).map(b => b.no)
    };
  },

  bills: function (u) {
    owner_(u);
    const got = group_(read_('Receipts').filter(r => r.deleted !== '1'), 'bill');
    return read_('Bills').filter(b => b.deleted !== '1').reverse().map(b => ({ got: (got[b.id] || []).map(r => ({ id: r.id, date: r.date, amount: num_(r.amount), note: r.note })), id: b.id, no: b.no, date: b.date, from: b.from, to: b.to, total: num_(b.total), data: JSON.parse(b.data) }));
  },

  /* सेव किया बिल बाद में रेट या हाज़िरी बदलने पर भी नहीं बदलता */
  saveBill: function (u, d) {
    const b = ACTIONS.bill(u, d), no = text_(d.no, 30, 'बिल नंबर');
    if (!b.total) throw new Error('इस बिल की रकम शून्य है');
    if (money_(d.total) !== b.total) throw new Error('हिसाब बीच में बदल गया है। बिल दोबारा बनाएँ।');
    if (read_('Bills').some(x => x.deleted !== '1' && lower_(x.no) === lower_(no))) throw new Error('यह बिल नंबर पहले से है');
    b.sites.forEach(s => { delete s.rows; delete s.counts; });
    delete b.overlap;
    b.no = no; b.date = today_();
    put_('Bills', [{ id: id_(), no: no, date: b.date, from: b.from, to: b.to, sites: b.sites.map(s => s.id).join(','), total: b.total, data: JSON.stringify(b), deleted: '' }]);
    return true;
  },

  /* कंपनी को दी गई गिनती (नाम के बिना)। जिस दिन की गिनती भरी है, कंपनी का बिल उसी से बनता है,
     बाकी दिन लेबर की हाज़िरी से। लेबर के हिसाब पर इसका असर नहीं। */
  saveCounts: function (u, d) {
    owner_(u);
    if (!Array.isArray(d.rows) || !d.rows.length || d.rows.length > 500) throw new Error('गलत सूची');
    const at = now_(), t = today_();
    put_('Counts', d.rows.map(r => {
      const date = date_(r.date); needSite_(u, r.site);
      if (date > t) throw new Error('आगे की तारीख नहीं चलेगी: ' + date);
      const o = { id: date + '|' + r.site, date: date, site: r.site, ot: num_(r.ot), by: u.name, at: at };
      if (!(o.ot >= 0 && o.ot <= 16)) throw new Error('OT 0 से 16 घंटे के बीच रखें');
      CATS.forEach(c => { const n = num_(r.n && r.n[c]); if (!(n >= 0 && n <= 1000 && n * 2 % 1 === 0)) throw new Error('गिनती गलत है'); o[c] = n; });
      return o;
    }));
    return true;
  },

  deleteCount: function (u, d) {
    owner_(u);
    const c = index_(read_('Counts'))[d.id];
    if (!c) throw new Error('गिनती नहीं मिली');
    // खाली तारीख वाली लाइन किसी हिसाब में नहीं आती
    put_('Counts', [Object.assign(c, { date: '' })]);
    return true;
  },

  /* मालिक का पूरा हिसाब, हर महीने की एक लाइन */
  summary: function (u) {
    owner_(u);
    const att = read_('Attendance').filter(a => a.p !== ''), pay = payments_(), cfg = settings_(), sites = read_('Sites'), M = {};
    const m = k => M[k] || (M[k] = { month: k, days: 0, ot: 0, labour: 0, paidO: 0, paidS: 0, bill: 0, got: 0 });
    att.forEach(a => { const x = m(a.date.slice(0, 7)); x.days += num_(a.p); x.ot += num_(a.ot); x.labour += pay1_(a); });
    pay.forEach(p => { m(p.date.slice(0, 7))['paid' + p.giver] += num_(p.amount); });
    const got = read_('Receipts').filter(r => r.deleted !== '1');
    got.forEach(r => { m(r.date.slice(0, 7)).got += num_(r.amount); });
    read_('Counts').forEach(c => { if (c.date) m(c.date.slice(0, 7)); });
    const by = group_(att, 'site');
    Object.keys(M).forEach(k => {
      const from = k + '-01', to = monthEnd_(k), x = M[k];
      sites.forEach(s => { x.bill += siteBill_(billAtt_(by[s.id] || [], s.id, from, to, cfg), siteAt_(s, to), cfg).total; });
      ['labour', 'paidO', 'paidS', 'bill', 'got'].forEach(f => { x[f] = money_(x[f]); });
      x.save = money_(x.bill - x.labour);
    });
    const b = balances_(att, pay), bal = read_('Workers').map(w => num_(w.opening) + (b[w.id] || 0)), live = index_(read_('Bills').filter(x => x.deleted !== '1'));
    return {
      months: Object.keys(M).sort().reverse().map(k => M[k]),
      due: money_(sum_(bal, n => Math.max(n, 0))), short: money_(sum_(bal, n => Math.max(-n, 0))),
      company: money_(sum_(Object.keys(live), k => num_(live[k].total)) - sum_(got.filter(r => live[r.bill]), r => num_(r.amount)))
    };
  },

  /* कंपनी से बिल का मिला पैसा */
  addReceipt: function (u, d) {
    owner_(u);
    if (!/^[a-z0-9]{8,40}$/.test(d.id || '')) throw new Error('गलत अनुरोध');
    const b = existing_('Bills', d.bill), date = date_(d.date);
    if (!b || b.deleted === '1') throw new Error('बिल नहीं मिला');
    if (date > today_()) throw new Error('आगे की तारीख नहीं चलेगी');
    if (index_(read_('Receipts'))[d.id]) return true;
    put_('Receipts', [{ id: d.id, bill: b.id, date: date, amount: amount_(d.amount), note: text_(d.note, 100), by: u.name, at: now_(), deleted: '' }]);
    return true;
  },

  deleteReceipt: function (u, d) {
    owner_(u);
    const r = index_(read_('Receipts'))[d.id];
    if (!r) throw new Error('पेमेंट नहीं मिला');
    r.deleted = '1'; put_('Receipts', [r]);
    return true;
  },

  deleteBill: function (u, d) {
    owner_(u);
    const b = index_(read_('Bills'))[d.id];
    if (!b) throw new Error('बिल नहीं मिला');
    b.deleted = '1'; put_('Bills', [b]);
    return true;
  },

  saveSite: function (u, d) {
    owner_(u);
    const old = existing_('Sites', d.id);
    const now = { id: old ? old.id : id_(), name: text_(d.name, 80, 'साइट का नाम'), client: text_(d.client, 100), lat: coord_(d.lat, 90), lng: coord_(d.lng, 180), skilled: amount_(d.skilled, true), unskilled: amount_(d.unskilled, true), active: d.active ? '1' : '0', skilledOt: d.skilledOt === '' || d.skilledOt == null ? '' : amount_(d.skilledOt, true), unskilledOt: d.unskilledOt === '' || d.unskilledOt == null ? '' : amount_(d.unskilledOt, true) };
    put_('Sites', [now]);
    if (old && ['skilled', 'unskilled', 'skilledOt', 'unskilledOt'].some(k => String(old[k]) !== String(now[k]))) setRates_(old, today_().slice(0, 7), now);
    return ACTIONS.boot(u);
  },

  /* बिल के पन्ने से सीधे रेट भरना */
  saveRates: function (u, d) {
    owner_(u);
    const x = existing_('Sites', d.id), r = d.rates || {};
    if (!x) throw new Error('साइट नहीं मिली');
    const opt = v => v === '' || v == null ? '' : amount_(v, true);
    const n = { skilled: String(amount_(r.S, true)), unskilled: String(amount_(r.U, true)), skilledOt: String(opt(r.SO)), unskilledOt: String(opt(r.UO)) };
    const month = d.month ? date_(d.month + '-01').slice(0, 7) : today_().slice(0, 7);
    if (setRates_(x, month, n)) put_('Sites', [Object.assign({}, x, n)]);
    return true;
  },

  /* सिर्फ़ फोन पर चला ऐप टीम वाली Sheet में लाना: तभी जब Sheet में अभी कोई साइट या लेबर न हो */
  importAll: function (u, d) {
    owner_(u);
    if (read_('Sites').length || read_('Workers').length) throw new Error('इस Sheet में पहले से डेटा है, इसलिए बैकअप नहीं डाला');
    const T = d.tables || {}, names = Object.keys(TABLES).filter(n => n !== 'Users');
    names.forEach(n => { if (T[n] && (!Array.isArray(T[n]) || T[n].some(r => !r || typeof r.id !== 'string' || !r.id))) throw new Error('बैकअप फ़ाइल सही नहीं है'); });
    if (!Array.isArray(T.Sites)) throw new Error('बैकअप फ़ाइल सही नहीं है');
    names.forEach(n => put_(n, T[n] || []));
    return ACTIONS.boot(u);
  },

  saveWorker: function (u, d) {
    const old = existing_('Workers', d.id), own = u.role === 'owner';
    if (old) needWorker_(u, old.id);
    needSite_(u, d.site);
    if (CATS.indexOf(d.cat) < 0) throw new Error('काम चुनें');
    const wage = old && !own ? old.wage : amount_(d.wage);
    const opening = own ? signed_(d.opening) : (old ? old.opening : 0);
    const w = { id: old ? old.id : id_(), name: text_(d.name, 60, 'नाम'), cat: d.cat, wage: wage, site: d.site, opening: opening, phone: text_(d.phone, 15), active: d.active ? '1' : '0',
      show: own && d.show !== undefined ? (d.show ? '1' : '') : (old ? old.show : ''), via: d.via !== undefined ? (d.via === 'sms' ? 'sms' : '') : (old ? old.via : '') };
    if (old && own && d.wageFrom) {
      const from = date_(d.wageFrom);
      put_('Attendance', read_('Attendance').filter(a => a.worker === w.id && a.date >= from).map(a => Object.assign(a, { wage: wage })));
    }
    put_('Workers', [w]);
    return ACTIONS.boot(u);
  },

  /* लेबर के मैसेज: रकम दिखे या नहीं (सिर्फ़ मालिक तय करता है), और WhatsApp या SMS */
  saveMsg: function (u, d) {
    if (d.show !== undefined) owner_(u);
    if (!Array.isArray(d.ids) || d.ids.length > 1000) throw new Error('गलत सूची');
    put_('Workers', d.ids.map(id => {
      const w = Object.assign({}, needWorker_(u, id));
      if (d.show !== undefined) w.show = d.show ? '1' : '';
      if (d.via !== undefined) w.via = d.via === 'sms' ? 'sms' : '';
      return w;
    }));
    return ACTIONS.boot(u);
  },

  saveUser: function (u, d) {
    owner_(u);
    const old = existing_('Users', d.id), name = text_(d.name, 60, 'नाम');
    if (read_('Users').some(x => lower_(x.name) === lower_(name) && (!old || x.id !== old.id))) throw new Error('यह नाम पहले से है');
    if (!old && !d.pin) throw new Error('PIN डालें');
    const all = read_('Sites').map(s => s.id);
    const n = Object.assign({}, old || { id: id_() }, { name: name, sites: (d.sites || []).filter(s => all.indexOf(s) >= 0).join(',') });
    if (!old || old.id !== u.id) { n.role = d.role === 'owner' ? 'owner' : 'supervisor'; n.active = d.active ? '1' : '0'; }
    if (d.pin) Object.assign(n, pinFields_(d.pin));
    put_('Users', [n]);
    return ACTIONS.boot(u);
  },

  saveSettings: function (u, d) {
    owner_(u);
    const types = {};
    CATS.forEach(c => { types[c] = d.types && d.types[c] === 'U' ? 'U' : 'S'; });
    const gst = num_(d.gst), days = num_(d.editDays), hours = num_(d.dayHours || 8);
    if (!(hours >= 4 && hours <= 16)) throw new Error('एक हाज़िरी के घंटे 4 से 16 के बीच रखें');
    if (!(gst >= 0 && gst <= 50)) throw new Error('GST गलत है');
    if (!(days >= 0 && days <= 60)) throw new Error('दिन 0 से 60 के बीच रखें');
    const v = { company: text_(d.company, 100), address: text_(d.address, 200), gstin: text_(d.gstin, 20), gst: gst, editDays: Math.floor(days), dayHours: hours, types: JSON.stringify(types) };
    put_('Settings', Object.keys(v).map(k => ({ id: k, value: v[k] })));
    return ACTIONS.boot(u);
  }
};

/* ---------- लॉगिन ---------- */

function login_(d) {
  const name = lower_(d.name || ''), cache = CacheService.getScriptCache(), key = 'f' + hash_(name, 'try');
  const fails = Number(cache.get(key) || 0);
  if (fails >= 5) throw new Error('5 बार गलत PIN डाला गया। 15 मिनट बाद कोशिश करें।');
  const u = read_('Users').find(x => x.active === '1' && lower_(x.name) === name);
  if (!u || hash_(String(d.pin || ''), u.salt) !== u.pin) {
    cache.put(key, String(fails + 1), 900);
    throw new Error('नाम या PIN गलत है');
  }
  cache.remove(key);
  const body = u.id + '.' + (Date.now() + 60 * 864e5);
  return { token: body + '.' + hash_(body, u.pin) };
}

function auth_(token) {
  const t = String(token || '').split('.');
  const u = t.length === 3 && Number(t[1]) > Date.now() && read_('Users').find(x => x.id === t[0] && x.active === '1');
  if (!u || hash_(t[0] + '.' + t[1], u.pin) !== t[2]) throw new Error('LOGIN');
  return u;
}

function secret_() {
  const p = PropertiesService.getScriptProperties();
  let s = p.getProperty('SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SECRET', s); }
  return s;
}
function hash_(value, salt) {
  return Utilities.computeHmacSha256Signature(salt + ':' + value, secret_()).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}
function pinFields_(pin) {
  if (!/^\d{6}$/.test(String(pin))) throw new Error('PIN ठीक 6 अंकों का रखें');
  const salt = Utilities.getUuid();
  return { salt: salt, pin: hash_(String(pin), salt) };
}

/* ---------- अनुमति ---------- */

function owner_(u) { if (u.role !== 'owner') throw new Error('यह काम सिर्फ़ मालिक कर सकता है'); }
function sitesOf_(u) {
  const mine = u.sites.split(',');
  return read_('Sites').filter(s => u.role === 'owner' || (s.active === '1' && mine.indexOf(s.id) >= 0));
}
function needSite_(u, id) { if (!sitesOf_(u).some(s => s.id === id)) throw new Error('यह साइट आपके पास नहीं है'); }
function canWorker_(u, w) { return u.role === 'owner' || u.sites.split(',').indexOf(w.site) >= 0; }
function needWorker_(u, id) {
  const w = index_(read_('Workers'))[id];
  if (!w || !canWorker_(u, w)) throw new Error('यह लेबर आपकी साइट पर नहीं है');
  return w;
}
function needDate_(u, date) {
  const t = today_();
  if (date > t) throw new Error('आगे की तारीख नहीं चलेगी');
  const n = Number(settings_().editDays);
  if (u.role !== 'owner' && date < addDays_(t, -n)) throw new Error(n + ' दिन से पुरानी एंट्री सिर्फ़ मालिक बदल सकता है');
}
function existing_(table, id) {
  if (!id) return null;
  const x = index_(read_(table))[id];
  if (!x) throw new Error('रिकॉर्ड नहीं मिला');
  return x;
}

/* ---------- जाँच और हिसाब ---------- */

function text_(v, max, need) {
  v = String(v == null ? '' : v).trim().slice(0, max);
  if (need && !v) throw new Error(need + ' लिखें');
  return v;
}
function lower_(v) { return String(v).trim().toLowerCase(); }
function num_(v) { const n = Number(v); return isFinite(n) ? n : 0; }
function money_(n) { return Math.round((num_(n) + Number.EPSILON) * 100) / 100; }
function signed_(v) {
  const n = Number(v || 0);
  if (!isFinite(n) || Math.abs(n) > 1e8) throw new Error('रकम गलत है');
  return money_(n);
}
function amount_(v, zero) {
  const n = signed_(v);
  if (n < 0 || (!n && !zero)) throw new Error('रकम सही लिखें');
  return n;
}
function coord_(v, max) {
  if (v === '' || v == null) return '';
  const n = Number(v);
  if (!isFinite(n) || Math.abs(n) > max) throw new Error('लोकेशन गलत है');
  return n.toFixed(6);
}
function date_(v) {
  if (!/^\d{4}-\d\d-\d\d$/.test(v || '') || addDays_(v, 0) !== v) throw new Error('तारीख गलत है');
  return v;
}
function addDays_(d, n) {
  const x = new Date(d + 'T00:00:00Z');
  if (isNaN(x)) return '';
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}
function today_() { return Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd'); }
function now_() { return Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd HH:mm'); }
function id_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 12); }
function advId_(date, site, worker) { return 'A|' + date + '|' + site + '|' + worker; }
function sum_(list, f) { return list.reduce((t, x) => t + f(x), 0); }
function index_(list) { const o = Object.create(null); list.forEach(x => { o[x.id] = x; }); return o; }
function group_(list, k) { const o = Object.create(null); list.forEach(x => { (o[x[k]] = o[x[k]] || []).push(x); }); return o; }
function payments_() {
  const own = owners_();
  return read_('Payments').filter(p => p.deleted !== '1').map(p => p.giver ? p : Object.assign({}, p, { giver: own[p.by] ? 'O' : 'S' }));
}
/* पैसा किसने दिया: O = कॉन्ट्रैक्टर, S = सुपरवाइज़र */
function giver_(u, d) { return d.giver === 'O' || d.giver === 'S' ? d.giver : u.role === 'owner' ? 'O' : 'S'; }
function owners_() { const o = Object.create(null); read_('Users').forEach(x => { if (x.role === 'owner') o[x.name] = true; }); return o; }
function advance_(pay, date, site, worker, giver) {
  const id = advId_(date, site, worker), own = owners_();
  return pay.find(p => p.id === id + '|' + giver) || pay.find(p => p.id === id && (p.giver || (own[p.by] ? 'O' : 'S')) === giver);
}
function needPay_(u, p) {
  if (u.role !== 'owner' && p.deleted !== '1' && owners_()[p.by]) throw new Error('यह पेमेंट मालिक ने डाला है, वही बदल सकता है');
}
/* साइट का उस महीने का रेट। रेट बदलने से पुराने महीने नहीं बदलते। */
function siteAt_(site, date) {
  const m = date.slice(0, 7), r = read_('Rates').filter(x => x.site === site.id && x.month <= m).sort((a, b) => a.month < b.month ? 1 : -1)[0];
  return r ? Object.assign({}, site, { skilled: r.S, unskilled: r.U, skilledOt: r.SO, unskilledOt: r.UO }) : site;
}
function setRates_(site, month, n) {
  const row = (m, x) => ({ id: site.id + '|' + m, site: site.id, month: m, S: x.skilled, U: x.unskilled, SO: x.skilledOt, UO: x.unskilledOt });
  const old = read_('Rates').filter(x => x.site === site.id), had = num_(site.skilled) || num_(site.unskilled);
  const put = [];
  const base = old.find(x => x.month === '0000-00');
  // पहली बार रेट एक-एक करके भरे जाते हैं, इसलिए अधूरा शुरुआती रेट भी साथ में पूरा होता है
  if (!old.length) put.push(row('0000-00', had ? site : n));
  else if (base && (!num_(base.S) || !num_(base.U))) put.push(row('0000-00', n));
  if (old.length || had) put.push(row(month, n));
  put_('Rates', put);
  return !old.some(x => x.month > month);
}
/* कंपनी के बिल की हाज़िरी: जिस दिन गिनती भरी है वहाँ गिनती, बाकी दिन नाम वाली हाज़िरी */
function billAtt_(att, site, from, to, cfg) {
  const counts = read_('Counts').filter(c => c.site === site && c.date >= from && c.date <= to), day = Object.create(null), out = [];
  counts.forEach(c => {
    day[c.date] = true;
    CATS.forEach(k => { const n = num_(c[k]); if (n) out.push({ count: true, date: c.date, cat: k, p: n, ot: n * num_(c.ot), hrs: cfg.dayHours }); });
  });
  return att.filter(a => a.site === site && a.p !== '' && a.date >= from && a.date <= to && !day[a.date]).concat(out);
}
function settings_() {
  const s = Object.assign({}, DEFAULTS);
  read_('Settings').forEach(r => { s[r.id] = r.value; });
  return s;
}
/* ओवरटाइम के घंटे ÷ एक हाज़िरी के घंटे = हाज़िरी का हिस्सा */
function units_(a) { return num_(a.p) + num_(a.ot) / (num_(a.hrs) || 8); }
function pay1_(a) { return units_(a) * num_(a.wage); }
/* कंपनी का बिल: स्किल्ड और अनस्किल्ड की हाज़िरी रोज़ के रेट पर, OT घंटे के रेट पर।
   OT का रेट खाली हो तो रोज़ का रेट ÷ एक हाज़िरी के घंटे। */
function siteBill_(att, site, cfg) {
  const types = JSON.parse(cfg.types), h = num_(cfg.dayHours) || 8, cat = group_(att, 'cat');
  const lines = CATS.filter(c => cat[c]).map(c => ({ cat: c, type: types[c], days: sum_(cat[c], a => num_(a.p)), ot: sum_(cat[c], a => num_(a.ot)) })).filter(l => l.days || l.ot);
  const q = (t, k) => sum_(lines.filter(l => l.type === t), l => l[k]);
  const S = num_(site.skilled), U = num_(site.unskilled), own = { SO: site.skilledOt !== '', UO: site.unskilledOt !== '' };
  const sums = [
    { key: 'S', name: 'टोटल स्किल्ड', qty: q('S', 'days'), rate: S },
    { key: 'U', name: 'टोटल अनस्किल्ड', qty: q('U', 'days'), rate: U },
    { key: 'SO', name: 'स्किल्ड OT', qty: q('S', 'ot'), rate: own.SO ? num_(site.skilledOt) : money_(S / h) },
    { key: 'UO', name: 'अनस्किल्ड OT', qty: q('U', 'ot'), rate: own.UO ? num_(site.unskilledOt) : money_(U / h) }
  ];
  sums.forEach(x => { x.amount = money_(x.qty * x.rate); });
  return { lines: lines, sums: sums, own: own, total: money_(sum_(sums, x => x.amount)) };
}
function roster_(att, workers) {
  const rows = {};
  att.forEach(a => {
    const k = a.worker + '|' + a.cat;
    const r = rows[k] || (rows[k] = { name: (workers[a.worker] || {}).name || '', cat: a.cat, marks: {}, ot: {}, hrs: {}, total: 0, otTotal: 0, earned: 0 });
    r.marks[a.date] = num_(a.p); r.hrs[a.date] = num_(a.hrs) || 8; r.total += num_(a.p); r.earned += pay1_(a);
    if (num_(a.ot)) { r.ot[a.date] = num_(a.ot); r.otTotal += num_(a.ot); }
  });
  return Object.keys(rows).map(k => { rows[k].earned = money_(rows[k].earned); return rows[k]; })
    .sort((a, b) => CATS.indexOf(a.cat) - CATS.indexOf(b.cat) || (a.name < b.name ? -1 : 1));
}
function monthEnd_(m) {
  const p = m.split('-').map(Number);
  return new Date(Date.UTC(p[0], p[1], 0)).toISOString().slice(0, 10);
}
function balances_(att, pay) {
  const o = {};
  att.forEach(a => { o[a.worker] = (o[a.worker] || 0) + pay1_(a); });
  pay.forEach(p => { o[p.worker] = (o[p.worker] || 0) - num_(p.amount); });
  return o;
}
function distance_(a, b, c, d) {
  const r = Math.PI / 180;
  const h = Math.pow(Math.sin((c - a) * r / 2), 2) + Math.cos(a * r) * Math.cos(c * r) * Math.pow(Math.sin((d - b) * r / 2), 2);
  return 12742000 * Math.asin(Math.sqrt(h));
}

/* ---------- Sheet पढ़ना और लिखना ---------- */

function sheet_(name) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    write_(sh, 1, [TABLES[name]]);
    sh.setFrozenRows(1);
  }
  return sh;
}
/* एक अनुरोध के अंदर वही शीट बार-बार न पढ़ें */
let memo_ = {};
function read_(name) { return memo_[name] || (memo_[name] = load_(name)); }
function load_(name) {
  const sh = sheet_(name), n = sh.getLastRow() - 1, cols = TABLES[name];
  if (n < 1) return [];
  return sh.getRange(2, 1, n, cols.length).getDisplayValues().filter(r => r[0] !== '').map(r => {
    const o = {};
    cols.forEach((c, i) => { o[c] = r[i]; });
    return o;
  });
}
/* पंक्ति id से मिलती है तो बदलती है, नहीं तो नीचे जुड़ती है */
function put_(name, list) {
  if (!list.length) return;
  delete memo_[name];
  const sh = sheet_(name), cols = TABLES[name], n = sh.getLastRow() - 1, at = Object.create(null), fresh = [];
  if (n > 0) sh.getRange(2, 1, n, 1).getDisplayValues().forEach((r, i) => { at[r[0]] = i + 2; });
  list.forEach(o => {
    const row = cols.map(c => cell_(o[c]));
    if (at[o.id]) write_(sh, at[o.id], [row]); else fresh.push(row);
  });
  if (fresh.length) write_(sh, n + 2, fresh);
}
function cell_(v) {
  v = String(v == null ? '' : v);
  return /^[=+\-@']/.test(v) && isNaN(Number(v)) ? "'" + v : v;
}
function write_(sh, row, rows) {
  const need = row + rows.length - 1 - sh.getMaxRows();
  if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need + 200);
  sh.getRange(row, 1, rows.length, rows[0].length).setNumberFormat('@').setValues(rows);
}
