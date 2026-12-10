// Browser test for 57.57: the VOE request's lender income worksheet (sample data only). Run as an async function body in
// full-suite.html (e.g. with a headless driver).
//   - the Layout box offers the worksheet beside the Form 1005 layout and the cover letter;
//   - the worksheet prints the mini calculator's figures - the job, each year's earnings, the averages, the method used, the
//     qualifying income (the Income Calculator's own calcW2), the income the loan uses and the result - one page per form;
//   - it says it is the lender's page, not a verification and not part of Form 1005, and has no fillable fields;
//   - the request itself (Form 1005 layout) still prints Part I only, and Email the employer will not go out with the worksheet.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = []; const ok = (name, cond, info) => { out.push({ name, pass: !!cond, info: String(info == null ? '' : info).slice(0, 260) }); return !!cond; };
const errs = []; addEventListener('error', (e) => errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => errs.push('promise: ' + String((e.reason && (e.reason.message || e.reason)) || '')));
const fire = (e, v) => { const P = e.tagName === 'SELECT' ? HTMLSelectElement.prototype : e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(P, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
const until = async (fn, ms = 6000) => { const t = performance.now(); while (performance.now() - t < ms) { const v = fn(); if (v) return v; await sleep(80); } return null; };
const form = () => document.querySelector('#mtB .mb-form');
const doc = () => { const f = document.getElementById('mtBframe'); return f && f.contentDocument; };
const text = (el) => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
const D = () => MTBuild.drafts().voe;
const usd = (v) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const vj = (i, k, f) => form().querySelector('[data-vj="' + i + ':' + k + '"][data-jf="' + f + '"]');
const rq = (i, f) => form().querySelector('[data-b="voe"][data-list="reqs"][data-i="' + i + '"][data-f="' + f + '"]');
const fld = (f) => form().querySelector('[data-b="voe"][data-k="' + f + '"]');
const pages = (cls) => [...doc().querySelectorAll('.pg' + (cls ? '.' + cls : ''))];
const waitDoc = async (fn, ms = 5000) => { await sleep(350); return until(() => { try { return fn(); } catch (e) { return null; } }, ms); };

// the page's own Income Calculator state (full-suite.html), emptied for the test and put back at the end
const SS = (() => { try { return (0, eval)('S'); } catch (e) { return null; } })();
const keepS = SS && JSON.parse(JSON.stringify({ w2: SS.w2, dti: SS.dti, b1: SS.b1, b2: SS.b2, file: SS.file }));
if (SS) { SS.w2 = []; SS.dti = { pi: 0, taxes: 0, ins: 0, hoa: 0, mi: 0, otherHousing: 0, debts: [] }; SS.b1 = ''; SS.b2 = ''; SS.file = ''; }
localStorage.removeItem('mt.builder.v1');
localStorage.setItem('mt.build.profile.v1', JSON.stringify({ company: 'Sample Lending LLC', companyAddr1: '100 Sample Avenue', companyAddr2: 'Sampletown, NY 11000', processor: 'Jane Sample', procPhone: '(555) 010-0100' }));
await MTBuild.open('voe'); await sleep(1400);

const sel = fld('style');
ok('the Layout box offers the lender income worksheet beside the Form 1005 layout and the cover letter', sel && [...sel.options].map((o) => o.value).join(',') === 'form,cover,worksheet' && /Lender income worksheet/.test(sel.options[2].textContent) && /not sent to the employer/.test(sel.options[2].textContent),
  sel && [...sel.options].map((o) => o.value + '=' + o.textContent).join(' | '));

// a form worked out by hand: Part I and the mini calculator
fire(rq(0, 'empName'), 'Sample Academy Charter School'); fire(rq(0, 'appName'), 'Mary Sample'); fire(fld('loanNumber'), 'SAMPLE-0042'); await sleep(400);
form().querySelector('[data-a="voeCalc"][data-i="0"]').click(); await until(() => vj(0, 0, 'rate'), 6000);
await until(() => window.MTIncomeCalc, 6000);
const set = [['jobTitle', 'Teacher'], ['freq', 'Annually'], ['rate', '62,400'], ['hireDate', '6/1/2019'], ['ytdThru', '11/20/2026'],
  ['y1.base', '56,900'], ['y2.base', '61,200'], ['y3.base', '59,800'], ['y1.ot', '1,250'], ['y2.ot', '1,400'], ['y3.ot', '1,300']];
for (const [f, v] of set) { fire(vj(0, 0, f), v); await sleep(60); }
fire(rq(0, 'incUsed'), '5,000'); await sleep(600);
const IC = window.MTIncomeCalc, mkJob = (o) => Object.assign(IC.newW2(), { mode: 'auto', freq: 'Annually', rate: 0, hours: 0, hireDate: '', ytdThru: '' }, o);
const z = { comm: 0, bonus: 0, other: 0, unre: 0 };
const want = IC.calcW2(mkJob({ freq: 'Annually', rate: 62400, hireDate: '2019-06-01', ytdThru: '2026-11-20', y1: Object.assign({ base: 56900, ot: 1250 }, z), y2: Object.assign({ base: 61200, ot: 1400 }, z), y3: Object.assign({ base: 59800, ot: 1300 }, z) }));

// the request: Part I only, as before
await waitDoc(() => pages('v5pg').length === 1);
let pt = text(doc().body);
ok('Form 1005 layout: the request prints Part I and none of the figures', pages('v5pg').length === 1 && !pages('v5ws').length && /Mary Sample/.test(pt) && !/56,900|61,200|59,800|62,400|Teacher|Lender Income Worksheet/.test(pt), pt.slice(0, 140));

// the worksheet
fire(fld('style'), 'worksheet');
await waitDoc(() => pages('v5ws').length === 1 && /Lender Income Worksheet/.test(text(doc().body)));
pt = text(doc().body);
ok('Worksheet layout: one worksheet page, and no Form 1005 page', pages('v5ws').length === 1 && !pages('v5pg').length && !pages('v5cv').length, pages().map((p) => p.className).join(' | '));
ok('it says it is the lender\'s page - not a verification, not part of Form 1005, not sent with the request',
  /Lender Income Worksheet/.test(pt) && /It is not a verification of employment and is not part of Form 1005/.test(pt) && /do not send it with the request/.test(pt) && /for the loan file, not sent to the employer/.test(pt), pt.slice(0, 300));
ok('it has no fillable fields and no Part II', !doc().querySelector('[data-ff]') && !/Part II|Verification of Present Employment/.test(pt));
ok('the file: borrower, employer and loan number', /Borrower\s*Mary Sample/.test(pt) && /Employer\s*Sample Academy Charter School/.test(pt) && /Loan number\s*SAMPLE-0042/.test(pt), pt.slice(0, 400));
ok('the job: position, pay, hire date and year to date through', /Position\s*Teacher/.test(pt) && /Pay\s*\$62,400\.00 annually/.test(pt) && /Hire date\s*6\/1\/2019/.test(pt) && /Year to date through\s*11\/20\/2026/.test(pt) && /Base pay a month\s*\$5,200\.00/.test(pt), (pt.match(/Position[^]{0,320}/) || [''])[0]);
const t1 = doc().querySelector('.v5ws table.wt1'), heads = t1 ? [...t1.querySelectorAll('thead th')].map(text) : [];
const rowOf = (tb, lab) => { const r = tb && [...tb.querySelectorAll('tbody tr')].find((x) => text(x.querySelector('th')).startsWith(lab)); return r ? [...r.querySelectorAll('td')].map(text) : null; };
ok('gross earnings: each year by type, with the years as headings', heads.join('|') === 'Income|YTD 2026|2025|2024' && (rowOf(t1, 'Base earnings') || []).join('|') === '$56,900.00|$61,200.00|$59,800.00' && (rowOf(t1, 'Overtime') || []).join('|') === '$1,250.00|$1,400.00|$1,300.00' && (rowOf(t1, 'Total') || []).join('|') === '$58,150.00|$62,600.00|$61,100.00',
  heads.join('|') + ' / ' + JSON.stringify([rowOf(t1, 'Base earnings'), rowOf(t1, 'Overtime'), rowOf(t1, 'Total')]));
const t2 = doc().querySelector('.v5ws table.wt2'), METH = { current: 'Current base pay', ytd: 'YTD average', ytd12: 'YTD + prior year', ytd24: 'YTD + 2 prior years', none: 'Not used' };
const b2 = rowOf(t2, 'Base') || [], o2 = rowOf(t2, 'Overtime') || [];
ok('monthly income: the averages, the method used and the amount for each type, as the Income Calculator works them out',
  b2[0] === usd(want.comp.base.ytd) && b2[1] === usd(want.comp.base.a12) && b2[2] === usd(want.comp.base.a24) && b2[3] === METH[want.comp.base.rec] && b2[4] === usd(want.parts.base) &&
  o2[3] === METH[want.comp.ot.rec] && o2[4] === (want.parts.ot ? usd(want.parts.ot) : '-'), JSON.stringify([b2, o2, want.comp.base.rec, want.comp.ot.rec]));
ok('the qualifying income is the Income Calculator\'s own figure', (rowOf(t2, 'Qualifying income') || []).pop() === usd(want.total) && new RegExp('Qualifying income\\s*' + usd(want.total).replace(/[$.]/g, '\\$&') + ' a month').test(text(doc().querySelector('.v5ws .wsum'))), usd(want.total) + ' | ' + text(doc().querySelector('.v5ws .wsum')));
const diff = want.total - 5000;
ok('the income the loan uses and the result', /Income the loan uses\s*\$5,000\.00 a month/.test(pt) && (diff >= -0.5 ? new RegExp('Result\\s*Supported').test(pt) : new RegExp('Result\\s*Short by').test(pt)), (pt.match(/Income the loan uses[^]{0,120}/) || [''])[0]);
ok('where the figures came from, and the worksheet\'s note', /Figures typed by the lender\./.test(pt) && pt.indexOf(want.wsNote) >= 0, want.wsNote);
ok('a line for who prepared it and the date', /Prepared by - Jane Sample, Loan Processor, Sample Lending LLC/.test(pt) && doc().querySelectorAll('.v5ws .ws9 .sl').length === 2, (pt.match(/Prepared by[^]{0,80}/) || [''])[0]);
ok('the summary counts one page', /Pages\s*1(?!\d)/.test(text(document.getElementById('mtBvoe'))), text(document.getElementById('mtBvoe')).slice(0, 120));
ok('the form says the page is the worksheet, not the request', /The page shows the lender income worksheet/.test(text(form())));

// a method chosen for each type, with an override
fire(vj(0, 0, 'mode'), 'manual'); await sleep(500);
fire(vj(0, 0, 'c.ot'), '100'); await sleep(700);
await waitDoc(() => /Lender's override/.test(text(doc().body)));
const o3 = rowOf(doc().querySelector('.v5ws table.wt2'), 'Overtime') || [];
ok('a method chosen by hand, and an override, print as chosen', /Method\s*Chosen for each income type/.test(text(doc().body)) && o3[3] === 'Lender\'s override' && o3[4] === '$100.00', JSON.stringify(o3));
fire(vj(0, 0, 'notes'), 'Overtime expected to continue per the employer.'); await sleep(600);
await waitDoc(() => /Notes: Overtime expected to continue/.test(text(doc().body)));
ok('the job\'s notes print on the worksheet', /Notes: Overtime expected to continue per the employer\./.test(text(doc().body)));

// a second form: a page each
form().querySelector('[data-a="add"][data-b="voe"][data-list="reqs"]').click(); await sleep(600);
fire(rq(1, 'empName'), 'Sample Learning Co'); fire(rq(1, 'appName'), 'John Sample'); await sleep(300);
form().querySelector('[data-a="voeCalc"][data-i="1"]').click(); await until(() => vj(1, 0, 'rate'), 4000);
fire(vj(1, 0, 'freq'), 'Hourly'); fire(vj(1, 0, 'rate'), '25'); fire(vj(1, 0, 'hours'), '20'); await sleep(700);
await waitDoc(() => pages('v5ws').length === 2);
const p2 = pages('v5ws')[1] ? text(pages('v5ws')[1]) : '';
ok('a second form gets its own page, with its own borrower, employer and pay', pages('v5ws').length === 2 && /Borrower\s*John Sample/.test(p2) && /Employer\s*Sample Learning Co/.test(p2) && /Pay\s*\$25\.00 hourly, 20 hours a week/.test(p2) && /The income the loan uses was not entered/.test(p2), p2.slice(0, 300));
ok('the summary counts two pages', /Pages\s*2(?!\d)/.test(text(document.getElementById('mtBvoe'))));

// Email the employer does not go out with the worksheet
const clicked = []; const keepClick = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (/^mailto:/.test(this.href)) { clicked.push(this.href); return; } return keepClick.call(this); };
form().querySelector('[data-a="voeMail"][data-i="0"]').click(); await sleep(500);
ok('Email the employer with the worksheet showing: no email, and a note to set the layout back', !clicked.length && /not sent to the employer: set the layout to the Form 1005 layout/.test(text(document.getElementById('mtBvoefile'))), text(document.getElementById('mtBvoefile')));

// back to the request
fire(fld('style'), 'form');
await waitDoc(() => pages('v5pg').length === 2 && !pages('v5ws').length);
pt = text(doc().body);
ok('back on the Form 1005 layout: two requests, Part I only, none of the worksheet', pages('v5pg').length === 2 && !pages('v5ws').length && !/62,400|56,900|Lender Income Worksheet|Teacher|Overtime expected/.test(pt), pages().map((p) => p.className).join(' | '));
form().querySelector('[data-a="voeMail"][data-i="0"]').click(); await sleep(400);
ok('and Email the employer works again', clicked.length === 1 && /mailto:/.test(clicked[0]));
HTMLAnchorElement.prototype.click = keepClick;

// no income worked out: the worksheet says so
form().querySelector('[data-a="voeChkClear"]').click(); await sleep(600);
fire(fld('style'), 'worksheet');
await waitDoc(() => /No income has been worked out yet/.test(text(doc().body)));
ok('with no income worked out, the worksheet says how to fill it', pages('v5ws').length === 1 && /No income has been worked out yet/.test(text(doc().body)));
fire(fld('style'), 'form'); await sleep(500);

if (SS && keepS) Object.assign(SS, keepS);
localStorage.removeItem('mt.builder.v1');
return JSON.stringify({ summary: out.filter((x) => x.pass).length + '/' + out.length + ' passed', fails: out.filter((x) => !x.pass), errors: errs }, null, 1);
