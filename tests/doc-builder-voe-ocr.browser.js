// Browser test for 57.50: the VOE request's own fillable PDF comes back as a picture - printed and scanned, or photographed - and
// is read with OCR into the income check, the mini calculator and the comparison with the Income Calculator (sample data only).
// Run as an async function body in income-calculator.html (e.g. with a headless driver).
//   - the W-2 tab's "Fill out VOE request" fills the request from the calculator's job (kept to compare with);
//   - Download PDF has the blank employer fields; the employer types into them, dates, signs and flattens it (pdf-lib here);
//   - a 200 dpi scan of that page (PNG) and a 150 dpi grey, slightly skewed photo (JPEG) are each dropped on the request (the
//     photo is levelled first; its tiny Thru date may be left out - then it is asked for, never guessed):
//     OCR reads the pay rate and period, the hire date, 12B year to date and past years, the Thru date, the hours, the title,
//     item 14's "No" for overtime and Part IV, and the income check is the Income Calculator's own calcW2 of what was read;
//   - the comparison with the calculator counts the differences (base pay $5,000.00 against $5,200.00);
//   - typing a new figure into the mini calculator works the income out again;
//   - nothing of the employer's answers or the calculator's figures is printed on the request.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = []; const ok = (name, cond, info) => { out.push({ name, pass: !!cond, info: String(info == null ? '' : info).slice(0, 300) }); return !!cond; };
const errs = []; addEventListener('error', (e) => errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => errs.push('promise: ' + String((e.reason && (e.reason.message || e.reason)) || '')));
const fire = (e, v) => { const P = e.tagName === 'SELECT' ? HTMLSelectElement.prototype : e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(P, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
const until = async (fn, ms = 6000) => { const t = performance.now(); while (performance.now() - t < ms) { const v = fn(); if (v) return v; await sleep(80); } return null; };
const load = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('could not load ' + src)); document.head.appendChild(s); });
const form = () => document.querySelector('#mtB .mb-form');
const doc = () => { const f = document.getElementById('mtBframe'); return f && f.contentDocument; };
const text = (el) => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
const chk = () => text(document.getElementById('mtBvoeChk'));
const D = () => MTBuild.drafts().voe;
const usd = (v) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const status = () => text(document.getElementById('mtBvoefile'));
const vj = (i, k, f) => form().querySelector('[data-vj="' + i + ':' + k + '"][data-jf="' + f + '"]');
const res = (i, k) => text(document.getElementById('mtBvoeR' + i + '_' + k));
const drop = async (file, ms = 180000) => {
  const s0 = document.getElementById('mtBvoefile'); if (s0) s0.textContent = '';
  const inp = form().querySelector('input[type=file][data-a="voefile"]'); const dt = new DataTransfer(); dt.items.add(file); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(250); const st = await until(() => { const s = document.getElementById('mtBvoefile'); return s && !/^Reading/.test(s.textContent) && s.textContent.trim() ? s.textContent : null; }, ms);
  await sleep(700); return st || '';
};
let blob = null; const oc = URL.createObjectURL; URL.createObjectURL = function (b) { if (b && /pdf/.test(b.type || '')) blob = b; return oc.call(URL, b); };
const download = async () => { blob = null; form().closest('#mtB').querySelector('[data-a="pdf"]').click(); await until(() => blob, 40000); return blob ? new Uint8Array(await blob.arrayBuffer()) : null; };
/* the income the calculator gives for a job, as the check works it out */
const want = (job) => { const IC = window.MTIncomeCalc, j = Object.assign(IC.newW2(), JSON.parse(JSON.stringify(job))); if (!j.ytdThru) { const d = new Date(); j.ytdThru = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); } return IC.calcW2(j).total; };

// the calculator's job
const SS = (0, eval)('S'), newW2 = (0, eval)('newW2');
const yr = (o) => Object.assign({ base: 0, ot: 0, comm: 0, bonus: 0, other: 0, unre: 0 }, o);
SS.w2 = [Object.assign(newW2(), { employer: 'Sample Academy Charter School', b: 1, jobTitle: 'Teacher', mode: 'auto', freq: 'Annually', rate: 60000, hours: 40, hireDate: '2019-06-01', ytdThru: '2026-10-31',
  y1: yr({ base: 50000, ot: 1000 }), y2: yr({ base: 60000, ot: 1400 }), y3: yr({ base: 58000, ot: 1300 }) })];
SS.b1 = 'Mary Sample'; document.getElementById('b1Name').value = 'Mary Sample';
(0, eval)('renderW2(); RECALC();');
localStorage.removeItem('mt.builder.v1'); localStorage.removeItem('mt.voe.pending');
localStorage.setItem('mt.build.profile.v1', JSON.stringify({ company: 'Sample Lending LLC', companyAddr1: '100 Sample Avenue', companyAddr2: 'Sampletown, NY 11000', processor: 'Jane Sample', procPhone: '(555) 010-0100', procEmail: 'jane@sample-lending.test' }));
document.querySelector('#panel-w2 button[onclick*="fromCalc"]').click();
await until(() => document.querySelector('#mtB.open') && document.getElementById('mtBvoefile') && /Income Calculator/.test(status()), 15000);
await until(() => window.MTIncomeCalc && document.getElementById('mtBvoeR0_0') && res(0, 0), 10000); await sleep(600);
ok('the request is filled in from the calculator, its job kept to compare with', D().reqs.length === 1 && D().reqs[0].cmp && D().reqs[0].cmp.src === 'calc' && D().reqs[0].empName === 'Sample Academy Charter School', JSON.stringify(D().reqs.map((r) => r.empName)));

// the employer's copy: Download PDF, typed into, dated, signed and flattened
if (!(window.jspdf && window.jspdf.jsPDF)) await load('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
const bytes = await download();
ok('Download PDF has the employer fields', bytes && bytes.length > 2000, bytes && bytes.length);
await load('https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js');
const answers = { i9: '06/01/2019', i10: 'Teacher', i11: 'Good', i12a: '62,400.00', i15: '40', i12b_thru: '11/20/2026', i12b_py1_year: '2025', i12b_py2_year: '2024',
  i12b_base_ytd: '56,900.00', i12b_base_py1: '61,200.00', i12b_base_py2: '59,800.00', i12b_ot_ytd: '1,250.00', i12b_ot_py1: '1,400.00', i12b_ot_py2: '1,300.00', i12b_total_ytd: '58,150.00', i12b_total_py1: '62,600.00', i12b_total_py2: '61,100.00',
  i18: '07/01/2026', i19: '+$2,400 / Annual', i20: 'Paid biweekly over 26 pay periods.', i27: 'HR Manager', i28: '11/25/2026', i29: 'Pat Sample', i30: '555-010-0300' };
const P = await PDFLib.PDFDocument.load(bytes), fm = P.getForm();
Object.entries(answers).forEach(([k, v]) => fm.getTextField('voe1.' + k).setText(v));
['i12a_annual', 'i14_ot_no', 'i14_bonus_yes'].forEach((k) => fm.getCheckBox('voe1.' + k).check());
const r29 = fm.getTextField('voe1.i29').acroField.getWidgets()[0].getRectangle();
P.getPages()[0].drawSvgPath('M 0 0 C 12 -12, 22 10, 34 -2 S 58 -10, 70 2 S 96 8, 120 -4', { x: r29.x + 20, y: r29.y + r29.height + 20, borderWidth: 1.2, borderColor: PDFLib.rgb(0.05, 0.1, 0.4) });
fm.flatten();
const filled = await P.save();

/* a picture of page 1: dpi, grey, turned a little (a photo), JPEG */
const picture = async (data, o) => {
  if (!window.pdfjsLib || !pdfjsLib.getDocument) await MTDocs.readWords(new File([data.slice(0)], 'x.pdf', { type: 'application/pdf' }));
  const pdf = await pdfjsLib.getDocument({ data: data.slice(0), disableWorker: true }).promise, pg = await pdf.getPage(1), vp = pg.getViewport({ scale: o.dpi / 72 });
  const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height); const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  await pg.render({ canvasContext: g, viewport: vp }).promise;
  let c2 = cv;
  if (o.skew || o.grey) {
    c2 = document.createElement('canvas'); c2.width = cv.width + 40; c2.height = cv.height + 40; const h = c2.getContext('2d'); h.fillStyle = '#f4f3ef'; h.fillRect(0, 0, c2.width, c2.height);
    if (o.grey) h.filter = 'grayscale(1) contrast(0.88) brightness(1.02)';
    h.translate(c2.width / 2, c2.height / 2); h.rotate((o.skew || 0) * Math.PI / 180); h.drawImage(cv, -cv.width / 2, -cv.height / 2);
  }
  const type = o.jpeg ? 'image/jpeg' : 'image/png';
  return new Promise((r) => c2.toBlob((b) => r(new File([b], o.name, { type })), type, 0.82));
};

/* o.blurry: a photo whose smallest print (the Thru date) OCR may not make out - it must then be left out and asked for, never
   guessed */
const read = async (file, label, o = {}) => {
  const st = await drop(file); await until(() => res(0, 0), 8000); await sleep(400);
  const R = D().reqs[0], J = R.chk && R.chk.job;
  ok(label + ': read with OCR into the same form', D().reqs.length === 1 && R.chk && R.chk.src === 'voe' && R.chk.file === file.name, D().reqs.length + ' ' + (R.chk && [R.chk.src, R.chk.file].join(' ')) + ' | ' + st);
  ok(label + ': the pay rate and period (12A) and the hours (15)', J && J.freq === 'Annually' && J.rate === 62400 && J.hours === 40, J && [J.freq, J.rate, J.hours].join(' '));
  ok(label + ': the hire date (9) and the title (10)', J && J.hireDate === '2019-06-01' && J.jobTitle === 'Teacher', J && [J.hireDate, J.jobTitle].join(' | '));
  ok(label + ': 12B - year to date and both past years, base and overtime', J && J.y1.base === 56900 && J.y2.base === 61200 && J.y3.base === 59800 && J.y1.ot === 1250 && J.y2.ot === 1400 && J.y3.ot === 1300,
    J && JSON.stringify([J.y1, J.y2, J.y3]));
  ok(label + ': 12B Thru date' + (o.blurry ? ' - read, or left out and asked for (never a wrong date)' : ''), J && (J.ytdThru === '2026-11-20' || (o.blurry && J.ytdThru === '' && /no year-to-date date was read - type it below/.test(st))),
    J && J.ytdThru + ' | ' + st.slice(0, 200));
  ok(label + ': item 14 "No" for overtime leaves overtime out', J && J.mode === 'manual' && J.m.ot === 'none', J && [J.mode, J.m && J.m.ot].join(' '));
  ok(label + ': Part IV - who filled it in, dated and signed', J && /Part IV: completed by Pat Sample, HR Manager, \(555\) 010-0300, dated 11\/25\/2026, signed/.test(J.notes), J && J.notes);
  const w = J ? want(J) : NaN;
  ok(label + ': the income check is the Income Calculator\'s own figure for what was read', J && chk().indexOf('Qualifying income: ' + usd(w)) >= 0 && res(0, 0).indexOf(usd(w)) >= 0, usd(w) + ' | ' + chk().slice(0, 200));
  const cmp = document.querySelector('#mtBvoeChk .vcmpw'), row = cmp && [...cmp.querySelectorAll('tr.dif')].find((tr) => tr.querySelector('th').textContent === 'Base pay a month (from the rate)');
  ok(label + ': compared with the Income Calculator - base pay $5,000.00 against $5,200.00', cmp && /Income Calculator compared with the voe: \d+ differences/i.test(text(cmp.querySelector('summary'))) && row && [...row.children].map((c) => c.textContent).join(' ') === 'Base pay a month (from the rate) $5,000.00 $5,200.00 +$200.00',
    cmp ? text(cmp.querySelector('summary')) + ' | ' + (row ? row.textContent : 'no base pay row') : 'no comparison');
  return { st, J };
};

// 1. a scan (200 dpi)
const scan = await picture(filled, { dpi: 200, name: 'voe-back-scan.png' });
let r = await read(scan, 'scan');

// 2. the mini calculator: a new figure works the income out again
const w1 = want(r.J);
fire(vj(0, 0, 'rate'), '70,000'); await sleep(900);
const J2 = D().reqs[0].chk.job, w2 = want(J2);
ok('mini calculator: typing a new rate works the income out again', J2.rate === 70000 && res(0, 0).indexOf(usd(w2)) >= 0 && chk().indexOf('Qualifying income: ' + usd(w2)) >= 0 && w2 !== w1, usd(w1) + ' -> ' + usd(w2) + ' | ' + res(0, 0).slice(0, 160));
ok('mini calculator: the check says the figures were changed here', /changed here/.test(chk()), chk().slice(0, 160));

// 3. a photo: 150 dpi, grey, turned half a degree, JPEG
const photo = await picture(filled, { dpi: 150, grey: true, skew: 0.5, jpeg: true, name: 'voe-back-photo.jpg' });
r = await read(photo, 'photo', { blurry: true });

const page = text(doc().body);
ok('nothing of the employer\'s answers or the calculator\'s figures is printed on the request', page.length > 800 && !/62,400|60,000|56,900|Teacher|HR Manager|Pat Sample/.test(page) && /Sample Academy Charter School/.test(page), page.slice(0, 120));
ok('no script errors', !errs.length, errs.join(' | '));
return { summary: out.filter((o) => o.pass).length + '/' + out.length + ' passed', fails: out.filter((o) => !o.pass), errors: errs };
