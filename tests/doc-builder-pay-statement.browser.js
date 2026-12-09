// Browser test for 57.55 and 57.56: the Pay statement's earnings statement layout and its reader (sample data only). Run as an async function
// body in full-suite.html or income-calculator.html (e.g. with a headless driver). Every document here is made by the test:
//   - the layout: the employer and the employee side by side, this period and the year to date as their own tables, the
//     withholding settings, company-paid benefits, taxes and deductions, time off and the deposit, with each figure from the
//     builder's own calculation; benefits are printed only, not taken from the pay;
//   - it is always a draft: "DRAFT EARNINGS STATEMENT", "DRAFT - NOT EMPLOYER-ISSUED" and a footer line in its text, and a DRAFT
//     watermark (a picture) across the middle of the page - in the preview and in the saved PDF; the other layouts have none,
//     and no payroll provider's name or address is printed;
//   - the saved PDF dropped back on "Drop a pay stub" (a salaried and an hourly statement): the employer, the employee and their
//     addresses, the rate (a yearly rate is a salary), the hours and overtime, the frequency, the year-to-date table, the job
//     title, and the status says the stub is marked as not the employer's own;
//   - 57.56: the DBA line, a Units column, a Plan Year column, more deposit accounts (and a warning when they exceed the net pay),
//     a typed end balance, taxes typed from a stub (starting from the worked-out ones, the net pay following) and printed totals
//     typed - on this layout only - and a statement with a DBA line read back without mixing it into the employer.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = []; const ok = (name, cond, info) => { out.push({ name, pass: !!cond, info: String(info == null ? '' : info).slice(0, 300) }); return !!cond; };
const errs = []; addEventListener('error', (e) => errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => errs.push('promise: ' + String((e.reason && (e.reason.message || e.reason)) || '')));
const until = async (fn, ms = 6000) => { const t = performance.now(); while (performance.now() - t < ms) { const v = await fn(); if (v) return v; await sleep(80); } return null; };
const form = () => document.querySelector('#mtB .mb-form');
const doc = () => { const f = document.getElementById('mtBframe'); return f && f.contentDocument; };
const text = (el) => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
const n2 = (v) => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const md = (d) => String(d.getMonth() + 1).padStart(2, '0') + '/' + String(d.getDate()).padStart(2, '0') + '/' + d.getFullYear();
const sd = (d) => (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear();
const keep = localStorage.getItem('mt.builder.v1');
const blobs = []; const oc = URL.createObjectURL; URL.createObjectURL = function (b) { blobs.push(b); return oc.apply(URL, arguments); };
const realClick = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) return; return realClick.apply(this, arguments); };   /* nothing is downloaded */

await MTBuild.open('pay'); await sleep(1500);
const P = () => MTBuild.drafts().pay;
const calc = (s) => MTBuild.builders.pay.calc(s || P());
const t0 = new Date(); t0.setHours(12, 0, 0, 0);
const pEnd = new Date(+t0 - 5 * 864e5), pStart = new Date(+pEnd - 13 * 864e5), payD = new Date(+pEnd + 3 * 864e5);
const SAMPLE = { style: 'statement', logo: '', empName: 'Sample Academy Charter School', empAddr: '100 Sample Blvd, Sampletown, NY 11000', empPhone: '(555) 010-0200', empEin: '',
  eeName: 'Mary Sample', eeAddr: '34 Sample Court, Sampletown, NY 11002', eeSsn: '', eeId: 'E-2002', dept: '1001', loc: 'Main Campus', jobTitle: 'Teacher',
  freq: 'Bi-Weekly', payType: 'salary', salary: '80000', rate: '', hours: '80', pStart: md(pStart), pEnd: md(pEnd), payDate: md(payD), periodNo: '', checkNo: '000123', deposit: '6789', acctType: 'Checking',
  otHrs: '', otMult: '1.5', dtHrs: '', ptoHrs: '', holHrs: '', earn: [], fedFiling: 'single', fedStep2: false, fedCredit: '', fedOtherInc: '', fedDed: '', fedExtra: '',
  state: 'NY', nyFiling: 'single', nyAllow: '0', nyExtra: '', locality: 'none', k401: '100', med: '50', hsa: '', fsa: '', post: [{ label: 'Union dues', amt: '25' }], ytdMode: 'auto',
  benefits: [{ label: 'Dental Plan', amt: '10', ytd: '120', tax: false }, { label: 'Group Term Life', amt: '2', ytd: '24', tax: true }], timeOff: [{ label: 'Sick', start: '40', earned: '3.08', taken: '8', adj: '0' }] };
Object.assign(P(), JSON.parse(JSON.stringify(SAMPLE))); await MTBuild.open('pay'); await sleep(1800);

// 1. the layout
const styleSel = () => form().querySelector('[data-b="pay"][data-k="style"]');
ok('the earnings statement is in the Style list', styleSel() && [...styleSel().options].some((o) => o.value === 'statement' && /DRAFT watermark/.test(o.textContent)));
ok('the form says the draft marking cannot be turned off', /always prints DRAFT across the page/.test(text(form())), text(form()).slice(0, 200));
ok('the form has the benefits, time off, location, business title and account type', ['benefits', 'timeOff'].every((k) => form().querySelector(`[data-b="pay"][data-list="${k}"][data-f="label"]`)) && ['loc', 'jobTitle', 'acctType'].every((k) => form().querySelector(`[data-b="pay"][data-k="${k}"]`)));
let pg = doc().querySelector('.pg'), body = text(pg), c = calc();
const bars = () => [...doc().querySelectorAll('.pb .bar')].map((b) => b.textContent);
ok('the statement has each section', ['Current Hours and Earnings', 'Tax Withholding', 'YTD Hours and Earnings', 'Company-Paid Benefits', 'Taxes and Deductions', 'Time Off', 'Direct Deposit'].every((h) => bars().includes(h)), bars().join('|'));
ok('its text says it is a draft the employer did not issue', /DRAFT EARNINGS STATEMENT/.test(body) && /DRAFT - NOT EMPLOYER-ISSUED/.test(body) && /Not issued by the employer or its payroll provider/.test(body), body.slice(0, 160));
const wm = pg.querySelector('img.wm'); if (wm && wm.decode) await wm.decode().catch(() => {});
const wr = wm && wm.getBoundingClientRect(), pr = pg.getBoundingClientRect();
ok('a DRAFT watermark covers the middle of the page', wm && wm.naturalWidth > 0 && decodeURIComponent(wm.src).includes('>DRAFT</text>') && Math.abs(wr.left + wr.width / 2 - (pr.left + pr.width / 2)) < 4 && Math.abs(wr.top + wr.height / 2 - (pr.top + pr.height / 2)) < pr.height * 0.12 && wr.width > pr.width * 0.6,
  wm ? [wr.left, wr.top, wr.width, pr.left, pr.top, pr.width, pr.height].map(Math.round).join(',') : 'no watermark');
ok('the watermark sits over the content and is see-through', wm && getComputedStyle(wm).position === 'absolute' && +getComputedStyle(wm).zIndex > 0 && /fill-opacity="0\.\d+"/.test(decodeURIComponent(wm.src)));
const cells = (bar, label) => { const p = [...doc().querySelectorAll('.pb')].find((x) => x.querySelector('.bar').textContent === bar); const r = p && [...p.querySelectorAll('tbody tr')].find((tr) => tr.cells[0] && tr.cells[0].textContent === label); return r ? [...r.cells].map((td) => td.textContent).join('|') : ''; };
ok('this period: the salary row with the period dates, gross and federal taxable gross', cells('Current Hours and Earnings', 'Salary') === 'Salary|' + sd(pStart) + ' - ' + sd(pEnd) + '||80.00|' + n2(c.gross) &&
  cells('Current Hours and Earnings', 'Gross Pay') === 'Gross Pay||||' + n2(c.gross) && cells('Current Hours and Earnings', 'Fed Taxable Gross') === 'Fed Taxable Gross||||' + n2(c.gross - 150), cells('Current Hours and Earnings', 'Salary') + ' / ' + cells('Current Hours and Earnings', 'Fed Taxable Gross'));
ok('the year to date: this period times the pay period number', cells('YTD Hours and Earnings', 'Gross Pay') === 'Gross Pay||' + n2(c.ytdGross) && Math.abs(c.ytdGross - c.gross * c.per) < 0.02 && cells('YTD Hours and Earnings', 'Fed Taxable Gross') === 'Fed Taxable Gross||' + n2((c.gross - 150) * c.per), cells('YTD Hours and Earnings', 'Gross Pay'));
ok('taxes and deductions: the totals and net pay, this period and the year', cells('Taxes and Deductions', 'Total Taxes') === 'Total Taxes|' + n2(c.taxTotal) + '|' + n2(c.ytdTaxTotal) && cells('Taxes and Deductions', 'Total Deductions') === 'Total Deductions|175.00|' + n2(175 * c.per) &&
  cells('Taxes and Deductions', 'Net Pay') === 'Net Pay|' + n2(c.net) + '|' + n2(c.ytdNet) && body.includes('Net Pay USD $' + n2(c.net)), cells('Taxes and Deductions', 'Net Pay'));
ok('benefits: taxable, non-taxable and the total', cells('Company-Paid Benefits', 'Total Taxable') === 'Total Taxable|2.00|24.00' && cells('Company-Paid Benefits', 'Total Non-Taxable') === 'Total Non-Taxable|10.00|120.00' && cells('Company-Paid Benefits', 'Total Benefits') === 'Total Benefits|12.00|144.00');
ok('benefits are printed only - the pay is the same without them', Math.abs(calc(Object.assign({}, P(), { benefits: [] })).net - c.net) < 0.001);
ok('time off: the end balance is worked out', cells('Time Off', 'Sick') === 'Sick|40.00|3.08|8.00|0.00|35.08', cells('Time Off', 'Sick'));
ok('direct deposit: the masked account and the net pay', cells('Direct Deposit', 'Checking') === 'Checking|XXXXXX6789|' + n2(c.net), cells('Direct Deposit', 'Checking'));
ok('the withholding settings and the pay rate', cells('Tax Withholding', 'Marital Status') === 'Marital Status|Single|Single' && /Pay Rate:\s*\$80,000\.00 Annual/.test(body) && /Business Title:\s*Teacher/.test(body) && /Location:\s*Main Campus/.test(body), cells('Tax Withholding', 'Marital Status') + ' / ' + body.slice(0, 400));
ok('the footer names only the employer, and the only picture is the watermark (no logo was added)', text(doc().querySelector('.sf div')) === 'Sample Academy Charter School · (555) 010-0200' && doc().querySelectorAll('.pg img').length === 1, text(doc().querySelector('.sf div')));
ok('the statement fits on one page', pg.offsetHeight <= 1060, pg.offsetHeight);

// 2. the other layouts have no watermark
const pick = async (v) => { const s = styleSel(); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); await sleep(1300); };
await pick('classic');
ok('the classic layout has no watermark and no draft heading', !doc().querySelector('img.wm') && !/DRAFT EARNINGS/.test(text(doc().body)) && !/always prints DRAFT/.test(text(form())));
await pick('statement');
ok('the earnings statement comes back with its watermark', !!doc().querySelector('img.wm'));

// 3. the saved PDF carries the watermark
const savePdf = async () => {
  const nb = blobs.length; document.querySelector('#mtB [data-a="pdf"]').click();
  const b = await until(() => blobs.slice(nb).find((x) => x && x.size > 3000), 90000); await sleep(300); return b;
};
const salPdf = await savePdf();
const bytes = salPdf ? new TextDecoder('latin1').decode(new Uint8Array(await salPdf.arrayBuffer())) : '';
ok('the PDF is one page with the watermark picture (see-through)', salPdf && (bytes.match(/\/Type\s*\/Page\b(?!s)/g) || []).length === 1 && /\/Subtype\s*\/Image/.test(bytes) && /\/SMask/.test(bytes), salPdf ? salPdf.size + ' bytes' : 'no PDF');

// 4. the PDF dropped back on "Drop a pay stub"
const drop = async (file) => {
  const s0 = document.getElementById('mtBpayfile'); if (s0) s0.textContent = '';
  const inp = form().querySelector('input[type=file][data-a="payfile"]'); const dt = new DataTransfer(); dt.items.add(file); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(250); const st = await until(() => { const s = document.getElementById('mtBpayfile'); return s && !/^Reading/.test(s.textContent) && s.textContent.trim() ? s.textContent : null; }, 120000);
  await sleep(500); return st || '';
};
const blank = { empName: '', empAddr: '', eeName: '', eeAddr: '', eeId: '', dept: '', loc: '', jobTitle: '', freq: 'Weekly', payType: 'hourly', rate: '', salary: '', hours: '', otHrs: '', pStart: '', pEnd: '', payDate: '', ytdMode: 'auto', ytdBase: '', ytdOt: '', earn: [], style: 'classic' };
const cS = calc(Object.assign({}, P()));
Object.assign(P(), blank); await MTBuild.open('pay'); await sleep(800);
let st = await drop(new File([salPdf], 'pay-statement-salaried.pdf', { type: 'application/pdf' })); let R = P();
ok('read back: the employer and its address', R.empName === 'Sample Academy Charter School' && R.empAddr === '100 Sample Blvd, Sampletown, NY 11000', R.empName + ' | ' + R.empAddr + ' | ' + st);
ok('read back: the employee, the address and the ID', R.eeName === 'Mary Sample' && R.eeAddr === '34 Sample Court, Sampletown, NY 11002' && R.eeId === 'E-2002', [R.eeName, R.eeAddr, R.eeId].join(' | '));
ok('read back: a yearly pay rate is a salary, paid bi-weekly', R.payType === 'salary' && N2(R.salary) === 80000 && R.freq === 'Bi-Weekly', [R.payType, R.salary, R.freq].join(' | '));
function N2(v) { return +String(v || '').replace(/[^\d.-]/g, '') || 0; }
ok('read back: the year to date from its own table', R.ytdMode === 'manual' && Math.abs(N2(R.ytdBase) - cS.ytdE.base) < 0.02, R.ytdMode + ' ' + R.ytdBase + ' vs ' + cS.ytdE.base);
ok('read back: the period end, the job title, the department and the location', R.pEnd && new Date(R.pEnd).toDateString() === pEnd.toDateString() && R.jobTitle === 'Teacher' && R.dept === '1001' && R.loc === 'Main Campus', [R.pEnd, R.jobTitle, R.dept, R.loc].join(' | '));
ok('read back: the rebuilt gross matches the stub', /gross \$3,076\.92 \(matches\)/.test(st), st);
ok('read back: the status says the stub is marked as not the employer\'s own', /marked "(?:DRAFT - )?NOT EMPLOYER-ISSUED" - the employer did not issue it, so it verifies nothing/.test(st), st);

// 5. an hourly statement with overtime, saved and read back
Object.assign(P(), JSON.parse(JSON.stringify(SAMPLE)), { payType: 'hourly', rate: '45', salary: '', hours: '80', otHrs: '5', benefits: [], timeOff: [], deposit: '' }); await MTBuild.open('pay'); await sleep(1500);
const cH = calc(Object.assign({}, P()));
body = text(doc().querySelector('.pg'));
ok('hourly: the regular and overtime rows with rate and hours', cells('Current Hours and Earnings', 'Regular') === 'Regular|' + sd(pStart) + ' - ' + sd(pEnd) + '|45.00|80.00|3,600.00' && cells('Current Hours and Earnings', 'Overtime') === 'Overtime|' + sd(pStart) + ' - ' + sd(pEnd) + '|67.50|5.00|337.50' && /Pay Rate:\s*\$45\.00 Hourly/.test(body),
  cells('Current Hours and Earnings', 'Regular') + ' / ' + cells('Current Hours and Earnings', 'Overtime'));
ok('hourly: the year-to-date hours are this period\'s times the period number', cells('YTD Hours and Earnings', 'Regular') === 'Regular|' + n2(80 * cH.per) + '|' + n2(3600 * cH.per), cells('YTD Hours and Earnings', 'Regular'));
const hrPdf = await savePdf();
Object.assign(P(), blank); await MTBuild.open('pay'); await sleep(800);
st = await drop(new File([hrPdf], 'pay-statement-hourly.pdf', { type: 'application/pdf' })); R = P();
ok('hourly read back: the rate, the hours and the overtime', R.payType === 'hourly' && N2(R.rate) === 45 && N2(R.hours) === 80 && N2(R.otHrs) === 5 && N2(R.otMult) === 1.5, [R.payType, R.rate, R.hours, R.otHrs, R.otMult].join(' | ') + ' | ' + st);
ok('hourly read back: the year to date, regular and overtime', R.ytdMode === 'manual' && Math.abs(N2(R.ytdBase) - 3600 * cH.per) < 0.02 && Math.abs(N2(R.ytdOt) - 337.5 * cH.per) < 0.02, [R.ytdBase, R.ytdOt].join(' | '));
ok('hourly read back: the rebuilt gross matches the stub', /gross \$3,937\.50 \(matches\)/.test(st), st);

// 6. 57.56: the DBA, a Units column, a Plan Year column, more deposit accounts, a typed end balance, and the taxes and totals
//    typed from a stub - on this layout only; the other three stay as worked out
Object.assign(P(), JSON.parse(JSON.stringify(SAMPLE)), { empDba: 'Sample Learning Co', earn: [{ label: 'Stipend', units: '4', amt: '200' }], k401Py: '1500', medPy: '900',
  deposits: [{ type: 'Savings', last4: '1234', amt: '500' }], timeOff: [{ label: 'Sick', start: '40', earned: '3.08', taken: '8', adj: '0', end: '36' }], taxMode: 'auto', taxLines: [], fedTaxOv: '', ytdFedTaxOv: '', ytdNetOv: '' });
await MTBuild.open('pay'); await sleep(1500);
const c6 = calc(), rg = sd(pStart) + ' - ' + sd(pEnd);
const fk = (k) => form().querySelector(`[data-b="pay"][data-k="${k}"]`);
const head = (bar) => { const p = [...doc().querySelectorAll('.pb')].find((x) => x.querySelector('.bar').textContent === bar); return p ? [...p.querySelectorAll('thead th')].map((x) => x.textContent).join('|') : ''; };
ok('57.56 form: the DBA, units, plan year, deposit accounts, end balance, tax amounts and printed totals', ['empDba', 'k401Py', 'medPy', 'hsaPy', 'fsaPy', 'taxMode', 'fedTaxOv', 'ytdFedTaxOv', 'ytdNetOv'].every((k) => fk(k)) &&
  !!form().querySelector('[data-list="earn"][data-f="units"]') && !!form().querySelector('select[data-list="deposits"][data-f="type"]') && !!form().querySelector('[data-list="timeOff"][data-f="end"]'),
  ['empDba', 'k401Py', 'taxMode', 'fedTaxOv'].map((k) => k + ':' + !!fk(k)).join(' '));
const empLines = [...doc().querySelector('.mg > div').children].slice(0, 3).map((x) => x.textContent).join(' / ');
ok('the DBA prints under the employer name', empLines === 'Sample Academy Charter School / DBA: Sample Learning Co / 100 Sample Blvd, Sampletown, NY 11000', empLines);
ok('a Units column in both earnings tables, with the units this period and for the year', head('Current Hours and Earnings') === 'Description|Earnings Range|Rate|Hours|Units|Earnings' && cells('Current Hours and Earnings', 'Stipend') === 'Stipend|' + rg + '|||4.00|200.00' &&
  cells('Current Hours and Earnings', 'Gross Pay') === 'Gross Pay|||||' + n2(c6.gross) && head('YTD Hours and Earnings') === 'Description|Hours|Units|Earnings' && cells('YTD Hours and Earnings', 'Stipend') === 'Stipend||' + n2(4 * c6.per) + '|' + n2(200 * c6.per),
  [head('Current Hours and Earnings'), cells('Current Hours and Earnings', 'Stipend'), cells('YTD Hours and Earnings', 'Stipend')].join(' / '));
const k4 = c6.preList.findIndex((x) => /401/.test(x.lbl)), taxPanel = () => [...doc().querySelectorAll('.pb')].find((x) => x.querySelector('.bar').textContent === 'Taxes and Deductions');
ok('a Plan Year column on the taxes and deductions, filled for the before-tax deductions only', head('Taxes and Deductions') === 'Description|Current|Plan Year|Year-to-Date' && cells('Taxes and Deductions', '401(k) Pre-Tax') === '401(k) Pre-Tax|100.00|1,500.00|' + n2(c6.ytdPre[k4].amt) &&
  cells('Taxes and Deductions', 'Total Before-Tax Deductions') === 'Total Before-Tax Deductions|150.00|2,400.00|' + n2(c6.ytdPre.reduce((t, x) => t + x.amt, 0)) && /^Federal Income Tax\|[\d,.]+\|\|[\d,.]+$/.test(cells('Taxes and Deductions', 'Federal Income Tax')) &&
  [...taxPanel().querySelectorAll('tr.sub td')].every((td) => td.colSpan === 4),
  [head('Taxes and Deductions'), cells('Taxes and Deductions', '401(k) Pre-Tax'), cells('Taxes and Deductions', 'Total Before-Tax Deductions'), cells('Taxes and Deductions', 'Federal Income Tax')].join(' / '));
ok('more deposit accounts: each gets its amount, the direct deposit account the rest, and the total is the net pay', cells('Direct Deposit', 'Checking') === 'Checking|XXXXXX6789|' + n2(c6.net - 500) && cells('Direct Deposit', 'Savings') === 'Savings|XXXXXX1234|500.00' && cells('Direct Deposit', 'Total') === 'Total||' + n2(c6.net),
  [cells('Direct Deposit', 'Checking'), cells('Direct Deposit', 'Savings'), cells('Direct Deposit', 'Total')].join(' / '));
ok('time off: an end balance typed is printed as typed', cells('Time Off', 'Sick') === 'Sick|40.00|3.08|8.00|0.00|36.00', cells('Time Off', 'Sick'));
const depAmt = form().querySelector('[data-list="deposits"][data-f="amt"]'); depAmt.value = String(Math.round(c6.net + 100)); depAmt.dispatchEvent(new Event('input', { bubbles: true })); await sleep(1000);
ok('deposit accounts over the net pay: a warning beside the figures, and the direct deposit account gets nothing', /The other deposit accounts add up to \$[\d,.]+ more than the net pay/.test(text(form())) && cells('Direct Deposit', 'Checking') === 'Checking|XXXXXX6789|0.00',
  cells('Direct Deposit', 'Checking') + ' / ' + ((text(form()).match(/The other deposit[^.]*/) || [''])[0]));
depAmt.value = '500'; depAmt.dispatchEvent(new Event('input', { bubbles: true })); await sleep(800);
// typed taxes, switched on in the form
const cAuto = calc(), tm = fk('taxMode'); tm.value = 'manual'; tm.dispatchEvent(new Event('change', { bubbles: true })); await sleep(1400);
ok('typed taxes start from the worked-out ones', P().taxLines.length === cAuto.taxes.length && P().taxLines.every((r, i) => r.label === cAuto.taxes[i].lbl && r.amt === cAuto.taxes[i].amt.toFixed(2) && r.ytd === '') &&
  form().querySelectorAll('[data-list="taxLines"][data-f="amt"]').length === cAuto.taxes.length, JSON.stringify(P().taxLines).slice(0, 220));
const tIn = (i, f) => form().querySelector(`[data-list="taxLines"][data-i="${i}"][data-f="${f}"]`), mi = P().taxLines.findIndex((r) => r.label === 'Medicare');
let e1 = tIn(0, 'amt'); e1.value = '400'; e1.dispatchEvent(new Event('input', { bubbles: true }));
e1 = tIn(mi, 'ytd'); e1.value = '1000'; e1.dispatchEvent(new Event('input', { bubbles: true })); await sleep(1300);
const cT = calc(), tSum = P().taxLines.reduce((t, r) => t + Number(r.amt), 0);
ok('typed taxes replace the worked-out ones and the net pay follows', cT.taxTyped && Math.abs(cT.taxTotal - tSum) < 0.001 && Math.abs(cT.net - (cT.gross - tSum - cT.preTotal - cT.postTotal)) < 0.001 &&
  cells('Taxes and Deductions', 'Federal Income Tax') === 'Federal Income Tax|400.00||' + n2(400 * cT.per) && cells('Taxes and Deductions', 'Medicare') === 'Medicare|' + n2(Number(P().taxLines[mi].amt)) + '||1,000.00' &&
  cells('Direct Deposit', 'Total') === 'Total||' + n2(cT.net) && /The taxes are as entered from a pay stub/.test(text(doc().body)),
  [cells('Taxes and Deductions', 'Federal Income Tax'), cells('Taxes and Deductions', 'Medicare'), cT.net].join(' / '));
const cC = calc(Object.assign({}, P(), { style: 'classic' }));
ok('the other layouts keep the worked-out taxes and print no units, plan year or other accounts', !cC.taxTyped && Math.abs(cC.taxTotal - cAuto.taxTotal) < 0.001 && cC.E.every((e) => e.units == null) && cC.preList.every((x) => x.py == null) && !cC.deposits.length,
  [cC.taxTyped, cC.taxTotal, cAuto.taxTotal].join(' / '));
for (const [k, v] of [['fedTaxOv', '3000'], ['ytdFedTaxOv', '70000'], ['ytdNetOv', '55555.55']]) { const el = fk(k); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }
await sleep(1300);
ok('the totals typed print as typed: federal taxable gross this period and for the year, and the year-to-date net pay', cells('Current Hours and Earnings', 'Fed Taxable Gross') === 'Fed Taxable Gross|||||3,000.00' && cells('YTD Hours and Earnings', 'Fed Taxable Gross') === 'Fed Taxable Gross|||70,000.00' &&
  cells('Taxes and Deductions', 'Net Pay') === 'Net Pay|' + n2(calc().net) + '||55,555.55', [cells('Current Hours and Earnings', 'Fed Taxable Gross'), cells('YTD Hours and Earnings', 'Fed Taxable Gross'), cells('Taxes and Deductions', 'Net Pay')].join(' / '));
ok('with all of it the statement still fits on one page', doc().querySelector('.pg').offsetHeight <= 1060, doc().querySelector('.pg').offsetHeight);
const dbaPdf = await savePdf();
Object.assign(P(), blank); await MTBuild.open('pay'); await sleep(800);
st = await drop(new File([dbaPdf], 'pay-statement-dba.pdf', { type: 'application/pdf' })); R = P();
ok('read back with a DBA line: the employer name and address are not mixed with it', R.empName === 'Sample Academy Charter School' && R.empAddr === '100 Sample Blvd, Sampletown, NY 11000', R.empName + ' | ' + R.empAddr + ' | ' + st.slice(0, 160));

// put the page back
MTBuild.close(); URL.createObjectURL = oc; HTMLAnchorElement.prototype.click = realClick;
if (keep == null) localStorage.removeItem('mt.builder.v1'); else localStorage.setItem('mt.builder.v1', keep);
ok('no page errors', !errs.length, errs.join(' | '));
const pass = out.filter((o) => o.pass).length;
return JSON.stringify({ summary: `${pass}/${out.length} passed`, fails: out.filter((o) => !o.pass), errors: errs.slice(0, 6) }, null, 1);
