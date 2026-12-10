// Browser test for 57.45: the Document Builder's VOE request (sample data only). Run as an async function body in
// full-suite.html (e.g. with a headless driver):
//   - it is listed with its three layouts (57.57: the lender income worksheet), starts from the Income Calculator's jobs and your saved details;
//   - Part I (items 1 to 7) carries the lender, employer, applicant, date and loan number;
//   - Parts II to IV print blank: no typed value appears there, the form has no inputs for them, and no signature line
//     exists on the applicant's item 8 or the employer's item 26;
//   - a signature goes only on the lender's item 3 (and the cover letter), cannot be dragged, and the page cannot be typed on;
//   - one page per employer (fits on one sheet at full size), a cover letter in front of each, the item 8 wording,
//     and Download PDF.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = []; const ok = (name, cond, info) => { out.push({ name, pass: !!cond, info: String(info == null ? '' : info).slice(0, 220) }); return !!cond; };
const errs = []; addEventListener('error', (e) => errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => errs.push('promise: ' + String((e.reason && (e.reason.message || e.reason)) || '')));
window.print = () => {};
const blobs = []; const oc = URL.createObjectURL; URL.createObjectURL = function (b) { blobs.push(b); return oc.apply(URL, arguments); };
const ac = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) return; return ac.apply(this, arguments); };
const fire = (e, v) => { const proto = e.tagName === 'SELECT' ? HTMLSelectElement.prototype : e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  if (e.type === 'checkbox') e.checked = !!v; else Object.getOwnPropertyDescriptor(proto, 'value').set.call(e, v);
  e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
const doc = () => { const f = document.getElementById('mtBframe'); return f && f.contentDocument; };
const form = () => document.querySelector('#mtB .mb-form');
const until = async (fn, ms = 6000) => { const t = performance.now(); while (performance.now() - t < ms) { const v = fn(); if (v) return v; await sleep(60); } return null; };
const setK = async (k, v, ms = 450) => { const e = form().querySelector(`[data-b="voe"][data-k="${k}"]`); if (!e) return false; fire(e, v); await sleep(ms); return true; };
const setF = async (i, f, v, ms = 350) => { const e = form().querySelector(`[data-b="voe"][data-list="reqs"][data-i="${i}"][data-f="${f}"]`); if (!e) return false; fire(e, v); await sleep(ms); return true; };
const text = (el) => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
// a box on the form by its item number ("7." -> the cell or box whose label starts "7. ")
const item = (pg, no) => { const i = [...pg.querySelectorAll('table.vg i')].find((x) => x.textContent.startsWith(no + '. ')); return i && i.parentElement; };
const after = (pg, label) => { const parts = [...pg.querySelectorAll('.vp')]; const p = parts.find((x) => x.textContent.startsWith(label)); let t = ''; let n = p; while (n) { t += ' ' + n.textContent; n = n.nextElementSibling; } return t; };

// sample details, a sample job in the Income Calculator and a sample signature, before the builder starts the draft
localStorage.removeItem('mt.builder.v1');
localStorage.setItem('mt.build.profile.v1', JSON.stringify({ company: 'Sample Lending LLC', companyAddr1: '100 Sample Avenue', companyAddr2: 'Sampletown, NY 11000', processor: 'Jane Sample', procPhone: '(555) 010-0100', procEmail: 'jane@sample.test', lenderFax: '(555) 010-0101' }));
// the page's own Income Calculator state (a top-level S on full-suite.html), put back once the draft is made
const SS = (() => { try { return (0, eval)('S'); } catch (e) { return null; } })(), JOBS = { b1: 'John Sample', b2: 'Mary Sample', w2: [{ employer: 'Sample Rides LLC', b: 1, use: true }, { employer: 'Sample Tax & Accounting', b: 2, use: true }] };
const keepS = SS && { b1: SS.b1, b2: SS.b2, w2: SS.w2 }; if (SS) Object.assign(SS, JOBS); else window.S = JOBS;
const c = document.createElement('canvas'); c.width = 300; c.height = 80; const g = c.getContext('2d'); g.strokeStyle = '#111'; g.lineWidth = 4; g.beginPath(); g.moveTo(10, 50); g.bezierCurveTo(80, 0, 140, 90, 290, 20); g.stroke();
const SIG = { id: 'svoe1', label: 'Jane Sample', kind: 'draw', type: 'signature', png: c.toDataURL('image/png'), w: 300, h: 80, at: Date.now(), meta: {} };
localStorage.setItem('mt.sign.v1', JSON.stringify([SIG]));

await MTBuild.open('voe'); await sleep(1400);
if (SS) Object.assign(SS, keepS); else delete window.S;
await until(() => window.MTSign, 8000);
const cat = MTBuild.catalog().find((x) => x.type === 'voe');
ok('VOE request is in the document list with three layouts (the request, the cover letter and the lender income worksheet)', cat && cat.styles.length === 3 && cat.styles[2][0] === 'worksheet' && /VOE request/.test(cat.label), cat && cat.label);
ok('VOE request has its own button in the builder', [...document.querySelectorAll('#mtB .mb-nav button')].some((b) => /VOE request/.test(b.textContent)));
const D0 = MTBuild.drafts().voe;
ok('one form per Income Calculator job, each with its borrower', D0.reqs.length === 2 && D0.reqs[0].empName === 'Sample Rides LLC' && D0.reqs[0].appName === 'John Sample' && D0.reqs[1].appName === 'Mary Sample', JSON.stringify(D0.reqs.map((r) => [r.appName, r.empName])));
ok('item 5 is left blank for the signer unless a date is typed', D0.date === '');
ok('lender details come from your saved details (processor sends it)', D0.company === 'Sample Lending LLC' && D0.sender === 'Jane Sample' && D0.senderTitle === 'Loan Processor' && D0.senderFax === '(555) 010-0101', [D0.company, D0.sender, D0.senderTitle].join(' | '));

// Part I
await setF(1, 'empName', ''); form().querySelectorAll('[data-a="rm"][data-list="reqs"]')[1].click(); await sleep(700);
ok('Remove takes a form off', MTBuild.drafts().voe.reqs.length === 1);
await setF(0, 'appAddr', '12 Sample Lane, Sampletown, NY 11000'); await setF(0, 'appId', 'E-1001');
await setF(0, 'empAttn', 'Human Resources'); await setF(0, 'empAddr1', '200 Sample Road'); await setF(0, 'empAddr2', 'Sampletown, NY 11001'); await setF(0, 'empPhone', '(555) 020-0200');
await setK('date', '12/8/2026'); await setK('loanNumber', 'SAMPLE-0001', 900);
let D = doc(), pgs = [...D.querySelectorAll('.pg')];
ok('one page for one employer', pgs.length === 1, pgs.length);
let P = pgs[0];
ok('title and Privacy Act notice', /Request for Verification of Employment/.test(text(P.querySelector('.vt'))) && /Privacy Act Notice/.test(text(P)));
ok('item 1 names the employer and its address', /Sample Rides LLC/.test(text(item(P, 1))) && /Attn: Human Resources/.test(text(item(P, 1))) && /200 Sample Road/.test(text(item(P, 1))), text(item(P, 1)));
const t2 = text(item(P, 2)), at = (x) => t2.indexOf(x);
ok('item 2: your name, then the lender, address, phone and fax', at('Jane Sample') > 0 && at('Jane Sample') < at('Sample Lending LLC') && at('Sample Lending LLC') < at('100 Sample Avenue') && /Fax \(555\) 010-0101/.test(t2), t2);
ok('the loan number heads the page', text(P.querySelector('.vt span')) === 'SAMPLE-0001', text(P.querySelector('.vt')));
ok('your certification that it went straight to the employer', /I certify that this verification has been sent directly to the employer/.test(text(P)));
await setK('oCertify', false, 800);
ok('the certification line can be left off', !/I certify that this verification/.test(text(doc().querySelector('.pg'))));
await setK('oCertify', true, 800); P = doc().querySelector('.pg');
ok('item 4 title, item 5 date, item 6 loan number', /Loan Processor/.test(text(item(P, 4))) && /12\/8\/2026/.test(text(item(P, 5))) && /SAMPLE-0001/.test(text(item(P, 6))), [text(item(P, 4)), text(item(P, 5)), text(item(P, 6))].join(' | '));
ok('item 7 applicant, address and employee number', /John Sample/.test(text(item(P, 7))) && /12 Sample Lane/.test(text(item(P, 7))) && /Employee no\. E-1001/.test(text(item(P, 7))), text(item(P, 7)));
ok('item 8 is left for the applicant to sign', text(item(P, 8)) === '8. Signature of Applicant', text(item(P, 8)));

// Parts II to IV print blank
const typed = ['John Sample', 'Sample Rides', 'Sample Lending', 'Jane Sample', '12 Sample Lane', '200 Sample Road', 'SAMPLE-0001', 'E-1001', '12/8/2026', 'Loan Processor'];
const rest = after(P, 'Part II');
ok('nothing typed appears in Parts II to IV', rest.length > 400 && !typed.some((t) => rest.includes(t)), typed.filter((t) => rest.includes(t)).join(', '));
const nums = [9, 10, 11, 15, 16, 17, 18, 19, 20, 21, 22, 24, 25, 26, 27, 28, 29, 30];
ok('the employer\'s boxes hold only their printed labels', nums.every((n) => { const td = item(P, n); return td && text(td) === text(td.querySelector(':scope > i')); }), nums.filter((n) => { const td = item(P, n); return !td || text(td) !== text(td.querySelector(':scope > i')); }).join(','));
ok('items 12A, 12B, 13, 14 and 23 are empty blanks ($, check boxes, lines)', ['12A', '12B', 13, 14, 23].every((n) => { const td = item(P, n); return td && !/\d{2,}|Sample/.test(text(td).replace(/^\S+\. /, '').replace(/20_+|Thru _+/g, '')); }));
const keys = [...form().querySelectorAll('[data-b="voe"]')].map((e) => e.getAttribute('data-k') || e.getAttribute('data-f')).filter((k) => k && !/^esig/.test(k));   // the Signatures panel's own settings aside
const PART1 = ['style', 'date', 'loanNumber', 'auth', 'authText', 'company', 'companyAddr1', 'companyAddr2', 'sender', 'senderTitle', 'senderPhone', 'senderFax', 'senderEmail', 'appName', 'appId', 'appAddr', 'appAddr2', 'empName', 'empAttn', 'empPhone', 'empAddr1', 'empAddr2', 'empFax', 'empEmail', 'dueBy', 'returnVia', 'coverText', 'oPrivacy', 'oInstr', 'oCertify', 'oFill', 'footerLeft', 'footerRight', 'reqs', 'sentOn', 'followUp', 'gotOn'];   // 57.48: sent / follow up / received - tracking shown on screen, never printed
/* 57.49: oFill only turns on blank PDF fields the employer types into - the builder still fills nothing in Parts II to IV */
ok('the form has no inputs for the employer\'s parts', keys.length > 20 && keys.every((k) => PART1.includes(k)), keys.filter((k) => !PART1.includes(k)).join(','));

// signatures: only the lender's item 3
let rows = [...form().querySelectorAll('#mtBsigs .esl > div')].filter((r) => /^\d+\. /.test(r.textContent));
ok('the Signatures list has one line: item 3, the lender', rows.length === 1 && /3\. Signature of Lender/.test(rows[0].textContent), rows.map((r) => r.textContent.slice(0, 40)).join(' / '));
fire(form().querySelector('#mtBsigs select[data-a="esig"]'), 'svoe1'); await sleep(1200);
D = doc(); P = D.querySelector('.pg');
const im = D.querySelector('img.esig');
ok('the signature is drawn in item 3', im && im.closest('td') === item(P, 3), im ? text(im.closest('td')).slice(0, 40) : 'no image');
ok('no signature in item 8 or item 26', !item(P, 8).querySelector('img') && !item(P, 26).querySelector('img'));
const E0 = JSON.stringify(MTBuild.drafts().voe.esigs[0]);
const r0 = im.getBoundingClientRect(); im.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r0.left + 5, clientY: r0.top + 5, pointerId: 1 }));
im.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: r0.left + 200, clientY: r0.top + 500, pointerId: 1 })); im.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 })); await sleep(500);
const E1 = MTBuild.drafts().voe.esigs[0];
ok('the signature cannot be dragged off item 3', JSON.stringify(E1) === E0 && !(+E1.dx || +E1.dy) && D.defaultView.getComputedStyle(im).cursor !== 'move', JSON.stringify(E1));
const peb = document.querySelector('#mtB [data-a="pageEdit"]');
peb.click(); await sleep(300);
ok('Edit on page is off for the VOE request', peb.disabled && doc().designMode !== 'on', [peb.disabled, doc().designMode].join(' '));

// item 8 wording, instructions
await setK('auth', 'attached', 900);
D = doc(); P = D.querySelector('.pg');
ok('item 8 refers to the attached authorization', /See attached borrower's authorization/.test(text(item(P, 8))), text(item(P, 8)));
ok('the instructions keep the wording printed on the form (item 8 itself says the authorization is attached)', /Lender – Complete items 1 through 7\. Have applicant complete item 8\. Forward directly to employer named in item 1\./.test(text(P)), text(P).match(/Instructions[^]{0,160}/));
await setK('authText', 'See signed borrower authorization dated 12/1/2026', 900);
ok('item 8 wording can be changed', /dated 12\/1\/2026/.test(text(item(doc().querySelector('.pg'), 8))));
await setK('auth', 'sign', 900);

// fits on one page at full size
const fitTxt = text(document.getElementById('mtBfit'));
const fw = doc().querySelector('.pg .fitw');
ok('the form fits on one sheet at full size', /Fits on one page\./.test(fitTxt) && !fw.style.transform, fitTxt);

// a second employer, cover letters
form().querySelector('[data-a="add"][data-list="reqs"]').click(); await sleep(700);
await setF(1, 'appName', 'Mary Sample'); await setF(1, 'empName', '3 Sample Group LLC'); await setF(1, 'empAddr1', '300 Sample Street'); await setF(1, 'empAddr2', 'Sampletown, NY 11002', 900);
pgs = [...doc().querySelectorAll('.pg')];
ok('+ Add an employer gives a second form', pgs.length === 2 && /3 Sample Group LLC/.test(text(item(pgs[1], 1))) && /Mary Sample/.test(text(item(pgs[1], 7))), pgs.length);
await setK('style', 'cover', 1200);
pgs = [...doc().querySelectorAll('.pg')];
ok('Cover letter layout: a letter in front of each form', pgs.length === 4 && pgs[0].classList.contains('v5cv') && pgs[1].classList.contains('v5pg') && pgs[2].classList.contains('v5cv'), pgs.map((p) => p.className).join(' / '));
const L1 = text(pgs[0]);
ok('the letter is addressed to the employer about the applicant', /RE: Verification of employment - John Sample, employee no\. E-1001/.test(L1) && /Dear Human Resources:/.test(L1) && /Loan number: SAMPLE-0001/.test(L1), L1.slice(0, 200));
ok('the letter asks for Parts II or III and IV, straight back to the lender', /Please complete Part II \(present employment\) or Part III \(previous employment\)/.test(L1) && /Please do not send it through the applicant/.test(L1) && /Enclosure: Request for Verification of Employment/.test(L1));
rows = [...form().querySelectorAll('#mtBsigs .esl > div')].filter((r) => /^\d+\. /.test(r.textContent));
ok('Signatures: the letter and item 3 of each form, nothing else', rows.length === 4 && rows.every((r) => /Cover letter|3\. Signature of Lender/.test(r.textContent)), rows.map((r) => r.textContent.slice(0, 44)).join(' / '));
await setK('dueBy', '12/15/2026'); await setK('returnVia', 'email', 700);
ok('return-by date and method in the letter', /return it directly to me by December 15, 2026 by email/.test(text(doc().querySelector('.pg'))), text(doc().querySelector('.pg')).match(/return it[^.]*/));
await setK('coverText', 'Please verify the employment of {applicant} with {employer}.\n\nThank you, {lender}.', 900);
ok('custom wording fills in the names', /verify the employment of John Sample with Sample Rides LLC\./.test(text(doc().querySelector('.pg'))) && /Thank you, Sample Lending LLC\./.test(text(doc().querySelector('.pg'))));
await setK('coverText', '', 500); await setK('style', 'form', 1000);

// an address suggestion picked for an employer fills that employer's street and city line (the picker is stubbed: no network)
if (window.MTAddr && MTAddr.attach) {
  const orig = MTAddr.attach; let pick = null;
  MTAddr.attach = (el, o) => { if (el.getAttribute('data-f') === 'empAddr1' && el.getAttribute('data-i') === '1') pick = o && o.onPick; };
  await setK('auth', 'attached', 500); await setK('auth', 'sign', 700); MTAddr.attach = orig;
  if (pick) { pick({ street: '400 Sample Way', city: 'Sampletown', state: 'New York', stateAbbr: 'NY', zip: '11003', cityLine: 'Sampletown, NY 11003', line: '400 Sample Way, Sampletown, NY 11003' }); await sleep(900); }
  const R = MTBuild.drafts().voe.reqs;
  ok("an address suggestion fills that employer's street and city line", pick && R[1].empAddr1 === '400 Sample Way' && R[1].empAddr2 === 'Sampletown, NY 11003' && R[0].empAddr1 === '200 Sample Road' && /400 Sample Way/.test(text(item(doc().querySelectorAll('.pg')[1], 1))), JSON.stringify([R[1].empAddr1, R[1].empAddr2]));
} else ok('address suggestions available on this page', false, 'no MTAddr');

// × on item 3 takes the line off and keeps the box's label
rows = [...form().querySelectorAll('#mtBsigs .esl > div')].filter((r) => /^\d+\. /.test(r.textContent));
form().querySelector('[data-a="sigOff"][data-i="0"]').click(); await sleep(900);
P = doc().querySelector('.pg');
ok('× on item 3 takes the line off and keeps the label', !item(P, 3).querySelector('.sl') && text(item(P, 3)).startsWith('3. Signature of Lender'), text(item(P, 3)));
form().querySelector('[data-a="sigOn"]').click(); await sleep(700);

// Download PDF
blobs.length = 0; document.querySelector('#mtB [data-a="pdf"]').click();
const pdf = await until(() => blobs.find((b) => b && b.type === 'application/pdf'), 30000);
ok('Download PDF makes a PDF', pdf && pdf.size > 800, pdf ? pdf.size : 'no pdf');
const pass = out.filter((o) => o.pass).length;
return JSON.stringify({ summary: `${pass}/${out.length} passed`, fails: out.filter((o) => !o.pass), errors: errs.slice(0, 6) }, null, 1);
