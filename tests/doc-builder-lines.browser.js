// Browser test for 57.41: every signature line in the Document Builder can be left off, and the Profit and loss heading's
// accounting basis can be left off (sample data only). Run as an async function body in full-suite.html (e.g. with a
// headless driver):
//   - every builder x every style: × on each line takes it (and only what belongs to it) off the page, Put back brings it
//     back, all lines off leaves no line on the page, and a signature put on the last line stays on that line;
//   - Profit and loss: a blank or "None" basis prints no basis, "Accrual" prints "Accrual basis" (once), and the
//     Signature lines choice gives preparer and owner, preparer only, owner only, or none;
//   - Download PDF still makes a PDF with lines left off.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = []; const ok = (name, cond, info) => { out.push({ name, pass: !!cond, info: String(info == null ? '' : info).slice(0, 220) }); return !!cond; };
const errs = []; addEventListener('error', (e) => errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => errs.push('promise: ' + String((e.reason && (e.reason.message || e.reason)) || '')));
window.print = () => {};
const blobs = []; const oc = URL.createObjectURL; URL.createObjectURL = function (b) { blobs.push(b); return oc.apply(URL, arguments); };
const ac = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) return; return ac.apply(this, arguments); };
const fire = (e, v) => { const proto = e.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  if (e.type === 'checkbox') e.checked = !!v; else Object.getOwnPropertyDescriptor(proto, 'value').set.call(e, v);
  e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
const doc = () => { const f = document.getElementById('mtBframe'); return f && f.contentDocument; };
const form = () => document.querySelector('#mtB .mb-form');
const until = async (fn, ms = 6000) => { const t = performance.now(); while (performance.now() - t < ms) { const v = fn(); if (v) return v; await sleep(60); } return null; };
// the signature lines showing on the page (the builder's line classes; a line whose space is kept is hidden)
const SPOT = /^(sl|sl3|ln|lnv|cps|lsig|sbs|sxl|l|bl)( esg)?$/;
const shown = () => { const D = doc(); if (!D) return []; return [...D.querySelectorAll('div,span')].filter((e) => e.attributes[0] && e.attributes[0].name === 'class' && SPOT.test(e.getAttribute('class')) && D.defaultView.getComputedStyle(e).visibility !== 'hidden'); };
const xs = () => [...form().querySelectorAll('[data-a="sigOff"]')];
const offAll = async () => { let guard = 0; while (xs().length && guard++ < 40) { xs()[0].click(); await sleep(260); } };
const backAll = async () => { let guard = 0; while (form().querySelector('[data-a="sigOn"]') && guard++ < 40) { form().querySelector('[data-a="sigOn"]').click(); await sleep(260); } };
// a sample signature in the signature store
const c = document.createElement('canvas'); c.width = 300; c.height = 80; const g = c.getContext('2d'); g.strokeStyle = '#111'; g.lineWidth = 4; g.beginPath(); g.moveTo(10, 50); g.bezierCurveTo(80, 0, 140, 90, 290, 20); g.stroke();
const SIG = { id: 'stest2', label: 'Jane Sample', kind: 'draw', type: 'signature', png: c.toDataURL('image/png'), w: 300, h: 80, at: Date.now(), meta: {} };
localStorage.setItem('mt.sign.v1', JSON.stringify([SIG]));
await MTBuild.open('pl'); await sleep(1200);
await until(() => window.MTSign, 8000);

// ---- Profit and loss: basis and signature lines
const setK = async (k, v, ms = 450) => { const e = form().querySelector(`[data-b="pl"][data-k="${k}"]`); if (!e) return false; fire(e, v); await sleep(ms); return true; };
await offAll(); await backAll();
await setK('business', 'Sample Rides LLC'); await setK('sigLines', '', 600); await setK('owner', '', 700); await setK('preparer', 'John Sample', 700);
// 57.42: typing an owner adds the owner's line to the page and, at once, to the Signatures list with its ×
const listN = () => form().querySelectorAll('.esl > div').length;
const n2 = listN(); form().querySelector('[data-b="pl"][data-k="owner"]').focus(); await setK('owner', 'Jane Sample', 900);
ok('P&L: a typed owner is listed under Signatures at once', n2 === 2 && listN() === 4 && !!form().querySelector('[data-a="sigOff"][data-i="2"]'), n2 + ' -> ' + listN());
await setK('prepTitle', 'Bookkeeper');
const head = () => ((doc() && doc().querySelector('.h')) || {}).textContent || '';
await setK('basis', ''); ok('P&L: a blank basis prints no basis', !/basis/i.test(head()) && /through/.test(head()), head());
await setK('basis', 'None'); ok('P&L: "None" prints no basis', !/basis|None/i.test(head()), head());
await setK('basis', 'Accrual'); ok('P&L: Accrual prints "Accrual basis"', /Accrual basis/.test(head()) && !/basis basis/.test(head()), head());
await setK('basis', 'Cash basis'); ok('P&L: "Cash basis" is not doubled', /Cash basis/.test(head()) && !/basis basis/.test(head()), head());
ok('P&L: the basis can be picked as None from its list', [...document.querySelectorAll('#mtBdl-pl-basis option')].some((o) => o.value === 'None'));
const rowsTxt = () => [...doc().querySelectorAll('.sg')].map((r) => r.textContent.replace(/\s+/g, ' ').trim());
ok('P&L: preparer and owner lines by default', rowsTxt().length === 2 && /John Sample/.test(rowsTxt()[0]) && /Jane Sample, Owner/.test(rowsTxt()[1]), rowsTxt().join(' | '));
await setK('sigLines', 'prep', 700); ok('P&L: Preparer only', rowsTxt().length === 1 && /John Sample/.test(rowsTxt()[0]), rowsTxt().join(' | '));
await setK('sigLines', 'owner', 700); ok('P&L: Owner only', rowsTxt().length === 1 && /Jane Sample, Owner/.test(rowsTxt()[0]), rowsTxt().join(' | '));
await setK('sigLines', 'none', 700); ok('P&L: no signature lines', rowsTxt().length === 0 && !shown().length, rowsTxt().join(' | '));
await setK('sigLines', '', 700);
// × on the owner's line (line 3) takes the owner's row, its Date line too, off; the preparer's row stays
const n0 = shown().length; const x3 = form().querySelector('[data-a="sigOff"][data-i="2"]'); if (x3) { x3.click(); await sleep(600); }
ok('P&L: × on the owner line leaves the owner row off', !/Jane Sample, Owner/.test(doc().body.textContent) && rowsTxt().length === 1 && shown().length === n0 - 2, rowsTxt().join(' | ') + ' / ' + shown().length + ' of ' + n0);
ok('P&L: its Date line is listed as left off with its row', /Left off with its row/.test(form().textContent) && !!form().querySelector('[data-a="sigOn"][data-i="2"]'));
const pb = form().querySelector('[data-a="sigOn"][data-i="2"]'); if (pb) { pb.click(); await sleep(600); }
ok('P&L: Put back brings the owner row back', rowsTxt().length === 2 && shown().length === n0, rowsTxt().join(' | '));
// × on the preparer's Date line alone keeps the preparer's signature line where it was
const x2 = form().querySelector('[data-a="sigOff"][data-i="1"]'); if (x2) { x2.click(); await sleep(600); }
ok('P&L: × on a Date line hides only that Date line', shown().length === n0 - 1 && rowsTxt().length === 2 && /John Sample/.test(rowsTxt()[0]), shown().length + ' of ' + n0);
await backAll();

// ---- every builder x every style
const cat = MTBuild.catalog();
let looks = 0, lines = 0;
for (const cItem of cat) {
  const styles = cItem.styles && cItem.styles.length ? cItem.styles.map((s) => (Array.isArray(s) ? s[0] : s.id || s)) : [null];
  for (const style of styles) {
    const tag = cItem.type + (style ? '/' + style : '');
    await MTBuild.open(cItem.type, style ? { style } : undefined); await sleep(500);
    await backAll();
    const clr = form().querySelector('[data-a="esigClear"]'); if (clr) { const cf = window.confirm; window.confirm = () => true; clr.click(); window.confirm = cf; await sleep(400); }
    const n = xs().length; if (!n) continue;
    looks++; lines += n;
    const all = shown().length, text0 = doc().body.textContent.replace(/\s+/g, ' ');
    // one line at a time: it leaves the page, the rest stay, Put back restores the page
    let each = true, back = true, info = '';
    for (let i = 0; i < n; i++) {
      const x = form().querySelector(`[data-a="sigOff"][data-i="${i}"]`); if (!x) continue;
      x.click(); await sleep(420);
      const left = shown().length; if (!(left < all)) { each = false; info += ` line ${i + 1}: ${left} of ${all}`; }
      const p = form().querySelector(`[data-a="sigOn"][data-i="${i}"]`); if (p) { p.click(); await sleep(420); }
      if (shown().length !== all) { back = false; info += ` back ${i + 1}: ${shown().length} of ${all}`; }
    }
    ok(`${tag}: × takes each of ${n} line(s) off`, each, info);
    ok(`${tag}: Put back restores the page`, back && doc().body.textContent.replace(/\s+/g, ' ') === text0, info);
    // a signature on the last line stays on that line when line 1 is left off
    if (n > 1) {
      const pick = form().querySelectorAll('select[data-a="esig"]')[n - 1]; if (pick) { fire(pick, SIG.id); await sleep(500); }
      const x0 = form().querySelector('[data-a="sigOff"][data-i="0"]'); if (x0) { x0.click(); await sleep(600); }
      const im = doc().querySelector('img.esig'); ok(`${tag}: a signature stays on its line`, im && im.getAttribute('data-esi') === String(n - 1), im ? im.getAttribute('data-esi') : 'no signature on the page');
      await backAll(); const clr2 = form().querySelector('[data-a="esigClear"]'); if (clr2) { const cf = window.confirm; window.confirm = () => true; clr2.click(); window.confirm = cf; await sleep(400); }
    }
    // every line off: no line left on the page
    await offAll(); await sleep(300);
    ok(`${tag}: every line off leaves no line on the page`, shown().length === 0 && !xs().length, shown().length + ' still shown');
    if (looks % 5 === 1) { blobs.length = 0; document.querySelector('#mtB [data-a="pdf"]').click(); const got = await until(() => blobs.find((b) => b && b.type === 'application/pdf'), 30000); ok(`${tag}: Download PDF with lines left off`, got && got.size > 800, got ? got.size : 'no pdf'); }
    await backAll();
  }
}
const pass = out.filter((o) => o.pass).length;
return JSON.stringify({ summary: `${pass}/${out.length} passed; ${looks} builder looks with signature lines, ${lines} lines`, fails: out.filter((o) => !o.pass).slice(0, 14), errors: errs.slice(0, 6) }, null, 1);
