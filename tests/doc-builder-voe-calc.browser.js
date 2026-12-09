// Browser test for 57.47: the VOE request's reader on more kinds of employer documents, and the mini Income Calculator
// beside the forms (sample data only). Run as an async function body in full-suite.html (e.g. with a headless driver).
// Every document is made by the test as a PDF with a text layer:
//   - a Form 1005 filled in by the employer, its 12A box ticked with an X drawn on the page (not typed), the date of employment
//     typed close under its label, the 12B table (year to date, past years, Thru date), and remarks that say "biweekly":
//     the period comes from the ticked box, the hire date, 12B and the Thru date by where they sit;
//   - a payroll system's earnings verification, a table of years, one job a page (a second, per-day job on page 2):
//     the employee (LAST, FIRST), start date, rate and period, each year's earnings by type, negative "other" flagged;
//   - an employer's letter: the employer, its street, city and phone from the letterhead, the employee, salary and hire date;
//   - the mini calculator: what was read is in its boxes, typing a figure works the income out again with the Income
//     Calculator's own calcW2, another job at the same employer adds up, a blank form can be worked out by hand,
//     and nothing typed there reaches the printed request.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = []; const ok = (name, cond, info) => { out.push({ name, pass: !!cond, info: String(info == null ? '' : info).slice(0, 260) }); return !!cond; };
const errs = []; addEventListener('error', (e) => errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => errs.push('promise: ' + String((e.reason && (e.reason.message || e.reason)) || '')));
const fire = (e, v) => { const P = e.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(P, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
const until = async (fn, ms = 6000) => { const t = performance.now(); while (performance.now() - t < ms) { const v = fn(); if (v) return v; await sleep(80); } return null; };
const form = () => document.querySelector('#mtB .mb-form');
const doc = () => { const f = document.getElementById('mtBframe'); return f && f.contentDocument; };
const text = (el) => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
const chk = () => text(document.getElementById('mtBvoeChk'));
const D = () => MTBuild.drafts().voe;
const usd = (v) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const status = () => text(document.getElementById('mtBvoefile'));
const drop = async (file, ms = 120000) => {
  const s0 = document.getElementById('mtBvoefile'); if (s0) s0.textContent = '';
  const inp = form().querySelector('input[type=file][data-a="voefile"]'); const dt = new DataTransfer(); dt.items.add(file); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(250); const st = await until(() => { const s = document.getElementById('mtBvoefile'); return s && !/^Reading/.test(s.textContent) && s.textContent.trim() ? s.textContent : null; }, ms);
  await sleep(700); return st || '';
};
const vj = (i, k, f) => form().querySelector('[data-vj="' + i + ':' + k + '"][data-jf="' + f + '"]');
const res = (i, k) => text(document.getElementById('mtBvoeR' + i + '_' + k));
/* one blank form again (the builder keeps its drafts in memory) */
const fresh = async () => { const s = D(); s.reqs = [s.reqs[0]]; const r = s.reqs[0]; Object.keys(r).forEach((k) => { if (k === 'chk') delete r.chk; else if (typeof r[k] === 'string') r[k] = ''; }); s.loanNumber = ''; await MTBuild.open('voe'); await sleep(900); };

/* a PDF with a text layer, in points with y from the top (the baseline is y + 0.8 x size); draw = lines in the same units */
const pdf = (pages, name) => {
  const q = (s) => String(s).replace(/[\\()]/g, (m) => '\\' + m), objs = ['<< /Type /Catalog /Pages 2 0 R >>', null], kids = [];
  pages.forEach((pg) => {
    const c = pg.items.map((t) => 'BT /F1 ' + (t.sz || 7.5).toFixed(1) + ' Tf ' + t.x.toFixed(1) + ' ' + (792 - t.y - (t.sz || 7.5) * 0.8).toFixed(1) + ' Td (' + q(t.s) + ') Tj ET')
      .concat((pg.draw || []).map((l) => '0.8 w ' + l[0].toFixed(1) + ' ' + (792 - l[1]).toFixed(1) + ' m ' + l[2].toFixed(1) + ' ' + (792 - l[3]).toFixed(1) + ' l S')).join('\n');
    kids.push(objs.length + 1); objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ' + (objs.length + 2) + ' 0 R /Resources << /Font << /F1 ' + (3 + pages.length * 2) + ' 0 R >> >> >>');
    objs.push('<< /Length ' + c.length + ' >>\nstream\n' + c + '\nendstream');
  });
  objs[1] = '<< /Type /Pages /Kids [' + kids.map((k) => k + ' 0 R').join(' ') + '] /Count ' + kids.length + ' >>';
  objs.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  let s = '%PDF-1.4\n'; const offs = [];
  objs.forEach((o, i) => { offs.push(s.length); s += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const xref = s.length;
  s += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
  return new File([s], name, { type: 'application/pdf' });
};

/* a Form 1005 as a loan system prints it, with the employer's answers typed in and 12A's X drawn in the box */
const completed1005 = (o) => {
  const I = (s, x, y, sz) => ({ s, x, y, sz }), items = [], draw = [];
  const L = (s, x, y) => items.push(I(s, x, y, 7.5)), V = (s, x, y, sz = 10) => items.push(I(s, x, y, sz));
  const box = (x, y, on) => { const bx = x - 13.5, by = y - 0.5; draw.push([bx, by, bx + 8, by], [bx + 8, by, bx + 8, by + 8], [bx + 8, by + 8, bx, by + 8], [bx, by + 8, bx, by]); if (on) draw.push([bx + 1, by + 1, bx + 7, by + 7], [bx + 7, by + 1, bx + 1, by + 7]); };
  items.push(I('Request for Verification of Employment', 36, 35, 14)); V('SAMPLE-0042', 520, 39);
  L('Part I - Request', 36, 118); L('1.', 36, 132); L('To (Name and address of employer)', 47, 132); L('2.', 301, 132); L('From (Name and address of lender)', 311, 132);
  ['Sample Academy Charter School', '100 Sample Blvd', 'Sampletown, NY 11000', 'Phone 555-010-0300'].forEach((s, i) => V(s, 47, 143 + i * 11));
  ['Pat Sample', 'Sample Mortgage Co', '300 Sample Blvd. Ste. 4', 'Sampleville, NY 11002', 'Phone 555-030-0300'].forEach((s, i) => V(s, 311, 143 + i * 11));
  L('I certify that this verification has been sent directly to the employer and has not passed through the hands of the applicant or any other interested party.', 36, 199);
  L('3.', 36, 211); L('Signature of Lender', 47, 211); L('4.', 170, 211); L('Title', 181, 211); L('5.', 333, 211); L('Date', 344, 211); L('6.', 447, 211); L("Lender's Number (Optional)", 458, 211);
  V('Loan Officer Assistant', 182, 224); V('SAMPLE-0042', 459, 224);
  L('I have applied for a mortgage loan and stated that I am now or was formerly employed by you. My signature below authorizes verification of this information.', 36, 239);
  L('7.', 36, 252); L('Name and Address of Applicant (include employee or badge number)', 47, 252); L('8.', 333, 252); L('Signature of Applicant', 344, 252);
  V('Mary Sample', 46, 263); V('12 Sample Lane, Sampletown, NY 11000', 46, 274); V("See attached borrower's authorization", 344, 263);
  items.push(I('Part II - Verification of Present Employment', 36, 304, 10));
  L('9.', 36, 318); L("Applicant's Date of Employment", 46, 318); L('10.', 215, 318); L('Present Position', 230, 318); L('11.', 386, 318); L('Probability of Continued Employment', 401, 318);
  L('12A.', 36, 341); L('Current', 56, 341); L('Gross', 85, 341); L('Base Pay (Enter Amount and Check Period)', 111, 341);
  [['Annual', 165, 354], ['Hourly', 220, 354], ['Monthly', 166, 368], ['Other (Specify)', 220, 368], ['Weekly', 166, 381]].forEach((b) => { L(b[0], b[1], b[2]); box(b[1], b[2], b[0] === o.tick); });
  L('$', 36, 381); L('13.', 300, 341); L('For Military Personnel Only', 315, 341); L('14.', 429, 340); L('If Overtime or Bonus is Applicable, Is', 442, 340);
  L('Pay Grade', 300, 355); L('Type', 300, 369); L('Monthly Amount', 365, 369); L('Base Pay', 300, 382); L('15.', 429, 382); L('If paid hourly - average hours per week', 444, 382);
  L('12B.', 128, 393); L('Gross', 148, 393); L('Earnings', 173, 393); L('Rations', 299, 394);
  L('Type', 36, 406); L('Year To Date', 104, 406); L('Past Year', 169, 406); L('Past Year', 234, 406); L('Flight or Hazard', 300, 406); L('16.', 429, 406); L("Date of applicant's next pay increase", 444, 406);
  L('Base Pay', 36, 424); L('Thru', 104, 418); L('Clothing', 300, 424); L('Overtime', 36, 442); L('Quarters', 300, 442); L('17.', 429, 442); L('Projected amount of next pay increase', 444, 442);
  L('Commissions', 36, 454); L('Pro Pay', 300, 454); L('Bonus', 36, 472); L('Overseas or', 300, 468); L('18.', 429, 466); L("Date of applicant's last pay increase", 444, 466);
  L('Total', 36, 496); L('19.', 429, 490); L('Amount of last pay increase', 444, 490);
  L('20.', 36, 514); L('Remarks (If employee was off work for any length of time, please indicate time period and reason)', 51, 514);
  items.push(I('Part III - Verification of Previous Employment', 36, 550, 10));
  /* the employer's answers: the date of employment starts a point above its label's foot, as typed-in fields often do */
  V(o.hire, 63, 323, 11); V('Teacher', 265, 325, 11); V('Good', 412, 325); V(o.rate, 46, 376, 11); V(o.hours, 515, 393);
  V(o.thru, 122, 416, 8); V(o.y1b, 102, 423); V(o.y2b, 169, 423); V(o.y3b, 234, 423); V(o.y1o, 102, 441); V(o.y2o, 169, 441); V(o.y3o, 234, 441); V(o.tot, 102, 495);
  V('Paid biweekly over 26 pay periods.', 47, 529, 9);
  return pdf([{ items, draw }], o.name);
};

// the page's own Income Calculator state (full-suite.html), emptied for the test and put back at the end
const SS = (() => { try { return (0, eval)('S'); } catch (e) { return null; } })();
const keepS = SS && JSON.parse(JSON.stringify({ w2: SS.w2, dti: SS.dti, b1: SS.b1, b2: SS.b2, file: SS.file }));
if (SS) { SS.w2 = []; SS.dti = { pi: 0, taxes: 0, ins: 0, hoa: 0, mi: 0, otherHousing: 0, debts: [] }; SS.b1 = ''; SS.b2 = ''; SS.file = ''; }
localStorage.removeItem('mt.builder.v1');
localStorage.setItem('mt.build.profile.v1', JSON.stringify({ company: 'Sample Lending LLC', companyAddr1: '100 Sample Avenue', companyAddr2: 'Sampletown, NY 11000', processor: 'Jane Sample', procPhone: '(555) 010-0100' }));
await MTBuild.open('voe'); await sleep(1400);
ok('a blank request shows the income section with a button to work out each form by hand', /Income check/.test(text(form())) && !!form().querySelector('[data-a="voeCalc"][data-i="0"]') && !document.getElementById('mtBvoeChk'));
await until(() => window.MTIncomeCalc, 1);

// 1. a completed Form 1005, Annual ticked with a drawn X
let st = await drop(completed1005({ name: 'voe-annual.pdf', tick: 'Annual', hire: '06/01/2019', rate: '62,400.00', hours: '40', thru: '11/20/2026', y1b: '56,900.00', y2b: '61,200.00', y3b: '59,800.00', y1o: '1,250.00', y2o: '1,400.00', y3o: '1,300.00', tot: '58,150.00' }));
await until(() => window.MTIncomeCalc && document.getElementById('mtBvoeR0_0') && res(0, 0), 8000);
let R = D().reqs[0], J = R.chk && R.chk.job;
ok('Form 1005: Part I fills the form (employer, applicant, loan number)', R.empName === 'Sample Academy Charter School' && R.appName === 'Mary Sample' && R.appAddr === '12 Sample Lane' && D().loanNumber === 'SAMPLE-0042', JSON.stringify([R.empName, R.appName, R.appAddr, D().loanNumber]));
ok('Form 1005: the period is the box with the drawn X (Annual), not the "biweekly" in the remarks', J && J.freq === 'Annually' && J.rate === 62400 && !/pay period box/.test(st), J && J.freq + ' | ' + st);
ok('Form 1005: the date of employment typed close under its label is read', J && J.hireDate === '2019-06-01', J && J.hireDate);
ok('Form 1005: 12B by where each figure sits - year to date, both past years, base and overtime', J && J.y1.base === 56900 && J.y2.base === 61200 && J.y3.base === 59800 && J.y1.ot === 1250 && J.y2.ot === 1400 && J.y3.ot === 1300, J && JSON.stringify([J.y1, J.y2, J.y3]));
ok('Form 1005: the Thru date and the hours', J && J.ytdThru === '2026-11-20' && J.hours === 40, J && J.ytdThru + ' ' + J.hours);
const IC = window.MTIncomeCalc, mkJob = (o) => Object.assign(IC.newW2(), { mode: 'auto', freq: 'Annually', rate: 0, hours: 0, hireDate: '', ytdThru: '' }, o);
const want1 = IC.calcW2(mkJob({ freq: 'Annually', rate: 62400, hours: 40, hireDate: '2019-06-01', ytdThru: '2026-11-20', y1: { base: 56900, ot: 1250, comm: 0, bonus: 0, other: 0, unre: 0 }, y2: { base: 61200, ot: 1400, comm: 0, bonus: 0, other: 0, unre: 0 }, y3: { base: 59800, ot: 1300, comm: 0, bonus: 0, other: 0, unre: 0 } })).total;
ok('Form 1005: the income check is the Income Calculator\'s own figure', chk().indexOf('Qualifying income: ' + usd(want1)) >= 0 && res(0, 0).indexOf(usd(want1)) >= 0, usd(want1) + ' | ' + chk().slice(0, 160));
ok('mini calculator: the figures read are in its boxes', vj(0, 0, 'freq').value === 'Annually' && vj(0, 0, 'rate').value === '62,400' && vj(0, 0, 'hireDate').value === '6/1/2019' && vj(0, 0, 'ytdThru').value === '11/20/2026' && vj(0, 0, 'y1.base').value === '56,900' && vj(0, 0, 'y2.ot').value === '1,400',
  ['freq', 'rate', 'hireDate', 'ytdThru', 'y1.base', 'y2.ot'].map((f) => vj(0, 0, f) && vj(0, 0, f).value).join('|'));
ok('mini calculator: its year headings follow the Thru date', /YTD 2026/.test(text(form().querySelector('[data-vyr="0:0:0"]'))) && text(form().querySelector('[data-vyr="0:0:2"]')) === '2024');
ok('mini calculator: none of its boxes is a field of the printed form', form().querySelectorAll('[data-vj]').length >= 20 && !form().querySelector('[data-vj][data-b]'));

// typing in the mini calculator
fire(vj(0, 0, 'rate'), '70,000'); await sleep(500);
const want2 = IC.calcW2(mkJob({ freq: 'Annually', rate: 70000, hours: 40, hireDate: '2019-06-01', ytdThru: '2026-11-20', y1: { base: 56900, ot: 1250, comm: 0, bonus: 0, other: 0, unre: 0 }, y2: { base: 61200, ot: 1400, comm: 0, bonus: 0, other: 0, unre: 0 }, y3: { base: 59800, ot: 1300, comm: 0, bonus: 0, other: 0, unre: 0 } }));
ok('typing a new rate works the income out again, beside the boxes and in the check', res(0, 0).indexOf(usd(want2.total)) >= 0 && chk().indexOf('Qualifying income: ' + usd(want2.total)) >= 0 && D().reqs[0].chk.job.rate === 70000, usd(want2.total) + ' | ' + res(0, 0));
ok('the check says the figures were changed here', /from the VOE voe-annual\.pdf, changed here/.test(chk()), chk().slice(0, 120));
fire(vj(0, 0, 'y1.ot'), '0'); await sleep(500);
ok('overtime missing from the year to date no longer counts (needs it in every year)', !/overtime/.test(res(0, 0)) && D().reqs[0].chk.job.y1.ot === 0, res(0, 0));
fire(vj(0, 0, 'hireDate'), '3/1/2025'); await sleep(500);
ok('a hire date typed as m/d/yyyy is kept as a date, and under 2 years the overtime drops out', D().reqs[0].chk.job.hireDate === '2025-03-01' && /On the job under 2 years/.test(res(0, 0)), D().reqs[0].chk.job.hireDate + ' | ' + res(0, 0));
fire(vj(0, 0, 'hireDate'), '6/1/2019'); await sleep(300);
fire(vj(0, 0, 'freq'), 'Monthly'); fire(vj(0, 0, 'rate'), '5,000'); await sleep(500);
ok('a different pay frequency is used as chosen', D().reqs[0].chk.job.freq === 'Monthly' && /Qualifying income: \$5,000\.00/.test(res(0, 0)), res(0, 0));
const pageText = text(doc().querySelector('.pg'));
ok('nothing from the check or the mini calculator is printed (Parts II to IV stay blank)', !/56,900|61,200|5,000\.00|62,400|70,000|Teacher|11\/20\/2026|06\/01\/2019/.test(pageText), (pageText.match(/Part II[^]{0,200}/) || [''])[0]);

// another job at the same employer
form().querySelector('[data-a="voeCalcAdd"][data-i="0"]').click(); await until(() => vj(0, 1, 'rate'), 4000);
fire(vj(0, 1, 'rate'), '12,000'); await sleep(500);
ok('another job at the same employer: its own boxes, and the form\'s income adds both', /Qualifying income: \$1,000\.00/.test(res(0, 1)) && /Qualifying income: \$6,000\.00 a month .*from 2 jobs/.test(chk()), res(0, 1) + ' | ' + chk().slice(0, 200));
form().querySelector('[data-a="voeCalcRm"][data-i="0:1"]').click(); await sleep(600);
ok('removing that job takes it out of the total', !vj(0, 1, 'rate') && /Qualifying income: \$5,000\.00 a month/.test(chk()) && !/from 2 jobs/.test(chk()), chk().slice(0, 160));

// a form worked out by hand
form().querySelector('[data-a="add"][data-b="voe"][data-list="reqs"]').click(); await sleep(600);
form().querySelector('[data-a="voeCalc"][data-i="1"]').click(); await until(() => vj(1, 0, 'rate'), 4000);
fire(vj(1, 0, 'freq'), 'Hourly'); fire(vj(1, 0, 'rate'), '25'); fire(vj(1, 0, 'hours'), '40'); await sleep(500);
const wantH = IC.calcW2(mkJob({ freq: 'Hourly', rate: 25, hours: 40, ytdThru: new Date().toISOString().slice(0, 10) })).total;
ok('a blank form worked out by hand: typed figures give the calculator\'s income', D().reqs[1].chk.src === 'typed' && res(1, 0).indexOf(usd(wantH)) >= 0 && /Form 2 - employer \(typed here\)/.test(chk()), usd(wantH) + ' | ' + res(1, 0) + ' | ' + chk().slice(-260));
ok('with no year-to-date earnings the note says the base pay comes from the rate', /Base pay from the rate \(no year-to-date earnings entered\)/.test(res(1, 0)), res(1, 0));
form().querySelector('[data-a="voeChkClear"]').click(); await sleep(600);
form().querySelectorAll('[data-a="rm"][data-list="reqs"]').forEach((b, i) => { if (i) b.click(); }); await sleep(600);

// 2. the same form with Hourly ticked
st = await drop(completed1005({ name: 'voe-hourly.pdf', tick: 'Hourly', hire: '03/15/2021', rate: '31.25', hours: '40', thru: '11/20/2026', y1b: '57,500.00', y2b: '64,100.00', y3b: '61,300.00', y1o: '', y2o: '', y3o: '', tot: '57,500.00' }));
J = D().reqs[0].chk && D().reqs[0].chk.job;
ok('Form 1005 with Hourly ticked: an hourly rate with its hours', J && J.freq === 'Hourly' && J.rate === 31.25 && J.hours === 40, J && [J.freq, J.rate, J.hours].join(' '));
form().querySelector('[data-a="voeChkClear"]').click(); await sleep(500);

// 3. a payroll system's earnings verification, a table of years, one job a page
const payroll = (o) => {
  const I = (s, x, y, sz = 9) => ({ s, x, y, sz }), items = [I('Sample County', 247, 60, 12), I('Employment and Earnings', 232, 76, 11), I('Verification for', 264, 92, 11), I('Fannie Mae and Other Lenders', 220, 108, 11),
    I('Name and Address of Employee:', 36, 160), I('Social Security Number:', 387, 160), I('SAMPLE, MARY', 47, 173), I('xxx-xx-0000', 398, 173), I('12 SAMPLE LANE', 47, 186), I('SAMPLETOWN, NY 11000', 47, 199),
    I('Employment Information:', 36, 240), I('City Start Date: 03/01/2018', 47, 253), I('Agency Start Date: 03/01/2018', 360, 253), I('Occupation: ' + o.occ + '.', 47, 266), I('Agency: ' + o.agency, 360, 266),
    I('Current/Last Rate of Pay: ' + o.rate, 47, 300), I('since 07/01/2025', 277, 300), I('Earnings Information (Current year is YTD):', 36, 330), I('2026', 288, 360), I('2025', 362, 360), I('2024', 436, 360),
    I('Sample County Payroll Form completed on 06/08/2026', 164, 700)];
  o.rows.forEach((r, i) => { const y = 380 + i * 18; items.push(I(r[0], 132, y)); r.slice(1).forEach((v, c) => items.push(I(v, 330 + c * 74 - v.length * 4.4, y))); });
  return { items };
};
await fresh();
const zero = ['$0.00', '$0.00', '$0.00'];
const PAY = pdf([payroll({ occ: 'CLERK', agency: 'DEPT OF SAMPLES', rate: '$52,000.00 per Year', rows: [['REGULAR & RECUR GROSS', '$24,000.00', '$51,000.00', '$49,500.00'], ['OVERTIME', '$1,200.00', '$2,400.00', '$2,100.00'], ['HOLIDAY PREMIUM'].concat(zero), ['OTHER', '$300.00', '-$5,000.00', '$600.00'], ['Totals:', '$25,500.00', '$48,400.00', '$52,200.00']] }),
  payroll({ occ: 'CLERK- PER SESSION', agency: 'DEPT OF SAMPLES PER SESSION', rate: '$30.00 per Day', rows: [['REGULAR & RECUR GROSS', '$900.00', '$0.00', '$0.00'], ['OVERTIME'].concat(zero), ['OTHER'].concat(zero), ['Totals:', '$900.00', '$0.00', '$0.00']] })], 'payroll-verification.pdf');
st = await drop(PAY);
R = D().reqs[0]; J = R.chk && R.chk.job; const J2 = R.chk && R.chk.more && R.chk.more[0] && R.chk.more[0].job;
ok('payroll verification: the employer and the employee (LAST, FIRST turned round, capitals made plain)', R.empName === 'Sample County' && R.appName === 'Mary Sample' && R.appAddr === '12 Sample Lane' && R.appAddr2 === 'Sampletown, NY 11000', JSON.stringify([R.empName, R.appName, R.appAddr, R.appAddr2]));
ok('payroll verification: the start date, the yearly rate and the YTD date (the day it was completed)', J && J.hireDate === '2018-03-01' && J.freq === 'Annually' && J.rate === 52000 && J.ytdThru === '2026-06-08', J && [J.hireDate, J.freq, J.rate, J.ytdThru].join(' '));
ok('payroll verification: each year\'s base, overtime and other earnings', J && J.y1.base === 24000 && J.y2.base === 51000 && J.y3.base === 49500 && J.y1.ot === 1200 && J.y2.ot === 2400 && J.y3.ot === 2100 && J.y1.other === 300 && J.y2.other === -5000 && J.y3.other === 600, J && JSON.stringify([J.y1, J.y2, J.y3]));
ok('payroll verification: page 2 is a second job on the same form (per day: no rate, the year to date)', J2 && J2.rate === 0 && J2.y1.base === 900 && R.chk.more.length === 1 && /Clerk- Per Session/.test(R.chk.more[0].title), J2 && JSON.stringify([J2.rate, J2.y1, R.chk.more[0].title]));
ok('payroll verification: negative other earnings, the per-day rate and a job with no history are flagged', /other earnings for 2025 are negative \(-\$5,000\.00\)/.test(st) && /rate on page 2 is \$30\.00 per day/.test(st) && /no earnings in either past year/.test(st), st);
const wantP = !J || !J2 ? NaN : IC.calcW2(mkJob(JSON.parse(JSON.stringify(J)))).total + IC.calcW2(mkJob(JSON.parse(JSON.stringify(J2)))).total;
ok('payroll verification: the check adds both jobs, each worked out by the calculator', chk().indexOf('Qualifying income: ' + usd(wantP)) >= 0 && /from 2 jobs/.test(chk()) && vj(0, 1, 'y1.base') && vj(0, 1, 'y1.base').value === '900', usd(wantP) + ' | ' + chk().slice(0, 260));
form().querySelector('[data-a="voeChkClear"]').click(); await sleep(500);
await fresh();

// 4. an employer's letter
const LET = ['SAMPLE ACADEMY CHARTER SCHOOL', 'Human Resources Department', '100 Sample Blvd', 'Sampletown, NY 11000', 'Phone: (555) 010-0300', 'Date: October 1, 2026', 'RE: Employment Verification for Mary Sample', 'To Whom It May Concern,',
  'This letter serves as verification of employment for Mary Sample, who is currently employed', 'by Sample Academy Charter School.', 'According to our employment records, the following information is accurate:',
  '- Employee Name: Mary Sample', '- Position/Title: Teacher', '- Employment Status: Full-Time, Permanent', '- Original Hire Date: August 24, 2026', '- Current Annual Salary: $72,000.00', 'Sincerely,', 'Pat Sample', 'HR/ Business Manager', 'Sample Academy Charter School', 'Phone: (555) 010-0300'];
st = await drop(pdf([{ items: LET.map((s, i) => ({ s, x: 72, y: 80 + i * 16, sz: i ? 10 : 12 })) }], 'employer-letter.pdf'));
R = D().reqs[0]; J = R.chk && R.chk.job;
ok('employer letter: the employer, its street, city and phone from the letterhead', R.empName === 'Sample Academy Charter School' && R.empAddr1 === '100 Sample Blvd' && R.empAddr2 === 'Sampletown, NY 11000' && R.empPhone === '(555) 010-0300', JSON.stringify([R.empName, R.empAddr1, R.empAddr2, R.empPhone]) + ' | ' + st);
ok('employer letter: the employee, the salary and the hire date', R.appName === 'Mary Sample' && J && J.freq === 'Annually' && J.rate === 72000 && J.hireDate === '2026-08-24', J && JSON.stringify([R.appName, J.freq, J.rate, J.hireDate]));
ok('employer letter: the position is the job title (57.48)', J && J.jobTitle === 'Teacher', J && J.jobTitle);
ok('employer letter: under 2 years on the job, base pay only ($6,000.00 a month)', /Qualifying income: \$6,000\.00 a month/.test(chk()) && /On the job under 2 years/.test(chk()), chk().slice(0, 220));
ok('employer letter: the income check says it is from the letter (57.51)', /\(from the letter employer-letter\.pdf\)/.test(chk()), chk().slice(0, 160));
form().querySelector('[data-a="voeChkClear"]').click(); await sleep(500);
await fresh();

// 5. (57.51) a draft of a letter for the employer to sign, with a raise two weeks before it is dated: read, but marked as verifying
//    nothing; the status, previous salary and the raise go to the job's notes, and the raise's timing is flagged
const DL = ['DRAFT - FOR EMPLOYER REVIEW / SIGNATURE', 'SAMPLE ACADEMY CHARTER SCHOOL', 'Human Resources Department', '100 Sample Blvd', 'Sampletown, NY 11000', 'Phone: (555) 010-0300', 'Date: December 8, 2026',
  'RE: Employment Verification for Mary Sample', 'To Whom It May Concern,', 'This letter serves as verification of employment and current salary for Mary Sample, who is', 'currently employed by Sample Academy Charter School.',
  'According to our employment records, the following information is accurate:', 'Employee Name: Mary Sample', 'Position/Title: Teacher', 'Employment Status: Full-Time, Permanent', 'Original Hire Date: August 24, 2026',
  'Current Annual Salary: $80,000.00', 'Salary Increase Effective Date: November 24, 2026', 'Previous Annual Salary: $72,000.00',
  'Effective November 24, 2026, Ms. Sample\'s annual salary increased from $72,000.00 to', '$80,000.00. As of the date of this letter, Ms. Sample remains actively employed.', 'Sincerely,', 'Pat Sample', 'HR / Business Manager',
  'Sample Academy Charter School', 'Phone: (555) 010-0300', 'DRAFT - FOR EMPLOYER REVIEW AND SIGNATURE. NOT AN EMPLOYER-ISSUED ORIGINAL.'];
st = await drop(pdf([{ items: DL.map((s, i) => ({ s, x: 72, y: 60 + i * 16, sz: i === 1 ? 12 : 10 })) }], 'draft-letter.pdf'));
R = D().reqs[0]; J = R.chk && R.chk.job;
ok('draft letter: read as before - the employer, the employee and the new salary', R.empName === 'Sample Academy Charter School' && R.appName === 'Mary Sample' && J && J.freq === 'Annually' && J.rate === 80000 && J.hireDate === '2026-08-24', J && JSON.stringify([R.empName, R.appName, J.freq, J.rate, J.hireDate]) + ' | ' + st);
ok('draft letter: marked with the first words on it that say so, in the status, on the check and on the form', /draft-letter\.pdf is marked "DRAFT - FOR EMPLOYER REVIEW \/ SIGNATURE" - the employer did not issue it, so it verifies nothing/.test(st) && R.chk.mark === 'DRAFT - FOR EMPLOYER REVIEW / SIGNATURE' &&
  chk().indexOf('Marked "DRAFT - FOR EMPLOYER REVIEW / SIGNATURE" - not issued by the employer: this is what it says, not a verification') >= 0, (R.chk.mark || '') + ' | ' + chk().slice(0, 200));
ok('draft letter: the status, previous salary and the raise are in the job\'s notes', J && /^Marked "DRAFT - FOR EMPLOYER REVIEW \/ SIGNATURE" - not issued by the employer\n/.test(J.notes) && /Employment status: Full-Time, Permanent/.test(J.notes) && /Previous salary: \$72,000\.00/.test(J.notes) && /Salary increase effective: November 24, 2026/.test(J.notes), J && J.notes);
ok('draft letter: a raise 14 days before the letter is flagged', /the salary in the letter took effect on November 24, 2026, 14 days before the letter is dated/.test(st), st);
ok('draft letter: nothing of it is printed on the request', !/80,000|72,000|Teacher/.test(text(doc().body)), '');

if (SS && keepS) Object.assign(SS, keepS);
localStorage.removeItem('mt.builder.v1');
return JSON.stringify({ summary: out.filter((x) => x.pass).length + '/' + out.length + ' passed', fails: out.filter((x) => !x.pass), errors: errs }, null, 1);
