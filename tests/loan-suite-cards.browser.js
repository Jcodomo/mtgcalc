// Browser test for 57.54: the Taxes & escrow card (Escrow and Closing Costs screens) and the amortization card (Summary
// screen) are updated in place. Before, both were deleted and built again every 1.2 to 1.8 seconds, so anything typed in
// the Taxes & escrow card was thrown away within half a second (the field lost focus and went back to its saved value).
// Run as an async function body with a headless driver in loan-suite-escrow.html (the Taxes & escrow card) and in
// loan-suite-summary.html (the amortization card). The saved Loan Suite state is put back.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = []; const ok = (name, cond, info) => { out.push({ name, pass: !!cond, info: String(info == null ? '' : info).slice(0, 260) }); return !!cond; };
const KEY = 'mortgage-suite-state-v2', saved = localStorage.getItem(KEY);
const st = mortgageSuite.store;
const until = async (fn, ms) => { const t = Date.now(); while (Date.now() - t < ms) { try { const v = fn(); if (v) return v; } catch (e) {} await sleep(50); } return null; };
if (/escrow/.test(location.pathname)) {
const card = await until(() => document.getElementById('v20Escrow'), 8000);
ok('the Taxes & escrow card is on the Escrow screen', !!card, st.snapshot.mode);
const field = card && Array.prototype.find.call(card.querySelectorAll('input'), (i) => /paymentReserveMonths/.test(i.getAttribute('onchange') || ''));
ok('it has the payment reserve months field', !!field);
if (field) {
  field.focus(); field.value = '';
  for (const ch of '3') { field.value += ch; field.dispatchEvent(new Event('input', { bubbles: true })); document.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true })); await sleep(300); }
  await sleep(3500);   /* two to three passes of the add-on scheduler */
  ok('the card is not rebuilt while the field is being typed in', document.getElementById('v20Escrow') === card);
  ok('the field keeps focus', document.activeElement === field, document.activeElement && (document.activeElement.id || document.activeElement.tagName));
  ok('what was typed stays in the field', field.value === '3', field.value);
  field.dispatchEvent(new Event('change', { bubbles: true })); field.blur();
  const basis = Number(st.outputs.payment.totalMonthlyPayment) || 0;
  ok('the typed value is saved when the field is left', Number(st.activeInputs.reno && st.activeInputs.reno.paymentReserveMonths) === 3, st.activeInputs.reno && st.activeInputs.reno.paymentReserveMonths);
  const want = money(basis * 3);
  const shown = await until(() => { const k = Array.prototype.find.call(document.querySelectorAll('#v20Escrow .v20-kpis div'), (d) => /Payment reserve/.test(d.textContent)); return k && k.textContent.indexOf(want) >= 0 ? k.textContent : null; }, 4000);
  ok('the card shows the new payment reserve (3 months of the payment)', !!shown, (shown || '') + ' / want ' + want);
  ok('the same card is still on the page', document.getElementById('v20Escrow') === card);
}
const els = [...document.querySelectorAll('#screen-body > *')].map((e) => e.id || e.className).slice(0, 4).join(' | ');
ok('the card stays first on the screen', card && document.getElementById('screen-body').firstElementChild === document.getElementById('v20Escrow'), els);
} else {
const am = await until(() => document.getElementById('v21SummaryAmort'), 8000);
ok('the amortization card is on the Summary screen', !!am);
await sleep(3500);
ok('the amortization card is the same element after a few passes', am && document.getElementById('v21SummaryAmort') === am);
const firstRow = () => { const c = document.getElementById('v21SummaryAmort'), r = c && c.querySelector('tbody tr'); return r ? r.textContent : ''; };
const before = firstRow(), rate = Number(st.activeInputs.interestRate) || 6;
V20.setScenario('interestRate', String(rate + 1), 'num');
const after = await until(() => (firstRow() !== before ? firstRow() : null), 5000);
ok('the amortization table follows a rate change', !!after, before + ' -> ' + after);
V20.setScenario('interestRate', String(rate), 'num');
}
if (saved === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, saved);
return { summary: out.filter((x) => x.pass).length + '/' + out.length + ' passed', results: out };
