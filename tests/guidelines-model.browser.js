// Browser test for 57.54: Guidelines loads the MiniLM model (minilm.js, about 11 MB, plus its runtime from jsDelivr) with the
// first question, not with every visit. Run as an async function body in guidelines.html (fresh load, no ?q=) with a headless
// driver: nothing of the model is requested while the page sits idle (the meaning search built from the guides is), and a
// click on a most-asked question starts it (typing in the search box does too).
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = []; const ok = (name, cond, info) => { out.push({ name, pass: !!cond, info: String(info == null ? '' : info).slice(0, 260) }); return !!cond; };
const got = () => performance.getEntriesByType('resource').map((e) => e.name.split('/').pop().split('?')[0]);
const stats = () => (document.getElementById('stats') || {}).textContent || '';
await sleep(4500);
ok('the meaning search built from the guides loads while the page is idle', got().includes('semantic.js') && /meaning search on \(/.test(stats()), stats().slice(-90));
ok('the MiniLM model is not requested while nobody has asked anything', !got().some((n) => /minilm|transformers|ort-wasm/.test(n)), got().filter((n) => /minilm|transformers|ort-wasm/.test(n)).join(', ') || 'none');
const faq = document.querySelector('[data-faq]');
ok('a most-asked question is on the start screen', !!faq, faq && faq.dataset.faq);
if (faq) faq.click();
let t0 = Date.now(); while (!got().includes('minilm.js') && Date.now() - t0 < 8000) await sleep(100);
ok('asking a most-asked question starts the model', got().includes('minilm.js'), (Date.now() - t0) + ' ms');
ok('the question is answered straight away (the built-in meaning search answers until the model is there)', document.querySelectorAll('#results .res').length > 0, document.querySelectorAll('#results .res').length + ' results');
t0 = Date.now(); while (!/MiniLM model \(/.test(stats()) && !/meaning search on \(/.test(stats()) && Date.now() - t0 < 30000) await sleep(200);
ok('the status line says which meaning search answers', /MiniLM model \(|loading the MiniLM model|meaning search on \(/.test(stats()), stats().slice(-90));
return { summary: out.filter((x) => x.pass).length + '/' + out.length + ' passed', results: out };
