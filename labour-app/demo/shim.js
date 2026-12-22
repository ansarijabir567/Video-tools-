/* डेमो: Google Sheet की जगह ब्राउज़र की मेमोरी। असली Code.gs ही चलता है। */
const MEM = {};
const SpreadsheetApp = { flush() {}, getActive: () => ({ getSheetByName: n => MEM[n] || null, insertSheet: n => (MEM[n] = new MemSheet()) }) };
class MemSheet {
  constructor() { this.d = []; this.max = 1000; }
  getLastRow() { return this.d.length; }
  getMaxRows() { return this.max; }
  getMaxColumns() { return 100; }
  clearContents() { this.d = []; }
  insertRowsAfter(a, n) { this.max += n; }
  setFrozenRows() {}
  getRange(r, c, nr, nc) {
    const s = this;
    if (r < 1 || nr < 1 || r + nr - 1 > s.max) throw new Error('range outside sheet');
    return {
      getDisplayValues: () => Array.from({ length: nr }, (q, i) => Array.from({ length: nc }, (z, j) => (s.d[r - 1 + i] || [])[c - 1 + j] || '')),
      setNumberFormat() { return this; },
      setValues(v) { v.forEach((row, i) => { s.d[r - 1 + i] = row.map(x => typeof x === 'number' ? x : String(x).replace(/^'/, '')); }); return this; }
    };
  }
}
const store_ = {};
const CacheService = { getScriptCache: () => ({ get: k => store_[k] || null, put: (k, v) => { store_[k] = v; }, remove: k => { delete store_[k]; } }) };
const PropertiesService = { getScriptProperties: () => ({ getProperty: k => store_[k], setProperty: (k, v) => { store_[k] = v; } }) };
const LockService = { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) };
let uid_ = 0;
const Utilities = {
  getUuid: () => ('00000000' + (++uid_).toString(16)).slice(-8) + '-0000-0000',
  formatDate: (d, tz, f) => { const s = d.toLocaleString('sv-SE', { timeZone: tz }); return f.length > 10 ? s.slice(0, 16) : s.slice(0, 10); },
  computeHmacSha256Signature: (v, k) => { let h = 7; for (const c of v + k) h = Math.imul(h ^ c.codePointAt(0), 16777619); return [h & 255, h >> 8 & 255, h >> 16 & 255, h >> 24 & 255].map(b => b > 127 ? b - 256 : b); }
};
