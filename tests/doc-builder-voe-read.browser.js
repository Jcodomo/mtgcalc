// Browser test for 57.45-57.46: the Document Builder's VOE request reads what you drop on it (sample data only). Run as an async
// function body in full-suite.html (e.g. with a headless driver). Every document here is drawn or made by the test:
//   - a screenshot of a filled-in request (Form 1005): Part I goes into a form - employer, applicant, loan number, item 8 and
//     the lender (kept unless you choose the document's) - and nothing is read into Parts II to IV;
//   - a request as a PDF with a text layer (as loan systems print it): the same, by where each word sits;
//   - a completed VOE: the hire date, pay, pay period, hours and earnings are read for the income check only, worked out the
//     same as the Income Calculator page does it (its own calcW2), and never printed on the request;
//   - the income check: against the Income Calculator open on the page (short, over the DTI limit), against a figure typed in;
//   - Income Calculator worksheets - its saved .json file, its Excel export and its own Download PDF - give one form per job,
//     the same qualifying income and the DTI against the agency's limit (passes, and over the limit with more debt);
//   - the generated calculator (assets/income-calc.js) agrees with income-calculator.html's calcW2 on a spread of jobs.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = []; const ok = (name, cond, info) => { out.push({ name, pass: !!cond, info: String(info == null ? '' : info).slice(0, 260) }); return !!cond; };
const errs = []; addEventListener('error', (e) => errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => errs.push('promise: ' + String((e.reason && (e.reason.message || e.reason)) || '')));
const fire = (e, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
const until = async (fn, ms = 6000) => { const t = performance.now(); while (performance.now() - t < ms) { const v = fn(); if (v) return v; await sleep(80); } return null; };
const form = () => document.querySelector('#mtB .mb-form');
const doc = () => { const f = document.getElementById('mtBframe'); return f && f.contentDocument; };
const text = (el) => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
const chk = () => text(document.getElementById('mtBvoeChk'));
const D = () => MTBuild.drafts().voe;
const near = (a, b, t = 0.01) => Math.abs(a - b) <= t;
const drop = async (file, ms = 240000) => {
  const s0 = document.getElementById('mtBvoefile'); if (s0) s0.textContent = '';
  const inp = form().querySelector('input[type=file][data-a="voefile"]'); const dt = new DataTransfer(); dt.items.add(file); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(250); const st = await until(() => { const s = document.getElementById('mtBvoefile'); return s && !/^Reading/.test(s.textContent) && s.textContent.trim() ? s.textContent : null; }, ms);
  await sleep(700); return st || '';
};

/* a Form 1005 as a loan system prints it, on a 950-unit-wide page: text items (for the PDF) and a picture (for the screenshot) */
const form1005 = (o) => {
  const k = 1275 / 950, cv = document.createElement('canvas'); cv.width = 1275; cv.height = 1650; const g = cv.getContext('2d'), items = [];
  g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#111'; g.strokeStyle = '#111';
  const T = (s, x, y, sz = 11, b = false) => { if (!s) return; items.push({ s, x, y, sz }); g.font = (b ? 'bold ' : '') + Math.round(sz * k) + 'px Arial, Helvetica, sans-serif'; g.fillText(s, x * k, y * k); };
  const H = (y, x0 = 55, x1 = 895, w = 1) => { g.lineWidth = w; g.beginPath(); g.moveTo(x0 * k, y * k); g.lineTo(x1 * k, y * k); g.stroke(); };
  const V = (x, y0, y1) => { g.lineWidth = 1; g.beginPath(); g.moveTo(x * k, y0 * k); g.lineTo(x * k, y1 * k); g.stroke(); };
  const BOX = (x, y, on) => { g.lineWidth = 1; g.strokeRect(x * k, (y - 10) * k, 11 * k, 11 * k); if (on) T('X', x + 1.5, y, 11, true); };
  T('Request for Verification of Employment', 55, 42, 20, true); T(o.loan, 790, 44, 13, true);
  T('Privacy Act Notice: This information is to be used by the agency collecting it or its assignees in determining whether you qualify', 55, 62, 8.5);
  T('as a prospective mortgagor under its program. It will not be disclosed outside the agency except as required and permitted by law.', 55, 73, 8.5);
  H(82); T('Instructions: Lender - Complete items 1 through 7. Have applicant complete item 8. Forward directly to employer named in item 1.', 55, 95, 9);
  T('Employer - Please complete either Part II or Part III as applicable. Complete Part IV and return directly to lender named in item 2.', 128, 107, 9);
  H(183, 55, 895, 2); T('Part I - Request', 57, 198, 13, true); H(202);
  T('1. To (Name and address of employer)', 57, 214, 10); T('2. From (Name and address of lender)', 470, 214, 10); V(463, 202, 306);
  (o.emp || []).forEach((l, i) => T(l, 70, 234 + i * 17, 13, true)); (o.lender || []).forEach((l, i) => T(l, 485, 234 + i * 17, 13, true));
  H(306); T('I certify that this verification has been sent directly to the employer and has not passed through the hands of the applicant or any other interested party.', 55, 318, 8.5); H(323);
  T('3. Signature of Lender', 57, 335, 10); T('4. Title', 262, 335, 10); T('5. Date', 517, 335, 10); T("6. Lender's Number (Optional)", 693, 335, 10);
  V(255, 323, 368); V(510, 323, 368); V(686, 323, 368);
  T(o.title, 283, 358, 13, true); T(o.date, 535, 358, 13, true); T(o.loan, 715, 358, 13, true);
  H(368); T('I have applied for a mortgage loan and stated that I am now or was formerly employed by you. My signature below authorizes verification of this information.', 55, 380, 8.5); H(385);
  T('7. Name and Address of Applicant (include employee or badge number)', 57, 397, 10); T('8. Signature of Applicant', 517, 397, 10); V(510, 385, 465);
  (o.app || []).forEach((l, i) => T(l, 70, 417 + i * 17, 13, true)); T(o.auth, 535, 418, 13, true);
  H(465); H(470, 55, 895, 2); T('Part II - Verification of Present Employment', 57, 484, 13, true); H(488);
  const p = o.part2 || {};
  T("9. Applicant's Date of Employment", 57, 500, 10); T('10. Present Position', 335, 500, 10); T('11. Probability of Continued Employment', 600, 500, 10); V(328, 488, 525); V(593, 488, 525);
  T(p.date, 75, 518, 12, true); T(p.position, 350, 518, 12, true); T(p.prob, 615, 518, 12, true);
  H(525); T('12A. Current Gross Base Pay (Enter Amount and Check Period)', 57, 538, 10); T('13. For Military Personnel Only', 468, 538, 10); T('14. If Overtime or Bonus is Applicable, Is', 668, 538, 9.5);
  T('Its Continuance Likely?', 680, 549, 9.5); V(461, 525, 795); V(661, 525, 795);
  BOX(237, 560, p.freq === 'Annual'); T('Annual', 255, 560, 10); BOX(322, 560, p.freq === 'Hourly'); T('Hourly', 340, 560, 10);
  BOX(237, 580, p.freq === 'Monthly'); T('Monthly', 255, 580, 10); BOX(322, 580, false); T('Other (Specify)', 340, 580, 10);
  T('$', 57, 600, 10); T(p.rate, 72, 598, 12, true); H(602, 66, 205); BOX(237, 600, p.freq === 'Weekly'); T('Weekly', 255, 600, 10);
  T('Pay Grade', 466, 560, 10); T('Type', 466, 582, 10); T('Monthly Amount', 568, 582, 10);
  ['Base Pay', 'Rations', 'Flight or Hazard', 'Clothing', 'Quarters', 'Pro Pay', 'Overseas or Combat', 'Variable Housing'].forEach((t, i) => { T(t, 466, 602 + i * 22, 10); T('$', 568, 602 + i * 22, 10); });
  T('Overtime', 680, 565, 10); BOX(745, 565, p.otYes); T('Yes', 760, 565, 10); BOX(800, 565, false); T('No', 815, 565, 10);
  T('Bonus', 680, 578, 10); BOX(745, 578, false); T('Yes', 760, 578, 10); BOX(800, 578, false); T('No', 815, 578, 10);
  T('15. If paid hourly - average hours per week', 668, 602, 9.5); T(p.hours ? String(p.hours) : '', 690, 618, 12, true);
  T("16. Date of applicant's next pay increase", 668, 640, 9.5); T('17. Projected amount of next pay increase', 668, 695, 9.5); T("18. Date of applicant's last pay increase", 668, 733, 9.5); T('19. Amount of last pay increase', 668, 770, 9.5);
  T('12B. Gross Earnings', 200, 620, 10); H(625, 55, 461);
  T('Type', 57, 638, 10); T('Year To Date', 162, 638, 10); T('Past Year', 262, 638, 10); T('Past Year', 362, 638, 10); H(642, 55, 461);
  if (p.thru) T('Thru ' + p.thru, 162, 654, 10);
  [['Base Pay', 'base', 672], ['Overtime', 'ot', 696], ['Commissions', 'comm', 716], ['Bonus', 'bonus', 742], ['Total', 'total', 778]].forEach(([lab, key, y]) => { T(lab, 57, y, 10); ((p.rows || {})[key] || []).forEach((a, i) => T(a, 162 + i * 100, y, 11, true)); });
  H(795); T('20. Remarks (If employee was off work for any length of time, please indicate time period and reason)', 57, 808, 10);
  H(855, 55, 895, 2); T('Part III - Verification of Previous Employment', 57, 870, 13, true);
  T('21. Date Hired', 57, 884, 10); T('23. Salary/Wage at Termination Per (Year) (Month) (Week)', 272, 884, 10); T('22. Date Terminated', 57, 922, 10);
  T('24. Reason for Leaving', 57, 960, 10); T('25. Position Held', 468, 960, 10);
  H(985, 55, 895, 2); T('Part IV - Authorized Signature - Federal statutes provide severe penalties for any fraud, intentional misrepresentation,', 57, 1000, 10);
  T('26. Signature of Employer', 57, 1045, 10); T('27. Title (Please print or type)', 455, 1045, 10); T('28. Date', 715, 1045, 10);
  T('29. Please print or type name signed in Item 26.', 57, 1083, 10); T('30. Phone No.', 455, 1083, 10);
  return { cv, items };
};
const png = (cv, name) => new Promise((r) => cv.toBlob((b) => r(new File([b], name, { type: 'image/png' })), 'image/png'));
/* a one-page PDF with real text (Helvetica), each item where it sits on the page - what a loan system's PDF holds */
const textPdf = (items, name) => {
  const k = 612 / 950, q = (s) => String(s).replace(/[\\()]/g, (m) => '\\' + m);
  const content = items.map((t) => 'BT /F1 ' + (t.sz * k).toFixed(1) + ' Tf ' + (t.x * k).toFixed(1) + ' ' + (792 - t.y * k).toFixed(1) + ' Td (' + q(t.s) + ') Tj ET').join('\n');
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
  let pdf = '%PDF-1.4\n'; const offs = [];
  objs.forEach((o, i) => { offs.push(pdf.length); pdf += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const xref = pdf.length;
  pdf += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
  return new File([pdf], name, { type: 'application/pdf' });
};

// the page's own Income Calculator state (full-suite.html), emptied for the test and put back at the end
const SS = (() => { try { return (0, eval)('S'); } catch (e) { return null; } })();
const keepS = SS && JSON.parse(JSON.stringify({ w2: SS.w2, dti: SS.dti, b1: SS.b1, b2: SS.b2, agency: SS.agency, agencyAuto: SS.agencyAuto }));
const noDti = () => ({ pi: 0, taxes: 0, ins: 0, hoa: 0, mi: 0, otherHousing: 0, debts: [] });
if (SS) { SS.w2 = []; SS.dti = noDti(); SS.b1 = ''; SS.b2 = ''; }
localStorage.removeItem('mt.builder.v1');
localStorage.setItem('mt.build.profile.v1', JSON.stringify({ company: 'Sample Lending LLC', companyAddr1: '100 Sample Avenue', companyAddr2: 'Sampletown, NY 11000', processor: 'Jane Sample', procPhone: '(555) 010-0100', procEmail: 'jane@sample.test', lenderFax: '(555) 010-0101' }));
await MTBuild.open('voe'); await sleep(1400);
ok('the VOE request has a drop box that takes PDFs, pictures, .json and Excel files', (() => { const i = form().querySelector('input[type=file][data-a="voefile"]'); return i && /\.json/.test(i.accept) && /\.xlsx/.test(i.accept) && /image/.test(i.accept) && /\.pdf/.test(i.accept); })());

// 1. a screenshot of a filled-in request
const REQ = { loan: 'SAMPLE-0042', date: '12/01/2026', emp: ['Sample Rides LLC', '200 Sample Road', 'Sampletown, NY 11001', 'Phone (555) 020-0200'],
  lender: ['Pat Sample', 'Sample Mortgage Co', '300 Sample Blvd. Ste. 4', 'Sampleville, NY 11002', 'Phone (555) 030-0300    Fax (555) 030-0301'], title: 'Loan Officer Assistant',
  app: ['John Sample', '12 Sample Lane, Sampletown, NY 11000'], auth: "See attached borrower's authorization" };
let st = await drop(await png(form1005(REQ).cv, 'request.png'));
let R = D().reqs[0];
ok('screenshot of a request: the employer and its address, phone (item 1)', R.empName === 'Sample Rides LLC' && R.empAddr1 === '200 Sample Road' && R.empAddr2 === 'Sampletown, NY 11001' && R.empPhone === '(555) 020-0200', JSON.stringify(R));
ok('screenshot of a request: the applicant and address (item 7)', R.appName === 'John Sample' && R.appAddr === '12 Sample Lane' && R.appAddr2 === 'Sampletown, NY 11000', [R.appName, R.appAddr, R.appAddr2]);
ok('screenshot of a request: the loan number (item 6) and the attached authorization (item 8)', D().loanNumber === 'SAMPLE-0042' && D().auth === 'attached', [D().loanNumber, D().auth]);
ok('the date in item 5 is not taken (the request is dated when you sign it)', D().date === '', D().date);
ok('a blank Part II gives no income check', !R.chk && !document.getElementById('mtBvoeChk'));
ok('your saved lender details are kept, with an offer to use the document\'s', D().company === 'Sample Lending LLC' && D().sender === 'Jane Sample' && /different lender \(Sample Mortgage Co\)/.test(st) && !!form().querySelector('[data-a="voeLender"]'), st);
form().querySelector('[data-a="voeLender"]').click(); await sleep(700);
ok('"Use the lender from the document" takes its lender, sender, title, address, phone and fax', D().company === 'Sample Mortgage Co' && D().sender === 'Pat Sample' && D().senderTitle === 'Loan Officer Assistant' && D().companyAddr1 === '300 Sample Blvd. Ste. 4' && D().companyAddr2 === 'Sampleville, NY 11002' && D().senderPhone === '(555) 030-0300' && D().senderFax === '(555) 030-0301',
  JSON.stringify([D().company, D().sender, D().senderTitle, D().companyAddr1, D().companyAddr2, D().senderPhone, D().senderFax]));
let P = doc().querySelector('.pg');
ok('the read request prints in Part I (employer and lender)', /Sample Rides LLC/.test(text(P)) && /Sample Mortgage Co/.test(text(P)) && /SAMPLE-0042/.test(text(P)));

// 2. a request as a PDF with a text layer, for a second employer
const REQ2 = Object.assign({}, REQ, { loan: 'SAMPLE-0042', emp: ['Sample Tax & Accounting', 'Attn: Human Resources', '500 Sample Plaza', 'Sampletown, NY 11004', 'Phone (555) 040-0400   Fax (555) 040-0401'], app: ['Mary Sample', '12 Sample Lane, Sampletown, NY 11000', 'Employee No. E-2002'] });
st = await drop(textPdf(form1005(REQ2).items, 'request.pdf'));
R = D().reqs[1] || {};
ok('a request PDF goes on its own form (a second employer)', D().reqs.length === 2 && R.empName === 'Sample Tax & Accounting', D().reqs.map((r) => r.empName));
ok('request PDF: attention line, street, city, phone and fax', R.empAttn === 'Attn: Human Resources' || R.empAttn === 'Human Resources' ? R.empAddr1 === '500 Sample Plaza' && R.empAddr2 === 'Sampletown, NY 11004' && R.empPhone === '(555) 040-0400' && R.empFax === '(555) 040-0401' : false, JSON.stringify(R));
ok('request PDF: the applicant and the employee number', R.appName === 'Mary Sample' && R.appId === 'E-2002' && R.appAddr === '12 Sample Lane' && R.appAddr2 === 'Sampletown, NY 11000', [R.appName, R.appId, R.appAddr, R.appAddr2]);
ok('request PDF: the lender now matches, so there is no lender note', !/different lender/.test(st), st);

// 3. a completed VOE (Part II filled in): read for the income check only
const VOE = Object.assign({}, REQ, { part2: { date: '03/15/2019', position: 'Driver', prob: 'Good', freq: 'Hourly', rate: '25.00', hours: 40, otYes: true, thru: '10/31/2026',
  rows: { base: ['$43,500.00', '$51,200.00', '$49,800.00'], ot: ['$4,100.00', '$5,300.00', '$4,900.00'], total: ['$47,600.00', '$56,500.00', '$54,700.00'] } } });
st = await drop(await png(form1005(VOE).cv, 'voe-completed.png'));
R = D().reqs[0]; const J = R.chk && R.chk.job;
ok('a completed VOE stays on its employer\'s form', D().reqs.length === 2 && R.empName === 'Sample Rides LLC' && R.chk && R.chk.src === 'voe', D().reqs.map((r) => r.empName));
ok('completed VOE: hire date (item 9), pay and its period (12A), hours (15)', J && J.hireDate === '2019-03-15' && J.rate === 25 && J.freq === 'Hourly' && J.hours === 40, J && JSON.stringify([J.hireDate, J.rate, J.freq, J.hours]));
ok('completed VOE: year-to-date date and the earnings for this year and two past years (12B)', J && J.ytdThru === '2026-10-31' && J.y1.base === 43500 && J.y1.ot === 4100 && J.y2.base === 51200 && J.y2.ot === 5300 && J.y3.base === 49800 && J.y3.ot === 4900, J && JSON.stringify([J.ytdThru, J.y1, J.y2, J.y3]));

// the Income Calculator page's own math, in a frame, for the same job (and for the worksheets below)
const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:-3000px;top:0;width:1100px;height:900px'; fr.src = 'income-calculator.html'; document.body.appendChild(fr);
await until(() => { try { return fr.contentWindow.eval('typeof calcW2 === "function" && typeof S === "object"'); } catch (e) { return false; } }, 30000); await sleep(1500);
const IW = fr.contentWindow, page = (expr) => IW.eval(expr), pageW2 = (j) => { IW.__j = JSON.parse(JSON.stringify(j)); return page('calcW2(Object.assign(newW2(), window.__j))'); };
const pageR = J ? pageW2(J) : { total: NaN };
ok('the VOE\'s income is worked out exactly as the Income Calculator does it', J && near(MTIncomeCalc.calcW2(Object.assign(MTIncomeCalc.newW2(), J)).total, pageR.total) && near(pageR.total, 4743.333, 0.01), pageR.total);
ok('the income check shows the qualifying income and its parts', /Qualifying income: \$4,743\.33 a month \(base \$4,333\.33 \+ overtime \$410\.00\)/.test(chk()), chk());
P = doc().querySelector('.pg');
ok('nothing read from Part II is printed on the request', !/43,500|51,200|4,743|25\.00|03\/15\/2019|Driver/.test(text(doc().body)), text(P).slice(0, 200));
ok('Parts II to IV of the request still have no inputs', ![...form().querySelectorAll('[data-b="voe"]')].some((e) => /^(rate|hours|base|ot|hireDate|position)$/.test(e.getAttribute('data-f') || e.getAttribute('data-k') || '')));

// 4. the check against the Income Calculator open on this page: the loan uses more than the VOE supports
if (SS) {
  const j = MTIncomeCalc.newW2(); delete j.id;
  Object.assign(j, { b: 1, use: true, mode: 'auto', employer: 'Sample Rides LLC', incomeType: 'consistent', freq: 'Hourly', rate: 30, hours: 40, hireDate: '2019-03-15', ytdThru: '2026-10-31' });
  Object.assign(j.y1, { base: 43500, ot: 4100 }); Object.assign(j.y2, { base: 51200, ot: 5300 }); Object.assign(j.y3, { base: 49800, ot: 4900 });
  SS.w2 = [j]; SS.dti = { pi: 1500, taxes: 400, ins: 120, hoa: 0, mi: 80, otherHousing: 0, debts: [{ name: 'Car', amt: 450 }, { name: 'Card', amt: 75 }] }; SS.agency = 'FNMA'; SS.agencyAuto = false;
  const used = pageW2(j).total;
  const ru = form().querySelector('[data-f="incUsed"][data-i="0"]'); fire(ru, ''); await sleep(900);
  ok('against the Income Calculator: short by the difference', near(used, 5610, 0.01) && new RegExp('Short by \\$866\\.67 a month - the loan uses \\$5,610\\.00 \\(from the Income Calculator\\)').test(chk()), used + ' / ' + chk());
  ok('the DTI with the verified income is over the 50% limit', /total 55\.34% against 50\.00% .* - over the limit/.test(chk()) && /\$866\.67 a month lower/.test(chk()), chk().match(/DTI[^.]*\./));
  fire(ru, '4,700'); await sleep(900);
  ok('a figure typed for the income used: supported, and the DTI passes', /Supported - the loan uses \$4,700\.00 \(typed here\), \$43\.33 a month to spare/.test(chk()) && /total 46\.79% against 50\.00% .* - passes/.test(chk()), (chk().match(/Supported[^]*$/) || [''])[0]);
  fire(ru, ''); await sleep(500);
  SS.w2 = []; SS.dti = noDti();
} else ok('the page has the Income Calculator state', false, 'no S');
form().querySelector('[data-a="voeChkClear"]').click(); await sleep(700);
ok('Clear the income check takes it away', D().reqs.every((r) => !r.chk) && !D().ws && !document.getElementById('mtBvoeChk'));

// 5. Income Calculator worksheets, made by the calculator page itself from a sample loan file
page(`(() => {
  S.loan.sync = false; S.agency = 'FNMA'; S.agencyAuto = false;
  const a = newW2(); Object.assign(a, { b: 1, use: true, mode: 'auto', employer: 'Sample Rides LLC', incomeType: 'consistent', freq: 'Hourly', rate: 25, hours: 40, hireDate: '2019-03-15', ytdThru: '2026-10-31' });
  Object.assign(a.y1, { base: 43500, ot: 4100 }); Object.assign(a.y2, { base: 51200, ot: 5300 }); Object.assign(a.y3, { base: 49800, ot: 4900 });
  const b = newW2(); Object.assign(b, { b: 2, use: true, mode: 'manual', employer: 'Sample Tax & Accounting', incomeType: 'consistent', freq: 'Monthly', rate: 1500, hours: 0, hireDate: '2022-06-01', ytdThru: '2026-10-31' });
  Object.assign(b.y1, { base: 15000 }); Object.assign(b.y2, { base: 18000 }); Object.assign(b.y3, { base: 17000 }); b.m.base = 'ytd12';
  S.w2 = [a, b]; Object.assign(S.dti, { pi: 1500, taxes: 400, ins: 120, hoa: 0, mi: 80, otherHousing: 0, debts: [{ name: 'Car', amt: 450 }, { name: 'Card', amt: 75 }] });
  normalise(); try { renderAll(); } catch (e) {}
  S.b1 = 'John Sample'; S.b2 = 'Mary Sample'; S.borrower = 'John Sample';
})()`);
const PT = page('calcTotals()'), WSJ = page('JSON.stringify(S)');
ok('the generated calculator gives the page\'s totals for the same file', (() => { const F = MTIncomeCalc.file(JSON.parse(WSJ)); return near(F.totals.income, PT.income) && near(F.totals.pitia, PT.pitia) && near(F.totals.debts, PT.debts) && near(F.totals.back, PT.back, 1e-9); })(), JSON.stringify(PT));
const wsCheck = (name, st2) => { const who2 = 'Mary Sample';
  const L = D().reqs, a = L.find((r) => r.empName === 'Sample Rides LLC'), b = L.find((r) => r.empName === 'Sample Tax & Accounting');
  ok(name + ': one form per job, each with its borrower', a && b && a.appName === 'John Sample' && b.appName === who2 && a.chk && b.chk, st2 + ' | ' + JSON.stringify(L.map((r) => [r.appName, r.empName, !!r.chk])));
  ok(name + ': the same qualifying income as the calculator, each supported', /Form \d - Sample Rides LLC[^]*Qualifying income: \$4,743\.33 a month[^]*Supported - the loan uses \$4,743\.33/.test(chk()) && /Sample Tax & Accounting[^]*Qualifying income: \$1,500\.00 a month[^]*Supported - the loan uses \$1,500\.00/.test(chk()), chk());
  ok(name + ': the DTI against the agency limit - passes', /housing 33\.64%, total 42\.04% against 50\.00% \(DU: 50% back-end max \(no front-end limit\)\) - passes/.test(chk()), chk().match(/DTI[^]*$/));
};
const resetForms = async () => { form().querySelector('[data-a="voeChkClear"]') && form().querySelector('[data-a="voeChkClear"]').click(); await sleep(500); D().reqs.forEach((r) => { r.empName = ''; r.appName = ''; }); };
await resetForms();
st = await drop(new File([WSJ], 'sample-loan.json', { type: 'application/json' }));
wsCheck('saved Income Calculator file (.json)', st);
// more debt on the same file: over the limit
const W2 = JSON.parse(WSJ); W2.dti.debts.push({ name: 'Loan', amt: 600 });
await resetForms(); st = await drop(new File([JSON.stringify(W2)], 'sample-loan-more-debt.json', { type: 'application/json' }));
const over = ((PT.pitia + PT.debts + 600) / PT.income * 100).toFixed(2);
ok('the same file with $600 more debt is over the limit', chk().indexOf('total ' + over + '% against 50.00%') > 0 && /- over the limit/.test(chk()), over + ' | ' + (chk().match(/DTI[^]*$/) || [''])[0]);
// the calculator's Excel export
await resetForms();
let xl = null; IW.eval('dl = function (b, n) { window.__dlb = b; window.__dln = n; }'); IW.__dlb = null; page('exportWorkbook()'); xl = await until(() => IW.__dlb, 15000);
ok('the calculator makes its Excel workbook', xl && xl.size > 4000, xl && xl.size);
if (xl) { st = await drop(new File([xl], 'sample-loan.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); wsCheck('Excel workbook (.xlsx)', st); }
// the calculator's own Download PDF of its report, with the summary page (pictures of the pages: read by OCR)
await resetForms();
IW.eval('noteReport = function (n, k, b) { window.__rpt = b; }'); IW.HTMLAnchorElement.prototype.click = function () {};
page('(() => { RPT.summary = true; RPT.nmb = false; try { switchTab("report"); } catch (e) {} refreshReport(); })()'); await sleep(1500);
IW.__rpt = null; page('reportPDF()'); const rp = await until(() => IW.__rpt, 90000);
ok('the calculator makes its report PDF', rp && rp.size > 20000, rp && rp.size);
if (rp) { st = await drop(new File([rp], 'income-worksheet.pdf', { type: 'application/pdf' }), 400000); wsCheck('worksheet PDF from the calculator', st); } // 57.46: its report names each job's own borrower

// 6. a VOE dropped on a form that came from a worksheet is checked against the worksheet's figure
st = await drop(await png(form1005(VOE).cv, 'voe-completed.png'));
R = D().reqs.find((r) => r.empName === 'Sample Rides LLC');
ok('a VOE on a worksheet\'s form is checked against the worksheet\'s figure', R && R.chk && R.chk.src === 'voe' && /Supported - the loan uses \$4,743\.33 \(from the worksheet income-worksheet\.pdf\)/.test(chk()), chk().slice(0, 300));

// 7. the check is kept with the draft (not printed) and comes back when the builder is opened again
const keep = JSON.parse(localStorage.getItem('mt.builder.v1') || '{}');
ok('the income check is saved with the draft', JSON.stringify(keep).indexOf('"chk"') > 0 && JSON.stringify(keep).indexOf('voe-completed.png') > 0);
ok('nothing from the worksheets or the VOE is printed on the request', !/4,743|1,500\.00|42\.04|43,500|DU: 50%/.test(text(doc().body)));

// 8. files that are not a VOE, a request or a worksheet
st = await drop(new File(['Grocery list: apples, bread, milk.'], 'notes.txt', { type: 'text/plain' }));
ok('a file that is none of these says so', /nothing on notes\.txt looks like a VOE, a request or an income worksheet/i.test(st), st);
st = await drop(new File(['{"not": "a loan"}'], 'other.json', { type: 'application/json' }));
ok('a .json that is not a saved Income Calculator file says so', /not a saved Income Calculator file/.test(st), st);

// 9. the generated calculator agrees with the page's calcW2 on a spread of jobs
const spread = [
  { mode: 'auto', freq: 'Hourly', rate: 22.5, hours: 32, incomeType: 'irregular', hireDate: '2025-02-01', ytdThru: '2026-09-30', y1: { base: 27000, ot: 3000 }, y2: { base: 30000, ot: 2500, bonus: 1200 } },
  { mode: 'auto', freq: 'Bi-Weekly', rate: 2400, incomeType: 'consistent', hireDate: '2016-01-04', ytdThru: '2026-11-15', y1: { base: 54000, comm: 9000 }, y2: { base: 60000, comm: 14000 }, y3: { base: 58000, comm: 11000 } },
  { mode: 'manual', freq: 'Semi-Monthly', rate: 3100, incomeType: 'consistent', hireDate: '2020-07-15', ytdThru: '2026-06-30', m: { base: 'ytd24', bonus: 'ytd12' }, y1: { base: 37000, bonus: 2000 }, y2: { base: 72000, bonus: 5000 }, y3: { base: 70000, bonus: 4000 } },
  { mode: 'auto', freq: 'Annually', rate: 96000, incomeType: 'consistent', hireDate: '2026-03-01', ytdThru: '2026-10-31', y1: { base: 64000 } },
  { mode: 'auto', freq: 'Weekly', rate: 1150, incomeType: 'irregular', hireDate: '', ytdThru: '', y1: { base: 0 }, y2: { base: 0, other: 6000 } },
];
const diffs = spread.map((x) => { const j = MTIncomeCalc.newW2(); Object.keys(x).forEach((k) => { if (/^(y1|y2|y3|m)$/.test(k)) Object.assign(j[k], x[k]); else j[k] = x[k]; }); const a = MTIncomeCalc.calcW2(j).total, b = pageW2(j).total; return [a, b]; });
ok('assets/income-calc.js gives the same income as income-calculator.html on 5 different jobs', diffs.every(([a, b]) => near(a, b, 1e-6)), JSON.stringify(diffs));

if (SS) Object.assign(SS, keepS);
fr.remove();
const pass = out.filter((o) => o.pass).length;
return JSON.stringify({ summary: `${pass}/${out.length} passed`, fails: out.filter((o) => !o.pass), errors: errs.slice(0, 6) }, null, 1);
