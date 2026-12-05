// 57.40: tools/fast-format.js must give exactly what the browser's own toLocaleString / toLocaleDateString /
// toLocaleTimeString give: the same text, or the same kind of error. Every value x locale x options combination
// below is formatted with the original methods, then again (twice, so the kept formatters are used) with
// fast-format installed. Runs in Node (full ICU) and, through check(), in any browser page.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const src = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'fast-format.js'), 'utf8');

export function cases() {
  const locales = [undefined, 'en-US', 'en', 'de-DE', 'fr-FR', 'ja-JP', 'es-MX', ['en-US', 'de-DE'], 'not a locale!!'];
  const numOpts = [undefined, {}, { minimumFractionDigits: 2, maximumFractionDigits: 2 }, { maximumFractionDigits: 0 }, { maximumFractionDigits: 2 },
    { style: 'currency', currency: 'USD' }, { style: 'currency', currency: 'USD', currencyDisplay: 'code' }, { style: 'currency', currency: 'EUR', minimumFractionDigits: 0 },
    { style: 'percent', maximumFractionDigits: 1 }, { notation: 'compact' }, { signDisplay: 'always' }, { useGrouping: false }, { maximumSignificantDigits: 3 },
    { minimumFractionDigits: 3, maximumFractionDigits: 1 }, { maximumFractionDigits: undefined }, { style: 'currency' }, { maximumFractionDigits: NaN },
    { maximumFractionDigits: '2' }, { style: 'unit', unit: 'percent' }, null, 'en-US', Object.create({ maximumFractionDigits: 0 })];
  const nums = [0, -0, 1, -1, 0.005, 2.675, 1234.5, -1234.567, 123456789.987, 1e21, 5e-7, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER];
  const dateOpts = [undefined, {}, { month: 'short', year: 'numeric' }, { month: 'long', day: 'numeric' }, { weekday: 'short' }, { hour: 'numeric' },
    { hour: '2-digit', minute: '2-digit' }, { dateStyle: 'medium' }, { timeStyle: 'short' }, { dateStyle: 'full', timeStyle: 'long' }, { timeZone: 'UTC' },
    { timeZone: 'America/New_York', month: '2-digit' }, { year: '2-digit', month: '2-digit', day: '2-digit' }, { hour12: false }, { era: 'short' },
    { timeZoneName: 'short' }, { dayPeriod: 'short' }, { fractionalSecondDigits: 2 }, { month: 'bogus' }, { timeZone: 'Nowhere/City' }, null];
  const dates = [new Date(2026, 11, 4, 15, 30, 5, 120), new Date(Date.UTC(1999, 0, 1, 0, 0, 0)), new Date(2024, 1, 29, 0, 0, 0), new Date(NaN), new Date(8.64e15)];
  return { locales, numOpts, nums, dateOpts, dates };
}

const run = (f) => { try { return 'ok:' + f(); } catch (e) { return 'err:' + (e && e.constructor && e.constructor.name); } };

function sweep() {
  const { locales, numOpts, nums, dateOpts, dates } = cases(), out = [];
  for (const l of locales) for (const o of numOpts) for (const n of nums) out.push(run(() => (o === undefined ? (l === undefined ? n.toLocaleString() : n.toLocaleString(l)) : n.toLocaleString(l, o))));
  for (const l of locales) out.push(run(() => new Number(1234.5).toLocaleString(l, { maximumFractionDigits: 0 })));
  out.push(run(() => Number.prototype.toLocaleString.call('12', 'en-US')));
  for (const m of ['toLocaleDateString', 'toLocaleTimeString', 'toLocaleString'])
    for (const l of locales) for (const o of dateOpts) for (const d of dates) out.push(run(() => (o === undefined ? (l === undefined ? d[m]() : d[m](l)) : d[m](l, o))));
  out.push(run(() => Date.prototype.toLocaleDateString.call({}, 'en-US', { month: 'short' })));
  return out;
}

/* format everything with the original methods, install fast-format, format again twice; returns the differences */
export function check(globalObj, install) {
  const before = sweep();
  install();
  if (!globalObj.__mtFastFormat) return { installed: false, total: before.length, diffs: [] };
  const a = sweep(), b = sweep(), diffs = [];
  for (let i = 0; i < before.length; i++) if (a[i] !== before[i] || b[i] !== before[i]) diffs.push({ i, want: before[i], first: a[i], again: b[i] });
  return { installed: true, total: before.length, diffs };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  globalThis.window = globalThis;
  const r = check(globalThis, () => (0, eval)(src));
  const tl = (n) => { const a = performance.now(); for (let i = 0; i < 20000; i++) (1234.5 + i).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return (performance.now() - a) * 1000 / 20000; };
  if (!r.installed) { console.log('fast-format did not install'); process.exit(1); }
  if (r.diffs.length) { console.log(`fast-format: ${r.diffs.length} of ${r.total} results differ from the browser's own`); r.diffs.slice(0, 10).forEach((d) => console.log(' ', JSON.stringify(d))); process.exit(1); }
  console.log(`fast-format: ${r.total} results identical to the built-in methods (each formatted twice); money format now ${tl().toFixed(2)} us a call`);
}
