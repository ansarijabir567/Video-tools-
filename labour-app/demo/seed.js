/* नमूने का डेटा: सब नाम और रकम बनावटी हैं। */
function seed() {
  createOwner_('मालिक', '111111');
  const o = login_({ name: 'मालिक', pin: '111111' }).token;
  const go = (a, t, d) => { const r = api(a, t, d); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
  go('saveSettings', o, { company: 'नमूना कंस्ट्रक्शन', address: 'यहाँ आपका पता आएगा', gst: 0, editDays: 3, types: { helper: 'U' } });
  [['सेक्टर 62 टावर', 'पार्टी A', 950, 700, '28.6270', '77.3730'], ['मॉल रोड साइट', 'पार्टी B', 900, 680, '28.6900', '77.2100'], ['स्कूल बिल्डिंग', 'पार्टी B', 920, 690, '28.5500', '77.2500']]
    .forEach(s => go('saveSite', o, { name: s[0], client: s[1], skilled: s[2], unskilled: s[3], lat: s[4], lng: s[5], active: true }));
  const sites = go('boot', o).sites.map(s => s.id);
  const people = [['रामू', 'helper', 500, 0], ['सोनू', 'helper', 500, 0], ['दिनेश', 'helper', 520, 0], ['इमरान', 'mason', 800, 0], ['सुरेश', 'mason', 780, 0], ['अनिल', 'fitter', 750, 0], ['विजय', 'carpenter', 820, 0], ['महेश', 'supervisor', 900, 0], ['पप्पू', 'helper', 500, 1], ['कमल', 'helper', 480, 1], ['रफ़ीक', 'mason', 800, 1], ['बबलू', 'fitter', 760, 1], ['गोपाल', 'helper', 500, 2], ['संजय', 'carpenter', 800, 2], ['मोहन', 'mason', 790, 2]];
  people.forEach((p, i) => go('saveWorker', o, { name: p[0], cat: p[1], wage: p[2], site: sites[p[3]], opening: i === 1 ? -1200 : i === 3 ? 2500 : 0, active: true }));
  [['सुपरवाइज़र 1', 0], ['सुपरवाइज़र 2', 1]].forEach(u => go('saveUser', o, { name: u[0], pin: '222222', role: 'supervisor', sites: [sites[u[1]]], active: true }));
  const w = go('boot', o).workers, t = today_();
  for (let k = 70; k >= 0; k--) sites.forEach((s, si) => {
    if (!k && si === 2) return;
    const rows = w.filter(x => x.site === s).map((x, i) => ({ id: x.id, p: ['1', '1', '1', '1', '1', '0', '1', '0.5', '1', '1', '1'][(i * 4 + k * 3 + si) % 11], ot: (i * 4 + k * 3 + si) % 11 % 2 && [5, 7].indexOf((i * 4 + k * 3 + si) % 11) >= 0 || k % 7 === 0 ? '' : i === 4 && k % 6 === 0 ? 5 : 3, adv: (i + k + si) % 9 === 0 ? 500 : (i === 1 && k % 4 === 0 ? 1500 : '') }));
    const site = go('boot', o).sites[si];
    go('saveDay', o, { giver: k % 3 ? 'S' : 'O', date: addDays_(t, -k), site: s, rows: rows, loc: { lat: Number(site.lat) + .0006 * (si + 1), lng: Number(site.lng) } });
  });
}
