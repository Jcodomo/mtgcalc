// Browser test for 57.43: the CPA / tax preparer letter reads a whole letter written for the client, with its IRS e-file
// acknowledgements (Form 9325) behind it, and has a "Centered letterhead" style in that letter's look (sample data only).
// Run as an async function body in full-suite.html (e.g. with a headless driver):
//   - MTBuild.parseCpaLetter: a firm name set over two lines and a legal name under it, a floor line between the street and
//     the city, phone, email (never the IRS website), the client on the "Re:" line, the preparer under the sign-off, how the
//     business files and since when, the statements the letter makes, its closing sentence, and the tax years on the
//     acknowledgements; an older letterhead (name, CPA, suite, fax, website, PTIN) still reads; acknowledgements alone give
//     the taxpayers and the years;
//   - the drop box: a text file for this client fills the client's facts too; a letter about someone else gives only the
//     preparer's details; a picture of the letter is read with OCR;
//   - the Centered letterhead style draws the letter in that look, in "I" and "We", and the new statements print in the
//     other styles; Download PDF makes a PDF.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = []; const ok = (name, cond, info) => { out.push({ name, pass: !!cond, info: String(info == null ? '' : info).slice(0, 260) }); return !!cond; };
const errs = []; addEventListener('error', (e) => errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => errs.push('promise: ' + String((e.reason && (e.reason.message || e.reason)) || '')));
window.print = () => {};
const blobs = []; const oc = URL.createObjectURL; URL.createObjectURL = function (b) { blobs.push(b); return oc.apply(URL, arguments); };
const ac = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) return; return ac.apply(this, arguments); };
const fire = (e, v) => { const proto = e.tagName === 'SELECT' ? HTMLSelectElement.prototype : e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  if (e.type === 'checkbox') e.checked = !!v; else Object.getOwnPropertyDescriptor(proto, 'value').set.call(e, v);
  e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
const doc = () => document.getElementById('mtBframe').contentDocument;
const form = () => document.querySelector('#mtB .mb-form');
const until = async (fn, ms = 6000) => { const t = performance.now(); while (performance.now() - t < ms) { const v = fn(); if (v) return v; await sleep(80); } return null; };
const setK = async (k, v, ms = 500) => { const e = form().querySelector(`[data-b="cpa"][data-k="${k}"]`); if (!e) return false; fire(e, v); await sleep(ms); return true; };

// a letter like a tax preparer's own (as the reader gets it: the superscript "nd" read as "M", "I" read as "[", a line break
// inside "(Schedule C)"), then three e-file acknowledgements
const ACK = (yr, acc) => ['Department of the Treasury - Internal Revenue Service', 'Acknowledgement and General Information for', 'Taxpayers Who File Returns Electronically',
  'Thank you for participating in IRS e-file.', 'Taxpayer name JANE A & JOHN B SAMPLE', 'Form 9325', 'Taxpayer address (optional)', '10 SAMPLE LANE', 'SAMPLETOWN, NY 11000',
  `1. [X] Your federal income tax return for ${yr} was filed electronically with the Andover`, 'Submission Processing Center. The electronic filing services were provided by 3 Sample Group LLC',
  `2. [X] Your return was accepted on ${acc} using a Personal Identification Number (PIN) as your electronic`, 'signature.',
  '6. [_] Your Form 4868, Application for Automatic Extension of Time to File U.S. Individual Income Tax Return, was', 'accepted on . The Submission ID assigned to your extension',
  'address is available at www.irs.gov, or you can call the IRS toll-free at 1-800-829-1040.', 'Catalog Number 12901K BAA Form 9325 (Rev. 1-2017)', ''].join('\n');
const LETTER = ['Sample Tax', '& Accounting', '3 Sample Group LLC', '12 Sample Road', '2M Floor Suite 4', 'Sampletown, NY 11000', '', '(555)-010-0100', 'office@sampletax.example', '',
  'November 3, 2026', '', 'Re: Jane Sample', '', 'To whom it may concern,', '',
  '[ am the tax preparer for Jane Sample. Jane Sample operated as sole proprietor (Schedule', 'C) from June 2022 to current date. The Business is in good standing, and current with all tax',
  'filings. Attached below are the acceptance letters from the IRS confirming this for the prior 3', 'years. The income reported in the returns was substantiated from primary source documents',
  'including W2’s and 1099’s which can be provided to you by the taxpayer.', '', 'If you should have any questions, please do not hesitate to contact me.', '', 'Sincerely,', '', 'John Sample', '', ''].join('\n');
const FULL = LETTER + ACK(2025, '04/14/2026') + ACK(2024, '04/06/2025') + ACK(2023, '03/28/2024');
const c = document.createElement('canvas'); c.width = 300; c.height = 80; const g0 = c.getContext('2d'); g0.strokeStyle = '#111'; g0.lineWidth = 4; g0.beginPath(); g0.moveTo(10, 50); g0.bezierCurveTo(80, 0, 140, 90, 290, 20); g0.stroke();
const SIG = { id: 'scpa1', label: 'John Sample', kind: 'draw', type: 'signature', png: c.toDataURL('image/png'), w: 300, h: 80, at: Date.now(), meta: {} };
localStorage.setItem('mt.sign.v1', JSON.stringify([SIG]));
await MTBuild.open('cpa'); await sleep(1200);

// ---- the reader on its own
const P = MTBuild.parseCpaLetter(FULL);
ok('reads the firm name set over two lines', P.firm === 'Sample Tax & Accounting', P.firm);
ok('reads the legal name under it', P.firm2 === '3 Sample Group LLC', P.firm2);
ok('street and floor line ("2M" read back as 2nd)', P.firmAddr1 === '12 Sample Road, 2nd Floor Suite 4' && P.firmAddr2 === 'Sampletown, NY 11000', P.firmAddr1 + ' / ' + P.firmAddr2);
ok('phone and email from the letter', P.firmPhone === '(555)-010-0100' && P.firmEmail === 'office@sampletax.example', P.firmPhone + ' ' + P.firmEmail);
ok('the IRS website and phone are not taken as the firm\'s', !P.firmWeb && !/800/.test(P.firmPhone), P.firmWeb);
ok('the client from the "Re:" line', JSON.stringify(P.clients) === '["Jane Sample"]', JSON.stringify(P.clients));
ok('the preparer under the sign-off, as a tax preparer, written as I', P.prepName === 'John Sample' && P.cred === 'Tax Preparer' && P.voice === 'I', [P.prepName, P.cred, P.voice].join(' | '));
ok('how the business files and since when', P.ent === 'Sole proprietorship (Schedule C)' && P.selfSince === 'June 2022', P.ent + ' | ' + P.selfSince);
ok('the tax years on the acknowledgements', P.years === '2023, 2024 and 2025', P.years);
ok('the source documents', P.substDocs === 'W-2s and 1099s', P.substDocs);
ok('closing sentence and sign-off', P.closing === 'If you should have any questions, please do not hesitate to contact me.' && P.signoff === 'Sincerely,', P.closing + ' | ' + P.signoff);
const ON = Object.keys(P.st || {}).filter((k) => P.st[k]).sort().join(',');
ok('the statements the letter makes, and only those', ON === 'stAck,stEst,stStanding,stSubst,stTaxes', ON);
const OLD = MTBuild.parseCpaLetter(['JOHN SAMPLE, CPA', 'Sample & Co CPAs LLP', 'Certified Public Accountants', '100 Main Street', 'Suite 200', 'Sampletown, NJ 07000', 'Tel (555) 010-0200   Fax (555) 010-0300',
  'www.samplecpa.example', '', 'March 2, 2026', '', 'To Whom It May Concern:', 'We have prepared the federal tax returns for Jane Sample since 2019.', '', 'Very truly yours,', '', 'John Sample, CPA', 'PTIN P01234567'].join('\n'));
ok('an older letterhead still reads', OLD.prepName === 'John Sample' && OLD.cred === 'CPA' && OLD.firm === 'Sample & Co CPAs LLP' && OLD.firmAddr1 === '100 Main Street, Suite 200' && OLD.firmAddr2 === 'Sampletown, NJ 07000' &&
  OLD.firmPhone === '(555) 010-0200' && OLD.firmFax === '(555) 010-0300' && OLD.firmWeb === 'www.samplecpa.example' && OLD.ptin === 'P01234567' && OLD.voice === 'We' && OLD.since === '2019' && OLD.st.stSince,
  JSON.stringify(OLD).slice(0, 260));
const ONLY = MTBuild.parseCpaLetter(ACK(2024, '04/06/2025') + ACK(2025, '04/14/2026'));
ok('acknowledgements alone: both taxpayers and the years', JSON.stringify(ONLY.clients) === '["Jane A Sample","John B Sample"]' && ONLY.years === '2024 and 2025' && ONLY.st.stAck && !ONLY.firmPhone && !ONLY.firm, JSON.stringify(ONLY));

// ---- the drop box
const drop = async (file) => { const inp = form().querySelector('input[type=file][data-a="cpafile"]'); const dt = new DataTransfer(); dt.items.add(file); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
  const st = await until(() => { const e = document.getElementById('mtBcpafile'); return e && /Read from|Nothing|No text/.test(e.textContent) && e.textContent; }, 90000); await sleep(500); return st || ''; };
const d = () => MTBuild.drafts().cpa;
d().clients = [{ name: '' }]; d().prepName = ''; d().firm = ''; d().stDisclaim = true; d().stOwner = true;
const st1 = await drop(new File([FULL], 'letter.txt', { type: 'text/plain' }));
ok('a letter for this client fills the client and the business facts', d().clients.map((x) => x.name).join() === 'Jane Sample' && d().prepName === 'John Sample' && d().firm2 === '3 Sample Group LLC' && d().years === '2023, 2024 and 2025' && d().selfSince === 'June 2022', st1);
ok('its statements are switched on, the ones it does not make off', d().stAck && d().stSubst && d().stStanding && d().stTaxes && d().stEst && !d().stOwner && !d().stDisclaim, st1);
ok('the form shows what was read', form().querySelector('[data-b="cpa"][data-k="firm2"]').value === '3 Sample Group LLC' && form().querySelector('[data-b="cpa"][data-k="stAck"]').checked, '');
d().clients = [{ name: 'Robin Other' }]; d().prepName = ''; d().years = '2021'; d().stDisclaim = true;
const st2 = await drop(new File([FULL], 'letter2.txt', { type: 'text/plain' }));
ok('a letter about someone else gives only the preparer', d().clients.map((x) => x.name).join() === 'Robin Other' && d().prepName === 'John Sample' && d().years === '2021' && d().stDisclaim === true && /the preparer only - this letter is about Jane Sample/.test(st2), st2);

// a picture of the letter is read with OCR
const pic = document.createElement('canvas'); pic.width = 1275; pic.height = 1650; const g = pic.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, pic.width, pic.height); g.fillStyle = '#111'; g.textBaseline = 'alphabetic';
const ctr = (t, y, font) => { g.font = font; g.textAlign = 'center'; g.fillText(t, 637, y); };
ctr('Sample Tax', 110, 'bold 40px "Times New Roman"'); ctr('& Accounting', 158, 'bold 40px "Times New Roman"'); ctr('3 Sample Group LLC', 206, 'bold 40px "Times New Roman"');
ctr('12 Sample Road', 248, '30px "Times New Roman"');
g.font = '30px "Times New Roman"'; g.textAlign = 'left'; const fl = 'Floor Suite 4', w2 = g.measureText('2').width, wf = g.measureText(' ' + fl).width; g.font = '18px "Times New Roman"'; const wn = g.measureText('nd').width; const x0 = 637 - (w2 + wn + wf) / 2;
g.font = '30px "Times New Roman"'; g.fillText('2', x0, 286); g.font = '18px "Times New Roman"'; g.fillText('nd', x0 + w2, 274); g.font = '30px "Times New Roman"'; g.fillText(' ' + fl, x0 + w2 + wn, 286);
ctr('Sampletown, NY 11000', 324, '30px "Times New Roman"'); ctr('(555)-010-0100', 362, '30px "Times New Roman"'); ctr('office@sampletax.example', 400, '30px "Times New Roman"'); ctr('November 3, 2026', 470, '30px "Times New Roman"');
g.textAlign = 'left'; g.font = '30px "Times New Roman"';
[['Re: Jane Sample', 600], ['To whom it may concern,', 690], ['            I am the tax preparer for Jane Sample. Jane Sample operated as sole proprietor (Schedule', 750],
  ['C) from June 2022 to current date. The Business is in good standing, and current with all tax', 790], ['filings. The income reported in the returns was substantiated from primary source documents', 830],
  ['including W2’s and 1099’s which can be provided to you by the taxpayer.', 870]].forEach(([t, y]) => g.fillText(t, 150, y));
ctr('If you should have any questions, please do not hesitate to contact me.', 980, '30px "Times New Roman"');
g.textAlign = 'left'; g.fillText('Sincerely,', 860, 1040); g.fillText('John Sample', 880, 1180);
const png = await new Promise((r) => pic.toBlob(r, 'image/png'));
d().clients = [{ name: '' }]; d().prepName = ''; d().firm = ''; d().firm2 = ''; d().firmAddr1 = ''; d().firmPhone = ''; d().selfSince = '';
const st3 = await drop(new File([png], 'letter.png', { type: 'image/png' }));
ok('a picture of the letter is read (OCR)', d().firm === 'Sample Tax & Accounting' && d().firm2 === '3 Sample Group LLC' && /^12 Sample Road, 2nd Floor Suite 4$/.test(d().firmAddr1) && d().firmPhone === '(555)-010-0100' &&
  d().clients.map((x) => x.name).join() === 'Jane Sample' && d().prepName === 'John Sample' && d().selfSince === 'June 2022' && d().ent === 'Sole proprietorship (Schedule C)', st3 + ' || ' + [d().firm, d().firm2, d().firmAddr1, d().firmPhone, d().prepName, d().selfSince].join(' | '));

// ---- the Centered letterhead style
await MTBuild.open('cpa'); await sleep(400);
const s = d(); Object.assign(s, { prepName: 'John Sample', cred: 'Tax Preparer', firm: 'Sample Tax & Accounting', firm2: '3 Sample Group LLC', firmAddr1: '12 Sample Road, 2nd Floor Suite 4', firmAddr2: 'Sampletown, NY 11000',
  firmPhone: '(555)-010-0100', firmFax: '', firmEmail: 'office@sampletax.example', firmWeb: '', license: '', ptin: '', clients: [{ name: 'Jane Sample' }], ent: 'Sole proprietorship (Schedule C)', selfSince: 'June 2022', estDate: '', state: '', biz: '',
  years: '2023, 2024 and 2025', substDocs: 'W-2s and 1099s', voice: 'I', closing: 'If you should have any questions, please do not hesitate to contact me.', signoff: 'Sincerely,', extra: [''], logo: '', date: '11/3/2026' });
['stSince', 'stOwner', 'stPrior', 'stFunds', 'stAccess', 'stOngoing', 'stDebts', 'stExt', 'stWage', 'stExplain', 'stDisclaim'].forEach((k) => { s[k] = false; }); ['stEst', 'stStanding', 'stTaxes', 'stAck', 'stSubst'].forEach((k) => { s[k] = true; });
ok('Centered letterhead is one of the styles', (MTBuild.catalog().find((x) => x.type === 'cpa').styles || []).some((x) => (Array.isArray(x) ? x[0] : x) === 'centered'));
await setK('style', 'centered', 1200);
const D = doc(), txt = D.body.innerText.replace(/[ \t]+/g, ' ');
const hn = [...D.querySelectorAll('.cpcn')].map((e) => e.innerHTML);
ok('the firm name is stacked, the legal name under it', hn[0] === 'Sample Tax<br>&amp; Accounting' && hn[1] === '3 Sample Group LLC', hn.join(' | '));
ok('the address keeps the floor on its own line with a raised "nd"', /12 Sample Road<br>2<sup>nd<\/sup> Floor Suite 4<br>Sampletown, NY 11000<br>\(555\)-010-0100<br>office@sampletax\.example/.test(D.querySelector('.cpca').innerHTML), D.querySelector('.cpca').innerHTML);
ok('the heading and date are centered, in Times', D.defaultView.getComputedStyle(D.querySelector('.cpc')).textAlign === 'center' && /November 3, 2026/.test(D.querySelector('.cpcd').textContent) && /Times/.test(D.defaultView.getComputedStyle(D.querySelector('.pg')).fontFamily), D.defaultView.getComputedStyle(D.querySelector('.pg')).fontFamily);
const para = (D.querySelector('p.cpci') || {}).textContent || '';
ok('Re: line and greeting', /Re: Jane Sample/.test(txt) && /To whom it may concern,/.test(txt), '');
ok('one paragraph in the letter\'s words', para === 'I am the tax preparer for Jane Sample. Jane Sample has operated as a sole proprietor (Schedule C) from June 2022 to the current date. The business is in good standing, and current with all tax filings. Attached below are the acceptance letters from the IRS confirming this for the prior 3 years (2023, 2024 and 2025). The income reported in the returns was substantiated from primary source documents including W-2s and 1099s, which can be provided to you by the taxpayer.', para);
ok('the paragraph is indented', parseFloat(D.defaultView.getComputedStyle(D.querySelector('p.cpci')).textIndent) > 40, D.defaultView.getComputedStyle(D.querySelector('p.cpci')).textIndent);
const cc = D.querySelector('p.cpcc'), sg = D.querySelector('.cpcs'), pg = D.querySelector('.pg').getBoundingClientRect();
ok('the closing sentence is centered', cc && cc.textContent === 'If you should have any questions, please do not hesitate to contact me.' && D.defaultView.getComputedStyle(cc).textAlign === 'center', cc && cc.textContent);
ok('the sign-off and name sit on the right with room to sign', sg && sg.getBoundingClientRect().left - pg.left > pg.width * 0.5 && /Sincerely,\s*John Sample/.test(sg.textContent) && sg.querySelector('.cps').getBoundingClientRect().height / pg.width > 0.055, sg && sg.textContent);   // the preview is scaled to fit: about 52px on an 816px page
ok('its signature line is listed under Signatures', !!form().querySelector('[data-a="sigOff"][data-i="0"]') && /John Sample/.test(form().querySelector('.esl').textContent), form().querySelector('.esl') && form().querySelector('.esl').textContent.slice(0, 80));
const pick = form().querySelector('select[data-a="esig"]'); if (pick) { fire(pick, SIG.id); for (let i = 0; i < 40 && !doc().querySelector('.cpcs img.esig'); i++) await sleep(100); }   /* waits until it is drawn (up to 4 s on a busy machine) */
ok('a signature goes on that line', !!doc().querySelector('.cpcs img.esig'), '');
const clr = form().querySelector('[data-a="esigClear"]'); if (clr) { const cf = window.confirm; window.confirm = () => true; clr.click(); window.confirm = cf; await sleep(400); }
await setK('voice', 'We', 900);
const para2 = (doc().querySelector('p.cpci') || {}).textContent || '';
ok('written as We', /^We are the tax preparers for Jane Sample\./.test(para2) && /contact us\.$/.test(doc().querySelector('p.cpcc').textContent), para2.slice(0, 80) + ' / ' + doc().querySelector('p.cpcc').textContent);
await setK('voice', 'I', 600); await setK('stDisclaim', true, 700);
ok('other statements and the disclaimer still print', /prepared at the request of my client/.test(doc().body.textContent), '');
await setK('stDisclaim', false, 600);
blobs.length = 0; document.querySelector('#mtB [data-a="pdf"]').click(); const got = await until(() => blobs.find((b) => b && b.type === 'application/pdf'), 30000);
ok('Download PDF in the Centered letterhead style', got && got.size > 800, got ? got.size : 'no pdf');
// the new statements in another style
await setK('style', 'letterhead', 1000);
const lt = doc().body.textContent.replace(/\s+/g, ' ');
ok('the new statements print in the other styles', /The IRS e-file acknowledgements \(Form 9325\) for tax years 2023, 2024 and 2025 are attached, confirming that the returns were filed and accepted\./.test(lt) &&
  /substantiated from primary source documents, including W-2s and 1099s, which can be provided by the taxpayer\./.test(lt), '');
const pass = out.filter((o) => o.pass).length;
return JSON.stringify({ summary: `${pass}/${out.length} passed`, fails: out.filter((o) => !o.pass), errors: errs.slice(0, 6) }, null, 1);
