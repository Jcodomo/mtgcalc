// Browser test for 57.54: each Loan Suite page opens on its own screen. Before, the engine drew the screen used last (or the
// Quote screen), and the page switched to its own screen about a second later, so the whole page re-drew and jumped
// (layout shift 1 to 3 on a throttled load). Run as an async function body in any page of the site (e.g. pages.html) with a
// headless driver: every page with an engine screen loads in a window of its own (a top-level page, as people open them), one
// after the other, each right after a page with a different screen (the Credit page sits on the Qualify screen); the engine's
// screen is checked the moment it exists, then once the page has settled; the page's layout shift is recorded. The saved
// Loan Suite state is put back afterwards. (Not a frame: Chrome 149 headless crashes when a frame goes from one Loan Suite page to the
// next; normal tabs do not, with or without the page cache and process swaps.)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = []; const ok = (name, cond, info) => { out.push({ name, pass: !!cond, info: String(info == null ? '' : info).slice(0, 260) }); return !!cond; };
const KEY = 'mortgage-suite-state-v2', saved = localStorage.getItem(KEY);
const PAGES = [['closing-costs', 'closing'], ['escrow', 'escrow'], ['qualify', 'qualify'], ['summary', 'summary'], ['setup', 'setup'], ['scenarios', 'scenarios'],
  ['max-mortgage', 'maxmortgage'], ['rental', 'rental'], ['advanced', 'advanced'], ['renovation', 'renovation'], ['credit', 'qualify'], ['quote', 'quote']];
const shifts = {};
const win = window.open('about:blank', 'mtLsStart', 'width=1400,height=900');
ok('a window for the pages opens', !!win, win ? 'open' : 'blocked');
const fr = { get contentWindow() { return win; } };
const load = async (url, page) => { win.location.href = url; const t = Date.now(); while (Date.now() - t < 25000) { try { if (win.location.pathname.indexOf(page) >= 0 && win.document.readyState === 'complete') return true; } catch (e) {} await sleep(20); } return false; };   /* never waits for ever */
for (const [page, mode] of PAGES) {
  /* the screen the engine starts on: read in the frame as soon as the store exists (polled every 5 ms from here) */
  let first = null, t0 = Date.now();
  const p = load('loan-suite-' + page + '.html', page);
  while (first === null && Date.now() - t0 < 20000) {
    try { const w = fr.contentWindow, st = w && w.mortgageSuite && w.mortgageSuite.store; if (st && w.location.pathname.indexOf(page) >= 0) first = st.snapshot.mode; } catch (e) {}
    if (first === null) await sleep(5);
  }
  const loaded = await p; ok(page + ': the page loads', loaded, (Date.now() - t0) + ' ms'); await sleep(2500);
  const w = fr.contentWindow, st = w.mortgageSuite && w.mortgageSuite.store;
  const cls = await new Promise((res) => { let v = 0; try { new w.PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) v += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {} setTimeout(() => res(+v.toFixed(3)), 50); });
  ok(page + ': the engine starts on its own screen', first === mode, 'started on ' + first);
  ok(page + ': and is still on it once the page has settled', st && st.snapshot.mode === mode, st && st.snapshot.mode);
  shifts[page] = cls;   /* recorded, not checked: other cards still move while the page settles (see the 57.54 notes) */
  ok(page + ': the saved state keeps its scenarios', st && Object.keys(st.snapshot.scenarios || {}).length >= 1, st && Object.keys(st.snapshot.scenarios || {}).length);
}
win.close();
if (saved === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, saved);
return { summary: out.filter((x) => x.pass).length + '/' + out.length + ' passed', results: out, layoutShift: shifts };
