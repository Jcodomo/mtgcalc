// Builds assets/income-calc.js - the Income Calculator's own income math (calcW2 for wage earners, the other income types,
// calcTotals and the DTI limits) - from income-calculator.html, so the Document Builder checks an income on any page with
// exactly the same code as the calculator. The declarations are found with the TypeScript parser and taken with everything
// they use (a small tokenizer below); nothing is copied by hand.
// Run: node tools/build-income-calc.mjs            write assets/income-calc.js
//      node tools/build-income-calc.mjs --check    fail when assets/income-calc.js is out of date
//      node tools/build-income-calc.mjs --list     print the declarations it takes
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';


const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(path.join(root, 'income-calculator.html'), 'utf8').replace(/\r\n/g, '\n');
const ROOTS = ['calcW2', 'calcTotals', 'DTI_MAX', 'newW2', 'normalise', 'monthlyFromFreq', 'FREQ', 'ytdMonths', 'monthsOnJob'];
/* the loan file: the calculator's own S is its template; the math reads the file it is handed */
const STATE = 'S';
/* screen-only helpers a calculation never needs (a reference to them is a no-op on these pages) */
const SKIP = new Set(['toast', 'renderAll', 'renderSummary', 'switchTab', 'setT', 'setH']);

/* ------------------------------------------------------------------ a small JavaScript tokenizer
   (TypeScript 7 has no parser API): strings, template literals with their ${...} parts, comments and regex literals are told
   apart, so braces and names inside them are never counted. */
const KW_BEFORE_RE = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await']);
function tokens(src) {
  const out = []; let i = 0, prev = null;
  const regexOk = () => !prev || (prev.t === 'p' && !/^[)\]}]$/.test(prev.v)) || (prev.t === 'id' && KW_BEFORE_RE.has(prev.v));
  const push = (t, v, s, e) => { const k = {t, v, s, e}; out.push(k); if (t !== 'c') prev = k; };
  const tmpl = (j) => {   /* from just after a backtick to just after its closing backtick; ${...} parts are tokenized too */
    while (j < src.length) {
      const ch = src[j];
      if (ch === '\\') { j += 2; continue; }
      if (ch === '`') return j + 1;
      if (ch === '$' && src[j + 1] === '{') {
        let depth = 1; j += 2; const inner = j;
        while (j < src.length && depth) {
          const c2 = src[j];
          if (c2 === '`') { j = tmpl(j + 1); continue; }
          if (c2 === '"' || c2 === "'") { j = str(j); continue; }
          if (c2 === '/' && src[j + 1] === '*') { j = src.indexOf('*/', j + 2) + 2; continue; }
          if (c2 === '/' && src[j + 1] === '/') { j = src.indexOf('\n', j); continue; }
          if (c2 === '{') depth++; else if (c2 === '}') depth--;
          j++;
        }
        tokens(src.slice(inner, j - 1)).forEach((k) => { if (k.t === 'id') out.push({t: 'id', v: k.v, s: k.s + inner, e: k.e + inner, inTmpl: true}); });
        continue;
      }
      j++;
    }
    return j;
  };
  const str = (j) => { const q = src[j]; j++; while (j < src.length && src[j] !== q) { if (src[j] === '\\') j++; if (src[j] === '\n') break; j++; } return j + 1; };
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '/' && src[i + 1] === '/') { const e = src.indexOf('\n', i); const end = e < 0 ? src.length : e; push('c', '', i, end); i = end; continue; }
    if (ch === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2) + 2; push('c', '', i, e); i = e; continue; }
    if (ch === '"' || ch === "'") { const e = str(i); push('s', '', i, e); i = e; continue; }
    if (ch === '`') { const s0 = i, e = tmpl(i + 1); push('s', '', s0, e); i = e; continue; }
    if (ch === '/' && regexOk()) {
      let j = i + 1, cls = false;
      while (j < src.length) { const c = src[j]; if (c === '\\') { j += 2; continue; } if (c === '[') cls = true; else if (c === ']') cls = false; else if (c === '/' && !cls) break; else if (c === '\n') break; j++; }
      j++; while (/[a-z]/i.test(src[j] || '')) j++;
      push('r', '', i, j); i = j; continue;
    }
    if (/[A-Za-z_$]/.test(ch)) { let j = i + 1; while (/[\w$]/.test(src[j] || '')) j++; push('id', src.slice(i, j), i, j); i = j; continue; }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[i + 1] || ''))) { let j = i + 1; while (/[\w.]/.test(src[j] || '')) j++; push('n', '', i, j); i = j; continue; }
    if (src.startsWith('...', i)) { push('p', '...', i, i + 3); i += 3; continue; }
    if (src.startsWith('?.', i) && !/[0-9]/.test(src[i + 2] || '')) { push('p', '?.', i, i + 2); i += 2; continue; }
    if (src.startsWith('=>', i)) { push('p', '=>', i, i + 2); i += 2; continue; }
    push('p', ch, i, i + 1); i++;
  }
  return out;
}
/* the top-level declarations of one script: function NAME(...) {...} and const / let / var NAME = ...; with the names each uses */
function declarations(src) {
  const T = tokens(src).filter((k) => k.t !== 'c'), res = [];
  let depth = 0;
  for (let i = 0; i < T.length; i++) {
    const k = T[i];
    if (k.t === 'p' && /[({[]/.test(k.v) && !k.inTmpl) { depth++; continue; }
    if (k.t === 'p' && /[)}\]]/.test(k.v) && !k.inTmpl) { depth--; continue; }
    if (depth || k.t !== 'id' || k.inTmpl) continue;
    const startsStmt = i === 0 || (T[i - 1].t === 'p' && /^[;})]$/.test(T[i - 1].v)) || src.slice(T[i - 1].e, k.s).includes('\n');
    if (!startsStmt) continue;
    let j = i, names = [], isFn = false;
    if (k.v === 'async' && T[i + 1] && T[i + 1].v === 'function') j = i + 1;
    if (T[j].v === 'function') { isFn = true; const n = T[j + 1] && T[j + 1].v === '*' ? T[j + 2] : T[j + 1]; if (!n || n.t !== 'id') continue; names = [n.v]; }
    else if (/^(const|let|var)$/.test(k.v) && T[i + 1] && T[i + 1].t === 'id') names = [T[i + 1].v];
    else continue;
    /* find the end: a function's body brace, or the ; / line end that closes the statement */
    let d = 0, e = i, seenBody = false;
    for (let m = j; m < T.length; m++) {
      const t = T[m];
      if (t.inTmpl) continue;
      if (t.t === 'p' && /[({[]/.test(t.v)) { d++; if (isFn && t.v === '{' && d === 1) seenBody = true; continue; }
      if (t.t === 'p' && /[)}\]]/.test(t.v)) { d--; if (isFn && seenBody && d === 0 && t.v === '}') { e = m; break; } continue; }
      if (isFn || d) continue;
      if (t.t === 'p' && t.v === ',' && T[m + 1] && T[m + 1].t === 'id' && T[m + 2] && T[m + 2].v === '=') names.push(T[m + 1].v);
      if (t.t === 'p' && t.v === ';') { e = m; break; }
      const nx = T[m + 1];
      if (!nx) { e = m; break; }
      if (src.slice(t.e, nx.s).includes('\n')) {
        const contEnd = (t.t === 'p' && /^(,|=|\+|-|\*|\/|%|&|\||\^|!|\?|:|<|>|\.|=>|\?\.|\.\.\.)$/.test(t.v));
        const contStart = (nx.t === 'p' && /^(\.|,|\?|:|\+|-|\*|\/|%|&|\||\^|=|\)|\]|}|\(|\[|=>|\?\.)$/.test(nx.v)) || (nx.t === 'id' && /^(in|of|instanceof)$/.test(nx.v));
        if (!contEnd && !contStart) { e = m; break; }
      }
    }
    const ids = new Set();
    for (let m = i; m <= e; m++) { const t = T[m]; if (t.t === 'id' && !(T[m - 1] && T[m - 1].t === 'p' && (T[m - 1].v === '.' || T[m - 1].v === '?.'))) ids.add(t.v); }
    /* a comment written just above the declaration goes with it */
    let s0 = k.s; const before = src.slice(0, s0), cm = before.match(/(?:\/\*(?:(?!\*\/)[\s\S])*\*\/[ \t]*\n|\/\/[^\n]*\n)+[ \t]*$/);
    if (cm && !/\S/.test(before.slice(before.lastIndexOf('\n', before.length - cm[0].length - 1) + 1, before.length - cm[0].length))) s0 -= cm[0].length;
    res.push({names, text: src.slice(s0, T[e].e), ids});
    i = e;
  }
  return res;
}
const decls = new Map(), list = [];
let seq = 0;
for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
  for (const d of declarations(m[1])) { d.seq = seq++; d.names.forEach((n) => decls.set(n, d)); list.push(d); }   /* a later declaration of the same name wins, as it does in the page */
}
const take = new Set(), want = [...ROOTS];
while (want.length) {
  const n = want.pop(), d = decls.get(n);
  if (!d || take.has(d) || SKIP.has(n)) continue;
  take.add(d);
  d.ids.forEach((id) => { if (decls.has(id) && !SKIP.has(id)) want.push(id); });
}
const missing = ROOTS.filter((n) => !decls.has(n));
if (missing.length) throw new Error('not found in income-calculator.html: ' + missing.join(', '));
const parts = [...take].sort((a, b) => a.seq - b.seq);
if (process.argv.includes('--list')) { console.log(parts.map((d) => d.names.join(', ')).join('\n')); process.exit(0); }
const body = parts.map((d) => d.names.includes(STATE) ? d.text.replace(new RegExp('\\bconst\\s+' + STATE + '\\s*='), 'const S_TEMPLATE =') : d.text).join('\n');
const ver = (html.match(/assets\/income-rules\.js\?v=([\d.]+)/) || [])[1] || '';
const out = `/* Mortgage Suite - the Income Calculator's income math. GENERATED by tools/build-income-calc.mjs from income-calculator.html;
   edit the calculator there and run the tool again. The Document Builder uses it (window.MTIncomeCalc) to work out an income
   from a VOE or a worksheet exactly as the calculator does. */
(function () {
let ${STATE} = null;
${body}
/* a saved Income Calculator file read the way the calculator's own Open does it: the template first, the file's parts over it */
function useFile(file) {
  const s = JSON.parse(JSON.stringify(S_TEMPLATE));
  Object.keys(s).forEach((k) => { if (file && file[k] !== undefined) s[k] = JSON.parse(JSON.stringify(file[k])); });
  ${STATE} = s; normalise(); return s;
}
function withFile(file, fn) { const keep = ${STATE}; try { return fn(useFile(file)); } finally { ${STATE} = keep; } }
window.MTIncomeCalc = {
  calcW2: calcW2, newW2: newW2, monthlyFromFreq: monthlyFromFreq, FREQ: FREQ, DTI_MAX: DTI_MAX,
  /* every figure of a saved file: each job, the totals, the DTI and the agency's limit */
  file: function (file) { return withFile(file, (s) => ({file: s, jobs: s.w2.map((j) => ({job: j, r: calcW2(j)})), totals: calcTotals(), max: DTI_MAX[s.agency] || DTI_MAX.FNMA, agency: s.agency})); },
  from: 'income-calculator.html${ver ? ' ' + ver : ''}'
};
})();
`;
const file = path.join(root, 'assets/income-calc.js');
if (process.argv.includes('--check')) {
  if (!existsSync(file) || readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== out) { console.error('assets/income-calc.js is out of date: run node tools/build-income-calc.mjs'); process.exit(1); }
  console.log('assets/income-calc.js is up to date');
} else { writeFileSync(file, out); console.log(`wrote assets/income-calc.js (${out.length.toLocaleString()} bytes, ${parts.length} declarations)`); }
