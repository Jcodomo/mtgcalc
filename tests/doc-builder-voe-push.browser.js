// Browser test for 57.48: the VOE request and the Income Calculator, both ways (sample data only). Run as an async function body
// in income-calculator.html (e.g. with a headless driver). Every document is made by the test as a PDF with a text layer.
//   - the W-2 tab's "Fill out VOE request" button opens the request with one form per job: employer and applicant (Part I) filled
//     in, the calculator's figures in the income check, none of them on the printed request;
//   - a completed Form 1005 dropped later is compared with the calculator line by line; the rest of the VOE is read into the job:
//     item 10 (title), 13 (military pay), 14 (Yes / No boxes drawn on the page), 18 and 19 (last raise), 20 (remarks), Part III
//     (previous job) and Part IV (name, title, phone, date, and whether the signature box has ink in it), with warnings;
//   - the mini calculator has every part of the Employment Record (borrower, title, longevity, once-a-year bonus, YTD choice,
//     differentials, swing time, retro pay, Auto or Choose for each, override amounts, notes) and ticks for each job and income
//     type; its figure is always the Income Calculator's own calcW2;
//   - "Send the ticked jobs to the Income Calculator" puts them on the W-2 tab (replacing, not duplicating), and on a page without
//     the calculator they wait in this browser;
//   - tracking (sent, follow up, received) and "Email the employer" are on screen only.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = []; const ok = (name, cond, info) => { out.push({ name, pass: !!cond, info: String(info == null ? '' : info).slice(0, 300) }); return !!cond; };
const errs = []; addEventListener('error', (e) => errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => errs.push('promise: ' + String((e.reason && (e.reason.message || e.reason)) || '')));
const fire = (e, v) => { const P = e.tagName === 'SELECT' ? HTMLSelectElement.prototype : e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(P, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
const tick = (e, on) => { e.checked = on; e.dispatchEvent(new Event('change', { bubbles: true })); };
const until = async (fn, ms = 6000) => { const t = performance.now(); while (performance.now() - t < ms) { const v = fn(); if (v) return v; await sleep(80); } return null; };
const form = () => document.querySelector('#mtB .mb-form');
const doc = () => { const f = document.getElementById('mtBframe'); return f && f.contentDocument; };
const text = (el) => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
const chk = () => text(document.getElementById('mtBvoeChk'));
const D = () => MTBuild.drafts().voe;
const usd = (v) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const status = (id = 'mtBvoefile') => text(document.getElementById(id));
const q = (i, f) => form().querySelector('[data-b="voe"][data-list="reqs"][data-i="' + i + '"][data-f="' + f + '"]');
const vj = (i, k, f) => form().querySelector('[data-vj="' + i + ':' + k + '"][data-jf="' + f + '"]');
const res = (i, k) => text(document.getElementById('mtBvoeR' + i + '_' + k));
const click = async (sel, ms = 900) => { const b = form().querySelector(sel); if (b) b.click(); await sleep(ms); return !!b; };
const drop = async (file, ms = 120000) => {
  const s0 = document.getElementById('mtBvoefile'); if (s0) s0.textContent = '';
  const inp = form().querySelector('input[type=file][data-a="voefile"]'); const dt = new DataTransfer(); dt.items.add(file); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(250); const st = await until(() => { const s = document.getElementById('mtBvoefile'); return s && !/^Reading/.test(s.textContent) && s.textContent.trim() ? s.textContent : null; }, ms);
  await sleep(700); return st || '';
};
const today = () => { const d = new Date(); return (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear(); };

/* a PDF with a text layer, in points with y from the top (the baseline is y + 0.8 x size); draw = lines in the same units */
const pdf = (pages, name) => {
  const esc = (s) => String(s).replace(/[\\()]/g, (m) => '\\' + m), objs = ['<< /Type /Catalog /Pages 2 0 R >>', null], kids = [];
  pages.forEach((pg) => {
    const c = pg.items.map((t) => 'BT /F1 ' + (t.sz || 7.5).toFixed(1) + ' Tf ' + t.x.toFixed(1) + ' ' + (792 - t.y - (t.sz || 7.5) * 0.8).toFixed(1) + ' Td (' + esc(t.s) + ') Tj ET')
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

/* a whole Form 1005 completed by the employer: Part II with item 14's boxes, items 16 to 20, Part III and Part IV with the
   cell rules a printed form has (and a rule to sign on); X marks and the signature are drawn on the page, not typed */
const completed1005 = (o) => {
  const I = (s, x, y, sz) => ({ s, x, y, sz }), items = [], draw = [];
  const L = (s, x, y) => items.push(I(s, x, y, 7.5)), V = (s, x, y, sz = 10) => { if (s) items.push(I(s, x, y, sz)); };
  const box = (x, y, on) => { const bx = x - 13.5, by = y - 0.5; draw.push([bx, by, bx + 8, by], [bx + 8, by, bx + 8, by + 8], [bx + 8, by + 8, bx, by + 8], [bx, by + 8, bx, by]); if (on) draw.push([bx + 1, by + 1, bx + 7, by + 7], [bx + 7, by + 1, bx + 1, by + 7]); };
  items.push(I('Request for Verification of Employment', 36, 35, 14)); V('SAMPLE-0042', 520, 39);
  L('Part I - Request', 36, 118); L('1.', 36, 132); L('To (Name and address of employer)', 47, 132); L('2.', 301, 132); L('From (Name and address of lender)', 311, 132);
  ['Sample Academy Charter School', '100 Sample Blvd', 'Sampletown, NY 11000'].forEach((s, i) => V(s, 47, 143 + i * 11));
  ['Pat Sample', 'Sample Mortgage Co', '300 Sample Blvd. Ste. 4', 'Sampleville, NY 11002'].forEach((s, i) => V(s, 311, 143 + i * 11));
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
  L('$', 36, 381); L('13.', 300, 341); L('For Military Personnel Only', 315, 341); L('14.', 429, 340); L('If Overtime or Bonus is Applicable, Is', 442, 340); L('Its Continuance Likely?', 442, 348);
  L('Overtime', 442, 359); L('Yes', 499, 359); L('No', 536, 359); box(499, 359, o.otCont === 'yes'); box(536, 359, o.otCont === 'no');
  L('Bonus', 442, 369); L('Yes', 499, 369); L('No', 536, 369); box(499, 369, o.bonusCont === 'yes'); box(536, 369, o.bonusCont === 'no');
  L('Pay Grade', 300, 355); L('Type', 300, 369); L('Monthly Amount', 365, 369); L('Base Pay', 300, 382); L('15.', 429, 382); L('If paid hourly - average hours per week', 444, 382);
  L('12B.', 128, 393); L('Gross', 148, 393); L('Earnings', 173, 393); L('Rations', 299, 394); V(o.rations, 380, 394, 9);
  L('Type', 36, 406); L('Year To Date', 104, 406); L('Past Year', 169, 406); L('Past Year', 234, 406); L('Flight or Hazard', 300, 406); L('16.', 429, 406); L("Date of applicant's next pay increase", 444, 406);
  L('Base Pay', 36, 424); L('Thru', 104, 418); L('Clothing', 300, 424); L('Overtime', 36, 442); L('Quarters', 300, 442); L('17.', 429, 442); L('Projected amount of next pay increase', 444, 442);
  L('Commissions', 36, 454); L('Pro Pay', 300, 454); L('Bonus', 36, 472); L('Overseas or', 300, 468); L('18.', 429, 466); L("Date of applicant's last pay increase", 444, 466);
  L('Total', 36, 496); L('19.', 429, 490); L('Amount of last pay increase', 444, 490);
  L('20.', 36, 514); L('Remarks (If employee was off work for any length of time, please indicate time period and reason)', 51, 514);
  items.push(I('Part III - Verification of Previous Employment', 36, 550, 10));
  L('21.', 36, 563); L('Date Hired', 51, 563); L('23.', 175, 563); L('Salary/Wage at Termination Per (Year) (Month) (Week)', 190, 563);
  L('22.', 36, 587); L('Date Terminated', 51, 587); L('Base', 190, 587); L('Overtime', 300, 587); L('Commissions', 400, 587); L('Bonus', 498, 587);
  L('24.', 36, 611); L('Reason for Leaving', 51, 611); L('25.', 301, 611); L('Position Held', 316, 611);
  items.push(I('Part IV - Authorized Signature - Federal statutes provide severe penalties for any fraud, intentional misrepresentation, or criminal connivance or conspiracy.', 36, 636, 7.5));
  L('26.', 36, 666); L('Signature of Employer', 51, 666); L('27.', 292, 666); L('Title (Please print or type)', 307, 666); L('28.', 461, 666); L('Date', 476, 666);
  L('29.', 36, 693); L('Please print or type name signed in Item 26.', 51, 693); L('30.', 292, 693); L('Phone No.', 307, 693); items.push(I('Fannie Mae Form 1005', 460, 722, 7));
  draw.push([33, 660, 580, 660], [33, 689, 580, 689], [33, 716, 580, 716], [288, 660, 288, 716], [457, 660, 457, 689], [51, 684, 286, 684]);   // cells, and the rule to sign on
  if (o.signed) [[66, 684], [80, 677], [94, 685], [108, 677.5], [124, 683], [140, 678], [162, 684], [188, 679]].reduce((a, b) => { draw.push([a[0], a[1], b[0], b[1]]); return b; });
  /* the employer's answers */
  V(o.hire, 63, 323, 11); V(o.position, 265, 325, 11); V('Good', 412, 325); V(o.rate, 46, 376, 11); V(o.hours, 515, 393);
  V(o.thru, 122, 416, 8); V(o.y1b, 102, 423); V(o.y2b, 169, 423); V(o.y3b, 234, 423); V(o.y1o, 102, 441); V(o.y2o, 169, 441); V(o.y3o, 234, 441); V(o.tot, 102, 495);
  V(o.nextDate, 451, 418, 9); V(o.lastDate, 451, 477, 9); V(o.lastAmt, 451, 501, 9);
  V('Paid biweekly over 26 pay periods.', 47, 529, 9);
  if (o.prev) { V('01/05/2015', 60, 573, 9); V('05/30/2019', 60, 597, 9); V('48,000.00', 212, 587, 9); V('2,000.00', 340, 587, 9); V('Moved to a new school', 60, 621, 9); V('Teaching Assistant', 330, 621, 9); }
  V(o.ivTitle, 307, 676, 9); V(o.ivDate, 476, 676, 9); V(o.ivName, 51, 703, 9); V(o.ivPhone, 307, 703, 9);
  return pdf([{ items, draw }], o.name);
};

// the calculator's own state: two jobs, two borrowers
const SS = (0, eval)('S'), newW2 = (0, eval)('newW2'), IC0 = () => window.MTIncomeCalc;
const yr = (o) => Object.assign({ base: 0, ot: 0, comm: 0, bonus: 0, other: 0, unre: 0 }, o);
const j1 = Object.assign(newW2(), { employer: 'Sample Academy Charter School', b: 1, jobTitle: 'Teacher', mode: 'auto', freq: 'Annually', rate: 60000, hours: 40, hireDate: '2019-06-01', ytdThru: '2026-10-31',
  y1: yr({ base: 50000, ot: 1000 }), y2: yr({ base: 60000, ot: 1400 }), y3: yr({ base: 58000, ot: 1300 }) });
const j2 = Object.assign(newW2(), { employer: 'Sample Rides LLC', b: 2, mode: 'auto', freq: 'Hourly', rate: 25, hours: 20, hireDate: '2020-02-01', ytdThru: '2026-10-31',
  y1: yr({ base: 21000 }), y2: yr({ base: 26000 }), y3: yr({ base: 25000 }) });
SS.w2 = [j1, j2]; SS.b1 = 'Mary Sample'; SS.b2 = 'John Sample'; document.getElementById('b1Name').value = 'Mary Sample'; document.getElementById('b2Name').value = 'John Sample';
(0, eval)('renderW2(); RECALC();');
localStorage.removeItem('mt.builder.v1'); localStorage.removeItem('mt.voe.pending');
localStorage.setItem('mt.build.profile.v1', JSON.stringify({ company: 'Sample Lending LLC', companyAddr1: '100 Sample Avenue', companyAddr2: 'Sampletown, NY 11000', processor: 'Jane Sample', procPhone: '(555) 010-0100', procEmail: 'jane@sample-lending.test' }));

// 1. the W-2 tab's button fills out the request from the calculator
const calcBtn = document.querySelector('#panel-w2 button[onclick*="fromCalc"]');
ok('the W-2 tab has a "Fill out VOE request" button', calcBtn && /Fill out VOE request/.test(calcBtn.textContent), calcBtn && calcBtn.textContent);
calcBtn.click();
await until(() => document.querySelector('#mtB.open') && document.getElementById('mtBvoefile') && /Income Calculator/.test(status()), 15000);
await until(() => window.MTIncomeCalc && document.getElementById('mtBvoeR1_0') && res(1, 0), 10000); await sleep(600);
let R0 = D().reqs[0], R1 = D().reqs[1];
ok('one form per job: employer and applicant (Part I) from the calculator', D().reqs.length === 2 && R0.empName === 'Sample Academy Charter School' && R0.appName === 'Mary Sample' && R1.empName === 'Sample Rides LLC' && R1.appName === 'John Sample', JSON.stringify(D().reqs.map((r) => [r.empName, r.appName])));
ok('the calculator\'s jobs are in the income check, kept to compare with a VOE', R0.chk && R0.chk.src === 'calc' && R0.cmp && R0.cmp.src === 'calc' && R0.chk.job.rate === 60000 && R1.chk.job.freq === 'Hourly', JSON.stringify([R0.chk && R0.chk.src, R0.cmp && R0.cmp.src]));
ok('the button says what it filled in', /Filled in from the Income Calculator: 2 jobs/.test(status()) && /not printed/.test(status()), status());
ok('the income check says the income is from the Income Calculator and is supported', /from the Income Calculator/.test(chk()) && /Supported/.test(chk()), chk().slice(0, 200));
ok('the mini calculator shows the calculator\'s job - title, pay, borrower', vj(0, 0, 'jobTitle').value === 'Teacher' && vj(0, 0, 'rate').value === '60,000' && vj(1, 0, 'b').value === '2' && /John Sample/.test(vj(1, 0, 'b').selectedOptions[0].textContent), [vj(0, 0, 'jobTitle').value, vj(0, 0, 'rate').value, vj(1, 0, 'b').value].join(' | '));
let page = text(doc().body);
ok('nothing from the calculator is printed on the request', page.length > 800 && !/60,000|50,000|Teacher/.test(page) && /Sample Academy Charter School/.test(page), page.slice(0, 120));

// 2. the VOE comes back: compared with the calculator, and the rest of it read
let st = await drop(completed1005({ name: 'voe-back.pdf', tick: 'Annual', hire: '06/01/2019', position: 'Teacher', rate: '62,400.00', hours: '40', thru: '11/20/2026', y1b: '56,900.00', y2b: '61,200.00', y3b: '59,800.00', y1o: '1,250.00', y2o: '1,400.00', y3o: '1,300.00', tot: '58,150.00',
  otCont: 'no', rations: '350.00', lastDate: '11/24/2026', lastAmt: '+$2,400 / Annual', ivTitle: 'HR Manager', ivName: 'Pat Sample', ivPhone: '555-010-0300' }));
await until(() => res(0, 0), 8000); await sleep(400);
R0 = D().reqs[0]; let J = R0.chk && R0.chk.job;
ok('the VOE goes to the same form (the employer it names)', D().reqs.length === 2 && R0.chk.src === 'voe' && J.rate === 62400, D().reqs.length + ' ' + (R0.chk && R0.chk.src));
ok('item 10: the present position is the job title', J.jobTitle === 'Teacher', J.jobTitle);
ok('item 14: overtime "No" (a drawn X) leaves overtime out - Choose for each, overtime Not used', J.mode === 'manual' && J.m.ot === 'none' && J.m.base && J.m.base !== 'none' && /item 14 says overtime is not likely to continue/.test(st), J.mode + ' ' + JSON.stringify(J.m) + ' | ' + st.slice(0, 160));
ok('items 18 and 19: the last raise is read, and flagged as after the year-to-date date', /Last pay increase \(items 18 and 19\): 11\/24\/2026, \+\$2,400 \/ Annual/.test(J.notes) && /last pay increase \(item 18, 11\/24\/2026\) is after the year-to-date date \(11\/20\/2026\)/.test(st), J.notes);
ok('item 13: military pay goes into the notes, with a warning', /Military pay \(item 13\): Rations \$350\.00/.test(J.notes) && /item 13 shows military pay \(\$350\.00 a month\)/.test(st), J.notes);
ok('item 20: the remarks go into the notes', /Remarks \(item 20\): Paid biweekly over 26 pay periods\./.test(J.notes), J.notes);
ok('Part IV: name, title and phone read; no date and a blank signature box are flagged', /Part IV: completed by Pat Sample, HR Manager, \(555\) 010-0300, not dated, signature box blank/.test(J.notes) && /signature box \(item 26\) looks blank/.test(st) && /did not date the VOE \(item 28\)/.test(st), J.notes.split('\n').pop() + ' | ' + st.slice(-260));
ok('a 12B total that matches its lines is not flagged', !/12B total/.test(st), st.slice(0, 120));
ok('the status says the rest went into the notes', /in the job's notes/.test(st), st.slice(0, 200));
const cmp = document.querySelector('#mtBvoeChk .vcmpw');
ok('the calculator and the VOE side by side, differences counted', cmp && /Income Calculator compared with the voe: \d+ differences/i.test(text(cmp.querySelector('summary'))) && cmp.open, cmp && text(cmp.querySelector('summary')));
const difRows = cmp ? [...cmp.querySelectorAll('tr.dif th')].map((th) => th.textContent) : [];
ok('the base pay, dates and year to date are marked as different, with the difference', difRows.includes('Base pay a month (from the rate)') && difRows.includes('Year to date through') && difRows.includes('YTD base earnings') && [...cmp.querySelector('tr.dif').children].map((c) => c.textContent).join(' ') === 'Base pay a month (from the rate) $5,000.00 $5,200.00 +$200.00', difRows.join(', '));
ok('the comparison says the calculator\'s figures are not put on the request', /not put on the request/.test(text(cmp)));
page = text(doc().body);
ok('still nothing of the VOE or the calculator on the printed request', !/62,400|60,000|Teacher|HR Manager/.test(page), '');

// 3. a signed, dated VOE, overtime "Yes", Part III filled in, a 12B total that does not add up
st = await drop(completed1005({ name: 'voe-signed.pdf', tick: 'Annual', hire: '06/01/2019', position: 'Teacher', rate: '62,400.00', hours: '40', thru: '11/20/2026', y1b: '56,900.00', y2b: '61,200.00', y3b: '59,800.00', y1o: '1,250.00', y2o: '1,400.00', y3o: '1,300.00', tot: '60,000.00',
  otCont: 'yes', prev: true, signed: true, ivDate: '11/25/2026', ivTitle: 'HR Manager', ivName: 'Pat Sample', ivPhone: '555-010-0300' }));
await until(() => res(0, 0), 8000); await sleep(400);
J = D().reqs[0].chk.job;
ok('Part IV signed and dated: noted, and no signature or date warning', /dated 11\/25\/2026, signed/.test(J.notes) && !/signature box/.test(st) && !/did not date/.test(st), J.notes.split('\n').pop() + ' | ' + st.slice(-200));
ok('item 14 "Yes": overtime stays in (Auto)', J.mode === 'auto' && /Likely to continue \(item 14\): overtime Yes/.test(J.notes), J.mode + ' | ' + J.notes);
ok('Part III: the previous job is read into the notes, with a warning', /Previous employment \(Part III\): Teaching Assistant; hired 1\/5\/2015; left 5\/30\/2019; base \$48,000\.00, overtime \$2,000\.00; reason: Moved to a new school/.test(J.notes) && /Part III \(previous employment\) is filled in/.test(st), J.notes);
ok('a 12B total that does not match its lines is flagged', /the 12B total does not match its lines \(year to date\)/.test(st), st.slice(0, 300));

// 4. the mini calculator: every part of the Employment Record, ticks, methods - always the calculator's own figure
const IC = IC0(), want = () => IC.calcW2(Object.assign(IC.newW2(), JSON.parse(JSON.stringify(D().reqs[0].chk.job)))).total;
const same = () => res(0, 0).indexOf('Qualifying income: ' + usd(want())) >= 0;
ok('every Employment Record field is in the mini calculator', ['b', 'jobTitle', 'incomeType', 'freq', 'rate', 'hours', 'longevity', 'bonusAnnual', 'baseChoice', 'hireDate', 'ytdThru', 'mode', 'y1.base', 'y2.ot', 'y3.comm', 'y1.bonus', 'y1.other', 'y1.diff', 'y2.swing', 'y1.retro', 'notes', 'use', 'use.base', 'use.ot', 'use.comm', 'use.bonus', 'use.other'].every((f) => vj(0, 0, f)),
  ['b', 'jobTitle', 'longevity', 'bonusAnnual', 'baseChoice', 'mode', 'y1.diff', 'y2.swing', 'y1.retro', 'notes', 'use', 'use.ot'].filter((f) => !vj(0, 0, f)).join(','));
ok('the overtime tick is on (Auto counts it)', vj(0, 0, 'use.ot').checked && vj(0, 0, 'use.base').checked, '');
tick(vj(0, 0, 'use.ot'), false); await sleep(900);
J = D().reqs[0].chk.job;
ok('unticking overtime: Choose for each, overtime Not used, the figure without it', J.mode === 'manual' && J.m.ot === 'none' && vj(0, 0, 'mode').value === 'manual' && !vj(0, 0, 'use.ot').checked && same() && /Overtime is not counted - unticked or set to Not used/.test(res(0, 0)), JSON.stringify(J.m) + ' | ' + res(0, 0).slice(0, 160));
tick(vj(0, 0, 'use.ot'), true); await sleep(900);
J = D().reqs[0].chk.job;
ok('ticking it again counts overtime by an average', ['ytd', 'ytd12', 'ytd24'].includes(J.m.ot) && same(), J.m.ot);
fire(vj(0, 0, 'c.base'), '5,100'); await sleep(500);
J = D().reqs[0].chk.job;
ok('typing an override amount picks Override and uses it', J.m.base === 'custom' && J.c.base === 5100 && vj(0, 0, 'm.base').value === 'custom' && same(), JSON.stringify([J.m.base, J.c.base]));
fire(vj(0, 0, 'm.base'), 'current'); await sleep(500);
ok('the method list shows each method\'s amount', /Current base pay - \$5,200\.00/.test(vj(0, 0, 'm.base').selectedOptions[0].textContent) && same(), vj(0, 0, 'm.base').selectedOptions[0].textContent);
fire(vj(0, 0, 'longevity'), '1,200'); await sleep(400); fire(vj(0, 0, 'y1.diff'), '600'); fire(vj(0, 0, 'y2.diff'), '700'); fire(vj(0, 0, 'y3.diff'), '650'); fire(vj(0, 0, 'y1.swing'), '120'); await sleep(400); fire(vj(0, 0, 'y1.retro'), '900'); await sleep(500);
J = D().reqs[0].chk.job;
ok('longevity, differentials, swing time and retro pay go into the job and the figure', J.longevity === 1200 && J.y1.diff === 600 && J.y3.diff === 650 && J.y1.swing === 120 && J.y1.retro === 900 && same(), JSON.stringify([J.longevity, J.y1.diff, J.y1.swing, J.y1.retro]) + ' ' + res(0, 0).slice(0, 80));
fire(vj(0, 0, 'bonusAnnual'), '1'); await sleep(900); fire(vj(0, 0, 'baseChoice'), 'ytd'); await sleep(400); fire(vj(0, 0, 'b'), '2'); await sleep(300); fire(vj(0, 0, 'b'), '1'); await sleep(300);
fire(vj(0, 0, 'notes'), 'Sample note: raise confirmed with HR.'); await sleep(300);
J = D().reqs[0].chk.job;
ok('the once-a-year bonus, the YTD choice, the borrower and the notes are kept', J.bonusAnnual === true && J.baseChoice === 'ytd' && J.b === 1 && J.notes === 'Sample note: raise confirmed with HR.' && same(), JSON.stringify([J.bonusAnnual, J.baseChoice, J.b, J.notes]));
await click('[data-a="voeRec"][data-i="0:0"]');
J = D().reqs[0].chk.job; const recs = IC.calcW2(Object.assign(IC.newW2(), JSON.parse(JSON.stringify(Object.assign({}, J, { mode: 'auto' }))))).comp;
ok('"Use the recommended methods" sets each method to the worksheet\'s', ['base', 'ot', 'comm', 'bonus', 'other'].every((k) => J.m[k] === recs[k].rec) && same(), JSON.stringify(J.m));
fire(vj(0, 0, 'mode'), 'auto'); await sleep(900);
ok('back to Auto', D().reqs[0].chk.job.mode === 'auto' && !form().querySelector('[data-vj="0:0"][data-jf="m.base"]') && same(), D().reqs[0].chk.job.mode);
tick(vj(1, 0, 'use'), false); await sleep(700);
ok('"Use this job" unticked: the job is shown as not counted', D().reqs[1].chk.job.use === false && vj(1, 0, 'use').closest('.vcalc').classList.contains('off') && /Not counted - "Use this job" is unticked/.test(chk()) && /Not used/.test(res(1, 0)), chk().slice(-300));

// 5. send the ticked jobs to the Income Calculator
await click('[data-a="voeToCalc"]', 900);
ok('only the ticked job goes - it replaces the calculator\'s record for that employer, nothing is duplicated', SS.w2.length === 2 && SS.w2[0].employer === 'Sample Academy Charter School' && SS.w2[0].rate === 62400 && SS.w2[0].longevity === 1200 && SS.w2[0].y1.diff === 600 && SS.w2[0].bonusAnnual === true && /raise confirmed/.test(SS.w2[0].notes) && SS.w2[1].rate === 25,
  JSON.stringify(SS.w2.map((w) => [w.employer, w.rate, w.longevity])));
ok('the status says what was sent', /Sent to the Income Calculator's W-2 tab: 1 updated/.test(status('mtBvoeToCalc')), status('mtBvoeToCalc'));
tick(vj(1, 0, 'use'), true); await sleep(600);
SS.b1 = ''; document.getElementById('b1Name').value = '';
await click('[data-a="voeToCalc"]', 900); await click('[data-a="voeToCalc"]', 900);
ok('sending again updates the same records (still 2), and a blank borrower name is filled in from the form', SS.w2.length === 2 && SS.w2[1].employer === 'Sample Rides LLC' && SS.b1 === 'Mary Sample' && document.getElementById('b1Name').value === 'Mary Sample' && /2 updated/.test(status('mtBvoeToCalc')),
  SS.w2.length + ' ' + SS.b1 + ' ' + status('mtBvoeToCalc'));
ok('the W-2 tab shows the job sent', /Sample Academy Charter School/.test(document.getElementById('w2List').innerHTML) && [...document.querySelectorAll('#w2List input')].some((i) => i.value === 'Teacher'), '');
await until(() => /they match/.test(chk()), 3000);
ok('the comparison now matches - the calculator holds the VOE\'s figures', /Income Calculator compared with the voe: they match/i.test(chk()), (chk().match(/Income Calculator compared[^:]*: [a-z0-9 ]+/i) || [''])[0]);
/* on a page without the calculator (the Full Suite), they wait in this browser */
window.mortgageSuite = { store: {} };
await click('[data-a="voeToCalc"]', 700);
const pend = JSON.parse(localStorage.getItem('mt.voe.pending') || 'null');
ok('on a page without the calculator the jobs wait, with a link to the Income Calculator', pend && pend.jobs.length === 2 && pend.jobs[0].job.employer === 'Sample Academy Charter School' && pend.jobs[0].app === 'Mary Sample' && !!form().querySelector('#mtBvoeToCalc a[href="income-calculator.html"]'), status('mtBvoeToCalc'));
delete window.mortgageSuite; localStorage.removeItem('mt.voe.pending');

// 6. tracking and email - on screen only
await click('[data-a="voeSent"][data-i="0"]');
const R = D().reqs[0];
ok('Mark sent today: the date, a follow-up three business days later, the status', R.sentOn === today() && !!R.followUp && /^Sent .* - follow up /.test(text(document.getElementById('mtBvoeT0'))), R.sentOn + ' ' + R.followUp + ' ' + text(document.getElementById('mtBvoeT0')));
fire(q(0, 'followUp'), '1/2/2026'); await sleep(700);
ok('a follow-up date gone by is overdue, and the summary says to follow up', /\(overdue\)/.test(text(document.getElementById('mtBvoeT0'))) && /Follow up now: form 1 \(Sample Academy Charter School\)/.test(text(document.getElementById('mtBvoe'))), text(document.getElementById('mtBvoeT0')));
fire(q(0, 'gotOn'), '1/9/2026'); await sleep(700);
ok('received', /^Received 1\/9\/2026/.test(text(document.getElementById('mtBvoeT0'))) && /Received\s*1/.test(text(document.getElementById('mtBvoe'))), text(document.getElementById('mtBvoeT0')));
page = text(doc().body);
ok('tracking is not printed', !/follow up|Received|1\/9\/2026|1\/2\/2026/i.test(page), '');
fire(q(0, 'empEmail'), 'hr@sample-academy.test'); await sleep(300);
let mail = ''; const oc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (/^mailto:/.test(this.href)) mail = this.href; else oc.call(this); };
await click('[data-a="voeMail"][data-i="0"]', 400); HTMLAnchorElement.prototype.click = oc;
const md = decodeURIComponent(mail);
ok('Email the employer: To, subject with the applicant, the letter and the sender', /^mailto:hr@sample-academy\.test\?subject=Verification of employment - Mary Sample/.test(md) && /has applied for a mortgage loan with Sample Lending LLC/.test(md) && /The Request for Verification of Employment is attached\./.test(md) && /Jane Sample/.test(md), md.slice(0, 200));

// 7. Fill from the Income Calculator inside the builder keeps a VOE already read
await click('[data-a="voeFromCalc"]', 900);
ok('Fill from the Income Calculator updates Part I and the comparison, and keeps the VOE read', /Filled in from the Income Calculator: 2 jobs/.test(status()) && D().reqs[0].chk.src === 'voe' && D().reqs[0].cmp.src === 'calc' && D().reqs[1].chk.src === 'calc', status());

ok('no script errors', !errs.length, errs.join(' | '));
return { summary: out.filter((x) => x.pass).length + '/' + out.length + ' passed', fails: out.filter((x) => !x.pass), errors: errs };
