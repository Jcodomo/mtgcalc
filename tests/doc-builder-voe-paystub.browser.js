// Browser test for 57.46: the Document Builder's VOE request - item 7, paystubs and Ghost Calligrapher (sample data only). Run as
// an async function body in full-suite.html or income-calculator.html (e.g. with a headless driver); on income-calculator.html it also
// checks the calculator's own Documents reader (57.51). Every document here is drawn or made by the test:
//   - a report heading read in front of the borrower's name is dropped, in the Income Calculator's reader and in a saved draft,
//     and an applicant address saved on one line is split into street and city/state/ZIP;
//   - each form has an Employer (item 1) and an Applicant (item 7) section; Clear applicant empties only the applicant, and
//     item 7 prints the name and employee number, the street and the city on their own lines;
//   - a paystub as a PDF with a text layer (hourly, no frequency label - the 14-day pay period makes it bi-weekly) and as a
//     screenshot (salaried, "Pay Frequency: Semi-Monthly") fills Part I and the income check, worked out with the Income
//     Calculator's calcW2, and nothing from it is printed on the request;
//   - Open in Ghost Calligrapher keeps the PDF in the browser's recent-files store Ghost reads and sends the tab opened by the
//     click to Ghost's sign view (#/sign/<id>); a blocked tab turns the button into a one-click open; nothing is downloaded.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = []; const ok = (name, cond, info) => { out.push({ name, pass: !!cond, info: String(info == null ? '' : info).slice(0, 260) }); return !!cond; };
const errs = []; addEventListener('error', (e) => errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => errs.push('promise: ' + String((e.reason && (e.reason.message || e.reason)) || '')));
const fire = (e, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
const until = async (fn, ms = 6000) => { const t = performance.now(); while (performance.now() - t < ms) { const v = await fn(); if (v) return v; await sleep(80); } return null; };
const form = () => document.querySelector('#mtB .mb-form');
const doc = () => { const f = document.getElementById('mtBframe'); return f && f.contentDocument; };
const text = (el) => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
const chk = () => text(document.getElementById('mtBvoeChk'));
const D = () => MTBuild.drafts().voe;
const q = (i, f) => form().querySelector(`[data-b="voe"][data-list="reqs"][data-i="${i}"][data-f="${f}"]`);
const usd = (v) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const item = (pg, no) => { const i = [...pg.querySelectorAll('table.vg i')].find((x) => x.textContent.startsWith(no + '. ')); return i && i.parentElement; };
const blobs = []; const oc = URL.createObjectURL; URL.createObjectURL = function (b) { blobs.push(b); return oc.apply(URL, arguments); };
const drop = async (file, ms = 240000) => {
  const s0 = document.getElementById('mtBvoefile'); if (s0) s0.textContent = '';
  const inp = form().querySelector('input[type=file][data-a="voefile"]'); const dt = new DataTransfer(); dt.items.add(file); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(250); const st = await until(() => { const s = document.getElementById('mtBvoefile'); return s && !/^Reading/.test(s.textContent) && s.textContent.trim() ? s.textContent : null; }, ms);
  await sleep(700); return st || '';
};
/* a paystub on a 950-unit-wide page: text items (for the PDF) and a picture (for the screenshot) */
const stub = (rows) => {
  const k = 1275 / 950, cv = document.createElement('canvas'); cv.width = 1275; cv.height = 1650; const g = cv.getContext('2d'), items = [];
  g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#111';
  rows.forEach(([s, x, y, sz = 12, b = false]) => { items.push({ s, x, y, sz }); g.font = (b ? 'bold ' : '') + Math.round(sz * k) + 'px Arial, Helvetica, sans-serif'; g.fillText(s, x * k, y * k); });
  return { cv, items };
};
const png = (cv, name) => new Promise((r) => cv.toBlob((b) => r(new File([b], name, { type: 'image/png' })), 'image/png'));
const textPdf = (items, name) => {
  const k = 612 / 950, esc = (s) => String(s).replace(/[\\()]/g, (m) => '\\' + m);
  const content = items.map((t) => 'BT /F1 ' + (t.sz * k).toFixed(1) + ' Tf ' + (t.x * k).toFixed(1) + ' ' + (792 - t.y * k).toFixed(1) + ' Td (' + esc(t.s) + ') Tj ET').join('\n');
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
  let pdf = '%PDF-1.4\n'; const offs = [];
  objs.forEach((o, i) => { offs.push(pdf.length); pdf += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const xref = pdf.length;
  pdf += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
  return new File([pdf], name, { type: 'application/pdf' });
};

// the page's own Income Calculator state, emptied for the test and put back at the end; sample lender details
const SS = (() => { try { return (0, eval)('S'); } catch (e) { return null; } })();
const keepS = SS && JSON.parse(JSON.stringify({ w2: SS.w2, b1: SS.b1, b2: SS.b2, file: SS.file }));
if (SS) { SS.w2 = []; SS.b1 = ''; SS.b2 = ''; SS.file = ''; }
localStorage.setItem('mt.build.profile.v1', JSON.stringify({ company: 'Sample Lending LLC', companyAddr1: '100 Sample Avenue', companyAddr2: 'Sampletown, NY 11000', processor: 'Jane Sample', procPhone: '(555) 010-0100' }));

// 1. a draft saved before 57.46: a report heading in the name, the applicant's address on one line
localStorage.setItem('mt.builder.v1', JSON.stringify({ voe: { style: 'form', reqs: [{ appName: 'VERIFICATION SERVICES JANE SAMPLE', appAddr: '12 Sample Lane, Sampletown, NY 11000', empName: 'Sample Rides LLC', empAddr1: '200 Sample Road', empAddr2: 'Sampletown, NY 11001' }] } }));
await MTBuild.open('voe'); await sleep(1600);
ok('a heading read in front of the name is dropped from a saved draft', q(0, 'appName') && q(0, 'appName').value === 'JANE SAMPLE', q(0, 'appName') && q(0, 'appName').value);
ok('a one-line applicant address is split into street and city', q(0, 'appAddr').value === '12 Sample Lane' && q(0, 'appAddr2').value === 'Sampletown, NY 11000', q(0, 'appAddr').value + ' | ' + q(0, 'appAddr2').value);
ok('each form has an Employer (item 1) and an Applicant (item 7) section', [...form().querySelectorAll('.vgp b')].map((b) => b.textContent).join('|') === 'Employer - item 1|Applicant - item 7|Tracking');   // 57.48: Tracking is on screen only
ok('the applicant street offers address suggestions', q(0, 'appAddr').getAttribute('data-addr-pair') === 'appAddr2');
fire(q(0, 'appId'), 'E-1001'); await sleep(1200);
let it7 = item(doc().querySelector('.pg'), 7);
ok('item 7 prints the name with the employee number, then the street and the city, each on its own line', it7 && /^JANE SAMPLE - Employee no\. E-1001\n12 Sample Lane\nSampletown, NY 11000$/.test(it7.querySelector('.vv').innerText), it7 && it7.innerText.replace(/\n/g, ' / '));
form().querySelector('[data-a="voeAppClear"]').click(); await sleep(1200);
ok('Clear applicant empties only the applicant', ['appName', 'appId', 'appAddr', 'appAddr2'].every((k) => q(0, k).value === '') && q(0, 'empName').value === 'Sample Rides LLC' && q(0, 'empAddr1').value === '200 Sample Road');
ok('the form says the applicant is still blank', /form 1 - applicant/.test(text(document.getElementById('mtBvoe'))), text(document.getElementById('mtBvoe')));
D().reqs[0].empName = ''; D().reqs[0].empAddr1 = ''; D().reqs[0].empAddr2 = '';

// 2. a paystub PDF with a text layer: hourly, a 14-day pay period and no frequency label
const A = stub([['EARNINGS STATEMENT', 640, 50, 14, true], ['Sample Rides LLC', 55, 80, 13, true], ['200 Sample Road', 55, 98], ['Sampletown, NY 11001', 55, 116],
  ['Employee Name: John Sample', 55, 170], ['Employee ID: E-1001', 560, 170], ['12 Sample Lane', 55, 188], ['Sampletown, NY 11000', 55, 206],
  ['Pay Period: 11/09/2026 - 11/22/2026', 55, 250], ['Pay Date: 11/27/2026', 560, 250], ['Hire Date: 03/15/2021', 55, 270],
  ['Earnings', 55, 320, 12, true], ['Rate', 300, 320, 12, true], ['Hours', 420, 320, 12, true], ['Current', 560, 320, 12, true], ['YTD', 760, 320, 12, true],
  ['Regular', 55, 345], ['25.0000', 300, 345], ['80.00', 420, 345], ['2,000.00', 560, 345], ['46,000.00', 760, 345],
  ['Overtime', 55, 368], ['37.5000', 300, 368], ['4.00', 420, 368], ['150.00', 560, 368], ['3,450.00', 760, 368],
  ['Gross Pay', 55, 400, 12, true], ['2,150.00', 560, 400], ['49,450.00', 760, 400], ['Net Pay', 55, 430, 12, true], ['1,640.18', 560, 430]]);
let st = await drop(textPdf(A.items, 'paystub-sample-rides.pdf'));
let R = D().reqs.find((r) => r.empName === 'Sample Rides LLC');
ok('paystub PDF: read', /paystub-sample-rides\.pdf: employer and applicant \(Part I\), the pay and year to date/.test(st), st);
ok('paystub PDF: the employer and its address (item 1)', R && R.empAddr1 === '200 Sample Road' && R.empAddr2 === 'Sampletown, NY 11001', R && JSON.stringify([R.empName, R.empAddr1, R.empAddr2]));
ok('paystub PDF: the employee, number and address (item 7)', R && R.appName === 'John Sample' && R.appId === 'E-1001' && R.appAddr === '12 Sample Lane' && R.appAddr2 === 'Sampletown, NY 11000', R && JSON.stringify([R.appName, R.appId, R.appAddr, R.appAddr2]));
const jA = R && R.chk && R.chk.job;
ok('paystub PDF: hourly at $25, 80 hours over a 14-day period is 40 hours a week', jA && R.chk.src === 'paystub' && jA.freq === 'Hourly' && jA.rate === 25 && jA.hours === 40, jA && JSON.stringify([jA.freq, jA.rate, jA.hours]));
ok('paystub PDF: the year to date, period end and hire date', jA && jA.y1.base === 46000 && jA.y1.ot === 3450 && /2026-11-22/.test(jA.ytdThru) && /2021-03-15/.test(jA.hireDate), jA && JSON.stringify([jA.y1, jA.ytdThru, jA.hireDate]));
const incA = jA && MTIncomeCalc.calcW2(Object.assign(MTIncomeCalc.newW2(), JSON.parse(JSON.stringify(jA)))).total;
ok('paystub PDF: the income check shows the Income Calculator\'s qualifying income', jA && incA > 0 && chk().indexOf('Form 1 - Sample Rides LLC (from the paystub paystub-sample-rides.pdf)Qualifying income: ' + usd(incA) + ' a month') >= 0, usd(incA || 0) + ' | ' + chk().slice(0, 240));

// 3. a paystub screenshot (read by OCR): salaried, labelled semi-monthly, a second employer
const Bp = stub([['Sample Tax & Accounting', 55, 60, 15, true], ['300 Sample Street', 55, 82, 13], ['Sampletown, NY 11003', 55, 102, 13], ['PAY STATEMENT', 660, 60, 15, true],
  ['Employee Name: Mary Sample', 55, 160, 13], ['Employee No: 2002', 600, 160, 13], ['34 Sample Court', 55, 180, 13], ['Sampletown, NY 11002', 55, 200, 13],
  ['Pay Frequency: Semi-Monthly', 55, 245, 13], ['Period Ending: 11/15/2026', 55, 266, 13], ['Hire Date: 06/01/2019', 55, 287, 13],
  ['Earnings', 55, 340, 13, true], ['Current', 520, 340, 13, true], ['YTD', 740, 340, 13, true],
  ['Salary', 55, 366, 13], ['2,500.00', 520, 366, 13], ['52,500.00', 740, 366, 13], ['Gross Pay', 55, 400, 13, true], ['2,500.00', 520, 400, 13], ['52,500.00', 740, 400, 13]]);
st = await drop(await png(Bp.cv, 'paystub-sample-tax.png'));
R = D().reqs.find((r) => /Sample Tax/.test(r.empName));
ok('paystub screenshot: a second form for the second employer, with its address', R && R.empAddr1 === '300 Sample Street' && R.empAddr2 === 'Sampletown, NY 11003' && D().reqs.length === 2, st + ' | ' + JSON.stringify(D().reqs.map((r) => [r.empName, r.empAddr1, r.empAddr2])));
ok('paystub screenshot: the employee, number and address', R && R.appName === 'Mary Sample' && R.appId === '2002' && R.appAddr === '34 Sample Court' && R.appAddr2 === 'Sampletown, NY 11002', R && JSON.stringify([R.appName, R.appId, R.appAddr, R.appAddr2]));
const jB = R && R.chk && R.chk.job;
ok('paystub screenshot: salary $2,500 semi-monthly, year to date $52,500 through 11/15/2026', jB && jB.freq === 'Semi-Monthly' && jB.rate === 2500 && jB.y1.base === 52500 && /2026-11-15/.test(jB.ytdThru) && /2019-06-01/.test(jB.hireDate), jB && JSON.stringify([jB.freq, jB.rate, jB.y1.base, jB.ytdThru, jB.hireDate]));
const incB = jB && MTIncomeCalc.calcW2(Object.assign(MTIncomeCalc.newW2(), JSON.parse(JSON.stringify(jB)))).total;
ok('paystub screenshot: the income check shows the Income Calculator\'s qualifying income', jB && incB > 0 && chk().indexOf('(from the paystub paystub-sample-tax.png)Qualifying income: ' + usd(incB) + ' a month') >= 0, usd(incB || 0) + ' | ' + chk().slice(0, 400));
ok('nothing from the paystubs is printed on the request', !/46,000|3,450|52,500|2,500\.00|25\.00/.test(text(doc().body)));

// 3b. (57.51) a projected paystub mock-up: two tables (this period, the year to date), a pay rate with its period printed beside the
//     employer's address, the name above the words printed beside it, a check date still to come and a watermark through a row
const md = (d) => String(d.getMonth() + 1).padStart(2, '0') + '/' + String(d.getDate()).padStart(2, '0') + '/' + d.getFullYear();
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const t0 = new Date(); t0.setHours(12, 0, 0, 0);
const pEnd = new Date(+t0 - 5 * 864e5), pStart = new Date(+pEnd - 13 * 864e5), pChk = new Date(+t0 + 2 * 864e5);
const row = (y, cells, sz = 10) => cells.map(([s, x]) => [s, x, y, sz]);
const C = stub([['PROJECTED', 55, 40, 14, true], ['PAYSTUB', 55, 58, 14, true], ['MOCKUP', 55, 76, 14, true], ['NOT AN ACTUAL PAYSTUB', 55, 96, 11, true],
  ['Projection based on earlier paystubs. Payroll coding, taxes and net pay may differ when payroll is processed.', 55, 112, 9],
  ['Sample Academy Charter School', 55, 140, 13, true], ['Projected Check Date: ' + md(pChk), 560, 146, 11], ['DBA: Sample Academy', 55, 158, 11],
  ['Pay Period: ' + md(pStart) + ' - ' + md(pEnd), 560, 164, 11], ['100 Sample Blvd, Sampletown, NY 11000', 55, 182, 11], ['Pay Rate: $80,000.00 Annual', 560, 182, 11],
  ['Mary Sample', 55, 214, 12, true], ['Employee ID: E-2002', 380, 220, 11], ['Estimated Net Pay', 720, 226, 11], ['34 Sample Court, Sampletown, NY 11002', 55, 240, 11],
  ['Department: 1001', 380, 246, 11], ['USD $2,400.00', 720, 252, 12, true], ['Business Title: Teacher', 380, 270, 11],
  ['Current Hours and Earnings - Projected', 55, 310, 11, true], ['Tax Withholding / Status', 520, 310, 11, true],
  ...row(330, [['Description', 55], ['Hours', 230], ['Earnings', 330], ['Description', 520], ['Federal', 700], ['NY State', 820]]),
  ...row(348, [['Regular', 55], ['72.00', 230], ['2,769.23', 330], ['Marital Status', 520], ['Single', 700], ['Single', 820]]),
  ...row(366, [['Holiday Pay', 55], ['8.00', 230], ['307.69', 330], ['Allowance/Credit', 520], ['0.00', 700], ['0.00', 820]]),
  ...row(384, [['Gross Pay', 55], ['3,076.92', 330]]), ...row(402, [['Deductions', 55], ['0.00', 330]]),
  ['YTD Hours and Earnings - Projected', 55, 440, 11, true], ['Company-Paid Benefits - Projected', 520, 440, 11, true],
  ...row(460, [['Description', 55], ['Hours', 230], ['Earnings', 330], ['Description', 520], ['Current', 700], ['YTD', 820]]),
  ...row(478, [['Regular', 55], ['600.00', 230], ['21,000.00', 330], ['Dental Plan', 520], ['10.00', 700], ['120.00', 820]]),
  ...row(496, [['Holiday Pay', 55], ['40.00', 230], ['1,400.00', 330], ['Vision Plan', 520], ['5.00', 700], ['60.00', 820]]),
  ...row(514, [['Personal Time', 55], ['8.00', 230], ['300.00', 330]]),
  ...row(532, [['Sick', 55], ['16.00', 230], ['600.00', 330], ['Life Insurance', 520], ['2.00', 700], ['24.00', 820]]),
  ...row(550, [['Gross Pay', 55], ['23,300.00', 330]]), ['SAMPLE - NOT', 170, 550, 16], ['EMPLOYER', 420, 550, 16], ['ISSUED', 760, 550, 16],
  ...row(568, [['Fed Taxable Gross', 55], ['23,100.00', 330]]),
  ['Taxes and Deductions - Estimated', 55, 610, 11, true], ['Direct Deposit / Net Pay - Estimated', 520, 610, 11, true],
  ...row(630, [['Taxes', 55], ['Current', 230], ['YTD', 330], ['Projected Net Pay', 520], ['2,400.00', 820]]),
  ...row(648, [['Fed Withholding', 55], ['300.00', 230], ['2,100.00', 330]]), ...row(666, [['Total Taxes', 55], ['520.00', 230], ['3,600.00', 330]])]);
st = await drop(textPdf(C.items, 'paystub-projected.pdf'));
R = D().reqs.find((r) => r.empName === 'Sample Academy Charter School');
const jC = R && R.chk && R.chk.job;
ok('projected paystub: a third form, the employer and its address without the pay rate printed beside it', R && R.empAddr1 === '100 Sample Blvd' && R.empAddr2 === 'Sampletown, NY 11000' && D().reqs.length === 3, st + ' | ' + JSON.stringify(D().reqs.map((r) => [r.empName, r.empAddr1, r.empAddr2])));
ok('projected paystub: the employee is the name above the address, not the words beside it', R && R.appName === 'Mary Sample' && R.appId === 'E-2002' && R.appAddr === '34 Sample Court' && R.appAddr2 === 'Sampletown, NY 11002', R && JSON.stringify([R.appName, R.appId, R.appAddr, R.appAddr2]));
ok('projected paystub: the yearly pay rate, the year-to-date table (not this period) and the period end', jC && jC.freq === 'Annually' && jC.rate === 80000 && jC.y1.base === 23300 && jC.ytdThru === iso(pEnd) && jC.jobTitle === 'Teacher', jC && JSON.stringify([jC.freq, jC.rate, jC.y1, jC.ytdThru, jC.jobTitle]));
ok('projected paystub: marked as not issued by the employer, in the status, on the check and in the notes', /paystub-projected\.pdf is marked "PROJECTED PAYSTUB MOCKUP" - the employer did not issue it, so it verifies nothing/.test(st) && R.chk.mark === 'PROJECTED PAYSTUB MOCKUP' &&
  chk().indexOf('Marked "PROJECTED PAYSTUB MOCKUP" - not issued by the employer: this is what it says, not a verification') >= 0 && /^Marked "PROJECTED PAYSTUB MOCKUP" - not issued by the employer/.test(jC.notes || ''), st);
ok('projected paystub: a check date still to come is flagged', st.indexOf('the check date on the paystub (' + md(pChk) + ') is after today - it has not been paid yet') >= 0, st);
ok('projected paystub: nothing of it is printed on the request', !/80,000|23,300|21,000/.test(text(doc().body)));

// 3c. (57.51) the Income Calculator's own Documents reader: the same paystub is read the same way, and a marked document is never applied
//     (on income-calculator.html only - full-suite.html has no Documents reader)
if ((() => { try { return typeof (0, eval)('handleFiles') === 'function'; } catch (e) { return false; } })()) { const G = (n) => (0, eval)(n), IDOCS = G('DOCS'), keepAuto = G('AUTO_APPLY'), n0 = IDOCS.length, w0 = JSON.stringify(SS ? SS.w2 : []);
  G('AUTO_APPLY = true'); await G('handleFiles')([textPdf(C.items, 'paystub-projected.pdf')]); await sleep(600);
  const dC = IDOCS[IDOCS.length - 1], fv = (slot) => { const x = dC && dC.fields.find((f) => f.slot === slot); return x ? x.value : undefined; };
  const card = [...document.querySelectorAll('.doc-card')].map((c) => c.innerText.replace(/\s+/g, ' ')).find((t) => /paystub-projected\.pdf/.test(t)) || '';
  ok('Income Calculator reader: the year-to-date table (its gross pay for reference), the yearly rate and the period end', dC && dC.type === 'paystub' && fv('base') === 23300 && fv('_grossYTD') === 23300 && fv('rate') === 80000 && fv('freq') === 'Annually' && fv('ytdThru') === iso(pEnd), dC && dC.fields.map((f) => f.slot + '=' + f.value).join(' '));
  ok('Income Calculator reader: marked, and not applied even with auto-apply on', dC && dC.mark === 'PROJECTED PAYSTUB MOCKUP' && JSON.stringify(SS ? SS.w2 : []) === w0, dC && dC.mark);
  ok('Income Calculator reader: the card says it verifies nothing and was not applied', /Marked .PROJECTED PAYSTUB MOCKUP.\. The document says the employer did not issue it, so it verifies nothing and was not applied/.test(card), card.slice(0, 300));
  G('AUTO_APPLY = ' + keepAuto); IDOCS.length = n0; G('renderDocs')(); }

// 4. the Income Calculator's reader: a report heading on the borrower's line is not part of the name
const name = (s) => (MTIncomeReader.extractFields('wvoe', s).find((f) => f.slot === '_borrower') || {}).value;
ok('the reader drops a report heading in front of the name', name('VERIFICATION SERVICES JANE SAMPLE xxx-xx-1234\nEmployer: Sample Rides LLC') === 'JANE SAMPLE' && name('The Work Number Equifax Pat Sample xxx-xx-2222') === 'Pat Sample', [name('VERIFICATION SERVICES JANE SAMPLE xxx-xx-1234'), name('The Work Number Equifax Pat Sample xxx-xx-2222')].join(' | '));
ok('the reader keeps a middle initial', name('JOHN Q SAMPLE xxx-xx-9876') === 'JOHN Q SAMPLE', name('JOHN Q SAMPLE xxx-xx-9876'));

// 5. Open in Ghost Calligrapher
const calls = []; const fake = { opener: 1, closed: false, document: { title: '', body: { innerHTML: '' } }, location: { href: '' } };
const realOpen = window.open; window.open = function (u, n, f) { calls.push([u, n, f]); return fake; };
const gb = () => document.querySelector('#mtB [data-a="ghost"]');
ok('Open in Ghost Calligrapher is in the toolbar', gb() && gb().textContent === 'Open in Ghost Calligrapher');
gb().click();
ok('the tab opens inside the click (so it is not blocked)', calls.length === 1 && calls[0][0] === '' && fake.opener === null, JSON.stringify(calls));
await until(() => fake.location.href, 60000);
const href = fake.location.href, id = decodeURIComponent((href.match(/#\/sign\/(.+)$/) || [])[1] || '');
ok('the tab goes to Ghost Calligrapher\'s sign view', href.indexOf('https://jcodomo.github.io/calligrapher2/#/sign/') === 0 && id, href);
const rec = await new Promise((res) => { const r = indexedDB.open('cal2recents', 1); r.onsuccess = () => { const g = r.result.transaction('docs').objectStore('docs').get(id); g.onsuccess = () => { res(g.result); r.result.close(); }; g.onerror = () => res(null); }; r.onerror = () => res(null); });
ok('the PDF is in the recent files Ghost Calligrapher reads', rec && String.fromCharCode.apply(null, new Uint8Array(rec.bytes, 0, 5)) === '%PDF-' && rec.type === 'pdf' && rec.from === 'mtgcalc' && /^VOE request /.test(rec.name), rec && rec.name + ' ' + rec.size);
ok('nothing was downloaded', !blobs.some((b) => b.type === 'application/pdf'));
calls.length = 0; window.open = function (u, n, f) { calls.push([u, n, f]); return calls.length === 1 ? null : {}; };
gb().click(); await until(() => /Ready - open in Ghost/.test(gb().textContent), 60000);
ok('a blocked tab turns the button into a one-click open', /Ready - open in Ghost/.test(gb().textContent), gb().textContent);
gb().click();
ok('that click opens Ghost Calligrapher and the button goes back', calls.length === 2 && /#\/sign\//.test(calls[1][0]) && calls[1][2] === 'noopener' && gb().textContent === 'Open in Ghost Calligrapher', JSON.stringify(calls).slice(0, 200));
window.open = realOpen;

if (SS) Object.assign(SS, keepS);
const pass = out.filter((o) => o.pass).length;
return JSON.stringify({ summary: `${pass}/${out.length} passed`, fails: out.filter((o) => !o.pass), errors: errs.slice(0, 6) }, null, 1);
