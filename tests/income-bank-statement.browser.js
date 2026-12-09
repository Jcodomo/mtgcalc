// Browser test for 57.52: the Income Calculator's bank statement income calculator (Other Income > Non-QM > Bank statement), with
// sample data only. Run as an async function body in income-calculator.html or income-calculator-standalone.html (e.g. with a
// headless driver):
//   - each period takes its NSF count, total deposits and excluded large, other and additional deposits ("1,200 + 350"), typed
//     into the table; total eligible deposits, the average over the statements, the expense ratio and ownership give the income
//     from bank statements, and with an initial 1003 figure qualifying income is the lower of the two;
//   - the Errors column (exclusions over the deposits, the same period twice, a period with no deposits), missing months, the NSF
//     count, the large-deposit line and the trend; a personal account, ownership and 24 statements;
//   - uploaded statements (text) fill a period each with the NSF / overdraft items, the transfers in, the bank and the last 4
//     digits; the Documents reader sends the same; a file saved before 57.52 still works;
//   - the worksheet (Print calculator) and the Income Report page; the income reaches the calculator's totals;
//   - 57.53: the fixed expense factor table (business type by full-time employees / contractors), co-mingled accounts, the ownership
//     and self-employment checks, and the income worksheet (Export worksheet) in the sections of a lender request form.
// The calculator is put back as it was afterwards.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = []; const ok = (name, cond, info) => { out.push({ name, pass: !!cond, info: String(info == null ? '' : info).slice(0, 260) }); return !!cond; };
const errs = []; addEventListener('error', (e) => errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => errs.push('promise: ' + String((e.reason && (e.reason.message || e.reason)) || '')));
const fire = (e, v) => { const P = e.tagName === 'SELECT' ? HTMLSelectElement.prototype : e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(P, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
const G = (n) => (0, eval)(n), S = G('S');
const txt = (id) => { const e = document.getElementById(id); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
const near = (a, b) => Math.abs(a - b) < 0.006;
const usd = (v) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rows = () => [...document.querySelectorAll('#nqmCard-bank table.nqm-led tbody tr')];
const cellIn = (i, k) => rows()[i].querySelectorAll('input')[k];   // 0 period, 1 NSF, 2 total, 3 large, 4 other, 5 additional
const field = (label) => { const f = [...document.querySelectorAll('#nqmCard-bank .field')].find((x) => x.querySelector('label') && x.querySelector('label').textContent.trim().toLowerCase().startsWith(label.toLowerCase())); return f && f.querySelector('input,select,textarea'); };
const checks = () => [...document.querySelectorAll('#nqmChecks .notice')].map((x) => x.className.replace('notice', '').trim() + ': ' + x.textContent.trim());
async function dropDocs(prefix) {
  try { await new Promise((res) => { const r = indexedDB.open('mtgcalc-docs'); r.onsuccess = () => { const d = r.result; if (!d.objectStoreNames.contains('docs')) { res(); return; } const t = d.transaction('docs', 'readwrite'), s = t.objectStore('docs'); const g = s.getAll(); g.onsuccess = () => { (g.result || []).filter((x) => String(x.id).startsWith(prefix)).forEach((x) => s.delete(x.id)); }; t.oncomplete = res; t.onerror = res; }; r.onerror = res; }); } catch (e) {}
}

if (typeof NQM !== 'object' || !NQM.bank) return { summary: '0/1 passed', results: [{ name: 'NQM is on this page', pass: false, info: 'open the Income Calculator' }] };
const base = JSON.stringify(S.nonqm || null);
G('switchTab')('other'); await sleep(300);
S.nonqm = undefined; NQM.add('bank'); await sleep(400);
ok('the card is the bank statement income calculator', /Bank statement income calculator/i.test(txt('nqmCard-bank')) && rows().length === 12, txt('nqmCard-bank').slice(0, 120));
ok('the table has the calculator\'s columns', ['Period', 'NSF count', 'Total period deposits', 'Excluded large deposits', 'Excluded other deposits', 'Additional excluded deposits', 'Total eligible deposits', 'Errors'].every((h) => [...document.querySelectorAll('#nqmCard-bank table.nqm-led thead th')].some((t) => t.textContent.trim() === h)));

/* ---- 1. typed in: twelve statements of a sample business */
fire(field('Business or borrower name'), 'Sample Rides LLC'); fire(field('Bank name'), 'Sample Bank'); fire(field('Account number'), '1234');
const per = ['Nov 2025', 'Dec 2025', 'Jan 2026', 'Feb 2026', 'Mar 2026', 'Apr 2026', 'May 2026', 'Jun 2026', 'Jul 2026', 'Aug 2026', 'Sep 2026', 'Oct 2026'];
const g = [52000, 61000, 48000, 55000, 70000, 58000, 60500, 49000, 57000, 66000, 62000, 59000];
for (let i = 0; i < 12; i++) {
  fire(cellIn(i, 0), per[i]); fire(cellIn(i, 2), String(g[i]));
  if (i === 3) fire(cellIn(i, 1), '2'); if (i === 9) fire(cellIn(i, 1), '1');
  if (i === 4) fire(cellIn(i, 3), '15,000'); if (i % 3 === 0) fire(cellIn(i, 4), '2500'); if (i === 7) fire(cellIn(i, 5), '1,200 + 350');
}
await sleep(200);
let b = NQM.bank(); const B = S.nonqm.bank;
ok('typed name, bank and account are kept', B.name === 'Sample Rides LLC' && B.bankName === 'Sample Bank' && B.acct === '1234');
ok('periods and the several additional amounts are kept as typed', B.deposits[0].label === 'Nov 2025' && B.deposits[7].add === '1,200 + 350' && b.rows[7].add === 1550, JSON.stringify(B.deposits[7]));
ok('totals: deposits $697,500, large $15,000, other $10,000, additional $1,550', near(b.gross, 697500) && near(b.large, 15000) && near(b.inel, 10000) && near(b.add, 1550), [b.gross, b.large, b.inel, b.add].join(' '));
ok('total eligible $670,950 and the average over 12 statements $55,912.50', near(b.total, 670950) && near(b.avg, 55912.5), b.total + ' ' + b.avg);
ok('income from bank statements: 50% expense ratio, 100% ownership = $27,956.25', near(b.income, 27956.25) && near(b.monthly, 27956.25));
ok('the screen shows the totals row and the results', txt('nqmTGross') === '$697,500.00' && txt('nqmTot') === '$670,950.00' && txt('nqmTNsf') === '3' && txt('nqmAvg') === '$55,912.50' && txt('nqmIncBs') === '$27,956.25' && txt('nqmInc') === '$27,956.25',
  [txt('nqmTGross'), txt('nqmTot'), txt('nqmTNsf'), txt('nqmAvg'), txt('nqmIncBs'), txt('nqmInc')].join(' | '));
ok('each row shows its eligible deposits', txt('nqmNet4') === '$55,000.00' && txt('nqmNet7') === '$47,450.00', txt('nqmNet4') + ' ' + txt('nqmNet7'));
ok('no errors on a clean set of statements', b.errors === 0 && !b.gaps.length && txt('nqmTErr') === '', b.errors + ' ' + txt('nqmTErr'));
let ck = checks();
ok('NSF items are flagged', ck.some((c) => /^warn: 3 NSF \/ overdraft items in 12 months/.test(c)), ck.join(' || '));
ok('the large-deposit line is half the average monthly deposits', ck.some((c) => c.includes(usd(697500 / 12 / 2))), ck.join(' || '));
ok('the trend: last 6 months $57,825.00 against $54,000.00 - up 7.1%', ck.some((c) => /Trend/.test(c) && c.includes('$57,825.00') && c.includes('$54,000.00') && /up 7\.1%/.test(c)), ck.join(' || '));
ok('the income reaches the calculator\'s totals', near(G('calcTotals')().nqm, 27956.25), G('calcTotals')().nqm);

/* ---- 2. the 1003: qualifying income is the lower of the two */
const f1003 = field('Initial monthly income from 1003');
fire(f1003, '25000'); await sleep(60); b = NQM.bank();
ok('1003 lower: qualifying income is the 1003 figure', near(b.monthly, 25000) && b.capped && txt('nqmInc') === '$25,000.00' && /warn/.test(document.getElementById('nqm1003').className) && /more than the \$25,000\.00 on the 1003/.test(txt('nqm1003')), txt('nqm1003'));
fire(f1003, '30000'); await sleep(60); b = NQM.bank();
ok('1003 higher: the statements\' income, flagged as short', near(b.monthly, 27956.25) && /bad/.test(document.getElementById('nqm1003').className) && /\$2,043\.75 less than the \$30,000\.00/.test(txt('nqm1003')), txt('nqm1003'));
fire(f1003, '27956.25'); await sleep(60);
ok('1003 the same: supported', /good/.test(document.getElementById('nqm1003').className), txt('nqm1003'));
fire(f1003, '0'); await sleep(60);
ok('no 1003 figure: the statements alone', near(NQM.bank().monthly, 27956.25) && /lower of the two/.test(txt('nqm1003')));

/* ---- 3. errors */
fire(cellIn(10, 4), '70000'); await sleep(60); b = NQM.bank();
ok('exclusions over the deposits: an error, and the period counts $0', /Excluded deposits are more than the total deposits/.test(txt('nqmErr10')) && near(b.rows[10].net, 0) && txt('nqmTErr') === '1 error', txt('nqmErr10') + ' | ' + txt('nqmTErr'));
fire(cellIn(10, 4), '0');
fire(cellIn(5, 0), 'Mar 2026'); await sleep(60); b = NQM.bank(); ck = checks();
ok('the same period twice is an error, and the missing month is named', /Same period as row 5/.test(txt('nqmErr5')) && ck.some((c) => /^bad: No statement for Apr 2026/.test(c)), txt('nqmErr5') + ' || ' + ck.join(' || '));
fire(cellIn(5, 0), 'April 2026'); await sleep(60);
ok('"April 2026" reads as the same month as "Apr 2026"', NQM.bank().errors === 0 && !NQM.bank().gaps.length);
fire(cellIn(2, 2), '0'); await sleep(60);
ok('a period with no deposits says the average still divides by 12', /No deposits entered - the average still divides by 12/.test(txt('nqmErr2')), txt('nqmErr2'));
fire(cellIn(2, 2), '48000'); await sleep(60);
ok('back to no errors', NQM.bank().errors === 0);

/* ---- 4. personal account, ownership, 24 statements */
fire(field('Business ownership'), '50'); await sleep(60);
ok('50% ownership halves the income', near(NQM.bank().income, 27956.25 / 2));
fire(field('Review type'), 'personal'); await sleep(150); b = NQM.bank();
ok('personal account: no expense ratio, 100% of eligible deposits (times ownership)', b.ratio === 0 && near(b.income, 55912.5 * 0.5) && !field('Expense ratio'), b.income);
fire(field('Review type'), 'fixed'); await sleep(150); fire(field('Business ownership'), '100'); await sleep(60);
fire(field('Number of statements'), '24'); await sleep(200); b = NQM.bank();
ok('24 statements: 24 rows, and the average divides by 24', rows().length === 24 && b.months === 24 && near(b.avg, 670950 / 24), rows().length + ' ' + b.avg);
ok('24 statements with 12 entered: the empty periods are errors', b.errors === 12 && /No deposits entered - the average still divides by 24/.test(txt('nqmErr12')), b.errors);
fire(field('Number of statements'), '12'); await sleep(200);
ok('back to 12', rows().length === 12 && near(NQM.bank().income, 27956.25));

/* ---- 5. comments, the worksheet, the Income Report */
const com = document.getElementById('nqmComments'); fire(com, 'Sample comment line one\nline two'); await sleep(60);
ok('underwriter comments are kept', B.comments === 'Sample comment line one\nline two');
const html = NQM.bankSheet(false), dp = new DOMParser().parseFromString(html, 'text/html');
ok('worksheet: title, name, bank, account and method', /Bank Statement Income Calculator - Business Bank Statements/.test(dp.title + dp.body.textContent) && /Sample Rides LLC/.test(dp.body.textContent) && /Sample Bank/.test(dp.body.textContent) && /Expense ratio/.test(dp.body.textContent));
ok('worksheet: 12 period rows, totals and average', dp.querySelectorAll('table.led tbody tr').length === 12 && /Totals/.test(dp.querySelector('table.led tfoot').textContent) && dp.querySelector('table.led tfoot').textContent.includes('$670,950.00') && dp.querySelector('table.led tfoot').textContent.includes('$55,912.50'));
ok('worksheet: the additional amounts listed, the comments and the notes', dp.body.textContent.includes('$1,200.00 + $350.00') && /Sample comment line one/.test(dp.body.textContent) && dp.querySelectorAll('table.foot li').length === 6 && !/window\.print/.test(html));
ok('worksheet: qualifying monthly income', [...dp.querySelectorAll('table.kv.r tr')].some((r) => /Qualifying monthly income/.test(r.textContent) && r.textContent.includes('$27,956.25')));
const wo = window.open, al = window.alert; let written = '', alerted = '';
window.open = () => ({ document: { write: (h) => { written += h; }, close: () => {} } }); NQM.printBank();
window.open = () => null; window.alert = (m) => { alerted = String(m); }; NQM.printBank(); window.open = wo; window.alert = al;
ok('Print calculator writes the worksheet and prints it; a blocked pop-up says so', /Bank Statement Income Calculator/.test(written) && /window\.print\(\)/.test(written) && /Allow pop-ups/.test(alerted));
let pages = []; try { pages = G('buildReportPages')(); } catch (e) { pages = ['ERR ' + e.message]; }
const pg = pages.map((p) => (typeof p === 'string' ? p : JSON.stringify(p))).find((p) => /Bank Statement Income/.test(p)) || '';
ok('the Income Report page shows the exclusions and the income from bank statements', /Less: excluded large deposits/.test(pg) && /Less: additional excluded deposits/.test(pg) && /Income from bank statements/.test(pg) && pg.includes('$27,956.25'), pg.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 200));

/* ---- 6. uploaded statements (text) */
const stmt = (from, to, dep, extra) => ['CAPITAL ONE', 'Sample Rides LLC', 'Business Checking', 'Account number: XXXXXX1234', 'Statement Period ' + from + ' - ' + to, 'Beginning balance $12,000.00',
  'Total deposits and other credits ' + dep, 'Total withdrawals and debits $40,000.00', 'Ending balance $24,000.00', 'Transactions'].concat(extra).join('\n');
const oct = stmt('10/01/2026', '10/31/2026', '$52,000.00', ['10/05 Mobile deposit 20,000.00', '10/12 Transfer from savings 2,500.00', '10/14 NSF returned item fee 35.00', '10/20 Overdraft fee 35.00', 'Total overdraft fees $70.00', 'Overdraft protection may be available - ask us about it.']);
const sep = stmt('09/01/2026', '09/30/2026', '$48,000.00', ['09/09 Mobile deposit 18,000.00']);
const parsed = NQM.parseBank(oct)[0] || {};
ok('a statement reads: deposits, transfers in, 2 NSF / overdraft items (not the total or the policy line), the bank and the last 4', parsed.label === 'Oct 2026' && parsed.deposits === 52000 && parsed.transfers === 2500 && parsed.nsf === 2 && parsed.bank === 'Capital One' && parsed.last4 === '1234', JSON.stringify(parsed));
S.nonqm = undefined; NQM.add('bank'); await sleep(300);
await NQM.upload('bank', [new File([oct], 'sample-oct.txt', { type: 'text/plain' }), new File([sep], 'sample-sep.txt', { type: 'text/plain' })]); await sleep(300);
const D = S.nonqm.bank.deposits;
ok('upload: one period each, in date order, with the NSF count and transfers', D[0].label === 'Sep 2026' && D[0].gross === 48000 && D[0].nsf === 0 && D[1].label === 'Oct 2026' && D[1].gross === 52000 && D[1].inel === 2500 && D[1].nsf === 2, JSON.stringify(D.slice(0, 2)));
ok('upload: the bank and the last 4 digits fill the empty fields', S.nonqm.bank.bankName === 'Capital One' && S.nonqm.bank.acct === '1234' && field('Bank name').value === 'Capital One', S.nonqm.bank.bankName + ' ' + S.nonqm.bank.acct);
ok('upload: the note lists the NSF items', /2 NSF \/ overdraft items/.test(txt('nqmOcr')) && /Excluded other deposits/.test(txt('nqmOcr')), txt('nqmOcr'));
ok('upload: the table shows them', cellIn(1, 0).value === 'Oct 2026' && cellIn(1, 1).value === '2' && cellIn(1, 4).value === '2500');

/* ---- 7. the Documents reader sends the same */
if (window.MTDocs && MTDocs.extract && MTDocs.send) {
  S.nonqm = undefined; NQM.add('bank'); await sleep(300);
  const doc = MTDocs.extract({ id: 'bstest-1', name: 'bstest-oct.txt', type: 'nqmbank', docType: 'nqmbank', added: Date.now(), text: oct });
  const r = (doc.rows || []).find((x) => x.dest === 'calc:nqm.bank');
  ok('Documents: the row carries the NSF count, the bank and the last 4', r && r.value === 52000 && r.meta && r.meta.nsf === 2 && r.meta.bank === 'Capital One' && r.meta.last4 === '1234' && /2 NSF \/ overdraft items/.test(r.note) && /Excluded other deposits/.test(r.note), JSON.stringify(r));
  MTDocs.send(doc); await sleep(300);
  const d0 = S.nonqm.bank.deposits[0];
  ok('Documents: sent to the calculator', d0.gross === 52000 && d0.inel === 2500 && d0.nsf === 2 && d0.label === 'Oct 2026' && S.nonqm.bank.bankName === 'Capital One' && S.nonqm.bank.acct === '1234', JSON.stringify(d0) + ' ' + S.nonqm.bank.bankName);
  await dropDocs('bstest-');
}

/* ---- 9. 57.53: the fixed expense factor table, co-mingled accounts, ownership and self-employment, the income worksheet */
const prepSaved = localStorage.getItem('mt.nqm.prep'); localStorage.removeItem('mt.nqm.prep');
S.nonqm = undefined; NQM.add('bank'); await sleep(300);
for (let i = 0; i < 12; i++) fire(cellIn(i, 2), '8333.33');
await sleep(100); b = NQM.bank();
ok('no business type chosen: the typed ratio (50%) is used and the table is shown with a prompt', b.factor === null && near(b.ratio, 0.5) && !!document.getElementById('nqmFt') && field('Expense ratio') && checks().some((c) => /Choose the business type/.test(c)), b.ratio);
fire(field('Business type'), 'service'); await sleep(150); fire(field('Full-time employees'), '0-1'); await sleep(150); b = NQM.bank();
ok('service business, 0-1 employees: 30% from the table - $5,833.33 a month on $8,333.33 of average deposits', b.factor === 30 && near(b.income, 5833.331) && txt('nqmIncBs') === '$5,833.33' && !field('Expense ratio') && /^30% from the table/.test(txt('nqmFac')), b.factor + ' ' + b.income);
ok('the table shows the income at every factor', txt('nqmFi-product-1') === '$3,333.33' && txt('nqmFi-realestate-2') === '$1,666.67' && txt('nqmFi-service-0') === '$5,833.33', txt('nqmFi-product-1') + ' ' + txt('nqmFi-realestate-2'));
ok('the chosen cell is marked', document.querySelector('#nqmFt .nqm-fc.on') && document.querySelector('#nqmFt .nqm-fc.on').getAttribute('aria-pressed') === 'true' && document.querySelectorAll('#nqmFt .nqm-fc[aria-pressed="true"]').length === 1);
document.querySelector('#nqmFt [aria-label^="Product business, 2-10"]').click(); await sleep(200); b = NQM.bank();
ok('choosing a cell (product business, 2-10): 60% and $3,333.33 - $2,500 a month less, the selects follow', b.factor === 60 && near(b.income, 3333.332) && S.nonqm.bank.bizType === 'product' && S.nonqm.bank.staff === '2-10' && field('Business type').value === 'product' &&
  document.activeElement && document.activeElement.classList.contains('on'), b.factor + ' ' + (document.activeElement && document.activeElement.className));
ok('the expense check names the factor', checks().some((c) => /Expense factor 60% from the table: product business, 2-10/.test(c)), checks().join(' || '));
fire(field('Review type'), 'comingled'); await sleep(200); b = NQM.bank();
ok('co-mingled account: the table still applies, with a note on personal deposits', b.factor === 60 && checks().some((c) => /Co-mingled account/.test(c)) && !!document.getElementById('nqmFt'));
fire(field('Review type'), 'cpa'); await sleep(200); b = NQM.bank();
ok('CPA / P&L ratio: the table is not used, the typed ratio is', b.factor === null && near(b.ratio, 0.5) && !document.getElementById('nqmFt') && field('Expense ratio'));
fire(field('Review type'), 'personal'); await sleep(200);
ok('personal account: no expense factor', NQM.bank().ratio === 0 && !document.getElementById('nqmFt'));
fire(field('Review type'), 'fixed'); await sleep(200);
ok('back to a business account: the chosen cell is kept', NQM.bank().factor === 60);
fire(field('Business ownership'), '20'); fire(field('Self-employed'), 'lt1'); await sleep(100);
ok('under 25% ownership and under 1 year self-employed are flagged', checks().some((c) => /^warn: 20% ownership/.test(c)) && checks().some((c) => /^warn: Self-employed less than 1 year/.test(c)), checks().join(' || '));
fire(field('Business ownership'), '100'); fire(field('Self-employed'), 'ge1'); await sleep(100);
fire(field('Prepared by'), 'Pat Sample'); fire(field('Company'), 'Sample Mortgage Co'); fire(field('Email / phone'), 'pat@example.com');
[...document.querySelectorAll('.nqm-docs input')].slice(0, 2).forEach((x) => x.click());
fire(document.getElementById('nqmExc'), 'Sample exception request'); await sleep(100);
ok('worksheet details are kept, and who prepared it is remembered for the next file', S.nonqm.bank.prepBy === 'Pat Sample' && S.nonqm.bank.docs.tax && S.nonqm.bank.docs.cpa && !S.nonqm.bank.docs.credit && S.nonqm.bank.exception === 'Sample exception request' &&
  JSON.parse(localStorage.getItem('mt.nqm.prep') || '{}').prepCo === 'Sample Mortgage Co');
const ws = NQM.incomeSheet(false), wd = new DOMParser().parseFromString(ws, 'text/html'), wt = wd.body.textContent;
ok('income worksheet: six sections, as a request form', wd.querySelectorAll('.ws-bar').length === 6 && ['I. Prepared by', 'II. Applicant information', 'III. Income analysis', 'IV. Documents in the file', 'V. Exception request', 'VI. Comments'].every((h) => wt.includes(h)) && /Bank Statement Income Worksheet/.test(wd.title));
ok('income worksheet: the boxes ticked - 12 months, business account, product, 2-10, at least 1 year', (() => { const on = [...wd.querySelectorAll('.cb.on')].map((x) => x.parentNode.textContent.trim());
  return on.includes('12 or') && on.includes('Business') && on.includes('Product') && on.includes('Yes') && !on.includes('Service') && on.includes('2 years of tax returns') && on.includes('CPA / tax preparer letter') && !on.includes('Credit report'); })(),
  [...wd.querySelectorAll('.cb.on')].map((x) => x.parentNode.textContent.trim()).join(' | '));
ok('income worksheet: the factor table with the chosen cell, and the calculation', wd.querySelector('.ws-ft td.on') && /60%/.test(wd.querySelector('.ws-ft td.on').textContent) && /\$3,333\.33/.test(wd.querySelector('.ws-ft td.on').textContent) &&
  wd.querySelector('.ws-calc tr.fin').textContent.includes('$3,333.33') && /Less: expense factor 60% \(from the table\)/.test(wt));
ok('income worksheet: prepared by, the exception request, and the month-by-month calculator on a landscape page', /Sample Mortgage Co/.test(wt) && /Sample exception request/.test(wt) && wd.querySelectorAll('.land table.led tbody tr').length === 12 &&
  /@page land\{size:letter landscape/.test(ws) && /\.land\{page:land/.test(ws) && !/window\.print/.test(ws));
written = ''; alerted = '';
window.open = () => ({ document: { write: (h) => { written += h; }, close: () => {} } }); NQM.exportBank();
window.open = () => null; window.alert = (m) => { alerted = String(m); }; NQM.exportBank(); window.open = wo; window.alert = al;
ok('Export worksheet writes the worksheet and prints it; a blocked pop-up says so', /Bank Statement Income Worksheet/.test(written) && /window\.print\(\)/.test(written) && /Allow pop-ups to export/.test(alerted));
pages = []; try { pages = G('buildReportPages')(); } catch (e) { pages = ['ERR ' + e.message]; }
const pg2 = pages.map((p) => (typeof p === 'string' ? p : JSON.stringify(p))).find((p) => /Bank Statement Income/.test(p)) || '';
ok('the Income Report names the table cell', /from the table: product business, 2-10 full-time employees/.test(pg2));
if (prepSaved == null) localStorage.removeItem('mt.nqm.prep'); else localStorage.setItem('mt.nqm.prep', prepSaved);

/* ---- 8. a file saved before 57.52 */
S.nonqm = undefined; NQM.add('bank'); await sleep(200);
S.nonqm.bank.deposits = Array.from({ length: 24 }, (_, i) => (i < 12 ? { gross: 10000 + i * 1000, inel: 500 } : { gross: 0, inel: 0 }));
delete S.nonqm.bank.name; delete S.nonqm.bank.f1003; delete S.nonqm.bank.comments;
let threw = ''; try { NQM.render(); G('RECALC')(); } catch (e) { threw = e.message; } await sleep(200); b = NQM.bank();
ok('an older file still works: no periods, NSF or exclusions saved', !threw && near(b.total, 12 * 10000 + 66 * 1000 - 12 * 500) && b.errors === 0 && rows().length === 12 && cellIn(0, 0).value === '' && cellIn(0, 1).value === '0', threw || b.total);
ok('an older file prints', /Month 1/.test(NQM.bankSheet(false)) && /Month 1/.test(NQM.incomeSheet(false)));
ok('an older file keeps its typed expense ratio', NQM.bank().factor === null && near(NQM.bank().ratio, 0.5));

S.nonqm = base === 'null' ? undefined : JSON.parse(base); try { NQM.render(); G('RECALC')(); } catch (e) {}
ok('no page errors', !errs.length, errs.join(' | '));
return { summary: out.filter((x) => x.pass).length + '/' + out.length + ' passed', results: out };
