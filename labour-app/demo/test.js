// node demo/test.js: Code.gs के हिसाब और अनुमति की जाँच
const fs = require('fs'), path = require('path'), assert = require('assert'), f = n => fs.readFileSync(path.join(__dirname, n), 'utf8');
const T = new Function(f('shim.js') + f('../Code.gs') + ';return {api,createOwner_,login_,today_,addDays_,MEM,autoReport,distance_};')();
const go = (a, t, d) => { const r = T.api(a, t, d); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
const no = (a, t, d, re) => { const r = T.api(a, t, d); assert(!r.ok, a + ' रुकना चाहिए था'); assert.match(r.error, re); };
T.createOwner_('Boss', '123456');
const o = T.login_({ name: 'boss ', pin: '123456' }).token, t = T.today_(), y = T.addDays_(t, -1);
for (const [n, s, u] of [['A', 900, 700], ['B', 1000, 600]]) go('saveSite', o, { name: n, skilled: s, unskilled: u, lat: '28.6', lng: '77.2', active: true });
const [A, B] = go('boot', o).sites.map(s => s.id);
go('saveSettings', o, { gst: 18, editDays: 3, types: { helper: 'U' }, company: '=HYPERLINK("x")' });
go('saveWorker', o, { name: 'H', cat: 'helper', wage: 500, site: A, opening: -100, active: true });
go('saveWorker', o, { name: 'M', cat: 'mason', wage: 800, site: B, active: true });
const [H, M] = go('boot', o).workers.map(w => w.id);
go('saveUser', o, { name: 'Sup', pin: '222222', role: 'supervisor', sites: [A], active: true });
let s = T.login_({ name: 'sup', pin: '222222' }).token;
// हाज़िरी, एडवांस, टूट
go('saveDay', s, { date: y, site: A, rows: [{ id: H, p: '1', adv: '200' }] });
let d = go('saveDay', s, { date: t, site: A, rows: [{ id: H, p: '0.5', adv: '900' }], loc: { lat: 28.601, lng: 77.2 } });
assert.equal(d.rows[0].bal, -100 + 750 - 1100); assert.equal(d.rows[0].yp, '1'); assert.equal(d.rows[0].yadv, 200);
assert(Math.abs(d.overview[0].dist - 111) < 2);
// दोबारा सेव करने से दोगुना नहीं होता
d = go('saveDay', s, { date: t, site: A, rows: [{ id: H, p: '1', adv: '900' }] }); assert.equal(d.rows[0].bal, -200);
go('addPayment', s, { id: 'abcdef1234', worker: H, date: t, amount: 50 }); go('addPayment', s, { id: 'abcdef1234', worker: H, date: t, amount: 50 });
let l = go('ledger', s, { from: t, to: t }); assert.equal(l.rows.length, 1);
assert.deepEqual([l.rows[0].prev, l.rows[0].earned, l.rows[0].paid, l.rows[0].bal], [200, 500, 950, -250]);
go('deletePayment', s, { id: 'abcdef1234' }); assert.equal(go('ledger', s, { from: t, to: t }).rows[0].bal, -200);
// मज़दूरी बदलने पर पुराना हिसाब नहीं बदलता, जब तक तारीख न दी जाए
const w = { id: H, name: 'H', cat: 'helper', wage: 600, site: A, opening: -100, active: true };
go('saveWorker', o, w); assert.equal(go('ledger', o, { from: t, to: t, site: A }).rows[0].earned, 500);
go('saveWorker', o, Object.assign({ wageFrom: t }, w)); assert.equal(go('ledger', o, { from: t, to: t, site: A }).rows[0].earned, 600);
// अनुमति
no('day', s, { date: t, site: B }, /आपके पास नहीं/); no('saveDay', s, { date: t, site: B, rows: [] }, /आपके पास नहीं/);
no('card', s, { worker: M, from: t, to: t }, /आपकी साइट/); no('bill', s, { from: t, to: t, sites: [A] }, /मालिक/);
no('saveDay', s, { date: T.addDays_(t, -4), site: A, rows: [] }, /दिन से पुरानी/); no('saveDay', o, { date: T.addDays_(t, 1), site: A, rows: [] }, /आगे की/);
for (const a of ['saveSite', 'saveUser', 'saveSettings', 'saveBill', 'bills', 'deleteBill', 'addReceipt', 'deleteReceipt']) no(a, s, {}, /मालिक/);
no('constructor', o, {}, /गलत/); no('boot', 'x.9999999999999.y', {}, /LOGIN/);
const b = go('boot', s); assert(!('skilled' in b.sites[0]) && !b.settings && !b.users && b.workers.length === 1);
go('saveWorker', s, Object.assign({}, w, { wage: 9999, opening: 9999 }));
assert.deepEqual([go('boot', s).workers[0].wage, go('boot', s).workers[0].opening], ['600', '-100']);
// बिल: अलग और एक साथ
go('saveDay', o, { date: t, site: B, rows: [{ id: M, p: '1.5' }] });
const q = { from: y, to: t, sites: [A] }; assert.equal(go('bill', o, q).total, 1652);
q.sites = [A, B]; const bill = go('bill', o, q); assert.deepEqual([bill.sub, bill.gst, bill.total], [2900, 522, 3422]);
no('saveBill', o, Object.assign({ no: '1', total: 5 }, q), /बदल गया/);
go('saveBill', o, Object.assign({ no: '1', total: bill.total }, q)); no('saveBill', o, Object.assign({ no: '1', total: bill.total }, q), /पहले से/);
go('saveSite', o, { id: A, name: 'A', skilled: 1, unskilled: 1, active: true }); assert.equal(go('bills', o)[0].data.total, 3422); assert.deepEqual(go('bill', o, q).overlap, ['1']);
// ओवरटाइम: 4 घंटे = आधी हाज़िरी, लेबर के हिसाब और बिल दोनों में; घंटे बाद में बदलें तो पुराना हिसाब वही
go('saveSite', o, { id: A, name: 'A', skilled: 900, unskilled: 700, active: true });
const e0 = go('ledger', o, { from: t, to: t }), b0 = go('bill', o, { from: t, to: t, sites: [A] }).sub;
go('saveDay', s, { date: t, site: A, rows: [{ id: H, ot: '4' }] });
go('saveSettings', o, { gst: 0, editDays: 3, dayHours: 10, types: { helper: 'U' } });
const e1 = go('ledger', o, { from: t, to: t }), of = (e, i) => e.sites.find(x => x.id === i);
assert.equal(e1.rows[0].earned - e0.rows[0].earned, 300); assert.equal(of(e1, A).earned - of(e0, A).earned, 300); assert.equal(of(e1, A).ot, 4);
assert.equal(e1.rows.reduce((q, r) => q + r.earned, 0), e1.sites.reduce((q, r) => q + r.earned, 0));
assert.equal(go('bill', o, { from: t, to: t, sites: [A] }).sub - b0, 280); assert.equal(go('day', s, { date: t, site: A }).rows[0].p, '1');
go('saveRates', o, { id: A, rates: { S: 900, U: 700, SO: '', UO: 100 } }); const bs = go('bill', o, { from: t, to: t, sites: [A] });
assert.deepEqual(bs.sites[0].sums.map(x => [x.key, x.qty, x.rate, x.amount]), [['S', 0, 900, 0], ['U', 1, 700, 700], ['SO', 0, 90, 0], ['UO', 4, 100, 400]]); assert.equal(bs.total, 1100);
no('saveRates', s, { id: A, rates: {} }, /मालिक/); no('importAll', s, {}, /मालिक/); no('importAll', o, { tables: { Sites: [] } }, /पहले से डेटा/);
assert.equal(go('ledger', s, { from: t, to: t }).sites.length, 1);
no('saveDay', s, { date: t, site: A, rows: [{ id: H, ot: '20' }] }, /16 घंटे/); no('saveDay', s, { date: t, site: A, rows: [{ id: H, ot: 'x' }] }, /16 घंटे/);
// बचत = कंपनी का बिल - लेबर की कमाई, और सुपरवाइज़र को नहीं दिखती
const pr = go('ledger', o, { from: t, to: t }).sites.find(x => x.id === A);
assert.equal(pr.bill, go('bill', o, { from: t, to: t, sites: [A] }).sub); assert.equal(pr.save, pr.bill - pr.earned);
const sup = go('ledger', s, { from: t, to: t }).sites[0]; assert(!('bill' in sup) && !('save' in sup));
assert.deepEqual(go('register', s, { from: t, to: t }).sites.map(x => x.id), [A]);
const bid = go('bills', o)[0].id; go('addReceipt', o, { id: 'rcpt000001', bill: bid, date: t, amount: 1000 }); assert.equal(go('bills', o)[0].got[0].amount, 1000);
go('deleteReceipt', o, { id: 'rcpt000001' }); assert.equal(go('bills', o)[0].got.length, 0);
// रात की शीट ऐप के हिसाब से मेल खाती है, और दो बार चलने पर दोगुनी नहीं होती
T.autoReport(); T.autoReport();
const m = t.slice(0, 7), last = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).toISOString().slice(0, 10), cb = T.MEM['कंपनी बिल ' + m].d;
assert.equal(cb[cb.length - 1][5], go('bill', o, { from: m + '-01', to: last, sites: [A, B] }).total); assert.equal(cb.filter(r => r[0] === 'कुल बिल').length, 1);
assert(T.MEM['लेबर ' + m].d.some(r => r[0] === 'H' && r[4] === 4));
// PIN बदलने पर पुराना लॉगिन बंद, 5 गलत PIN पर ताला
go('saveUser', o, { id: go('boot', o).users[1].id, name: 'Sup', pin: '333333', role: 'supervisor', sites: [A], active: true }); no('boot', s, {}, /LOGIN/);
for (let i = 0; i < 5; i++) no('login', '', { name: 'Sup', pin: '0' }, /गलत है/); no('login', '', { name: 'Sup', pin: '333333' }, /15 मिनट/);
console.log('सब ठीक');
