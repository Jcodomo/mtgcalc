// Guidelines page: the recent agency changes (assets/guidelines/updates.js) - loaded after the stored guides, listed on the
// start screen, found by search, opened in the reader; MiniLM meaning search still matches the stored guides.
// Run with the page open (e.g. a CDP harness evaluating this body as an async function); returns PASS/FAIL lines.
const R = [];
const ok = (name, cond, info) => R.push((cond ? 'PASS ' : 'FAIL ') + name + (info ? ' :: ' + info : ''));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 40 && !document.querySelector('.chgl'); i++) await sleep(250);
/* 57.54: the MiniLM model loads with the first question, not on open; load it now the way Settings does, so the start screen stays as it is */
if (!(window.GL && GL.mini) && typeof loadMeaning === 'function') loadMeaning(true);
for (let i = 0; i < 80 && !(window.GL && GL.mini); i++) await sleep(250);

// the data and the index
ok('25 recent changes loaded', typeof UPD !== 'undefined' && UPD.length === 25, typeof UPD !== 'undefined' ? UPD.length : 'no UPD');
ok('they come after every stored entry', UPD.every((i) => i >= N - 25));
ok('newest first', UPD.every((i, k) => k === 0 || D[UPD[k - 1]].ud >= D[i].ud));
const mini = window.GL && GL.mini;
ok('MiniLM file still matches the stored guides', !!mini && mini.n === N - 25 && mini.sig === miniSig(mini.n), mini ? mini.n + ' vs N=' + N : 'no GL.mini yet');
let m = null; try { m = miniLoad(); } catch (e) { m = 'ERR ' + e.message; }
ok('miniLoad works', !!m && typeof m === 'object' && m.n === N - 25, m && m.n);

// the start screen
const rows = [...document.querySelectorAll('.chgl .chgi')];
ok('start screen: Recent guideline changes', /Recent guideline changes/.test(document.getElementById('results').textContent));
ok('six shown, the rest folded', document.querySelectorAll('#results > ul.chgl .chgi, #results ul.chgl:first-of-type .chgi').length >= 6 && rows.length === 25, rows.length);
ok('first row is Dec 8, 2026', rows[0] && /Dec 8, 2026/.test(rows[0].textContent), rows[0] && rows[0].textContent.slice(0, 90));
ok('stats line counts them', /25 recent changes/.test(document.getElementById('stats').textContent));
const fannieCount = (document.getElementById('stats').textContent.match(/Fannie Mae: ([\d,]+)/) || [])[1];

// open one
rows[2].click(); await sleep(200);
const rd = document.getElementById('reader').textContent;
ok('clicking opens it in the reader', /Delinquent child support/.test(rd) && /Announced Nov 30, 2026/.test(rd) && /March 18, 2027/.test(rd), rd.slice(0, 160));
ok('reader link is the official source', !!document.querySelector('#reader a.btn.pri[href*="hud.gov"]'));

// search finds them
async function search(q) { const box = document.getElementById('q'); box.value = q; box.dispatchEvent(new Event('input', { bubbles: true })); await sleep(700); return [...document.querySelectorAll('#results .res')].slice(0, 8).map((e) => e.textContent); }
let top = await search('self-employed one year tax return');
ok('search: self-employed one year of returns -> Freddie 2026-16 in top 8', top.some((t) => /Bulletin 2026-16/.test(t) && /Self-employed/.test(t)), top.map((t) => t.slice(0, 70)).join(' | '));
ok('result card shows the dated tag', [...document.querySelectorAll('#results .res .chg')].some((e) => /Change · Dec 8, 2026/.test(e.textContent)));
top = await search('2027 conforming loan limit');
ok('search: 2027 loan limit -> FHFA entry first 3', top.slice(0, 3).some((t) => /2027 conforming loan limits/.test(t)), top.slice(0, 3).map((t) => t.slice(0, 70)).join(' | '));
top = await search('delinquent child support FHA');
ok('search: delinquent child support FHA', top.slice(0, 5).some((t) => /Mortgagee Letter 2026-14/.test(t)), top.slice(0, 5).map((t) => t.slice(0, 70)).join(' | '));
top = await search('assets as income 180 months');
ok('search: assets as income 180 months', top.slice(0, 5).some((t) => /Bulletin 2026-10/.test(t)), top.slice(0, 5).map((t) => t.slice(0, 70)).join(' | '));
top = await search('short-term rental income departing residence lease');
ok('search: rental income changes', top.slice(0, 8).some((t) => /SEL-2026-08/.test(t)), top.slice(0, 8).map((t) => t.slice(0, 70)).join(' | '));
top = await search('condo reserves 15%');
ok('search: condo reserves 15%', top.slice(0, 8).some((t) => /Condo projects/.test(t)), top.slice(0, 8).map((t) => t.slice(0, 70)).join(' | '));

// nothing private on the page
const all = D.filter((d) => d.ud).map((d) => JSON.stringify(d)).join(' ');
ok('public sources only: no email addresses, intranet links or internal-use wording', !/@|sharepoint|intranet|internal use|internal document/i.test(all));

// back to the start screen
const box = document.getElementById('q'); box.value = ''; box.dispatchEvent(new Event('input', { bubbles: true })); await sleep(300);
ok('start screen back', !!document.querySelector('#results .chgl'));
return R.join('\n') + '\nFannie count in stats: ' + fannieCount;
