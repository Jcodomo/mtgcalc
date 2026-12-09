// Browser test for 57.49: the VOE request's PDF has fields the employer types into (sample data only). Run as an async function
// body in income-calculator.html (e.g. with a headless driver).
//   - Download PDF puts an empty field over every box of Parts II to IV - items 9 to 25, 27 to 30, check boxes for 12A and 14 -
//     and none on item 26, which is for the employer's own signature; nothing is typed into them, and the page prints as before;
//   - each form's fields are named for it (voe1.i10, voe2.i10, ...); the Form option turns them off;
//   - the cover letter says the PDF can be typed into;
//   - the employer's answers come back: a VOE filled in with a PDF program (pdf-lib here, as Acrobat or an e-signature service
//     would) is read from its fields - and from the page, once flattened - into the income check, its notes and its warnings.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = []; const ok = (name, cond, info) => { out.push({ name, pass: !!cond, info: String(info == null ? '' : info).slice(0, 300) }); return !!cond; };
const errs = []; addEventListener('error', (e) => errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => errs.push('promise: ' + String((e.reason && (e.reason.message || e.reason)) || '')));
const fire = (e, v) => { const P = e.tagName === 'SELECT' ? HTMLSelectElement.prototype : e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(P, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
const until = async (fn, ms = 6000) => { const t = performance.now(); while (performance.now() - t < ms) { const v = fn(); if (v) return v; await sleep(80); } return null; };
const load = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('could not load ' + src)); document.head.appendChild(s); });
const form = () => document.querySelector('#mtB .mb-form');
const doc = () => { const f = document.getElementById('mtBframe'); return f && f.contentDocument; };
const text = (el) => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
const D = () => MTBuild.drafts().voe;
const q = (i, f) => form().querySelector('[data-b="voe"][data-list="reqs"][data-i="' + i + '"][data-f="' + f + '"]');
const opt = (k) => form().querySelector('[data-b="voe"][data-k="' + k + '"]');
const status = () => text(document.getElementById('mtBvoefile'));
const drop = async (file, ms = 120000) => {
  const s0 = document.getElementById('mtBvoefile'); if (s0) s0.textContent = '';
  const inp = form().querySelector('input[type=file][data-a="voefile"]'); const dt = new DataTransfer(); dt.items.add(file); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(250); const st = await until(() => { const s = document.getElementById('mtBvoefile'); return s && !/^Reading/.test(s.textContent) && s.textContent.trim() ? s.textContent : null; }, ms);
  await sleep(700); return st || '';
};
/* Download PDF, caught on its way to the browser's download */
let blob = null; const oc = URL.createObjectURL; URL.createObjectURL = function (b) { if (b && /pdf/.test(b.type || '')) blob = b; return oc.call(URL, b); };
const download = async () => { blob = null; form().closest('#mtB').querySelector('[data-a="pdf"]').click(); await until(() => blob, 40000); return blob ? new Uint8Array(await blob.arrayBuffer()) : null; };
const annots = async (bytes) => {
  if (!window.pdfjsLib) await MTDocs.readWords(new File([bytes.slice(0)], 'x.pdf', { type: 'application/pdf' }));
  const pdf = await pdfjsLib.getDocument({ data: bytes.slice(0), disableWorker: true }).promise, all = [], txt = [];
  for (let p = 1; p <= pdf.numPages; p++) { const pg = await pdf.getPage(p); (await pg.getAnnotations()).forEach((a) => all.push(Object.assign(a, { page: p }))); txt.push((await pg.getTextContent()).items.map((i) => i.str).join(' ')); }
  return { all, text: txt.join(' '), pages: pdf.numPages };
};

localStorage.removeItem('mt.builder.v1');
localStorage.setItem('mt.build.profile.v1', JSON.stringify({ company: 'Sample Lending LLC', companyAddr1: '100 Sample Avenue', companyAddr2: 'Sampletown, NY 11000', processor: 'Jane Sample', procPhone: '(555) 010-0100', procEmail: 'jane@sample-lending.test' }));
await MTBuild.open('voe'); await until(() => form() && q(0, 'empName'), 10000); await sleep(800);
fire(q(0, 'empName'), 'Sample Academy Charter School'); fire(q(0, 'empAddr1'), '100 Sample Blvd'); fire(q(0, 'empAddr2'), 'Sampletown, NY 11000');
fire(q(0, 'appName'), 'Mary Sample'); fire(q(0, 'appAddr'), '12 Sample Lane'); fire(q(0, 'appAddr2'), 'Sampletown, NY 11000'); await sleep(900);
if (!(window.jspdf && window.jspdf.jsPDF)) await load('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');

// 1. the option, and the letter
ok('the Form section has the fillable-PDF option, on', opt('oFill') && opt('oFill').checked && /^Fillable PDF - the employer types Parts II to IV into Download PDF and signs item 26 themselves$/.test(text(opt('oFill').closest('label'))), opt('oFill') && text(opt('oFill').closest('label')));
fire(opt('style'), 'cover'); await sleep(700);
ok('the cover letter says the PDF can be typed into', /You can type your answers into the PDF before you sign it\. Please do not send it through the applicant/.test(text(doc().querySelector('.pg'))), text(doc().querySelector('.pg')).slice(300, 700));
fire(opt('style'), 'form'); await sleep(700);

// 2. the PDF's fields
let bytes = await download(), A = bytes && await annots(bytes);
const names = A ? A.all.map((a) => a.fieldName) : [], F = (n) => A.all.find((a) => a.fieldName === 'voe1.' + n);
const ITEMS = ['i9', 'i10', 'i11', 'i12a', 'i12a_annual', 'i12a_hourly', 'i12a_monthly', 'i12a_weekly', 'i12a_other', 'i13_grade', 'i13_base', 'i13_rations', 'i13_flight', 'i13_clothing', 'i13_quarters', 'i13_pro', 'i13_overseas', 'i13_vha',
  'i14_ot_yes', 'i14_ot_no', 'i14_bonus_yes', 'i14_bonus_no', 'i15', 'i12b_thru', 'i12b_py1_year', 'i12b_py2_year', 'i16', 'i17', 'i18', 'i19', 'i20', 'i21', 'i22', 'i23_base', 'i23_ot', 'i23_comm', 'i23_bonus', 'i24', 'i25', 'i27', 'i28', 'i29', 'i30']
  .concat(['base', 'ot', 'comm', 'bonus', 'total'].flatMap((k) => ['ytd', 'py1', 'py2'].map((c) => 'i12b_' + k + '_' + c)));
ok('Download PDF has a field for every box of Parts II to IV', bytes && ITEMS.every((n) => names.includes('voe1.' + n)) && names.length === ITEMS.length, ITEMS.filter((n) => !names.includes('voe1.' + n)).join(',') + ' | ' + names.length);
ok('no field on item 26 - the employer signs there', !names.some((n) => /i26/.test(n)), '');
ok('the check boxes are check boxes (12A periods, 14 Yes / No), the rest text', A.all.filter((a) => a.checkBox).map((a) => a.fieldName.slice(5)).sort().join(',') === 'i12a_annual,i12a_hourly,i12a_monthly,i12a_other,i12a_weekly,i14_bonus_no,i14_bonus_yes,i14_ot_no,i14_ot_yes' && A.all.filter((a) => !a.checkBox).every((a) => a.fieldType === 'Tx'), '');
ok('every field is empty - nothing is filled in for the employer', A.all.every((a) => a.checkBox ? a.fieldValue === 'Off' : !a.fieldValue), A.all.filter((a) => a.checkBox ? a.fieldValue !== 'Off' : a.fieldValue).map((a) => a.fieldName).join(','));
ok('remarks (item 20) is several lines; the fields have no border', F('i20').multiLine && !F('i10').multiLine && A.all.every((a) => !a.borderStyle || !a.borderStyle.width), '');
/* each field sits in its box: under its label, left to right as on the form */
ok('the fields sit in their boxes - item 9, 10 and 11 side by side under their labels, 27 and 28 beside each other, 29 under 27', F('i9').rect[2] <= F('i10').rect[0] && F('i10').rect[2] <= F('i11').rect[0] && Math.abs(F('i9').rect[1] - F('i10').rect[1]) < 1 &&
  F('i27').rect[2] <= F('i28').rect[0] && F('i29').rect[3] < F('i27').rect[1] && F('i20').rect[3] < F('i19').rect[1] && F('i21').rect[3] < F('i20').rect[1], ['i9', 'i10', 'i11', 'i27', 'i28', 'i29'].map((n) => n + ':' + F(n).rect.map(Math.round)).join(' '));
ok('the page prints as before: Part I only', /Sample Academy Charter School/.test(A.text) && /Mary Sample/.test(A.text) && !/Teacher|62,400/.test(A.text), '');

// 3. off, and a second form
opt('oFill').click(); await sleep(700);
let off = await download(), A0 = off && await annots(off);
ok('with the option off the PDF has no fields and the letter does not mention typing', A0 && A0.all.length === 0 && D().oFill === false, A0 && A0.all.length);
opt('oFill').click(); await sleep(700);
form().querySelector('[data-a="add"][data-b="voe"][data-list="reqs"]').click(); await sleep(700); fire(q(1, 'empName'), 'Sample Rides LLC'); fire(q(1, 'appName'), 'John Sample'); await sleep(700);
let two = await download(), A2 = two && await annots(two);
ok('two forms: each has its own fields (voe1, voe2) on its own page', A2 && A2.pages === 2 && A2.all.filter((a) => /^voe1\./.test(a.fieldName)).every((a) => a.page === 1) && A2.all.filter((a) => /^voe2\./.test(a.fieldName)).every((a) => a.page === 2) && A2.all.length === ITEMS.length * 2, A2 && A2.all.length);
form().querySelector('[data-a="rm"][data-b="voe"][data-list="reqs"][data-i="1"]').click(); await sleep(700);

// 4. the employer fills it in, with a PDF program, and sends it back
await load('https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js');
const answers = { i9: '06/01/2019', i10: 'Teacher', i11: 'Good', i12a: '62,400.00', i15: '40', i12b_thru: '11/20/2026', i12b_py1_year: '2025', i12b_py2_year: '2024',
  i12b_base_ytd: '56,900.00', i12b_base_py1: '61,200.00', i12b_base_py2: '59,800.00', i12b_ot_ytd: '1,250.00', i12b_ot_py1: '1,400.00', i12b_ot_py2: '1,300.00', i12b_total_ytd: '58,150.00', i12b_total_py1: '62,600.00', i12b_total_py2: '61,100.00',
  i18: '07/01/2026', i19: '+$2,400 / Annual', i20: 'Paid biweekly over 26 pay periods.', i27: 'HR Manager', i29: 'Pat Sample', i30: '555-010-0300' };
const fillIn = async (src, o) => {
  const P = await PDFLib.PDFDocument.load(src), fm = P.getForm();
  Object.entries(answers).forEach(([k, v]) => fm.getTextField('voe1.' + k).setText(v));
  ['i12a_annual', 'i14_ot_no', 'i14_bonus_yes'].forEach((k) => fm.getCheckBox('voe1.' + k).check());
  if (o.date) fm.getTextField('voe1.i28').setText(o.date);
  if (o.sign) { const pg = P.getPages()[0], f = A.all.find((a) => a.fieldName === 'voe1.i29'), y = f.rect[3] + 14; pg.drawSvgPath('M 0 0 C 12 -12, 22 10, 34 -2 S 58 -10, 70 2 S 96 8, 120 -4', { x: f.rect[0] + 20, y: y + 6, borderWidth: 1.2, borderColor: PDFLib.rgb(0.05, 0.1, 0.4) }); }
  if (o.flat) fm.flatten();
  return new File([await P.save()], o.name, { type: 'application/pdf' });
};
const back = await fillIn(bytes, { name: 'voe-back-typed.pdf' });
let st = await drop(back), R = D().reqs[0], J = R.chk && R.chk.job;
ok('the returned VOE goes to its form, read from what the employer typed into the fields', D().reqs.length === 1 && R.chk && R.chk.src === 'voe' && J.rate === 62400 && J.freq === 'Annually' && J.hireDate === '2019-06-01', JSON.stringify(J && [J.rate, J.freq, J.hireDate]) + ' | ' + st.slice(0, 200));
ok('the earnings (12B) and the year-to-date date from the fields', J && J.ytdThru === '2026-11-20' && J.y1.base === 56900 && J.y2.base === 61200 && J.y3.base === 59800 && J.y1.ot === 1250 && J.y3.ot === 1300, JSON.stringify(J && [J.ytdThru, J.y1, J.y2, J.y3]));
ok('item 10 (title), the ticked "No" for overtime in item 14, the raise and the remarks', J && J.jobTitle === 'Teacher' && J.mode === 'manual' && J.m.ot === 'none' && /Likely to continue \(item 14\): overtime No, bonus Yes/.test(J.notes) && /Last pay increase \(items 18 and 19\): 7\/1\/2026, \+\$2,400 \/ Annual/.test(J.notes) && /Remarks \(item 20\): Paid biweekly over 26 pay periods\./.test(J.notes), J && J.notes);
ok('Part IV: who filled it in; no date and no signature yet are flagged', J && /Part IV: completed by Pat Sample, HR Manager, \(555\) 010-0300, not dated, signature box blank/.test(J.notes) && /signature box \(item 26\) looks blank/.test(st) && /did not date the VOE \(item 28\)/.test(st), (J && J.notes.split('\n').pop()) + ' | ' + st.slice(-200));
ok('a 12B total that adds up is not flagged', !/12B total/.test(st), '');
const signed = await fillIn(bytes, { name: 'voe-back-signed.pdf', date: '11/25/2026', sign: true, flat: true });
st = await drop(signed); R = D().reqs[0]; J = R.chk && R.chk.job;
ok('signed, dated and flattened by an e-signature service: still read, and the signature and date are seen', J && J.rate === 62400 && J.y1.base === 56900 && J.jobTitle === 'Teacher' && /dated 11\/25\/2026, signed/.test(J.notes) && !/signature box/.test(st) && !/did not date/.test(st), (J && J.notes.split('\n').pop()) + ' | ' + st.slice(-200));

// 5. (57.51) the Income Calculator's own Documents reader reads a returned Form 1005 by its boxes, as the VOE request does
{ const G = (n) => (0, eval)(n), IDOCS = G('DOCS'), keepAuto = G('AUTO_APPLY'), n0 = IDOCS.length;
  G('AUTO_APPLY = false'); for (const f of [back, signed]) await G('handleFiles')([f]); await sleep(500);
  const [dT, dS] = IDOCS.slice(-2), fv = (d, slot, col) => { const x = d && d.fields.find((f) => f.slot === slot && (!col || f.col === col)); return x ? x.value : undefined; };
  ok('Income Calculator reader: a returned Form 1005 is read by its boxes', dT && dT.type === 'wvoe' && /^Form 1005 read by its boxes/.test(dT.note) && !dT.mark, dT && dT.type + ' | ' + dT.note);
  ok('Income Calculator reader: the employer, pay, period, hours, dates and each year\'s earnings from the boxes', fv(dT, 'employer') === 'Sample Academy Charter School' && fv(dT, 'rate') === 62400 && fv(dT, 'freq') === 'Annually' && fv(dT, 'hours') === 40 &&
    /2019-06-01/.test(fv(dT, 'hireDate')) && /2026-11-20/.test(fv(dT, 'ytdThru')) && fv(dT, 'base', 'y1') === 56900 && fv(dT, 'base', 'y2') === 61200 && fv(dT, 'base', 'y3') === 59800 && fv(dT, 'ot', 'y1') === 1250 && fv(dT, 'ot', 'y3') === 1300,
    dT && dT.fields.map((f) => f.slot + (f.col ? '[' + f.col + ']' : '') + '=' + f.value).join(' '));
  ok('Income Calculator reader: an unsigned, undated VOE is said on its card', dT && /signature box \(item 26\) looks blank/.test(dT.note) && /did not date/.test(dT.note), dT && dT.note);
  ok('Income Calculator reader: the signed, flattened copy reads the same', fv(dS, 'rate') === 62400 && fv(dS, 'base', 'y1') === 56900 && fv(dS, 'hours') === 40 && !/looks blank/.test(dS.note), dS && dS.note);
  G('AUTO_APPLY = ' + keepAuto); IDOCS.length = n0; G('renderDocs')(); }
const page = text(doc().body);
ok('still nothing of the employer\'s answers on the printed request', !/Teacher|62,400|HR Manager/.test(page), '');

ok('no script errors', !errs.length, errs.join(' | '));
URL.createObjectURL = oc;
return { summary: out.filter((x) => x.pass).length + '/' + out.length + ' passed', fails: out.filter((x) => !x.pass), errors: errs };
