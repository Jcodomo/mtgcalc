/* Mortgage Suite 56.6 - Document Builder (Income Calculator, Full Suite and the Loan Suite pages).
   Builds, previews, prints and saves as PDF: contract addenda (five styles, up to 4 buyers and 4 sellers, a seller-concession
   and transfer-tax calculator, 203(k) / HomeStyle / FHA / VA clauses, a contract dropped in to fill the parties), residential
   leases (four styles), contractor estimates, profit and loss statements, commitment letters (filled from a lender's
   conditional approval read with OCR, with each condition kept or dropped), requests for verification of employment (Part I
   of the Form 1005 layout, the employer's parts left blank) and a mortgage insurance & renovation fee worksheet. Every builder starts from the loan file on this browser and keeps its own draft. Nothing leaves the browser
   except a property search the user starts (OpenStreetMap / Google). */
(function () {
  'use strict';
  if (window.MTBuild && !window.MTBuild.__lazy) return;          /* v57: the lazy stand-in (mt-build-lazy.js) gives way to the real builder */
  var $ = function (id) { return document.getElementById(id); };
  var SELF = (document.currentScript && document.currentScript.src) || '';   /* 57.10: the signature maker loads from beside this file */
  function G(n) { try { return (0, eval)(n); } catch (e) { return undefined; } }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
  function N(v) { if (typeof v === 'number') return isFinite(v) ? v : 0; var t = String(v == null ? '' : v).trim().toLowerCase(), neg = /^\(.*\)$/.test(t) || /^-/.test(t), m = 1;
    if (/k$/.test(t)) { m = 1e3; t = t.slice(0, -1); } else if (/m$/.test(t)) { m = 1e6; t = t.slice(0, -1); }
    t = t.replace(/[()$,\s%]/g, '').replace(/^-/, ''); var n = parseFloat(t); return isFinite(n) ? (neg ? -n : n) * m : 0; }
  function usd(v, d) { var n = N(v); d = d == null ? 2 : d; return (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d}); }
  function short$(v) { var n = N(v); if (n >= 1e6 && n % 1e4 === 0) return '$' + (n / 1e6).toString() + 'M'; if (n >= 1000 && n % 1000 === 0) return '$' + (n / 1000) + 'K'; if (n >= 1000 && n % 100 === 0) return '$' + (n / 1000).toFixed(1) + 'K'; return usd(n); }
  function pct(v, d) { return (N(v) * 100).toFixed(d == null ? 2 : d) + '%'; }
  function longDate(s) { var d = parseDate(s); return d ? d.toLocaleDateString('en-US', {month: 'long', day: 'numeric', year: 'numeric'}) : (s || ''); }
  function ordDate(s) { var d = parseDate(s); if (!d) return s || ''; var n = d.getDate(), suf = n % 10 === 1 && n !== 11 ? 'ST' : n % 10 === 2 && n !== 12 ? 'ND' : n % 10 === 3 && n !== 13 ? 'RD' : 'TH'; return d.toLocaleDateString('en-US', {month: 'long'}).toUpperCase() + ' ' + n + suf; }
  function slashDate(s) { var d = parseDate(s); return d ? (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear() : (s || ''); }
  /* Relative dates (56.7): Today, Tomorrow, Yesterday, "30 days ago", "3 months back", "in 2 weeks", "2 years from now",
     "+30d" / "-3m" / "+1y", "next month", "last year", "end of month", "end of next month", "first of next month".
     They become a fixed date when the box is left, so a document dated "Today" does not change tomorrow. */
  var NUMW = {a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, eighteen: 18, twenty: 20, thirty: 30, sixty: 60, ninety: 90};
  function shiftDate(d, n, unit) {
    var r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    if (/^d/.test(unit)) r.setDate(r.getDate() + n);
    else if (/^w/.test(unit)) r.setDate(r.getDate() + 7 * n);
    else { var months = /^y/.test(unit) ? 12 * n : n, day = r.getDate(); r.setDate(1); r.setMonth(r.getMonth() + months); var last = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate(); r.setDate(Math.min(day, last)); }
    return r;
  }
  function relDate(text) {
    var t = String(text || '').trim().toLowerCase().replace(/\s+/g, ' '); if (!t) return null;
    t = t.replace(/\b(?:the )?(\d{1,2})(?:st|nd|rd|th)? (?:of )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)([a-z]*\.?)/, '$2$3 $1').replace(/ the (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/, ' $1');
    var today = new Date(); today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (/^(today|now)$/.test(t)) return today;
    if (t === 'tomorrow') return shiftDate(today, 1, 'd');
    if (t === 'yesterday') return shiftDate(today, -1, 'd');
    var m = t.match(/^([+-])\s*(\d+)\s*(d|w|m|y|days?|weeks?|months?|years?|mos?|yrs?)?$/);
    if (m) return shiftDate(today, (m[1] === '-' ? -1 : 1) * +m[2], m[3] ? m[3].replace(/^mo.*/, 'm') : 'd');
    var n = '(\\d+|' + Object.keys(NUMW).join('|') + ')', u = '(days?|weeks?|months?|years?|yrs?|mos?)';
    var toN = function (x) { return /^\d+$/.test(x) ? +x : NUMW[x]; }, unitOf = function (x) { return x.replace(/^mo.*/, 'm').replace(/^yr.*/, 'y'); };
    m = t.match(new RegExp('^' + n + ' ' + u + ' (ago|back|before( today)?|prior|earlier|previous)$')); if (m) return shiftDate(today, -toN(m[1]), unitOf(m[2]));
    m = t.match(new RegExp('^(?:in |plus )?' + n + ' ' + u + '(?: (from now|from today|later|ahead|out|after|hence))?$')); if (m && (/^in |^plus /.test(t) || m[3])) return shiftDate(today, toN(m[1]), unitOf(m[2]));
    /* 57.8: "5 years ago today", "5 years" (= ago), "5 years ago on January 1st", "January 1st 5 years ago", "Jan 1 of last year", "January 1st" */
    var MON = {jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11}, md = '(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\\.? (\\d{1,2})(?:st|nd|rd|th)?';
    var onDay = function (d, mo, day) { var mm = MON[mo.slice(0, 4) === 'sept' ? 'sept' : mo.slice(0, 3)], last = new Date(d.getFullYear(), mm + 1, 0).getDate(); return new Date(d.getFullYear(), mm, Math.min(+day, last)); };
    m = t.match(new RegExp('^' + n + ' ' + u + ' (?:ago|back|before|prior|earlier)(?: (?:as of |from )?today| today)?$')); if (m) return shiftDate(today, -toN(m[1]), unitOf(m[2]));
    m = t.match(new RegExp('^' + n + ' ' + u + '$')); if (m) return shiftDate(today, -toN(m[1]), unitOf(m[2]));
    m = t.match(new RegExp('^' + n + ' ' + u + ' (?:ago|back|before|prior)(?: on| as of)? (?:the )?' + md + '$')); if (m) return onDay(shiftDate(today, -toN(m[1]), unitOf(m[2])), m[3], m[4]);
    m = t.match(new RegExp('^(?:on )?' + md + ',? ' + n + ' ' + u + ' (?:ago|back|before|prior)$')); if (m) return onDay(shiftDate(today, -toN(m[3]), unitOf(m[4])), m[1], m[2]);
    m = t.match(new RegExp('^(?:on )?' + md + '(?:,? (?:of )?(this|next|last) year)?$')); if (m) return onDay(m[3] && m[3] !== 'this' ? shiftDate(today, m[3] === 'next' ? 1 : -1, 'y') : today, m[1], m[2]);
    m = t.match(new RegExp('^(?:in |plus )?' + n + ' ' + u + ' (?:from now|from today|ahead|later)(?: on| as of)? (?:the )?' + md + '$')); if (m) return onDay(shiftDate(today, toN(m[1]), unitOf(m[2])), m[3], m[4]);
    var WD = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    m = t.match(/^(?:(next|last|this|coming|past) )?(sun|mon|tue|wed|thu|fri|sat)[a-z]*$/);
    if (m) { var wd = WD.indexOf(m[2]), dd = wd - today.getDay(); if (m[1] === 'last' || m[1] === 'past') { if (dd >= 0) dd -= 7; } else if (m[1] === 'this') { if (dd < 0) dd += 7; } else if (dd <= 0) dd += 7; return shiftDate(today, dd, 'd'); }
    m = t.match(/^(next|last|this) (week|month|year)$/); if (m) return m[1] === 'this' ? today : shiftDate(today, m[1] === 'next' ? 1 : -1, m[2]);
    m = t.match(/^(end|first|start|beginning) of (?:the )?(this |next |last )?(month|year)$/);
    if (m) { var base = m[2] && m[2].trim() !== 'this' ? shiftDate(today, m[2].trim() === 'next' ? 1 : -1, m[3]) : today;
      if (m[3] === 'year') return /end/.test(m[1]) ? new Date(base.getFullYear(), 11, 31) : new Date(base.getFullYear(), 0, 1);
      return /end/.test(m[1]) ? new Date(base.getFullYear(), base.getMonth() + 1, 0) : new Date(base.getFullYear(), base.getMonth(), 1); }
    return null;
  }
  function parseDate(s) { if (!s) return null; s = String(s).trim(); var rel = relDate(s); if (rel) return rel; var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return new Date(+m[1], +m[2] - 1, +m[3]); m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/); if (m) return new Date(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[1] - 1, +m[2]);
    if (!/^[A-Za-z]{3,9}\.?\s+\d{1,2}(st|nd|rd|th)?,?\s+\d{4}$|^\d{1,2}\s+[A-Za-z]{3,9}\.?,?\s+\d{4}$/.test(s)) return null; var d = new Date(s.replace(/(\d)(st|nd|rd|th)/, '$1').replace('.', '')); return isNaN(d) ? null : d; }
  function iso(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function addDays(s, n) { var d = parseDate(s) || new Date(); d.setDate(d.getDate() + n); return iso(d); }
  /* dates are typed freely ("3/15/2026", "March 15, 2026", "on or before April 30, 2026", "TBD"); phrases are printed as typed */
  function isPhrase(s) { return !!s && !parseDate(s) || /^\s*(on|by|no later|within|prior|before|after|tbd|to be)/i.test(String(s || '')); }
  function when(s, fmt) { return isPhrase(s) ? String(s).trim() : (fmt || longDate)(s); }
  function occNorm(o) { return /invest/i.test(o) ? 'Investment' : /second|vacation/i.test(o) ? 'Second Home' : 'Primary Residence'; }
  function joinNames(a, last) { a = a.filter(Boolean); if (a.length < 2) return a.join(''); return a.slice(0, -1).join(', ') + (last || ' and ') + a[a.length - 1]; }
  function uid() { return 'b' + Math.random().toString(36).slice(2, 9); }
  function store() { try { return window.mortgageSuite && window.mortgageSuite.store; } catch (e) { return null; } }
  function say(t) { try { if (window.LOS && LOS.say) return LOS.say('Document builder', t, 'good', 4500); } catch (e) {} try { var T = G('toast'); if (typeof T === 'function') return T(t); } catch (e) {} }

  /* ---------------------------------------------------------------- the loan file */
  var STATES = {AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming'};
  var STATE_NAMES = Object.keys(STATES).map(function (k) { return STATES[k]; }).sort();
  function stateName(s) { s = String(s || '').trim(); if (STATES[s.toUpperCase()]) return STATES[s.toUpperCase()]; var hit = STATE_NAMES.filter(function (n) { return n.toLowerCase() === s.toLowerCase(); })[0]; return hit || s; }
  function stateAbbr(s) { var n = stateName(s); return Object.keys(STATES).filter(function (k) { return STATES[k] === n; })[0] || s; }
  function file() {
    var f = {borrowers: [], address: '', city: '', state: '', zip: '', county: '', price: 0, concession: 0, program: '', occupancy: 'Primary Residence', downPct: 0, rate: 0, term: 30, loan: 0, base: 0, payment: 0, taxes: 0, ins: 0, mi: 0, emd: 0, closingDate: '', value: 0, reno: null};
    var st = fileSource ? {activeInputs: fileSource.inputs, cachedOutputs: fileSource.outputs, outputsFor: function () { return null; }} : store();
    if (st && st.activeInputs) {
      var a = st.activeInputs, o = null; try { o = st.cachedOutputs || st.outputsFor(a); } catch (e) {}
      f.borrowers = String(a.borrowerName || '').split(/\s*(?:&|,| and )\s*/i).filter(Boolean);
      f.address = a.propertyAddress || ''; f.city = a.city || ''; f.state = a.state || ''; f.zip = a.zipCode || ''; f.county = a.nyCounty || '';
      f.price = N(a.basePurchasePrice); f.concession = N(a.sellerConcessionAmount); f.program = a.loanProgram || ''; f.occupancy = a.occupancy || f.occupancy;
      f.downPct = N(a.finalDownPaymentPct); f.rate = N(a.interestRate) * 100; f.term = N(a.termYears) || 30; f.value = N(a.asIsValue) || f.price;
      f.emd = N(a.closing && a.closing.earnestMoneyDeposit); f.closingDate = a.closingDate || '';
      if (o && o.loan) { f.loan = N(o.loan.totalLoan); f.base = N(o.loan.maximumBaseLoan); }
      if (o && o.payment) { f.payment = N(o.payment.totalMonthlyPayment); f.pi = N(o.payment.principalAndInterest); f.taxes = N(o.payment.monthlyTaxes); f.ins = N(o.payment.monthlyInsurance); f.mi = N(o.payment.monthlyFhaMip) || N(o.payment.monthlyPmi); f.miRate = N(o.payment.fhaMipRateUsed) || N(o.payment.pmiRateUsed); f.ufmip = N(o.loan && o.loan.ufmip); }
      if (o && o.renovationOut && o.renovationOut.active) f.reno = o.renovationOut;
      f.renovation = !!a.renovation; f.inputs = a; f.outputs = o;
    } else {
      var live = null; try { live = JSON.parse(localStorage.getItem('mt.live.loan.v1') || 'null'); } catch (e) {}
      var L = live && live.loan; if (L) { f.price = L.price; f.value = L.value; f.loan = L.total; f.base = L.base; f.rate = L.rate; f.term = L.term; f.program = L.program; f.taxes = L.taxes; f.ins = L.ins; f.mi = L.mi; f.miRate = L.miRate / 100; f.pi = L.pi; f.payment = L.housing; f.address = L.address || ''; f.occupancy = L.occ || f.occupancy; if (L.borrower) f.borrowers = L.borrower.split(/\s*(?:&|,| and )\s*/i).filter(Boolean); }
      var wf = null; try { wf = JSON.parse(localStorage.getItem('mtgcalc-shared-workflow-v1') || 'null'); } catch (e) {}
      var si = wf && wf.suiteInputs; if (si) { f.state = f.state || si.state || ''; f.zip = f.zip || si.zipCode || ''; f.address = f.address || si.propertyAddress || ''; f.concession = N(si.sellerConcessionAmount); f.downPct = N(si.finalDownPaymentPct); f.city = si.city || ''; f.county = si.nyCounty || ''; f.emd = N(si.closing && si.closing.earnestMoneyDeposit); f.closingDate = si.closingDate || ''; if (!f.price) f.price = N(si.basePurchasePrice); }
    }
    var S = G('S'); if (S && S.w2) { var b = [S.b1, S.b2].filter(Boolean); if (b.length && !f.borrowers.length) f.borrowers = b; if (!f.address && S.loan && S.loan.address) f.address = S.loan.address; }
    return f;
  }
  function fullAddress(o) { var cityLine = [o.city, [stateAbbr(o.state || ''), o.zip].filter(Boolean).join(' ')].filter(Boolean).join(', '); return [o.address, cityLine].filter(Boolean).join(', '); }

  /* ------------------------------------------------------------ reference tables */
  function D() { var M = window.MTData || {}; if (!M.transferTaxes && window.__amdGet) { try { M = {transferTaxes: __amdGet('src/core/data/transferTaxes'), concessionLimits: __amdGet('src/core/data/concessionLimits'), luxuryTaxes: __amdGet('src/core/data/luxuryTaxes')}; } catch (e) {} } return M; }
  function transferTax(state, price, nyc) {
    var M = D(), T = M.transferTaxes, nm = stateName(state); if (!T || !nm) return null;
    if (nm === 'New York' && T.nyTransferTaxRate) { var r = T.nyTransferTaxRate(price, !!nyc); return {rate: r, payer: 'Seller', buyerShare: 0, note: nyc ? 'NY State plus NYC real property transfer tax' : 'NY State transfer tax (the 0.65% rate at $3M+ applies only in NYC)'}; }
    var row = T.lookupTransferTax ? T.lookupTransferTax(nm) : null; if (!row) return null;
    return {rate: row.rate || 0, payer: row.payer, buyerShare: row.buyerShare || 0, note: row.note || ''};
  }
  function mansionTax(state, price, nyc) { var M = D(), L = M.luxuryTaxes; if (!L || !L.lookupLuxuryTaxRow) return null; var r = L.lookupLuxuryTaxRow(stateName(state), price, undefined, !!nyc);   /* 57.16: NY tiers from $2M are NYC only */ return r && r.rate ? r : null; }
  function concessionLimit(program, occ, ltv) { var M = D(), C = M.concessionLimits; var p = /fha/i.test(program) ? 'FHA' : /\bva\b/i.test(program) ? 'VA' : /usda/i.test(program) ? 'USDA' : 'Conventional';
    if (p === 'VA') return {limitPct: .04, note: 'VA: seller concessions up to 4% (closing costs and prepaids are not counted)'};
    if (p === 'USDA') return {limitPct: .06, note: 'USDA: up to 6%'};
    if (C && C.concessionLimitFor) return C.concessionLimitFor(p, occ, ltv);
    return {limitPct: p === 'FHA' ? .06 : ltv > .9 ? .03 : ltv > .75 ? .06 : .09, note: ''}; }

  /* --------------------------------------------------------------------- drafts */
  var KEY = 'mt.builder.v1', drafts = {};
  try { drafts = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { drafts = {}; }
  var saveT = 0; function persist() { clearTimeout(saveT); saveT = setTimeout(function () { try { localStorage.setItem(KEY, JSON.stringify(drafts)); } catch (e) {} }, 300); }

  /* ======================================================================== UI */
  var B = {}, cur = 'addendum';
  var CSS = [
    '#mtB{position:fixed;inset:0;z-index:2147483150;display:none;background:rgba(3,12,32,.72)}#mtB.open{display:block}',
    '#mtB .mb{position:absolute;inset:12px;display:grid;grid-template-columns:200px minmax(330px,470px) 1fr;grid-template-rows:auto 1fr;border-radius:14px;overflow:hidden;background:#06142e;color:#e6eefb;border:1px solid #123058;box-shadow:0 30px 80px rgba(0,0,0,.5);font:13.5px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}',
    '#mtB .mb-top{grid-column:1/-1;display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid #123058;background:#081a3a}',
    '#mtB .mb-top h2{margin:0;font-size:16px;flex:1}#mtB .mb-top .sub{font-size:12px;color:#9db0c8;font-weight:500;margin-left:8px}',
    '#mtB .mb-nav{overflow:auto;border-right:1px solid #123058;padding:8px}#mtB .mb-nav button{all:unset;box-sizing:border-box;display:block;width:100%;padding:9px 11px;border-radius:9px;cursor:pointer;font-weight:600;color:#c9d7ee;margin-bottom:2px}',
    '#mtB .mb-nav button small{display:block;font-weight:500;font-size:11.5px;color:#8ea3c0}#mtB .mb-nav button[aria-current="true"]{background:#123a75;color:#fff}#mtB .mb-nav button:hover{background:#0c2550}#mtB .mb-nav button:focus-visible{outline:2px solid #5aa2ff}',
    '#mtB .mb-form{overflow:auto;padding:12px 14px 40px;border-right:1px solid #123058}#mtB .mb-prev{display:flex;flex-direction:column;background:#30384a;min-width:0}',
    '#mtB .mb-prev iframe{flex:1;border:0;width:100%;background:#7b8394}',
    '#mtB fieldset{border:1px solid #1c3a66;border-radius:11px;padding:10px 12px 12px;margin:0 0 12px}#mtB legend{padding:0 6px;font-weight:700;font-size:12.5px;color:#9fc4ff;letter-spacing:.02em}',
    '#mtB .g{display:grid;grid-template-columns:1fr 1fr;gap:8px 10px}#mtB .g3{grid-template-columns:1fr 1fr 1fr}#mtB .w{grid-column:1/-1}',
    '#mtB label.f{display:grid;align-content:end;gap:3px;font-size:11.5px;font-weight:600;color:#9db0c8;min-width:0}',   /* a longer label beside it lifts the text, not the box: boxes in a row keep their height and line up */
    '#mtB input[type=text],#mtB input[type=date],#mtB input:not([type]),#mtB select,#mtB textarea{box-sizing:border-box;width:100%;min-width:0;padding:7px 9px;border-radius:8px;border:1px solid #23446f;background:#041026;color:#eef4ff}',
    /* the fields' font, at no specificity: a page that sets its own (Full Suite: the page font) keeps it, and a page that sets
       none gets the panel's font instead of the browser's Arial and monospace. (It was 'font:500 13.5px/1.3 inherit', which
       browsers drop as a whole - inherit is not allowed inside the shorthand.) */
    ':where(#mtB input,#mtB select,#mtB textarea){font-family:inherit;font-size:13.5px}',
    '#mtB textarea{min-height:64px;resize:vertical}#mtB input:focus,#mtB select:focus,#mtB textarea:focus{outline:2px solid #5aa2ff;outline-offset:0;border-color:#5aa2ff}',
    '#mtB .ck{display:flex;gap:8px;align-items:flex-start;font-size:13px;color:#dfe8f7;font-weight:500;cursor:pointer}#mtB .ck input{margin-top:3px;accent-color:#5aa2ff}',
    '#mtB .btn{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:8px;border:1px solid #2b5590;font-weight:600;font-size:12.5px;cursor:pointer;color:#dfe8f7;position:relative;overflow:hidden;white-space:nowrap}',
    '#mtB .btn.pri{background:#5aa2ff;border-color:#5aa2ff;color:#04122b}#mtB .btn:hover{border-color:#5aa2ff}#mtB .btn:focus-visible{outline:2px solid #8cc0ff;outline-offset:2px}#mtB .btn input[type=file]{position:absolute;inset:0;opacity:0;cursor:pointer}',
    '#mtB .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}#mtB .note{font-size:12px;color:#9db0c8;margin:6px 0 0}#mtB .ok{color:#3fcf8e}#mtB .bad{color:#ff8a7a}#mtB .warn{color:#f0b357}',
    '#mtB .kv{display:grid;grid-template-columns:1fr auto;gap:3px 12px;font-size:12.5px;margin-top:8px;padding:9px 11px;border-radius:9px;background:#081d40;border:1px solid #1c3a66}#mtB .kv b{text-align:right;font-variant-numeric:tabular-nums}',
    '#mtB .drop{border:1.5px dashed #2b5590;border-radius:11px;padding:10px 12px;display:flex;gap:10px;align-items:center;justify-content:space-between;margin-bottom:12px}#mtB .drop.over{border-color:#5aa2ff;background:#0b2350}',
    '#mtB .list .it{border:1px solid #1c3a66;border-radius:9px;padding:8px 9px;margin-bottom:6px}#mtB .list .it .hd{display:flex;gap:8px;align-items:center}#mtB .list .it .vgp{display:flex;align-items:baseline;gap:8px;margin:10px 0 6px;padding-top:8px;border-top:1px solid #1c3a66;font-size:12.5px;color:#9fc4ff}#mtB .list .it .hd+.vgp{border-top:0;padding-top:0;margin-top:6px}#mtB .list .it .vgp b{font-weight:700}#mtB .list .it .vgp span{flex:1;color:#8aa3c7;font-size:12px}#mtB .list .it .vgp .btn{padding:3px 9px;font-size:12px}#mtB .vcalc{border:1px solid #1c3a66;border-radius:9px;padding:8px 9px;margin-top:8px}#mtB .vcalc .hd{display:flex;gap:8px;align-items:center;margin-bottom:6px}#mtB .vcalc .g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px 8px}#mtB .vcalc table{width:100%;border-collapse:collapse;margin-top:8px;font-size:12px;table-layout:fixed}#mtB .vcalc th{font-weight:600;color:#9db0c8;text-align:right;padding:2px 4px}#mtB .vcalc th:first-child{text-align:left;width:27%}#mtB .vcalc td{padding:2px 3px}#mtB .vcalc td input{text-align:right;padding:5px 7px}#mtB .vcalc .vres{margin-top:8px;padding:7px 9px;border-radius:8px;background:#081d40;border:1px solid #1c3a66}#mtB .vcalc.off>:not(.hd){opacity:.55}#mtB .vcalc table th:first-child{width:38%}#mtB .vcalc .vu{display:inline-flex;align-items:center;gap:6px;cursor:pointer;color:#dfe8f7;font-weight:600}#mtB .vcalc th .vu{font-weight:600;color:#9db0c8}#mtB .vcalc .vu input{width:16px;height:16px;margin:0;accent-color:#5aa2ff;flex:none}#mtB .vcalc tr.sub th{font-weight:400;font-size:11.5px;padding-left:26px}#mtB .vcalc .vmeth{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:6px 10px;margin-top:8px;padding-top:8px;border-top:1px solid #1c3a66}#mtB .vcalc .vmeth .vm2{display:grid;grid-template-columns:minmax(0,1fr) 92px;gap:6px}#mtB .vcalc .vmeth .vbar{grid-column:1/-1;margin-top:0}#mtB .vbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}#mtB .vbar>.note{flex:1 1 160px;margin:0}#mtB .vtrk{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px 8px}#mtB .vcmpw{margin-top:8px;border:1px solid #1c3a66;border-radius:8px;padding:6px 9px}#mtB .vcmpw summary{cursor:pointer;font-weight:600}#mtB table.vcmp{width:100%;border-collapse:collapse;margin-top:6px;font-size:12px}#mtB table.vcmp th,#mtB table.vcmp td{padding:3px 5px;text-align:right;border-top:1px solid #12305a}#mtB table.vcmp th[scope=row],#mtB table.vcmp thead th:first-child{text-align:left;font-weight:400;color:#9db0c8}#mtB table.vcmp tr.dif td,#mtB table.vcmp tr.dif th{font-weight:700;color:#ffd27a}@media (max-width:560px){#mtB .vcalc .g3,#mtB .vtrk{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    '#mtB .x{all:unset;cursor:pointer;color:#ff8a7a;font-weight:700;padding:2px 7px;border-radius:6px}#mtB .x:hover{background:#2a1020}#mtB .x:focus-visible{outline:2px solid #8ab4ff;outline-offset:1px}#mtB .esl .off>span:first-child{text-decoration:line-through;opacity:.55}',
    '#mtB .sr{margin-top:6px;border:1px solid #1c3a66;border-radius:9px;overflow:hidden}#mtB .sr button{all:unset;box-sizing:border-box;display:block;width:100%;padding:7px 9px;font-size:12.5px;cursor:pointer;border-top:1px solid #142d52}#mtB .sr button:first-child{border-top:0}#mtB .sr button:hover{background:#0c2550}',
    '#mtB .cond{display:grid;grid-template-columns:auto 1fr auto;gap:6px;align-items:start;padding:6px 0;border-top:1px solid #142d52}#mtB .cond textarea{min-height:44px;font-size:12.5px}#mtB .cond select{width:auto;font-size:12px;padding:4px 6px}',
    '@media (max-width:980px){#mtB .mb{grid-template-columns:1fr;grid-template-rows:auto auto auto 1fr;inset:0;border-radius:0}#mtB .mb-nav{display:flex;overflow:auto;border-right:0;border-bottom:1px solid #123058}#mtB .mb-nav button{width:auto;flex:none}#mtB .mb-nav button small{display:none}#mtB .mb-form{border-right:0;max-height:none}#mtB .mb-prev{min-height:70vh}}',
    '#mtB .dtw{display:flex;gap:4px;position:relative}#mtB .dtw input[type=text]{flex:1}#mtB .pkb{all:unset;box-sizing:border-box;display:grid;place-items:center;width:34px;border:1px solid #23446f;border-radius:8px;cursor:pointer;color:#9fc4ff}#mtB .pkb:hover{border-color:#5aa2ff}#mtB .pkb:focus-visible{outline:2px solid #5aa2ff}',
    '#mtB .dtw input.pk{position:absolute;right:0;bottom:0;width:34px;height:2px;opacity:0;pointer-events:none;border:0;padding:0}',
    '#mtB .sync{display:grid;grid-template-columns:1fr auto 1fr;gap:6px;align-items:end}#mtB .sync .eq{padding-bottom:9px;color:#8ea3c0;font-weight:700}#mtB .man{font-size:11.5px;color:#f0b357;font-weight:600}',
    '#mtB .wd .it textarea{min-height:52px;font-size:12.5px}#mtB .wd .it .hd b{font-size:12px}#mtB .wd .ed{color:#f0b357;font-size:11px;font-weight:600}',
    '#mtB .mb-top .btn[aria-pressed="true"]{background:#f0b357;border-color:#f0b357;color:#1d1300}#mtB .mb-prev .pe{padding:6px 12px;font-size:12px;background:#f0b357;color:#1d1300;font-weight:600}',
    '#mtB .fitbar{display:flex;gap:12px;align-items:center;padding:6px 12px;font-size:12px;background:#0b2350;color:#cfe0f7;border-bottom:1px solid #123058}#mtB .fitbar{flex-wrap:wrap}#mtB .fitbar label{display:flex;gap:6px;align-items:center;font-weight:600;white-space:nowrap;cursor:pointer}#mtB .fitbar select{width:auto;padding:3px 6px;font-size:12px;border-radius:6px}#mtB .fitbar input{accent-color:#5aa2ff}#mtB .fitbar.warn{background:#3a2a06;color:#f6d79a}',
    '#mtB .mb-top{position:relative;flex-wrap:wrap}#mtB .fillfrom select{all:unset;margin-left:6px;max-width:180px;font-weight:600;color:#9fc4ff;cursor:pointer}#mtB .fillfrom select option{color:#04122b}',
    '#mtB .vmenu{position:absolute;right:14px;top:52px;z-index:5;min-width:330px;background:#0a1b38;border:1px solid #2b5590;border-radius:10px;box-shadow:0 14px 34px rgba(0,0,0,.45);padding:6px}#mtB .vmenu button{all:unset;box-sizing:border-box;display:block;width:100%;padding:8px 10px;border-radius:8px;cursor:pointer;font-size:12.5px}#mtB .vmenu button:hover,#mtB .vmenu button:focus-visible{background:#123a75}#mtB .vmenu small{display:block;color:#9db0c8}#mtB .vmenu p{margin:4px 10px 6px;font-size:11.5px;color:#9db0c8}',
    '#mtB .secr{border-bottom:1px solid #142d52;padding:4px 0}#mtB .secr.off .ck span{opacity:.5;text-decoration:line-through}#mtB .sece{padding:6px 0 6px 26px}',
    '#mtB .btn:disabled{opacity:.45;cursor:not-allowed}',
    '@media print{#mtB{display:none!important}}'
  ].join('\n');

  function field(b, k, label, opt) {
    opt = opt || {}; var s = drafts[b], v = s[k] == null ? '' : s[k], t = opt.type || 'text', cls = 'f' + (opt.wide ? ' w' : '');
    var a = ' data-b="' + b + '" data-k="' + k + '"' + (opt.addr != null ? ' data-addr="' + opt.addr + '"' : '') + (opt.addrLine ? ' data-addr-line="1"' : '') + (opt.addrPair ? ' data-addr-pair="' + opt.addrPair + '"' : '');
    if (t === 'select') return '<label class="' + cls + '">' + label + '<select' + a + '>' + opt.options.map(function (o) { o = Array.isArray(o) ? o : [o, o]; return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>';
    if (t === 'textarea') return '<label class="' + cls + '">' + label + '<textarea' + a + ' rows="' + (opt.rows || 3) + '" placeholder="' + esc(opt.ph || '') + '">' + esc(v) + '</textarea></label>';
    if (t === 'check') return '<label class="ck' + (opt.wide ? ' w' : '') + '"><input type="checkbox"' + a + (v ? ' checked' : '') + '><span>' + label + '</span></label>';
    /* dates: typed freely, with a calendar button that fills the box */
    if (t === 'date') return '<label class="' + cls + '">' + label + '<span class="dtw"><input type="text" data-fdate="1"' + a + ' value="' + esc(v) + '" placeholder="' + esc(opt.ph || '3/15/2026, Today, 30 days ago, in 1 year…') + '" title="Type a date, or Today, Tomorrow, 30 days ago, 3 months back, in 2 weeks, +30d, end of month" autocomplete="off">' +
      '<button type="button" class="pkb" data-a="pick" aria-label="Pick ' + esc(label) + ' from a calendar" title="Calendar"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M4 1h1.5v1.5h5V1H12v1.5h1.5A1.5 1.5 0 0 1 15 4v9.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 1 13.5V4a1.5 1.5 0 0 1 1.5-1.5H4zM2.5 6v7.5h11V6z"/></svg></button><input type="date" class="pk" tabindex="-1" aria-hidden="true"></span></label>';
    /* 57.5: profile fields (company, NMLS, contacts) suggest every value used before */
    if (!opt.list && (b === 'commit' || b === 'cpa' || b === 'lox' || b === 'voe') && typeof hist === 'function' && (PROFILE_KEYS.indexOf(k) >= 0 || HIST_ONLY.indexOf(k) >= 0)) { var hv = hist(k).filter(function (x) { return x !== String(v); }); if (hv.length) opt = Object.assign({}, opt, {list: hv}); }
    /* open lists: pick a suggestion or type anything */
    var list = opt.list ? ' list="mtBdl-' + b + '-' + k + '"' : '', dl = opt.list ? '<datalist id="mtBdl-' + b + '-' + k + '">' + opt.list.map(function (o) { return '<option value="' + esc(o) + '">'; }).join('') + '</datalist>' : '';
    return '<label class="' + cls + '">' + label + '<input type="text"' + (t === 'money' || t === 'num' || t === 'pct' ? ' inputmode="decimal"' : '') + list + a + ' value="' + esc(v) + '" placeholder="' + esc(opt.ph || (opt.list ? 'Pick or type' : '')) + '" autocomplete="off">' + dl + '</label>';
  }
  function dateFromPicker(isoStr) { var d = parseDate(isoStr); return d ? (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear() : ''; }
  function dropZone(kind, title, desc, accept) { return '<div class="drop" data-drop="' + kind + '"><div><b>' + title + '</b><div class="note" style="margin:2px 0 0">' + desc + ' Scanned pages, photos, pasted screenshots and pasted text are read with OCR - press Ctrl+V (Cmd+V) to paste. Windows: Win+Shift+S to snip, then Ctrl+V.</div></div><div class="row" style="flex-wrap:wrap;justify-content:flex-end"><button type="button" class="btn" data-mtpaste title="Paste a screenshot from the clipboard">Paste screenshot</button><button type="button" class="btn" data-mtpastetray title="Gather several screenshots and pasted text, then read them together">Paste text / several</button><label class="btn">Choose file(s)<input type="file" multiple accept="' + (accept || '.pdf,image/*,.txt') + '" data-a="' + kind + '"></label></div></div><div id="mtB' + kind + '" class="note"></div>'; }
  function people(b, k, label, max, opt) {
    opt = opt || {}; var arr = drafts[b][k] = drafts[b][k] || ['']; var h = '<fieldset><legend>' + label + ' (up to ' + max + ')</legend>';
    arr.forEach(function (p, i) {
      var o = typeof p === 'object' ? p : {name: p};
      if (opt.checks && i > 0) h += '<div style="border-top:1px solid #142d52;margin:2px 0 8px"></div>';
      h += '<div class="g" style="margin-bottom:6px"><label class="f">' + label.replace(/s$|\(s\)$/, '') + ' ' + (i + 1) + '<input data-b="' + b + '" data-list="' + k + '" data-i="' + i + '" data-f="name" value="' + esc(o.name || '') + '"></label>' +
        (opt.extra ? '<label class="f">' + opt.extra[1] + '<input data-b="' + b + '" data-list="' + k + '" data-i="' + i + '" data-f="' + opt.extra[0] + '"' + (opt.extra[0] === 'mail' ? ' data-addr-line="1"' : '') + (o.subj || o.noAddr ? ' disabled' : '') + ' value="' + esc(o.subj ? 'Same as the premises' : o.noAddr ? 'Left off the lease' : o[opt.extra[0]] || '') + '" placeholder="' + esc(opt.extra[2] || '') + '"></label>' : '<div class="row" style="align-items:end">' + (arr.length > 1 ? '<button type="button" class="x" data-a="rm" data-b="' + b + '" data-list="' + k + '" data-i="' + i + '" aria-label="Remove">Remove</button>' : '') + '</div>') + '</div>';
      if (opt.checks) h += '<div class="row" style="margin:-2px 0 8px;gap:14px">' + opt.checks.map(function (c) { return '<label class="ck"><input type="checkbox" data-b="' + b + '" data-list="' + k + '" data-i="' + i + '" data-f="' + c[0] + '"' + (o[c[0]] ? ' checked' : '') + '><span>' + c[1] + '</span></label>'; }).join('') + '</div>';
      if (opt.extra && arr.length > 1) h += '<div class="row" style="justify-content:flex-end;margin:-4px 0 6px"><button type="button" class="x" data-a="rm" data-b="' + b + '" data-list="' + k + '" data-i="' + i + '">Remove</button></div>';
    });
    if (arr.length < max) h += '<button type="button" class="btn" data-a="add" data-b="' + b + '" data-list="' + k + '">+ Add ' + label.toLowerCase().replace(/s$|\(s\)$/, '') + '</button>';
    return h + '</fieldset>';
  }
  function names(arr) { return (arr || []).map(function (p) { return typeof p === 'object' ? p.name : p; }).filter(function (s) { return s && String(s).trim(); }); }

  /* --------------------------------------------- property search (OSM + Google) */
  function propertyBlock(b, prefix) {
    prefix = prefix || ''; var s = drafts[b];
    return '<fieldset><legend>Property</legend><div class="g">' + field(b, prefix + 'address', 'Street address - start typing for suggestions', {wide: 1, ph: '106 Main St, Unit 2', addr: prefix}) + field(b, prefix + 'city', 'City / town') +
      field(b, prefix + 'state', 'State', {list: STATE_NAMES, ph: 'NY or New York'}) + field(b, prefix + 'zip', 'ZIP') + field(b, prefix + 'county', 'County') +
      field(b, prefix + 'addrFree', 'Address exactly as it should print (optional - replaces the lines above in the document)', {type: 'textarea', wide: 1, rows: 2, ph: 'e.g. 106 Main Street a/k/a Section 12 Block 4 Lot 22, Town of Hempstead, NY 11550'}) + '</div>' +
      '<div class="row" style="margin-top:8px"><button type="button" class="btn" data-a="psearch" data-b="' + b + '" data-p="' + prefix + '">Search address</button>' +
      '<button type="button" class="btn" data-a="pgoogle" data-b="' + b + '" data-p="' + prefix + '">Check on Google</button><button type="button" class="btn" data-a="pfile" data-b="' + b + '" data-p="' + prefix + '">Use loan file address</button><button type="button" class="btn" data-a="pdetails" data-b="' + b + '" data-p="' + prefix + '">Property details</button></div>' +
      '<div class="sr" id="mtBsr-' + b + prefix + '" hidden></div><p class="note">Type a street address and pick a suggestion to fill the city, state, ZIP and county (OpenStreetMap). Google opens a search in a new tab so you can confirm it. <button type="button" class="x" style="color:#9fc4ff" data-a="addrToggle">' + (window.MTAddr && MTAddr.isOff() ? 'Turn address suggestions on' : 'Turn address suggestions off') + '</button></p></fieldset>';
  }
  function psearch(b, p) {
    var s = drafts[b], q = [s[p + 'address'], s[p + 'city'], s[p + 'state'], s[p + 'zip']].filter(Boolean).join(', '), box = $('mtBsr-' + b + p);
    if (!q || !box) return; box.hidden = false; box.innerHTML = '<button type="button" disabled>Searching…</button>';
    fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=us&limit=6&q=' + encodeURIComponent(q), {headers: {'Accept-Language': 'en-US'}})
      .then(function (r) { return r.json(); }).then(function (list) {
        list = (list || []).filter(function (x) { return x.address; });
        if (!list.length) { box.innerHTML = '<button type="button" disabled>No match - check the spelling, or use Check on Google.</button>'; return; }
        box.innerHTML = list.map(function (x, i) { return '<button type="button" data-a="ppick" data-b="' + b + '" data-p="' + p + '" data-i="' + i + '">' + esc(x.display_name) + '</button>'; }).join('');
        box._list = list;
      }).catch(function () { box.innerHTML = '<button type="button" disabled>The address search did not answer - use Check on Google.</button>'; });
  }
  function ppick(b, p, i) {
    var box = $('mtBsr-' + b + p), x = box && box._list && box._list[i]; if (!x) return; var a = x.address, s = drafts[b];
    var street = [a.house_number, a.road].filter(Boolean).join(' ');
    if (street) s[p + 'address'] = street; s[p + 'city'] = a.city || a.town || a.village || a.hamlet || a.suburb || s[p + 'city'] || '';
    s[p + 'state'] = stateName(a.state || ''); s[p + 'zip'] = (a.postcode || '').slice(0, 5); s[p + 'county'] = String(a.county || '').replace(/ County$/, '');
    persist(); renderForm(); refresh();
  }
  function pfile(b, p) { var f = file(), s = drafts[b]; s[p + 'address'] = f.address; s[p + 'city'] = f.city; s[p + 'state'] = stateName(f.state); s[p + 'zip'] = f.zip; s[p + 'county'] = f.county; persist(); renderForm(); refresh(); }
  function addrOf(s, p) { p = p || ''; var free = String(s[p + 'addrFree'] || '').trim(); if (free) return free.replace(/\s*\n\s*/g, ', '); return fullAddress({address: s[p + 'address'], city: s[p + 'city'], state: s[p + 'state'], zip: s[p + 'zip']}); }

  /* ================================================================= ADDENDUM */
  var ADD_STYLES = [['master', 'Amendment to Contract of Sale - classic (Times)'], ['clean', 'Amendment to Contract of Sale - clean (Arial)'], ['numbered', 'Addendum #__ to Contract of Sale - numbered paragraphs'],
    ['purchase', 'Addendum to Purchase Agreement - headings and signature table'], ['fillin', 'Addendum to Real Estate Purchase and Sale Agreement - fill-in form'], ['letter', 'Formal addendum - letterhead with recitals'],
    ['rider', 'Rider to Contract of Sale - initials beside each paragraph'], ['table', 'Contract amendment - modern table of changes']];
  var CLAUSES = {
    k203: 'The Buyer has applied for FHA Section 203(k) financing, and this Contract is contingent upon mortgage approval and the Buyer\'s acceptance of any additional required improvements as decided by the Lender/Mortgagee.',
    homestyle: 'The Buyer is financing this purchase with a Fannie Mae HomeStyle Renovation mortgage. This Contract is contingent upon the Buyer obtaining that financing and upon the Buyer\'s acceptance of the renovation scope, costs and any additional repairs or improvements required by the Lender.',
    fha: 'It is expressly agreed that notwithstanding any other provisions of this contract, the purchaser shall not be obligated to complete the purchase of the property described herein or to incur any penalty by forfeiture of earnest money deposits or otherwise unless the purchaser has been given in accordance with HUD/FHA or VA requirements a written statement by the Federal Housing Commissioner, Department of Veterans Affairs, or a Direct Endorsement lender setting forth the appraised value of the property of not less than {value}. The purchaser shall have the privilege and option of proceeding with consummation of the contract without regard to the amount of the appraised valuation. The appraised valuation is arrived at to determine the maximum mortgage the Department of Housing and Urban Development will insure. HUD does not warrant the value nor the condition of the property. The purchaser should satisfy himself/herself that the price and condition of the property are acceptable.',
    va: 'It is expressly agreed that, notwithstanding any other provisions of this contract, the purchaser shall not incur any penalty by forfeiture of earnest money or otherwise or be obligated to complete the purchase of the property described herein, if the contract purchase price or cost exceeds the reasonable value of the property established by the Department of Veterans Affairs. The purchaser shall, however, have the privilege and option of proceeding with the consummation of this contract without regard to the amount of the reasonable value established by the Department of Veterans Affairs.'
  };
  B.addendum = {
    label: 'Addendum', sub: 'Price, concession, parties, clauses',
    init: function () {
      var f = file(), d = {style: 'master', date: dateFromPicker(iso()), contractDate: '', number: '1', priorDocs: '', title: '', caps: true, shortMoney: false,
        buyers: f.borrowers.length ? f.borrowers.map(function (n) { return {name: n}; }) : [{name: ''}], sellers: [{name: '', by: ''}],
        address: f.address, city: f.city, state: stateName(f.state), zip: f.zip, county: f.county, addrFree: '',
        doPrice: !!f.price, fromPrice: f.price || '', toPrice: '', priceManual: false, doConc: !!f.concession, concDrv: 'amt', concAmt: f.concession || '', concPct: '', concOnTop: false, concShowPct: false, roundTo: '0',
        ttOn: true, ttRate: '', ttPayer: '', ttCover: true, doTT: false,
        program: f.program || 'FHA', occupancy: f.occupancy, downPct: f.downPct ? (f.downPct * 100).toFixed(2) : '3.5', nyc: false,
        doAddBuyer: false, addBuyerName: '', doRemoveBuyer: false, removeBuyerName: '', doClosing: false, closingDate: f.closingDate || '', doMortgage: false, mortgageDate: '',
        doAppraisal: false, appraisalValue: '', doRepairs: false, repairsText: '', doEmd: false, emd: f.emd || '',
        k203: /203|fha/i.test(f.program) && f.renovation, homestyle: false, fhaClause: false, vaClause: false, custom: [''], remain: true, leadText: '', remainText: '', over: {}};
      if (d.k203 && !/fha/i.test(f.program)) d.k203 = false;
      B.addendum.sync(d);
      return d;
    },
    /* drafts from 56.1 kept the concession as one value plus a mode */
    fix: function (s) {
      if (s.concDrv == null) { if (s.concMode === 'percent') { s.concDrv = 'pct'; s.concPct = s.concValue || ''; } else { s.concDrv = 'amt'; s.concAmt = s.concValue || ''; } s.concOnTop = !!s.priceUp; s.priceManual = false; }
      if (s.ttOn == null) { s.ttOn = true; s.ttCover = true; s.ttPayer = ''; s.ttRate = ''; }
      if (!s.over) s.over = {}; if (s.roundTo == null) s.roundTo = '0';
    },
    form: function () {
      var b = 'addendum', s = drafts[b], c = B.addendum.calc(s), ny = stateName(s.state) === 'New York';
      return dropZone('contract', 'Drop the purchase contract or an earlier addendum', 'PDF, photo or text. Buyers, sellers, address, price, date, deposit and concession are read into the form.') +
        '<fieldset><legend>Document</legend><div class="g">' + field(b, 'style', 'Style', {type: 'select', options: ADD_STYLES, wide: 1}) + field(b, 'date', 'Addendum date', {type: 'date'}) + field(b, 'contractDate', 'Contract dated', {type: 'date'}) +
        (s.style === 'numbered' ? field(b, 'number', 'Addendum number') + field(b, 'priorDocs', 'Earlier documents it amends', {type: 'textarea', wide: 1, rows: 2, ph: 'Attorney Review Addendum dated February 5, 2026; Addendum #1 dated February 10, 2026'}) : '') +
        field(b, 'title', 'Title (blank = the style\'s title)', {wide: 1, ph: 'e.g. RIDER TO CONTRACT OF SALE'}) + field(b, 'caps', 'Terms in capitals (classic styles)', {type: 'check'}) + field(b, 'shortMoney', 'Short amounts ($400K)', {type: 'check'}) + '</div></fieldset>' +
        people(b, 'buyers', 'Buyers', 4) + people(b, 'sellers', 'Sellers', 4, {extra: ['by', 'Signing for (optional)', 'By: name, Executor']}) + propertyBlock(b) +
        '<fieldset><legend>Purchase price & seller concession</legend><div class="g">' + field(b, 'fromPrice', 'Purchase price basis (contract price)', {type: 'money', wide: 1, ph: '400,000'}) + '</div>' +
        '<div class="sync" style="margin-top:8px"><label class="f">Concession (%)<input type="text" inputmode="decimal" data-b="addendum" data-k="concPct" value="' + esc(s.concPct) + '" placeholder="3" autocomplete="off"></label><span class="eq" aria-hidden="true">=</span><label class="f">Concession ($)<input type="text" inputmode="decimal" data-b="addendum" data-k="concAmt" value="' + esc(s.concAmt) + '" placeholder="12,000" autocomplete="off"></label></div>' +
        '<p class="note" style="margin-top:4px">Type either box - the other follows. The percent is of the final purchase price. You typed the <b id="mtBdrv">' + (s.concDrv === 'pct' ? 'percent' : 'dollar amount') + '</b>, so it stays fixed when the price changes.</p>' +
        '<div class="g" style="margin-top:8px">' + field(b, 'concOnTop', 'Add the concession on top of the price (unticked: the concession is included in the price)', {type: 'check', wide: 1}) +
        field(b, 'ttOn', 'Include transfer tax', {type: 'check', wide: 1}) +
        (s.ttOn ? field(b, 'ttRate', 'Transfer tax rate (%) - blank uses the state table', {type: 'pct', ph: c.ttTable != null ? (c.ttTable * 100).toFixed(4).replace(/0+$/, '').replace(/\.$/, '') : 'No table entry'}) +
          field(b, 'ttPayer', 'Paid by', {type: 'select', options: [['', 'As the state table says' + (c.ttTablePayer ? ' (' + c.ttTablePayer + ')' : '')], ['Seller', 'Seller'], ['Buyer', 'Buyer'], ['Split', 'Split 50/50']]}) +
          (s.concOnTop ? field(b, 'ttCover', 'Raise the price to cover the seller\'s added transfer tax (seller nets the same)', {type: 'check', wide: 1}) : '') : '') +
        (s.concOnTop ? field(b, 'roundTo', 'Round the new price up to', {type: 'select', options: [['0', 'No rounding (to the cent)'], ['1', 'Whole dollar'], ['100', '$100'], ['500', '$500'], ['1000', '$1,000']]}) : '') + '</div>' +
        '<div class="g" style="margin-top:8px"><label class="f w">New purchase price <span class="man" id="mtBman"' + (s.priceManual ? '' : ' hidden') + '>typed by you</span><span id="mtBcalcd"' + (s.priceManual ? ' hidden' : '') + '>(calculated - type to set it yourself)</span><input type="text" inputmode="decimal" data-b="addendum" data-k="toPrice" value="' + esc(s.priceManual ? s.toPrice : (c.price ? c.price.toFixed(2) : '')) + '" autocomplete="off"></label>' +
        '<div class="w" id="mtBpc"' + (s.priceManual ? '' : ' hidden') + '><button type="button" class="btn" data-a="priceCalc">Use the calculated price</button></div>' +
        field(b, 'program', 'Loan program', {list: ['FHA', 'FHA 203(k)', 'Conventional', 'HomeStyle', 'VA', 'USDA']}) + field(b, 'occupancy', 'Occupancy', {list: ['Primary Residence', 'Second Home', 'Investment']}) + field(b, 'downPct', 'Down payment (%)', {type: 'pct'}) +
        '<span id="mtBnyc" class="w"' + (ny ? '' : ' hidden') + '>' + field(b, 'nyc', 'Property is in New York City', {type: 'check'}) + '</span></div><div id="mtBconc"></div>' +
        '<div class="row" style="margin-top:8px"><button type="button" class="btn" data-a="concUse">Put price and concession in the addendum</button><button type="button" class="btn" data-a="concLoan">Send price and concession to the Loan Suite</button></div></fieldset>' +
        '<fieldset><legend>What the addendum changes</legend><div class="g">' +
        field(b, 'doPrice', 'Purchase price', {type: 'check'}) + field(b, 'doConc', 'Seller concession', {type: 'check'}) + field(b, 'concShowPct', 'Show the concession percent too', {type: 'check'}) + field(b, 'doTT', 'Who pays the transfer tax', {type: 'check'}) +
        field(b, 'doAddBuyer', 'Add a purchaser', {type: 'check'}) + field(b, 'addBuyerName', 'Name to add') + field(b, 'doRemoveBuyer', 'Remove a purchaser', {type: 'check'}) + field(b, 'removeBuyerName', 'Name to remove') +
        field(b, 'doClosing', 'Closing date', {type: 'check'}) + field(b, 'closingDate', 'New closing date', {type: 'date', ph: 'on or about May 1, 2026'}) + field(b, 'doMortgage', 'Mortgage commitment date', {type: 'check'}) + field(b, 'mortgageDate', 'Commitment due by', {type: 'date'}) +
        field(b, 'doAppraisal', 'Appraisal gap / value', {type: 'check'}) + field(b, 'appraisalValue', 'Appraised value', {type: 'money'}) + field(b, 'doEmd', 'Earnest money', {type: 'check'}) + field(b, 'emd', 'Deposit amount', {type: 'money'}) +
        field(b, 'doRepairs', 'Repairs / credit', {type: 'check', wide: 1}) + field(b, 'repairsText', 'Repairs or credit terms', {type: 'textarea', wide: 1, rows: 2}) + '</div></fieldset>' +
        '<fieldset><legend>Financing clauses</legend>' + field(b, 'k203', 'FHA 203(k) verbiage (lender-required wording)', {type: 'check'}) + field(b, 'homestyle', 'Fannie Mae HomeStyle renovation verbiage', {type: 'check'}) +
        field(b, 'fhaClause', 'FHA amendatory clause', {type: 'check'}) + field(b, 'vaClause', 'VA escape clause', {type: 'check'}) + field(b, 'remain', '"All other terms remain the same" line', {type: 'check'}) + '</fieldset>' +
        '<fieldset><legend>Other terms</legend><div class="list">' + s.custom.map(function (c, i) { return '<div class="it"><div class="hd"><b style="flex:1">Term ' + (i + 1) + '</b>' + (s.custom.length > 1 ? '<button type="button" class="x" data-a="rm" data-b="addendum" data-list="custom" data-i="' + i + '">Remove</button>' : '') + '</div><textarea data-b="addendum" data-list="custom" data-i="' + i + '" rows="2" placeholder="Any other change, in your words">' + esc(c) + '</textarea></div>'; }).join('') +
        '</div><button type="button" class="btn" data-a="add" data-b="addendum" data-list="custom">+ Add a term</button></fieldset>' +
        '<fieldset class="wd"><legend>Wording - edit any section</legend><p class="note" style="margin:0 0 8px">Each section prints exactly as it reads here. Change the words freely; Reset brings back the wording built from the form.</p>' +
        field(b, 'leadText', 'Opening line', {wide: 1, ph: 'THE CONTRACT OF SALE SHALL BE AMENDED AS FOLLOWS:'}) + '<div id="mtBwording" class="list" style="margin-top:8px"></div>' +
        field(b, 'remainText', 'Closing line', {type: 'textarea', wide: 1, rows: 2, ph: 'ALL OTHER TERMS AND CONDITIONS OF THE CONTRACT OF SALE REMAIN THE SAME.'}) + '</fieldset>';
    },
    /* transfer tax: the rate typed here, or the state table at that price */
    ttAt: function (s, price) {
      if (s.ttRate !== '' && s.ttRate != null && isFinite(parseFloat(s.ttRate))) return N(s.ttRate) / 100;
      var t = transferTax(s.state, price, s.nyc); return t ? t.rate : 0;
    },
    calc: function (s) {
      var basis = N(s.fromPrice), p = N(s.concPct) / 100, a = N(s.concAmt), drv = s.concDrv === 'pct' ? 'pct' : 'amt', top = !!s.concOnTop, A = B.addendum;
      var tab = transferTax(s.state, basis, s.nyc), payer = s.ttPayer || (tab ? tab.payer : 'Seller') || 'Seller';
      var sellerShare = !s.ttOn ? 0 : /^buyer/i.test(payer) ? 0 : /split/i.test(payer) ? .5 : tab && !s.ttPayer && tab.buyerShare ? 1 - tab.buyerShare : 1;
      var price = basis, cover = top && s.ttOn && s.ttCover !== false, manual = !!s.priceManual && N(s.toPrice) > 0;
      if (manual) price = N(s.toPrice);
      else if (top) {
        var r0 = cover ? A.ttAt(s, basis) * sellerShare : 0;
        for (var k = 0; k < 6; k++) { var r = cover ? A.ttAt(s, price) * sellerShare : 0; price = drv === 'pct' ? (1 - p - r > 0 ? basis * (1 - r0) / (1 - p - r) : basis) : (1 - r > 0 ? (basis * (1 - r0) + a) / (1 - r) : basis + a); }
        var rt = N(s.roundTo); price = rt ? Math.ceil(price / rt - 1e-9) * rt : Math.round(price * 100) / 100;
      }
      var conc = Math.round((drv === 'pct' ? price * p : a) * 100) / 100;
      var down = N(s.downPct) / 100, loan = price * (1 - down), ltv = price ? loan / price : 0, lim = concessionLimit(s.program, occNorm(s.occupancy), ltv), max = price * lim.limitPct;
      var rate0 = s.ttOn ? A.ttAt(s, basis) : 0, rate1 = s.ttOn ? A.ttAt(s, price) : 0, tt0 = basis * rate0, tt1 = price * rate1;
      var m0 = mansionTax(s.state, basis, s.nyc), m1 = mansionTax(s.state, price, s.nyc);
      return {base: basis, price: price, conc: conc, concPct: price ? conc / price : 0, drv: drv, top: top, manual: manual, ltv: ltv, loan: loan, limit: lim, max: max, over: conc - max,
        ttOn: !!s.ttOn, rate0: rate0, rate1: rate1, tt0: tt0, tt1: tt1, payer: payer, sellerShare: sellerShare, sellerTT0: tt0 * sellerShare, sellerTT1: tt1 * sellerShare, buyerTT1: tt1 * (1 - sellerShare),
        ttTable: tab ? tab.rate : null, ttTablePayer: tab ? tab.payer : '', ttNote: tab ? tab.note : '',
        net0: basis - tt0 * sellerShare, net1: price - conc - tt1 * sellerShare, m0: m0 ? basis * m0.rate : 0, m1: m1 ? price * m1.rate : 0, mansion: m1};
    },
    /* keeps the % and $ boxes and the new price in step with each other */
    sync: function (s) {
      var c = B.addendum.calc(s), pctTxt = c.price ? String(+(c.concPct * 100).toFixed(4)) : '';
      if (c.drv === 'pct') s.concAmt = s.concPct === '' ? '' : c.conc.toFixed(2); else s.concPct = s.concAmt === '' ? '' : pctTxt;
      if (!s.priceManual) s.toPrice = c.price ? c.price.toFixed(2) : '';
      var ae = document.activeElement;
      ['concAmt', 'concPct', 'toPrice'].forEach(function (k) { var el = document.querySelector('#mtB [data-b="addendum"][data-k="' + k + '"]'); if (el && el !== ae) el.value = s[k]; });
      var d = $('mtBdrv'); if (d) d.textContent = c.drv === 'pct' ? 'percent' : 'dollar amount';
      var tr = document.querySelector('#mtB [data-b="addendum"][data-k="ttRate"]'); if (tr) tr.placeholder = c.ttTable != null ? String(+(c.ttTable * 100).toFixed(4)) : 'No table entry';
      var nyc = $('mtBnyc'); if (nyc) nyc.hidden = stateName(s.state) !== 'New York';
      [['mtBman', !s.priceManual], ['mtBcalcd', !!s.priceManual], ['mtBpc', !s.priceManual]].forEach(function (x) { var e = $(x[0]); if (e) e.hidden = x[1]; });
      return c;
    },
    side: function () {
      var s = drafts.addendum, c = B.addendum.calc(s), el = $('mtBconc'); if (!el) return;
      var ttLine = !c.ttOn ? '<span>Transfer tax</span><b>Not included</b>' : !c.rate0 && !c.rate1 ? '<span>Transfer tax</span><b>' + (s.state ? 'No table entry - type a rate' : 'Enter the state') + '</b>' :
        '<span>Transfer tax at ' + usd(c.base, 0) + ' (' + pct(c.rate0, 3) + ')</span><b>' + usd(c.tt0) + '</b><span>Transfer tax at ' + usd(c.price, 0) + ' (' + pct(c.rate1, 3) + ')</span><b>' + usd(c.tt1) + '</b><span>Change in transfer tax</span><b class="' + (c.tt1 - c.tt0 > 0.005 ? 'warn' : '') + '">' + usd(c.tt1 - c.tt0) + '</b>' +
        '<span>Paid by</span><b>' + esc(c.payer) + (c.sellerShare > 0 && c.sellerShare < 1 ? ' (seller ' + pct(c.sellerShare, 0) + ')' : '') + '</b>';
      el.innerHTML = '<div class="kv"><span>Purchase price basis</span><b>' + usd(c.base) + '</b><span>New purchase price' + (c.manual ? ' (typed)' : c.top ? ' (concession on top)' : ' (concession included)') + '</span><b>' + usd(c.price) + '</b><span>Price change</span><b>' + usd(c.price - c.base) + '</b>' +
        '<span>Seller concession</span><b>' + usd(c.conc) + ' (' + pct(c.concPct, 3) + ')</b>' + ttLine +
        '<span>Seller nets before (price' + (c.sellerTT0 ? ' less transfer tax' : '') + ')</span><b>' + usd(c.net0) + '</b><span>Seller nets after (less concession' + (c.sellerTT1 ? ' and transfer tax' : '') + ')</span><b class="' + (c.net1 - c.net0 < -0.005 ? 'warn' : 'ok') + '">' + usd(c.net1) + '</b>' +
        '<span>Loan ' + pct(c.ltv) + ' LTV</span><b>' + usd(c.loan) + '</b><span>Maximum concession (' + pct(c.limit.limitPct, 0) + ')</span><b class="' + (c.over > 0.005 ? 'bad' : 'ok') + '">' + usd(c.max) + (c.over > 0.005 ? ' - over by ' + usd(c.over) : '') + '</b>' +
        (c.m1 || c.m0 ? '<span>Mansion tax (' + esc(c.mansion ? c.mansion.payer : 'Buyer') + ')</span><b>' + usd(c.m0) + ' → ' + usd(c.m1) + '</b>' : '') + '</div>' +
        '<p class="note">' + esc(c.limit.note || '') + (c.ttOn && c.ttNote ? ' · Transfer tax: ' + esc(c.ttNote) + '. Local or county transfer taxes may be added.' : '') + '</p>';
      B.addendum.wording();
    },
    /* the Wording list: every section the addendum prints, each one editable */
    wording: function () {
      var box = $('mtBwording'), s = drafts.addendum; if (!box || box.contains(document.activeElement)) return;
      var classic = s.style === 'master' || s.style === 'clean', T = B.addendum.terms(s, true);
      box.innerHTML = T.length ? T.map(function (t) { var ov = s.over && s.over[t.key] != null && s.over[t.key] !== '';
        return '<div class="it"><div class="hd"><b style="flex:1">' + esc(t.h) + (ov ? ' <span class="ed">edited</span>' : '') + '</b>' + (ov ? '<button type="button" class="x" data-a="overReset" data-key="' + t.key + '">Reset</button>' : '') + '</div>' +
          '<textarea data-b="addendum" data-over="' + t.key + '" rows="' + (classic ? 2 : 3) + '" aria-label="' + esc(t.h) + ' wording">' + esc(ov ? s.over[t.key] : classic ? t.short0 : t.t0) + '</textarea></div>'; }).join('') :
        '<p class="note" style="margin:0">Tick a change above (price, concession, closing date…) and its wording appears here to edit.</p>';
    },
    concUse: function () { var s = drafts.addendum, c = B.addendum.calc(s); s.doPrice = Math.abs(c.price - c.base) > 0.004 || !!s.doPrice; s.doConc = c.conc > 0; persist(); renderForm(); refresh(); say('Price ' + usd(c.price) + ' and concession ' + usd(c.conc) + ' are in the addendum.'); },
    concLoan: function () {
      var s = drafts.addendum, c = B.addendum.calc(s), st = store();
      if (st && st.setField) { st.setField('basePurchasePrice', c.price, 'Addendum'); st.setField('sellerConcessionAmount', c.conc, 'Addendum'); say('Loan Suite: price ' + usd(c.price) + ', concession ' + usd(c.conc) + '.'); return; }
      var q = []; try { q = JSON.parse(localStorage.getItem('mt.docs.queue.v1') || '[]'); } catch (e) {}
      q.push({dest: 'loan:basePurchasePrice', value: c.price, label: 'Purchase price', doc: 'Addendum', at: Date.now()}, {dest: 'loan:sellerConcessionAmount', value: c.conc, label: 'Seller concession', doc: 'Addendum', at: Date.now()});
      try { localStorage.setItem('mt.docs.queue.v1', JSON.stringify(q)); } catch (e) {}
      say('Price and concession will be placed when the Loan Suite opens.');
    },
    terms: function (s, raw) {
      var c = B.addendum.calc(s), out = [], money = function (v) { return s.shortMoney ? short$(v) : usd(v); }, buyers = names(s.buyers);
      var price = c.price, conc = c.conc, cp = s.concShowPct && price ? +(c.concPct * 100).toFixed(3) + '% of the Purchase Price, ' : '', cps = s.concShowPct && price ? +(c.concPct * 100).toFixed(3) + '% (' : '';
      var push = function (key, h, t, short, extra) { var o = {key: key, h: h, t0: t, short0: short, t: t, short: short}; if (!raw && s.over && s.over[key] != null && s.over[key] !== '') { o.t = o.short = s.over[key]; o.edited = true; } for (var x in extra || {}) o[x] = extra[x]; out.push(o); };
      if (s.doAddBuyer && s.addBuyerName) push('addBuyer', 'Addition of Purchaser', 'The parties agree to add ' + s.addBuyerName + ' as an additional purchaser under the Agreement. All rights and obligations of the Buyer shall be held jointly and severally by ' + joinNames(buyers.indexOf(s.addBuyerName) < 0 ? buyers.concat(s.addBuyerName) : buyers) + '.', 'ADD ' + s.addBuyerName + ' AS A PURCHASER');
      if (s.doRemoveBuyer && s.removeBuyerName) push('removeBuyer', 'Removal of Purchaser', 'The parties agree to remove ' + s.removeBuyerName + ' as a purchaser under the Agreement. The remaining Buyer(s) assume all rights and obligations of the Buyer.', 'REMOVE ' + s.removeBuyerName + ' AS A PURCHASER');
      if (s.doPrice && price) push('price', 'Purchase Price', 'The parties agree to amend the Purchase Price in the Agreement ' + (c.base && Math.abs(c.base - price) > 0.004 ? 'from ' + usd(c.base) + ' to ' : 'to ') + usd(price) + '.', 'ADJUST PURCHASE PRICE TO ' + money(price), {price: price});
      if (s.doConc && conc) push('conc', 'Seller Concession', 'Seller agrees to credit Buyer at closing ' + cp + 'the amount of ' + usd(conc) + ', toward Buyer\'s closing costs, prepaid items and other costs allowed by Buyer\'s lender' + (c.top ? '' : ', which credit is included in the Purchase Price') + '.', (cps ? cps + money(conc) + ')' : money(conc)) + ' SELLER CONCESSION', {conc: conc});
      if (s.doTT && c.ttOn) { var who = /buyer/i.test(c.payer) ? 'Buyer' : /split/i.test(c.payer) ? 'Buyer and Seller in equal shares' : 'Seller';
        push('tt', 'Transfer Tax', 'The ' + (stateName(s.state) || 'state') + ' real property transfer tax' + (c.tt1 ? ', estimated at ' + usd(c.tt1) + ' on the Purchase Price,' : '') + ' shall be paid by ' + who + ' at closing.', 'TRANSFER TAX' + (c.tt1 ? ' OF ' + money(c.tt1) : '') + ' TO BE PAID BY ' + who.toUpperCase()); }
      if (s.doEmd && N(s.emd)) push('emd', 'Earnest Money', 'The earnest money deposit shall be ' + usd(s.emd) + ', to be held in escrow as provided in the Agreement.', 'EARNEST MONEY DEPOSIT OF ' + money(s.emd));
      if (s.doClosing && s.closingDate) { var cd = when(s.closingDate), ph = isPhrase(s.closingDate); push('closing', 'Closing Date', 'The closing date is amended to ' + (ph ? '' : 'on or about ') + cd + '.', 'CLOSING DATE ' + (ph ? '' : 'ON OR ABOUT ') + cd.toUpperCase()); }
      if (s.doMortgage && s.mortgageDate) push('mortgage', 'Mortgage Commitment', 'The date by which Buyer must obtain a mortgage commitment is extended to ' + when(s.mortgageDate) + '.', 'MORTGAGE COMMITMENT DATE EXTENDED TO ' + when(s.mortgageDate).toUpperCase());
      if (s.doAppraisal && N(s.appraisalValue)) push('appraisal', 'Appraisal', 'The property has appraised at ' + usd(s.appraisalValue) + '. The parties agree that the Purchase Price stated in this Addendum governs, and Buyer waives any appraisal contingency to the extent of that value.', 'APPRAISED VALUE OF ' + money(s.appraisalValue) + ' ACKNOWLEDGED');
      if (s.doRepairs && s.repairsText) push('repairs', 'Repairs / Credit', s.repairsText, s.repairsText);
      if (s.k203) push('k203', 'FHA 203(k) Financing', CLAUSES.k203, CLAUSES.k203);
      if (s.homestyle) push('homestyle', 'HomeStyle Renovation Financing', CLAUSES.homestyle, CLAUSES.homestyle);
      if (s.fhaClause) push('fha', 'FHA Amendatory Clause', CLAUSES.fha.replace('{value}', usd(price)), CLAUSES.fha.replace('{value}', usd(price)));
      if (s.vaClause) push('va', 'VA Escape Clause', CLAUSES.va, CLAUSES.va);
      (s.custom || []).forEach(function (x, i) { if (x && x.trim()) out.push({key: 'custom' + i, h: 'Additional Terms', t: x, short: x, t0: x, short0: x, custom: true}); });
      return raw ? out.filter(function (t) { return !t.custom; }) : out;
    },
    doc: function (s) {
      var T = B.addendum.terms(s), buyers = names(s.buyers), sellers = (s.sellers || []).filter(function (p) { return p && p.name; }), addr = addrOf(s), st = s.style;
      var caps = function (t) { return s.caps ? String(t).toUpperCase() : t; };
      var sigs = function (role, list, n) { var h = ''; for (var i = 0; i < Math.max(n, list.length); i++) { var p = list[i] || {}; h += '<div class="sig"><div class="sl"></div><span class="dt">Dated: <i></i></span><div class="sn">' + role + (p.name ? ' &nbsp;<span class="pn">' + esc(p.name) + (p.by ? '<br>By: ' + esc(p.by) : '') + '</span>' : '') + '</div></div>'; } return h; };
      var bl = buyers.map(function (n) { return {name: n}; });
      if (st === 'master' || st === 'clean') {
        var price = T.filter(function (t) { return t.price; })[0], conc = T.filter(function (t) { return t.conc; })[0], lines = [];
        if (price || conc) lines.push('PLEASE ' + (price ? price.short : '') + (price && conc ? ' WITH A ' : conc ? 'PROVIDE A ' : '') + (conc ? conc.short : ''));
        T.forEach(function (t) { if (t !== price && t !== conc) lines.push(t.short); });
        if (s.remain) lines.push(s.remainText || 'ALL OTHER TERMS AND CONDITIONS OF THE CONTRACT OF SALE REMAIN THE SAME.');
        return page(st === 'master' ? 'tnr' : 'ari', '<h1 class="u">' + esc(s.title || 'AMENDMENT TO CONTRACT OF SALE') + '</h1>' +
          '<table class="hdr"><tr><td><u>DATE:</u></td><td>' + esc(caps(when(s.date, ordDate))) + '</td></tr><tr><td><u>SELLERS:</u></td><td>' + esc(caps(sellers.map(function (p) { return p.name + (p.by ? ' (by ' + p.by + ')' : ''); }).join(', '))) + '</td></tr>' +
          '<tr><td><u>BUYERS:</u></td><td>' + esc(caps(joinNames(buyers))) + '</td></tr><tr><td><u>PREMISES:</u></td><td>' + esc(caps(addr)) + '</td></tr>' + (s.contractDate ? '<tr><td><u>CONTRACT:</u></td><td>' + esc(caps('Dated ' + when(s.contractDate))) + '</td></tr>' : '') + '</table>' +
          '<p class="lead">' + esc(caps(s.leadText || 'THE CONTRACT OF SALE SHALL BE AMENDED AS FOLLOWS:')) + '</p>' + lines.map(function (l) { return '<p class="term">' + esc(caps(l)) + '</p>'; }).join('') +
          (bl.length + sellers.length > 4 ? '<div class="sigs two"><div>' + sigs('Purchaser', bl, bl.length) + '</div><div>' + sigs('Seller', sellers, sellers.length) + '</div></div>' : '<div class="sigs">' + sigs('Purchaser', bl, Math.max(2, bl.length)) + sigs('Seller', sellers, Math.max(2, sellers.length)) + '</div>'), CSS_ADD_MASTER);
      }
      if (st === 'numbered') {
        var docs = [s.contractDate ? 'The Contract of Sale dated ' + when(s.contractDate) : 'The Contract of Sale'].concat((s.priorDocs || '').split(/;|\n/).map(function (x) { return x.trim(); }).filter(Boolean));
        var items = T.map(function (t) { return t.t; }); if (s.remain) items.push(s.remainText || 'Unless modified herein, all other provisions of ' + joinNames(docs).replace(/^The /, 'the ') + ' shall remain in full force and effect.');
        return page('tnr', '<h1 class="b">' + esc(s.title || 'ADDENDUM #' + (s.number || '1') + ' TO CONTRACT OF SALE') + '</h1><table class="hdr b"><tr><td>BUYER' + (buyers.length > 1 ? 'S' : '') + ':</td><td>' + esc(joinNames(buyers)) + '</td></tr><tr><td>SELLER' + (sellers.length > 1 ? 'S' : '') + ':</td><td>' + esc(sellers.map(function (p) { return p.name; }).join(', ')) + '</td></tr><tr><td>PROPERTY:</td><td>' + esc(addr) + '</td></tr></table>' +
          '<p>' + esc(s.leadText || joinNames(docs) + (docs.length > 1 ? ' are' : ' is') + ' hereby amended as follows:') + '</p><ol>' + items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' +
          '<div class="sig2' + (bl.length + sellers.length > 3 ? ' two' : '') + '">' + bl.map(function (p) { return '<div class="r"><div><div class="sl"></div>' + esc(p.name) + '</div><div>Buyer</div></div>'; }).join('') + sellers.map(function (p) { return '<div class="r"><div><div class="sl"></div>' + esc(p.name) + (p.by ? '<br>By: ' + esc(p.by) : '') + '</div><div>Seller</div></div>'; }).join('') + '</div><p style="margin-top:28px">Dated: ' + esc(when(s.date)) + '</p>', CSS_ADD_NUM);
      }
      if (st === 'purchase') {
        var it = T.map(function (t) { return '<p><b>' + esc(t.h) + '.</b> ' + esc(t.t) + '</p>'; }); if (s.remain) it.push('<p><b>All Other Terms.</b> ' + esc(s.remainText || 'All other terms and conditions of the Agreement shall remain in full force and effect.') + '</p>');
        it = it.map(function (x, i) { return x.replace('<p><b>', '<p><b>' + (i + 1) + '. '); });
        var rows = Math.max(bl.length, sellers.length, 1), tr = '';
        for (var i = 0; i < rows; i++) tr += '<tr><td>' + (bl[i] ? '<div class="sl"></div>' + esc(bl[i].name) : '') + '</td><td>' + (sellers[i] ? '<div class="sl"></div>' + esc(sellers[i].name) + (sellers[i].by ? '<br>By: ' + esc(sellers[i].by) : '') : '') + '</td></tr>';
        return page('tnr', '<h1 class="big">' + esc(s.title || 'ADDENDUM TO PURCHASE AGREEMENT') + '</h1><p><b>DATE:</b> ' + esc(when(s.date)) + '</p><p><b>BUYER:</b> ' + esc(buyers.join(', ')) + '</p><p><b>SELLER:</b> ' + esc(sellers.map(function (p) { return p.name; }).join(', ')) + '</p><p><b>PROPERTY ADDRESS:</b> ' + esc(addr) + '</p>' +
          '<p>' + esc(s.leadText || 'This Addendum is made a part of the Purchase Agreement' + (s.contractDate ? ' dated ' + when(s.contractDate) : '') + ' (the "Agreement"), for the property identified above.') + '</p>' + it.join('') +
          '<table class="st"><tr><th>BUYER' + (bl.length > 1 ? 'S' : '') + '</th><th>SELLER' + (sellers.length > 1 ? 'S' : '') + '</th></tr>' + tr + '<tr><td>Date: ______________________</td><td>Date: ______________________</td></tr></table>', CSS_ADD_PURCHASE);
      }
      if (st === 'fillin') {
        var body = T.map(function (t) { return t.t; }).join('\n\n');
        return page('tnr', '<h1 class="bu">' + esc(s.title || 'ADDENDUM TO REAL ESTATE PURCHASE AND SALE AGREEMENT') + '</h1><p class="ind">The undersigned parties to a Purchase and Sale Agreement dated <span class="fl">' + esc(when(s.contractDate) || ' ') + '</span>, by and between <span class="fl">' + esc(joinNames(buyers)) + '</span> ("Purchaser"), and <span class="fl">' + esc(sellers.map(function (p) { return p.name; }).join(', ')) + '</span> ("Seller"), for the purchase and sale of that certain property municipally known as <span class="fl">' + esc(addr) + '</span> ("Property"), hereby mutually agree to amend said Agreement as follows:</p>' +
          '<div class="big"' + (body.length > 900 ? ' style="font-size:11pt;margin:.15in 0 .25in .3in;min-height:0"' : body.length > 450 ? ' style="font-size:13.5pt;margin:.2in 0 .3in .35in;min-height:1in"' : '') + '>' + esc(body).replace(/\n/g, '<br>') + '</div>' + (s.remain ? '<p class="ind">' + esc(s.remainText || 'All other terms and conditions of the Sales Contract to remain the same.') + '</p>' : '') +
          '<p><b>BUYER(S):</b></p>' + bl.concat(bl.length ? [] : [{}]).map(function (p) { return '<div class="r2"><span class="sl2">' + esc(p.name || '') + '</span>Date: <span class="sl3"></span></div>'; }).join('') +
          '<p><b>SELLER(S):</b></p>' + (sellers.length ? sellers : [{}]).map(function (p) { return '<div class="r2"><span class="sl2">' + esc(p.name || '') + '</span>Date: <span class="sl3"></span></div>'; }).join(''), CSS_ADD_FILL);
      }
      if (st === 'rider') {
        var ri = T.map(function (t) { return t.t; }); if (s.remain) ri.push(s.remainText || 'Except as modified by this Rider, all terms of the Contract remain in full force and effect. If this Rider and the Contract conflict, this Rider controls.');
        var sn = sellers.map(function (p) { return p.name; });
        var rows2 = Math.max(bl.length, sellers.length, 1), st2 = '';
        for (var r = 0; r < rows2; r++) st2 += '<tr><td>' + (bl[r] ? '<div class="sl"></div>' + esc(bl[r].name) + ', Purchaser' : '') + '</td><td>' + (sellers[r] ? '<div class="sl"></div>' + esc(sellers[r].name) + (sellers[r].by ? '<br>By: ' + esc(sellers[r].by) : '') + ', Seller' : '') + '</td></tr>';
        return page('tnr', '<h1 class="b">' + esc(s.title || 'RIDER TO CONTRACT OF SALE') + '</h1><p class="ctr">' + esc(addr) + '</p>' +
          '<p>' + esc(s.leadText || 'This Rider is made a part of the Contract of Sale' + (s.contractDate ? ' dated ' + when(s.contractDate) : '') + ' between ' + (joinNames(sn) || '__________') + ', as Seller, and ' + (joinNames(buyers) || '__________') + ', as Purchaser, for the premises above. The parties agree as follows:') + '</p>' +
          '<table class="rd">' + ri.map(function (x, i) { return '<tr><td class="no">R-' + (i + 1) + '.</td><td>' + esc(x) + '</td><td class="ini"><i></i>Purchaser<i></i>Seller</td></tr>'; }).join('') + '</table>' +
          '<table class="rs">' + st2 + '</table><p>Dated: ' + esc(when(s.date)) + '</p>', CSS_ADD_RIDER);
      }
      if (st === 'table') {
        var box = function (role, p) { return '<div class="sb"><div class="sbl">' + role + '</div><div class="sbn">' + esc(p.name || '') + (p.by ? ' - by ' + esc(p.by) : '') + '</div><div class="sbs"></div><div class="sbd">Signature &nbsp; &middot; &nbsp; Date</div></div>'; };
        return page('ari', '<div class="tbh"><div class="tbt">' + esc(s.title || 'CONTRACT AMENDMENT') + '</div><div class="tbn">' + (s.number ? 'No. ' + esc(s.number) + '<br>' : '') + esc(when(s.date)) + '</div></div>' +
          '<table class="kv2"><tr><th>Buyer' + (buyers.length > 1 ? 's' : '') + '</th><td>' + esc(joinNames(buyers)) + '</td></tr><tr><th>Seller' + (sellers.length > 1 ? 's' : '') + '</th><td>' + esc(sellers.map(function (p) { return p.name + (p.by ? ' (by ' + p.by + ')' : ''); }).join(', ')) + '</td></tr><tr><th>Property</th><td>' + esc(addr) + '</td></tr>' + (s.contractDate ? '<tr><th>Contract dated</th><td>' + esc(when(s.contractDate)) + '</td></tr>' : '') + '</table>' +
          '<p>' + esc(s.leadText || 'The parties to the contract identified above agree to the following changes:') + '</p>' +
          '<table class="chg"><thead><tr><th>#</th><th>Item</th><th>Agreed change</th></tr></thead><tbody>' + (T.map(function (t, i) { return '<tr><td>' + (i + 1) + '</td><td><b>' + esc(t.h) + '</b></td><td>' + esc(t.t) + '</td></tr>'; }).join('') || '<tr><td colspan="3">Tick a change in the form</td></tr>') + '</tbody></table>' +
          (s.remain ? '<p class="rm">' + esc(s.remainText || 'All other terms and conditions of the contract remain unchanged and in full force and effect.') + '</p>' : '') +
          '<div class="sgg">' + bl.map(function (p) { return box('Buyer', p); }).join('') + sellers.map(function (p) { return box('Seller', p); }).join('') + '</div>', CSS_ADD_TABLE);
      }
      /* letter: formal recitals */
      return page('geo', '<div class="lh">' + esc(addr) + '</div><h1>' + esc(s.title || 'ADDENDUM TO CONTRACT OF SALE') + '</h1>' +
        '<p>This Addendum is entered into on ' + esc(when(s.date)) + ' by and between ' + esc(joinNames(buyers)) + ' ("Buyer") and ' + esc(sellers.map(function (p) { return p.name; }).join(', ')) + ' ("Seller").</p>' +
        '<p><b>RECITALS.</b> Buyer and Seller are parties to a contract of sale' + (s.contractDate ? ' dated ' + esc(when(s.contractDate)) : '') + ' for the premises known as ' + esc(addr) + ' (the "Contract"), and now wish to amend the Contract as set out below.</p>' +
        '<p>' + (s.leadText ? esc(s.leadText) : '<b>NOW, THEREFORE,</b> the parties agree as follows:') + '</p><ol>' + T.map(function (t) { return '<li><b>' + esc(t.h) + '.</b> ' + esc(t.t) + '</li>'; }).join('') + (s.remain ? '<li><b>Ratification.</b> ' + esc(s.remainText || 'Except as amended here, the Contract remains unchanged and in full force and effect. If this Addendum and the Contract conflict, this Addendum controls.') + '</li>' : '') + '</ol>' +
        '<div class="grid2"><div><b>BUYER' + (bl.length > 1 ? 'S' : '') + '</b>' + bl.map(function (p) { return '<div class="sl"></div>' + esc(p.name) + '<br><span class="d">Date: __________</span>'; }).join('') + '</div><div><b>SELLER' + (sellers.length > 1 ? 'S' : '') + '</b>' + sellers.map(function (p) { return '<div class="sl"></div>' + esc(p.name) + (p.by ? '<br>By: ' + esc(p.by) : '') + '<br><span class="d">Date: __________</span>'; }).join('') + '</div></div>', CSS_ADD_LETTER);
    }
  };
  var CSS_PAGE = '@page{size:letter;margin:0}*{box-sizing:border-box}html{background:#7b8394}body{margin:0;padding:18px 0}.pg{width:8.5in;min-height:11in;margin:0 auto 18px;background:#fff;color:#000;padding:1in 1in .8in;position:relative;box-shadow:0 4px 18px rgba(0,0,0,.35)}' +
    '@media print{html,body{background:#fff;padding:0}.pg{margin:0;box-shadow:none;page-break-after:always}.pg:last-child{page-break-after:auto}}.tnr{font-family:"Times New Roman",Times,serif;font-size:12pt}.ari{font-family:Arial,Helvetica,sans-serif;font-size:11pt}.geo{font-family:Georgia,"Times New Roman",serif;font-size:11.5pt}.cal{font-family:Calibri,"Segoe UI",Arial,sans-serif;font-size:11pt}';
  CSS_PAGE += '.lg{display:block;max-width:2.8in;object-fit:contain}.lgc{text-align:center;margin:0 0 8px}.lgc .lg{margin:0 auto}.lgrow{display:flex;gap:12px;align-items:center}.fitw{transform-origin:0 0;display:flow-root}.pg.fitted{height:11in;min-height:0;overflow:hidden}.pg.paged{min-height:11in}.pgno{position:absolute;font:7.5pt Arial,Helvetica,sans-serif;color:#666;letter-spacing:.02em}.pg.fitc{padding:.45in .55in!important}.pg.fitc .hd.m{margin:-.45in -.55in 14px}';
  var CSS_ADD_MASTER = '.sigs.two{display:grid;grid-template-columns:1fr 1fr;gap:.35in;margin-top:.2in}.sigs.two .sig{width:auto;margin:0 0 .22in}.sigs.two .sig .sl{width:100%}.sigs.two .sig .dt{position:static;display:block;margin-top:2px}' + 'h1.u{text-align:center;font-weight:400;font-size:12pt;text-decoration:underline;margin:.6in 0 .3in}.ari h1.u{text-decoration:none}table.hdr{border-collapse:collapse;margin:0 0 .25in .1in}table.hdr td{padding:5px 10px 9px 0;vertical-align:top}.ari table.hdr td:first-child u{text-decoration:none}' +
    'p.lead{margin:.15in 0 .2in}p.term{margin:0 0 .15in}.ari p.lead,.ari p.term{text-align:center;font-size:9.5pt}.sigs{margin-top:.25in}.sig{position:relative;margin:0 0 .28in .1in;width:6.4in}.sig .sl{border-bottom:1px solid #000;width:4.1in;height:22px}.sig .dt{position:absolute;left:4.25in;top:4px}.sig .dt i{display:inline-block;width:1.1in;border-bottom:1px solid #000}.sig .sn{margin-top:2px}.sig .pn{font-size:9pt;color:#333}';
  var CSS_ADD_NUM = '.sig2.two{display:grid;grid-template-columns:1fr 1fr;gap:.1in .35in;margin-top:.45in}.sig2.two .r{width:auto;margin-bottom:.3in}.sig2.two .sl{width:2.2in}' + 'h1.b{text-align:center;font-size:12.5pt;margin:.4in 0 .3in}table.hdr{border-collapse:collapse;margin-bottom:.25in}table.hdr td{padding:1px 10px 1px 0;vertical-align:top}table.hdr td:first-child{font-weight:700}p,li{line-height:1.35}ol{padding-left:.25in}li{margin:0 0 .12in;padding-left:4px}.sig2{margin-top:.7in}.sig2 .r{display:flex;justify-content:space-between;width:5.2in;margin-bottom:.45in}.sig2 .sl{border-bottom:1px solid #000;width:3.1in;height:18px;margin-bottom:2px}';
  var CSS_ADD_PURCHASE = 'h1.big{text-align:center;font-size:18pt;margin:.3in 0 .45in}p{line-height:1.35;margin:0 0 .13in}table.st{width:100%;border-collapse:collapse;margin-top:.45in}table.st th,table.st td{border:1px solid #000;text-align:left;font-weight:400;padding:4px 6px;vertical-align:bottom;width:50%}table.st .sl{border-bottom:1px solid #000;width:2.4in;height:22px;margin-bottom:2px}';
  var CSS_ADD_FILL = 'h1.bu{text-align:center;font-size:13pt;text-decoration:underline;margin:.2in 0 .35in}p.ind{text-indent:.6in;line-height:1.6}.fl{border-bottom:1px solid #000;padding:0 6px;font-family:Arial,sans-serif;font-size:10.5pt}.big{font-family:Arial,sans-serif;font-size:19pt;line-height:1.25;margin:.3in 0 .5in .45in;min-height:2in}.r2{display:flex;align-items:flex-end;gap:10px;margin:.18in 0}.sl2{display:inline-block;width:3in;border-bottom:1px solid #000;min-height:18px;font-family:Arial,sans-serif;font-size:10pt}.sl3{display:inline-block;width:2.1in;border-bottom:1px solid #000;margin-left:6px}';
  var CSS_ADD_RIDER = 'h1.b{text-align:center;font-size:13pt;margin:.25in 0 .05in;letter-spacing:.04em}p.ctr{text-align:center;margin:0 0 .2in;font-size:11pt}p{line-height:1.4}table.rd{width:100%;border-collapse:collapse;margin:.1in 0 .25in}table.rd td{vertical-align:top;padding:7px 6px 10px;border-bottom:1px solid #bbb;line-height:1.35}table.rd td.no{width:.5in;font-weight:700}table.rd td.ini{width:1in;font-size:7.5pt;text-align:center;color:#333}table.rd td.ini i{display:block;border-bottom:1px solid #000;height:15px;margin:2px 0}table.rs{width:100%;border-collapse:collapse;margin-top:.15in}table.rs td{width:50%;padding:0 12px 22px 0;vertical-align:bottom;font-size:10.5pt}table.rs .sl{border-bottom:1px solid #000;height:24px;margin-bottom:2px}';
  var CSS_ADD_TABLE = '.tbh{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #1f3a5f;padding-bottom:6px;margin-bottom:12px}.tbt{font-size:17pt;font-weight:700;color:#1f3a5f;letter-spacing:.04em}.tbn{text-align:right;font-size:9.5pt;color:#444}table.kv2{width:100%;border-collapse:collapse;margin-bottom:12px;font-size:10pt}table.kv2 th{width:1.4in;text-align:left;background:#e8eef6;color:#1f3a5f;padding:5px 8px;border:1px solid #c5d3e4}table.kv2 td{padding:5px 8px;border:1px solid #c5d3e4}p{font-size:10.5pt;line-height:1.4}' +
    'table.chg{width:100%;border-collapse:collapse;font-size:10pt;margin:6px 0 10px}table.chg th{background:#1f3a5f;color:#fff;text-align:left;padding:5px 8px}table.chg td{padding:6px 8px;border-bottom:1px solid #d5dde8;vertical-align:top;line-height:1.35}table.chg td:first-child{width:.3in;text-align:center;color:#666}table.chg td:nth-child(2){width:1.6in}p.rm{font-style:italic;color:#333}' +
    '.sgg{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:.25in}.sb{border:1px solid #c5d3e4;border-radius:4px;padding:6px 10px}.sbl{font-size:7.5pt;text-transform:uppercase;letter-spacing:.06em;color:#1f3a5f;font-weight:700}.sbn{font-size:10pt;margin-top:2px}.sbs{border-bottom:1px solid #000;height:26px}.sbd{font-size:7.5pt;color:#666;margin-top:2px}';
  var CSS_ADD_LETTER = '.lh{text-align:right;font-size:9.5pt;color:#555;border-bottom:2px solid #1f3a5f;padding-bottom:6px;margin-bottom:.3in}h1{font-size:15pt;text-align:center;letter-spacing:.06em;color:#1f3a5f;margin:0 0 .3in}p,li{line-height:1.45;margin:0 0 .12in}ol{padding-left:.3in}.grid2{display:grid;grid-template-columns:1fr 1fr;gap:.4in;margin-top:.5in}.grid2 .sl{border-bottom:1px solid #000;height:30px;margin:.12in 0 2px}.grid2 .d{font-size:9.5pt;color:#444}';
  function page(font, body, css, extra) { return '<!doctype html><html><head><meta charset="utf-8"><title>Document</title><style>' + CSS_PAGE + (css || '') + (extra || '') + '</style></head><body><div class="pg ' + font + '"><div class="fitw">' + body + '</div></div></body></html>'; }
  function pages(font, list, css) { return '<!doctype html><html><head><meta charset="utf-8"><title>Document</title><style>' + CSS_PAGE + (css || '') + '</style></head><body>' + list.map(function (b) { return '<div class="pg ' + font + '"><div class="fitw">' + b + '</div></div>'; }).join('') + '</body></html>'; }

  /* ==================================================================== LEASE */
  /* 56.7: every lease layout is a list of sections. Each section can be left out, renamed or reworded, and your own sections can
     be added. No layout names a state: deposit and governing-law wording refers to the law where the premises is located. */
  var LEASE_STYLES = [['standard', 'Lease agreement - six sections (I-VI)'], ['detailed', 'Residential lease - detailed clauses'], ['clauses', 'Residential lease - numbered clauses, tenant initials on each page'], ['checklist', 'Residential lease - check-one options, deposit receipt, notary'], ['monthly', 'Month-to-month rental agreement'], ['unit', 'Accessory unit / room rental agreement'], ['short', 'Short-form lease - one page, numbered paragraphs'], ['modern', 'Modern lease - key terms table and clauses']];
  var LEASE_MORE = {docTitle: '', descr: '', llPhone: '', llEmail: '', holdover: 'mtm', payMethod: '', payTo: '', earlyDate: '', proRent: '', depDue: 'when this lease is signed', depReturn: '30', nsfFee: '', inspect: true, furnished: false, furnItems: '',
    parkOn: false, parkSpaces: '', parkFee: '', petsOn: false, petMax: '', petTypes: '', petLbs: '', petDeposit: '', smokeArea: '', saleDays: '', entryHours: '24', guestLimit: 'fourteen (14) days in any six-month period', pre1978: '', witness: false,
    agentName: '', agentAddr: '', agentPhone: '', agentEmail: '', bankName: '', bankAddr: '', depInterest: '', showDays: '30', holdRent: '', holdNotice: '30', cureDays: '7', rentDays: '3', initials: true, secs: {}, secAdd: []};
  function leaseMore() { return JSON.parse(JSON.stringify(LEASE_MORE)); }
  function box(on) { return on ? '&#9746;' : '&#9744;'; }
  function lsNamed(list) { return (list || []).map(function (p) { return typeof p === 'object' && p ? p : {name: p || ''}; }).filter(function (p) { return p.name; }); }
  function lsRoman(n) { var r = ''; [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].forEach(function (p) { while (n >= p[0]) { r += p[1]; n -= p[0]; } }); return r; }
  /* a blank to fill in by hand, or the value when there is one */
  function lsFv(v, w) { return v != null && String(v).trim() !== '' ? '<span class="fv">' + esc(v) + '</span>' : '<span class="fl" style="min-width:' + (w || 1.3) + 'in"></span>'; }
  function lsCk(on, text) { return '<p class="ck">' + box(on) + ' ' + text + '</p>'; }
  function lsSl(label) { return '<div class="sgl"><div><div class="l"></div><div class="sgr">' + label + '</div></div><div><div class="l"></div><div class="sgr">Date</div></div></div>'; }
  /* words that are filled in when they appear in your own wording */
  function leaseTokens(s) {
    var ll = lsNamed(s.landlords).map(function (p) { return p.name; }), tt = lsNamed(s.tenants).map(function (p) { return p.name; });
    return {landlord: ll.join(' and ') || '________', tenant: tt.join(', ') || '________', address: addrOf(s) + (s.unit ? ', ' + s.unit : ''), county: s.county || '', date: when(s.date), start: when(s.start), end: when(s.end),
      rent: N(s.rent) ? usd(s.rent) : '$________', deposit: N(s.deposit) ? usd(s.deposit) : '$________', due: s.dueDay || '1st', latefee: N(s.lateFee) ? usd(s.lateFee) : '$0.00', grace: s.graceDays || '5', notice: s.noticeDays || '30', utilities: s.utilities || 'none'};
  }
  function fillTokens(t, s) { var T = leaseTokens(s); return String(t || '').replace(/\{(\w+)\}/g, function (m, k) { k = k.toLowerCase(); return T[k] != null ? T[k] : m; }); }
  function textBlocks(t) { var ps = String(t || '').split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean); return {lead: esc(ps[0] || ''), html: ps.slice(1).map(function (p) { return '<p class="ind">' + esc(p) + '</p>'; }).join('')}; }
  /* the printed text of a section, for the wording box */
  function plainOf(h) {
    return String(h || '').replace(/<span class="fl"[^>]*><\/span>/g, '________').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|tr|div|h\d)>/gi, '\n').replace(/<\/t[dh]>/gi, '  ')
      .replace(/&#9746;/g, '[X]').replace(/&#9744;/g, '[ ]').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&middot;/g, '·').replace(/&quot;/g, '"').replace(/&#39;/g, '\'').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
      .replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n').trim();
  }
  function leaseCfg(s) { var st = s.style || 'standard', S = s.secs = s.secs || {}, c = S[st] = S[st] || {}; c.off = c.off || {}; c.h = c.h || {}; c.tx = c.tx || {}; return c; }
  function secOff(cfg, x) { return cfg.off[x.k] === true || (cfg.off[x.k] == null && !!x.defOff); }
  /* the sections that print: switched-off ones dropped, headings and wording replaced where edited, your own sections added before the signatures */
  function leaseSecs(s, raw) {
    var cfg = leaseCfg(s), out = [];
    raw.forEach(function (x) {
      if (secOff(cfg, x)) return;
      var o = {k: x.k, h: cfg.h[x.k] ? cfg.h[x.k] : x.h, lead: x.lead || '', html: x.html || '', num: x.num !== false, special: x.special, tail: !!x.tail};
      if (cfg.tx[x.k] != null) { var tb = textBlocks(fillTokens(cfg.tx[x.k], s)); o.lead = tb.lead; o.html = tb.html; o.special = /^sig/.test(x.special || '') ? x.special : null; }
      out.push(o);
    });
    var at = out.length; for (var i = 0; i < out.length; i++) if (out[i].tail) { at = i; break; }
    var add = (s.secAdd || []).filter(function (c) { return c && (c.h || c.t); }).map(function (c, i) { var tb = textBlocks(fillTokens(c.t, s)); return {k: 'add' + i, h: c.h || '', lead: tb.lead, html: tb.html, num: true}; });
    return out.slice(0, at).concat(add, out.slice(at));
  }
  /* the Sections box in the form */
  var secOpen = {};
  function leaseSecForm(s) {
    var raw = B.lease.sections(s), cfg = leaseCfg(s), st = s.style || 'standard';
    var h = '<fieldset><legend>Sections - leave out, rename, reword or add</legend><p class="note" style="margin:0 0 8px">Untick a section to leave it out of the lease. <b>Edit</b> opens its heading and wording; reworded sections stop following the fields above until you put the standard wording back. In your own wording, {rent}, {deposit}, {start}, {end}, {tenant}, {landlord}, {address}, {due}, {latefee}, {grace} and {notice} are filled in for you.</p>' +
      '<div class="row" style="gap:6px;margin:0 0 8px"><button type="button" class="btn" data-a="secAll" data-v="1">Include every section</button><button type="button" class="btn" data-a="secAll" data-v="0">Leave every section out</button><button type="button" class="btn" data-a="secReset">Standard wording for all</button></div><div class="secs">';
    raw.forEach(function (x) {
      var on = !secOff(cfg, x), ed = cfg.tx[x.k] != null, id = st + ':' + x.k, open = !!secOpen[id];
      h += '<div class="secr' + (on ? '' : ' off') + '"><div class="row" style="flex-wrap:nowrap;gap:8px"><label class="ck" style="flex:1"><input type="checkbox" data-b="lease" data-sec="' + esc(x.k) + '" data-sf="on"' + (on ? ' checked' : '') + '><span>' + esc(cfg.h[x.k] || x.h) + (ed ? ' <small>(reworded)</small>' : cfg.h[x.k] ? ' <small>(renamed)</small>' : '') + '</span></label>' +
        '<button type="button" class="x" data-a="secEdit" data-k="' + esc(x.k) + '" aria-expanded="' + open + '">' + (open ? 'Done' : 'Edit') + '</button></div>' +
        '<div class="sece"' + (open ? '' : ' hidden') + '><label class="f w">Heading<input data-b="lease" data-sec="' + esc(x.k) + '" data-sf="h" value="' + esc(cfg.h[x.k] || '') + '" placeholder="' + esc(x.h) + '" autocomplete="off"></label>' +
        (x.noEdit ? '<p class="note">This part is laid out from the fields above; leave it out with the tick box if you do not want it.</p>' : '<label class="f w">Wording<textarea data-b="lease" data-sec="' + esc(x.k) + '" data-sf="tx" rows="6">' + esc(ed ? cfg.tx[x.k] : plainOf((x.lead ? '<p>' + x.lead + '</p>' : '') + (x.html || ''))) + '</textarea></label>' +
        '<div class="row"><button type="button" class="btn" data-a="secResetOne" data-k="' + esc(x.k) + '"' + (ed || cfg.h[x.k] ? '' : ' disabled') + '>Put back the standard heading and wording</button></div>') + '</div></div>';
    });
    h += '</div><div class="list" style="margin-top:10px">' + (s.secAdd || []).map(function (c, i) {
      var a = function (f) { return ' data-b="lease" data-list="secAdd" data-i="' + i + '" data-f="' + f + '"'; };
      return '<div class="it"><div class="hd"><input' + a('h') + ' value="' + esc(c.h || '') + '" style="flex:1;font-weight:700" placeholder="Heading of your section" aria-label="Heading of your section" autocomplete="off"><button type="button" class="x" data-a="rm" data-b="lease" data-list="secAdd" data-i="' + i + '">Remove</button></div>' +
        '<textarea' + a('t') + ' rows="3" style="margin-top:6px" placeholder="Wording - each line is a paragraph" aria-label="Wording of your section">' + esc(c.t || '') + '</textarea></div>';
    }).join('') + '</div><button type="button" class="btn" data-a="add" data-b="lease" data-list="secAdd">+ Add your own section</button></fieldset>';
    return h;
  }
  function leaseMoreForm(s) {
    var b = 'lease', ck = s.style === 'checklist', f = function (k, l, o) { return field(b, k, l, o); };
    return '<fieldset><legend>More lease terms</legend><div class="g">' +
      f('holdover', 'When the term ends', {type: 'select', options: [['mtm', 'Tenant may stay month to month'], ['vacate', 'Tenant must move out']]}) + f('depDue', 'Deposit due', {list: ['when this lease is signed', 'before move-in']}) + f('depReturn', 'Deposit returned within (days after move-out)') +
      (ck ? f('llPhone', 'Landlord phone') + f('llEmail', 'Landlord email') + f('descr', 'Property description (optional)', {wide: 1}) + f('payMethod', 'How rent is paid', {wide: 1, list: ['Check or money order', 'Bank transfer (ACH)', 'Zelle', 'Online portal']}) + f('payTo', 'Payable to / remit address', {wide: 1}) +
        f('earlyDate', 'Early possession on', {type: 'date', ph: 'Blank = none'}) + f('proRent', 'Prorated rent for early possession', {type: 'money'}) + f('nsfFee', 'Returned payment fee ($)', {type: 'money', ph: 'Blank = none'}) +
        f('inspect', 'Joint move-in inspection with a signed checklist', {type: 'check', wide: 1}) + f('furnished', 'Furnished', {type: 'check'}) + f('furnItems', 'Furnishings included') + f('parkOn', 'Parking provided', {type: 'check'}) + f('parkSpaces', 'Parking spaces') + f('parkFee', 'Parking fee a month ($)', {type: 'money', ph: 'Blank = included in rent'}) : '') +
      f('petsOn', 'Pets allowed', {type: 'check'}) + (ck ? f('petMax', 'Most pets allowed') + f('petTypes', 'Pet types allowed') : f('petLbs', 'Each pet under (pounds)')) + f('petDeposit', 'Pet deposit ($)', {type: 'money'}) +
      (ck ? f('smokeArea', 'Smoking allowed only in', {wide: 1, ph: 'Blank = no smoking anywhere'}) + f('saleDays', 'If the property is sold, the new owner may end the lease on (days\' notice)', {wide: 1, ph: 'Blank = a sale does not end the lease'}) +
        f('entryHours', 'Notice before the landlord enters (hours)') + f('guestLimit', 'Guests may stay up to') + f('pre1978', 'Built before 1978 (lead paint)', {type: 'select', options: [['', 'Not stated'], ['yes', 'Yes - disclosure attached'], ['no', 'No - built 1978 or later']]}) + f('witness', 'Witness lines under the signatures', {type: 'check'}) +
        f('agentName', 'Landlord\'s agent for notices') + f('agentPhone', 'Agent phone') + f('agentAddr', 'Agent address', {wide: 1}) + f('agentEmail', 'Agent email') + f('bankName', 'Deposit held at (bank)') + f('depInterest', 'Deposit account', {type: 'select', options: [['', 'Not stated'], ['no', 'Not interest-bearing'], ['yes', 'Interest-bearing']]}) + f('bankAddr', 'Bank address', {wide: 1})
        : f('showDays', 'Landlord may show the premises in the last (days)') + f('holdRent', 'Month-to-month rent after the term ($)', {type: 'money', ph: 'Blank = same rent'}) + f('holdNotice', 'Notice to end a month-to-month stay (days)') + f('cureDays', 'Days to fix a lease violation after notice') + f('rentDays', 'Days late before rent is in default') + f('initials', 'Tenant initials line on every page', {type: 'check', wide: 1})) +
      '</div></fieldset>';
  }
  B.lease = {
    label: 'Lease agreement', sub: 'Eight styles, every section editable',
    init: function () {
      var f = file(), o = {style: 'standard', termLen: '12', date: iso(), landlords: [{name: '', mail: ''}], tenants: [{name: '', mail: ''}], address: f.address, city: f.city, state: stateName(f.state), zip: f.zip, county: f.county, unit: '',
        residence: 'House', residenceOther: '', beds: '', baths: '', leaseType: 'fixed', start: iso(), end: addDays(iso(), 364), noticeDays: '30',
        rent: '', dueDay: '1st', depOn: true, deposit: '', lastOn: false, last: '', otherOn: false, other: '', utilities: '', additional: '',
        lateFee: '50', graceDays: '5', pets: 'No pets without the Landlord\'s written consent.', occupants: '', parking: '', shared: 'Kitchen, laundry and yard are shared with the occupants of the main dwelling.'}, m = leaseMore();
      for (var k in m) o[k] = m[k];
      return o;
    },
    fix: function (s) { var m = leaseMore(); for (var k in m) if (s[k] === undefined) s[k] = m[k]; },
    form: function () {
      var b = 'lease', s = drafts[b], st = s.style || 'standard', older = st === 'detailed' || st === 'unit' || st === 'short' || st === 'modern';
      return dropZone('leasefile', 'Drop an existing lease', 'Reads the landlord, tenants, address, term dates, rent and deposit.') +
        '<fieldset><legend>Document</legend><div class="g">' + field(b, 'style', 'Style', {type: 'select', options: LEASE_STYLES, wide: 1}) + field(b, 'date', 'Agreement date', {type: 'date'}) + field(b, 'docTitle', 'Title (blank = the style\'s title)', {ph: B.lease.title(s)}) + '</div></fieldset>' +
        people(b, 'landlords', 'Landlords', 2, {extra: ['mail', 'Mailing address', 'Street, city, state ZIP']}) + people(b, 'tenants', 'Tenants', 4, {extra: ['mail', 'Mailing address', 'Street, city, state ZIP'], checks: [['subj', 'Address is the subject property'], ['noAddr', 'Leave the address off']]}) + propertyBlock(b) +
        '<fieldset><legend>Premises</legend><div class="g">' + field(b, 'unit', 'Unit / apartment') + field(b, 'residence', 'Residence type', {list: ['Apartment', 'House', 'Condo', 'Two-family house', 'Townhouse', 'Basement apartment', 'Room']}) +
        (s.residence === 'Other' ? field(b, 'residenceOther', 'Describe') : '') + field(b, 'beds', 'Bedrooms') + field(b, 'baths', 'Bathrooms') + '</div></fieldset>' +
        '<fieldset><legend>Term</legend><div class="g">' + field(b, 'leaseType', 'Lease type', {type: 'select', options: [['fixed', 'Fixed term'], ['monthly', 'Month-to-month']]}) +
        field(b, 'start', 'Starts', {type: 'date'}) + (s.leaseType === 'fixed' ? field(b, 'termLen', 'Term', {type: 'select', options: [['12', '1 year (12 months)'], ['6', '6 months'], ['18', '18 months'], ['24', '2 years'], ['36', '3 years'], ['custom', 'Custom - enter the end date']]}) + field(b, 'end', 'Ends', {type: 'date', ph: 'Set from the term'}) : '') + field(b, 'noticeDays', 'Notice to end a month-to-month tenancy (days)') + '</div></fieldset>' +
        '<fieldset><legend>Payment</legend><div class="g">' + field(b, 'rent', 'Monthly rent', {type: 'money'}) + field(b, 'dueDay', 'Due on the', {list: ['1st', '5th', '10th', '15th', 'last']}) + field(b, 'depOn', 'Security deposit', {type: 'check'}) + field(b, 'deposit', 'Deposit amount', {type: 'money'}) +
        field(b, 'lastOn', 'Last month\'s rent at signing', {type: 'check'}) + field(b, 'last', 'Last month amount', {type: 'money'}) + field(b, 'otherOn', 'Other charge', {type: 'check'}) + field(b, 'other', 'Describe') + '</div></fieldset>' +
        '<fieldset><legend>Utilities and terms</legend><div class="g">' + field(b, 'utilities', st === 'checklist' ? 'Utilities the landlord pays (tenant pays the rest)' : 'Tenant pays all utilities except', {wide: 1, ph: 'Gas, electric', list: ['None', 'Water and sewer', 'Gas and electric', 'Heat and hot water', 'Water, sewer and trash']}) + field(b, 'additional', 'Additional terms', {type: 'textarea', wide: 1, rows: 2}) +
        (st !== 'standard' && st !== 'monthly' ? field(b, 'lateFee', 'Late fee ($)', {type: 'money', ph: 'Blank = none'}) + field(b, 'graceDays', 'Grace period (days)') + field(b, 'occupants', st === 'clauses' || st === 'checklist' ? 'Other occupants (household members)' : 'Maximum occupants') : '') +
        (older ? field(b, 'parking', 'Parking') + field(b, 'pets', 'Pets', {wide: 1}) : '') + (st === 'unit' || st === 'modern' ? field(b, 'shared', 'Shared areas', {type: 'textarea', wide: 1, rows: 2}) : '') + '</div></fieldset>' +
        (st === 'clauses' || st === 'checklist' ? leaseMoreForm(s) : '') + leaseSecForm(s) +
        '<div class="row"><button type="button" class="btn" data-a="leaseRent">Send the rent to the Loan Suite rental</button></div>';
    },
    title: function (s) {
      var st = s.style || 'standard', monthly = s.leaseType === 'monthly';
      return st === 'monthly' ? 'MONTH-TO-MONTH RENTAL AGREEMENT' : st === 'unit' ? 'ACCESSORY UNIT RENTAL AGREEMENT' : st === 'detailed' ? 'RESIDENTIAL LEASE AGREEMENT' : st === 'standard' ? 'LEASE AGREEMENT' :
        st === 'short' ? (monthly ? 'MONTH-TO-MONTH RENTAL AGREEMENT' : 'RESIDENTIAL LEASE') : monthly ? 'Month-to-Month Rental Agreement' : 'Residential Lease Agreement';
    },
    /* the sections of the chosen style, before anything is left out or reworded */
    sections: function (s) {
      var st = s.style || 'standard';
      if (st === 'short' || st === 'modern') return B.lease.secs2(s);
      if (st === 'clauses') return B.lease.secsClauses(s);
      if (st === 'checklist') return B.lease.secsCheck(s);
      var ll = lsNamed(s.landlords), tt = lsNamed(s.tenants), addr = addrOf(s) + (s.unit ? ', ' + s.unit : ''), monthly = st === 'monthly' || s.leaseType === 'monthly';
      var u = function (v, w) { return '<span class="fl" style="min-width:' + (w || 1.4) + 'in">' + esc(v || '') + '</span>'; };
      var party = function (role, list, tag) { return (list.length ? list : [{}]).map(function (p) { return '<p class="ind2"><u>' + role + '</u>: ' + u(p.name, 1.8) + (p.noAddr ? '' : ' with a mailing address of ' + u(p.subj ? addrOf(s) : p.mail, 3.2)) + ' (' + tag + ')' + '</p>'; }).join(''); };
      var L = [];
      L.push({k: 'parties', h: 'THE PARTIES', lead: 'This ' + (st === 'monthly' ? 'Rental' : 'Lease') + ' Agreement ("Agreement") is made on ' + u(longDate(s.date), 1.8) + ' between:', html: party('Landlord', ll, '"Landlord"') + '<p class="ind2">and</p>' + party('Tenant(s)', tt, '"Tenant"')});
      L.push({k: 'premises', h: 'PREMISES', lead: 'The Landlord rents to the Tenant, in exchange for the payments below, the following property:',
        html: '<p class="ind">a.) <u>Property Address</u>: ' + u(addr, 4) + '.</p><p class="ind">b.) <u>Residence Type</u>: ' + ['Apartment', 'House', 'Condo'].map(function (t) { return box(s.residence === t) + ' ' + t; }).join(' &nbsp;') + ' &nbsp;' + box(!!s.residence && ['Apartment', 'House', 'Condo'].indexOf(s.residence) < 0) + ' Other: ' + u(s.residence === 'Other' ? s.residenceOther : ['Apartment', 'House', 'Condo'].indexOf(s.residence) < 0 ? s.residence : '', 1.3) + '</p>' +
        '<p class="ind">c.) <u>Bedroom(s)</u>: ' + u(s.beds, .5) + ' &nbsp;<u>Bathroom(s)</u>: ' + u(s.baths, .5) + '</p>'});
      L.push({k: 'type', h: 'LEASE TYPE', lead: 'This Agreement is a: (check one)',
        html: '<p class="ind2">' + box(!monthly) + ' - <u>Fixed Lease</u>. The Tenant may occupy the Premises from ' + u(!monthly ? longDate(s.start) : '', 1.6) + ' through ' + u(!monthly ? longDate(s.end) : '', 1.6) + ' (the "Lease Term"). Before the Lease Term ends the Landlord and Tenant will discuss renewal; if no renewal is agreed, the Tenant must vacate the Premises at the end of the Lease Term.</p>' +
        '<p class="ind2">' + box(monthly) + ' - <u>Month-to-Month Lease</u>. The Tenant may occupy the Premises on a month-to-month basis starting ' + u(monthly ? longDate(s.start) : '', 1.6) + ', ending when either party gives ' + u(monthly ? s.noticeDays : '', .5) + ' days\' written notice (the "Lease Term").</p>'});
      L.push({k: 'payment', h: 'PAYMENT TERMS', lead: 'During the Lease Term the Tenant agrees to pay: (check all that apply)',
        html: '<p class="ind2">' + box(!!N(s.rent)) + ' - <u>Monthly Rent</u>. ' + u(N(s.rent) ? usd(s.rent) : '', 1.4) + ' due on the ' + u(s.dueDay, .5) + ' day of each month.</p>' +
        '<p class="ind2">' + box(s.depOn) + ' - <u>Security Deposit</u>. ' + u(s.depOn && N(s.deposit) ? usd(s.deposit) : '', 1.4) + ' due when this Agreement is signed.</p>' +
        '<p class="ind2">' + box(s.lastOn) + ' - <u>Last Month\'s Rent</u>. ' + u(s.lastOn && N(s.last) ? usd(s.last) : '', 1.4) + ' due when this Agreement is signed.</p>' +
        '<p class="ind2">' + box(s.otherOn) + ' - <u>Other</u>. ' + u(s.otherOn ? s.other : '', 3) + '.</p>'});
      L.push({k: 'utilities', h: 'UTILITIES', lead: 'The Tenant is responsible for all utilities and services to the Premises except: ' + u(s.utilities || 'None', 3.5) + '.'});
      if (st === 'detailed' || st === 'unit') {
        L.push({k: 'late', h: 'LATE CHARGES', lead: N(s.lateFee) ? 'Rent not received within ' + esc(s.graceDays || '5') + ' days of its due date carries a late charge of ' + usd(s.lateFee) + ', where permitted by law.' : 'No late charge applies.'});
        L.push({k: 'use', h: 'USE AND OCCUPANCY', lead: 'The Premises are to be used only as a private residence' + (s.occupants ? ' by no more than ' + esc(s.occupants) + ' occupants' : '') + '. The Tenant will not sublet or assign this Agreement without the Landlord\'s written consent.' + (s.parking ? ' Parking: ' + esc(s.parking) + '.' : '')});
        L.push({k: 'pets', h: 'PETS', lead: esc(s.pets || 'No pets without the Landlord\'s written consent.')});
        if (st === 'unit') L.push({k: 'shared', h: 'SHARED AREAS', lead: esc(s.shared || '')});
        L.push({k: 'maint', h: 'MAINTENANCE AND REPAIRS', lead: 'The Tenant will keep the Premises clean and in good condition and will promptly report needed repairs. The Landlord will make repairs needed to keep the Premises safe and habitable, except damage caused by the Tenant or the Tenant\'s guests.'});
        L.push({k: 'entry', h: 'ENTRY', lead: 'The Landlord may enter the Premises at reasonable times, with reasonable notice as required by law, to inspect, repair or show the Premises, and at any time in an emergency.'});
        L.push({k: 'depret', h: 'SECURITY DEPOSIT RETURN', lead: 'The security deposit, less any lawful deductions for unpaid rent or damage beyond normal wear and tear, will be returned within the time required by the law where the Premises is located.'});
        L.push({k: 'law', h: 'GOVERNING LAW', lead: 'This Agreement is governed by the laws of the state where the Premises is located.'});
      }
      L.push({k: 'additional', h: 'ADDITIONAL TERMS', lead: u(s.additional || (st === 'standard' ? '' : 'None'), 4) + '.'});
      L.push({k: 'sig', h: 'Signatures', special: 'sig', tail: true, noEdit: true, num: false});
      return L;
    },
    doc: function (s) {
      var st = s.style || 'standard';
      if (st === 'short' || st === 'modern') return B.lease.doc2(s);
      if (st === 'clauses') return B.lease.docClauses(s);
      if (st === 'checklist') return B.lease.docCheck(s);
      var ll = lsNamed(s.landlords), tt = lsNamed(s.tenants), n = 0;
      var u = function (v, w) { return '<span class="fl" style="min-width:' + (w || 1.4) + 'in">' + esc(v || '') + '</span>'; };
      var body = leaseSecs(s, B.lease.sections(s)).map(function (x) {
        if (x.special === 'sig') {
          var rowsN = Math.max(ll.length, tt.length, 1), sig = '<table class="sg">';
          for (var i = 0; i < rowsN; i++) { var L = ll[i] || {}, T = tt[i] || {};
            sig += '<tr><td>' + (L.name || i === 0 ? 'Landlord\'s Signature: <span class="bl"></span><br>Print Name: ' + u(L.name, 1.6) : '') + '</td><td>' + (T.name || i === 0 ? 'Tenant\'s Signature: <span class="bl"></span><br>Print Name: ' + u(T.name, 1.6) : '') + '</td></tr>'; }
          return sig + '</table>';
        }
        if (!x.h) return '<p class="sh">' + x.lead + '</p>' + x.html;
        return '<p class="sh"><b>' + lsRoman(++n) + '. ' + esc(x.h) + '.</b> ' + x.lead + '</p>' + x.html;
      }).join('');
      return page('ari', '<h1>' + esc(s.docTitle || B.lease.title(s)) + '</h1>' + body, CSS_LEASE);
    }
  };
  /* short-form and modern leases share one set of clauses */
  B.lease.secs2 = function (s) {
    var ll = lsNamed(s.landlords), tt = lsNamed(s.tenants), addr = addrOf(s) + (s.unit ? ', ' + s.unit : ''), monthly = s.leaseType === 'monthly';
    var term = monthly ? 'month to month starting ' + when(s.start) + ', ending on ' + (s.noticeDays || 30) + ' days\' written notice from either party' : 'from ' + when(s.start) + ' through ' + when(s.end);
    var kind = s.residence === 'Other' ? s.residenceOther : s.residence;
    var C = [['premises', 'Premises', 'Landlord rents to Tenant the ' + (kind ? String(kind).toLowerCase() : 'residence') + ' at ' + addr + (s.beds || s.baths ? ' (' + [s.beds ? s.beds + ' bedroom' + (s.beds == 1 ? '' : 's') : '', s.baths ? s.baths + ' bath' + (s.baths == 1 ? '' : 's') : ''].filter(Boolean).join(', ') + ')' : '') + '.'],
      ['term', 'Term', 'The lease runs ' + term + '.'],
      ['rent', 'Rent', 'Tenant will pay ' + (N(s.rent) ? usd(s.rent) : '$________') + ' a month, due on the ' + (s.dueDay || '1st') + ' of each month' + (N(s.lateFee) ? '. Rent not received within ' + (s.graceDays || 5) + ' days of the due date carries a late charge of ' + usd(s.lateFee) + ', where permitted by law' : '') + '.'],
      ['deposit', 'Deposit', (s.depOn && N(s.deposit) ? 'Tenant will pay a security deposit of ' + usd(s.deposit) + ' when this lease is signed' : 'No security deposit is required') + (s.lastOn && N(s.last) ? ', plus last month\'s rent of ' + usd(s.last) : '') + '. The deposit, less lawful deductions for unpaid rent or damage beyond normal wear and tear, is returned within the time the law where the premises is located requires.' + (s.otherOn && s.other ? ' Also due at signing: ' + s.other + '.' : '')],
      ['utilities', 'Utilities', 'Tenant pays all utilities and services except: ' + (s.utilities || 'none') + '.'],
      ['use', 'Use and occupancy', 'The premises are a private residence only' + (s.occupants ? ', for no more than ' + s.occupants + ' occupants' : '') + '. Tenant will not sublet or assign without Landlord\'s written consent.' + (s.parking ? ' Parking: ' + s.parking + '.' : '')],
      ['pets', 'Pets', s.pets || 'No pets without the Landlord\'s written consent.']];
    if (s.style === 'modern' && s.shared && /room|unit|basement|accessory/i.test(kind || '')) C.push(['shared', 'Shared areas', s.shared]);
    C.push(['maint', 'Maintenance', 'Tenant keeps the premises clean and reports needed repairs promptly; Landlord keeps the premises safe and habitable, except damage caused by Tenant or Tenant\'s guests.'],
      ['entry', 'Entry', 'Landlord may enter at reasonable times with the notice the law requires, and at any time in an emergency.'],
      ['law', 'Governing law', 'This lease is governed by the laws of the state where the premises is located.'],
      ['additional', 'Additional terms', s.additional || 'None.']);
    var who = function (list) { return list.map(function (p) { var m = p.noAddr ? '' : p.subj ? addrOf(s) : p.mail; return esc(p.name) + (m ? ' <span class="ml">(' + esc(m) + ')</span>' : ''); }).join('<br>') || '________________'; };
    var L = [];
    if (s.style === 'short') L.push({k: 'intro', h: 'Opening', num: false, lead: 'This lease is made on ' + esc(when(s.date)) + ' between ' + (ll.map(function (p) { return esc(p.name); }).join(' and ') || '________________') + ' ("Landlord") and ' + (tt.map(function (p) { return esc(p.name); }).join(', ') || '________________') + ' ("Tenant").'});
    else {
      L.push({k: 'keyterms', h: 'Key terms table', num: false, special: 'kt', noEdit: true, html: '<table class="kt"><tr><th>Landlord</th><td>' + who(ll) + '</td><th>Tenant' + (tt.length > 1 ? 's' : '') + '</th><td>' + who(tt) + '</td></tr><tr><th>Premises</th><td colspan="3">' + esc(addr) + (kind ? ' &middot; ' + esc(kind) : '') + (s.beds ? ' &middot; ' + esc(s.beds) + ' bd' : '') + (s.baths ? ' / ' + esc(s.baths) + ' ba' : '') + '</td></tr>' +
        '<tr><th>Term</th><td colspan="3">' + esc(monthly ? 'Month to month from ' + when(s.start) + ' (' + (s.noticeDays || 30) + ' days\' notice)' : when(s.start) + ' to ' + when(s.end)) + '</td></tr><tr><th>Monthly rent</th><td>' + (N(s.rent) ? usd(s.rent) : '') + ' due the ' + esc(s.dueDay || '1st') + '</td><th>Security deposit</th><td>' + (s.depOn && N(s.deposit) ? usd(s.deposit) : 'None') + '</td></tr>' +
        '<tr><th>Late charge</th><td>' + (N(s.lateFee) ? usd(s.lateFee) + ' after ' + esc(s.graceDays || 5) + ' days' : 'None') + '</td><th>Tenant pays utilities except</th><td>' + esc(s.utilities || 'None') + '</td></tr></table>'});
      L.push({k: 'tchead', h: 'Terms and conditions', num: false, special: 'h2', noEdit: true});
    }
    C.forEach(function (c) { L.push({k: c[0], h: c[1], lead: esc(c[2])}); });
    if (s.style === 'short') L.push({k: 'closing', h: 'Closing sentence', num: false, tail: true, lead: 'Landlord and Tenant have signed this lease on the dates below.'});
    L.push({k: 'sig', h: 'Signatures', special: 'sig2', tail: true, noEdit: true, num: false});
    return L;
  };
  B.lease.doc2 = function (s) {
    var ll = lsNamed(s.landlords), tt = lsNamed(s.tenants), monthly = s.leaseType === 'monthly', modern = s.style === 'modern';
    var sig = function (role, p) { return '<div class="sx"><div class="sxl"></div><div>' + role + (p && p.name ? ': ' + esc(p.name) : '') + '</div><div class="sxd">Date ________________</div></div>'; };
    var sigs = '<div class="sg2">' + (ll.length ? ll : [{}]).map(function (p) { return sig('Landlord', p); }).join('') + (tt.length ? tt : [{}]).map(function (p) { return sig('Tenant', p); }).join('') + '</div>';
    var h = '', open = false, n = 0, cls = modern ? 'mo' : 'sh';
    leaseSecs(s, B.lease.sections(s)).forEach(function (x) {
      if (x.num && !x.special) { if (!open) { h += '<ol class="' + cls + '" start="' + (n + 1) + '">'; open = true; } n++; h += '<li>' + (x.h ? '<b>' + esc(x.h) + '.</b> ' : '') + x.lead + x.html + '</li>'; return; }
      if (open) { h += '</ol>'; open = false; }
      h += x.special === 'sig2' ? sigs : x.special === 'h2' ? '<h2 class="mh2">' + esc(x.h) + '</h2>' : x.special === 'kt' ? x.html : '<p>' + x.lead + '</p>' + x.html;
    });
    if (open) h += '</ol>';
    var title = s.docTitle || B.lease.title(s);
    if (!modern) return page('cal', '<h1 class="sh">' + esc(title) + '</h1>' + h, CSS_LEASE2);
    return page('ari', '<div class="mh"><div class="mt">' + esc(title) + '</div><div class="md">' + esc(when(s.date)) + '</div></div>' + h, CSS_LEASE2);
  };
  /* signature lines for the two longer leases */
  function leaseSigLines(s, witness) {
    var ll = lsNamed(s.landlords), tt = lsNamed(s.tenants), h = '';
    var one = function (role, p) { return '<div class="sgb"><p><b>' + role + '</b></p>' + lsSl('Signature') + '<p>Print name: ' + lsFv(p.name, 2.8) + '</p>' + (witness ? lsSl('Witness signature') + '<p>Witness printed name: ' + lsFv('', 2.6) + '</p>' : '') + '</div>'; };
    (ll.length ? ll : [{}]).forEach(function (p, i) { h += one(i ? 'CO-LANDLORD' : 'LANDLORD', p); });
    (tt.length ? tt : [{}]).forEach(function (p, i) { h += one(i ? 'CO-TENANT' : 'TENANT', p); });
    return '<h3 class="lc">Signatures</h3><p>The parties have signed this Agreement on the dates below.</p>' + h;
  }
  /* numbered clauses, headings on their own line, tenant initials on each page */
  B.lease.secsClauses = function (s) {
    var T = leaseTokens(s), monthly = s.leaseType === 'monthly', n = /^\d+$/.test(String(s.termLen)) ? +s.termLen : 0, total = !monthly && n && N(s.rent) ? usd(N(s.rent) * n) : '';
    var ll = lsNamed(s.landlords), tt = lsNamed(s.tenants), L = [], P = function (k, h, lead, html, x) { var o = {k: k, h: h, lead: lead, html: html || ''}; for (var q in x || {}) o[q] = x[q]; L.push(o); };
    P('intro', 'Opening paragraph', 'This Lease Agreement (the "Agreement") is made on ' + lsFv(when(s.date), 1.6) + ' between ' + lsFv(ll.map(function (p) { return p.name; }).join(' and '), 2.4) + ' ("Landlord") and ' + lsFv(tt.map(function (p) { return p.name; }).join(', '), 2.4) + ' ("Tenant"). Landlord owns the property at ' + lsFv(T.address, 3.2) + (s.county ? ', ' + esc(s.county) + ' County' : '') + ' (the "Premises") and agrees to lease the Premises to Tenant, and Tenant agrees to lease them from Landlord, on the terms below.', '', {num: false});
    P('term', 'Term', monthly ? 'The tenancy runs month to month beginning on ' + lsFv(when(s.start)) + ', until either party ends it with ' + esc(s.noticeDays || 30) + ' days\' written notice.' : 'Landlord leases the Premises and everything that goes with them to Tenant for a term of ' + lsFv(n ? n + ' months' : '', .9) + ', beginning on ' + lsFv(when(s.start)) + ' and ending at midnight on ' + lsFv(when(s.end)) + '.');
    P('rent', 'Rent', (total ? 'The total rent for the term is ' + total + ', payable in equal' : 'Rent is payable in') + ' monthly installments of ' + lsFv(N(s.rent) ? usd(s.rent) : '') + ' due on the ' + lsFv(s.dueDay, .5) + ' day of each month' + (s.lastOn && N(s.last) ? '. The first month\'s rent and the last month\'s rent (' + usd(s.last) + ') are due when this Agreement is signed' : '') + '. Rent is paid to Landlord at Landlord\'s notice address, or as Landlord directs in writing, on or before the due date and without demand.');
    P('deposit', 'Security deposit', s.depOn ? 'Tenant pays Landlord a security deposit of ' + lsFv(N(s.deposit) ? usd(s.deposit) : '') + ' ' + esc(s.depDue || 'when this lease is signed') + ', as security for Tenant\'s obligations and for any damage to the Premises during the term. After Tenant moves out, Landlord returns the deposit within ' + esc(s.depReturn || 30) + ' days, less lawful deductions for unpaid rent and damage beyond ordinary wear and tear, as the law where the Premises is located requires.' : 'No security deposit is required.');
    P('use', 'Use of premises', 'The Premises are to be used only as a private residence by Tenant' + (s.occupants ? ' and ' + esc(s.occupants) : ' and Tenant\'s household') + '. No business, profession or trade may be carried on at the Premises. No one else may live at the Premises without Landlord\'s written consent, apart from guests staying a short time. Tenant will follow the laws and rules that apply to the use, cleanliness and occupancy of the Premises.');
    P('condition', 'Condition of premises', 'Tenant has inspected the Premises and accepts them as being in good order and repair and in safe, clean and livable condition when this Agreement begins.');
    P('assign', 'Assignment and subletting', 'Tenant may not assign this Agreement, sublet the Premises or any part of them, or let anyone else use them without Landlord\'s written consent. Consent to one assignment or sublease is not consent to any other. An assignment or sublease made without consent is void and, at Landlord\'s option, ends this Agreement.');
    P('alter', 'Alterations and improvements', 'Tenant will not alter, add to or improve the Premises without Landlord\'s written consent. Unless agreed otherwise in writing, anything built or installed by Tenant becomes Landlord\'s property and stays with the Premises when this Agreement ends.');
    P('possession', 'Delay in possession', 'If Landlord cannot deliver possession on the start date through no fault of Landlord, Landlord is not liable for the delay and no rent is charged until possession is delivered. If possession is not delivered within thirty (30) days of the start date, either party may cancel this Agreement and any amounts paid will be returned.');
    P('hazard', 'Hazardous materials', 'Tenant will not keep anything at the Premises that is flammable, explosive or otherwise dangerous, or that would increase the risk of fire or the cost of insurance, beyond ordinary household products.');
    P('utilities', 'Utilities', 'Tenant arranges and pays for all utilities and services to the Premises except: ' + lsFv(s.utilities || 'none', 2.4) + '.');
    P('maint', 'Maintenance, repair and rules', 'Tenant will keep the Premises clean, sanitary and in good repair at Tenant\'s expense during the term and any renewal. In particular, Tenant will: keep walks, driveways, entries and stairs clear; keep windows, doors, locks and fixtures clean and in working order; not add or change locks without Landlord\'s written consent; keep heating and air-conditioning filters clean; use the plumbing only for its intended purpose and pay for damage or blockages caused by misuse; keep noise at a level that does not disturb neighbors; put trash only where it is meant to go; and follow any rules of a condominium or homeowners\' association that apply to the Premises.');
    P('damage', 'Damage to premises', 'If the Premises are destroyed or made wholly unlivable by fire, storm or another casualty not caused by Tenant, this Agreement ends and rent is settled to the date of the damage. If only part of the Premises is affected, Landlord may repair that part or end this Agreement; while repairs are made, rent is reduced in proportion to the part that cannot be used.');
    P('entry', 'Inspection and entry', 'Landlord and Landlord\'s agents may enter the Premises at reasonable times, with reasonable notice except in an emergency, to inspect, make repairs or improvements, or show the Premises. During the last ' + esc(s.showDays || 30) + ' days of the term Landlord may show the Premises to prospective tenants or buyers and display "for rent" or "for sale" signs.');
    P('subord', 'Subordination', 'This Agreement is subordinate to any mortgage or other lien now or later placed on the Premises, including all advances, interest, renewals, extensions and modifications of it.');
    P('holdover', 'Holding over', s.holdover === 'vacate' ? 'Tenant will move out at the end of the term. If Tenant stays without Landlord\'s written consent, Tenant owes rent for each month or part of a month Tenant remains, and any damages the law allows.' : 'If Tenant stays after the term ends with Landlord\'s consent, the tenancy becomes month to month on the same terms, except that rent is ' + (N(s.holdRent) ? usd(s.holdRent) : T.rent) + ' a month and either party may end it with ' + esc(s.holdNotice || 30) + ' days\' written notice.');
    P('surrender', 'Surrender of premises', 'When this Agreement ends Tenant will return the Premises and all keys in as good condition as at the start, except for ordinary wear and tear and damage by the elements.');
    P('pets', 'Pets', s.petsOn ? 'Pets are allowed' + (s.petLbs ? ', each weighing less than ' + esc(s.petLbs) + ' pounds' : '') + (N(s.petDeposit) ? ', with an additional pet deposit of ' + usd(s.petDeposit) : '') + '. Tenant is responsible for any damage a pet causes.' : 'No pets are allowed at the Premises without Landlord\'s written consent.');
    P('quiet', 'Quiet enjoyment', 'As long as Tenant pays the rent and keeps the promises in this Agreement, Tenant may peacefully enjoy the Premises for the term.');
    P('indem', 'Indemnification', 'Landlord is not liable for injury or damage to Tenant, Tenant\'s household, guests or property on or about the Premises unless caused by Landlord\'s negligence. Tenant will hold Landlord harmless from claims arising from Tenant\'s use of the Premises.');
    P('default', 'Default', 'If Tenant breaks a term of this Agreement other than paying rent and does not correct it within ' + esc(s.cureDays || 7) + ' days after written notice, Landlord may end this Agreement. If rent remains unpaid ' + esc(s.rentDays || 3) + ' days after it is due, Landlord may use any remedy the law allows, including ending this Agreement.');
    P('late', 'Late charge', N(s.lateFee) ? 'If a payment is not received within ' + esc(s.graceDays || 5) + ' days of its due date, Tenant will pay a late charge of ' + usd(s.lateFee) + ', where the law allows.' : 'No late charge applies.');
    P('abandon', 'Abandonment', 'If Tenant abandons the Premises, Landlord may take possession as the law provides and may re-rent them for the rest of the term. Tenant remains liable for any shortfall between the rent due under this Agreement and the rent Landlord receives. Personal property left behind is handled as the law allows.');
    P('fees', 'Attorneys\' fees', 'If Landlord must hire an attorney to enforce this Agreement, including to collect rent or recover possession, Tenant will pay Landlord\'s reasonable attorneys\' fees and costs, where the law allows.');
    P('record', 'Recording', 'Tenant will not record this Agreement in any public record. If Tenant does, Landlord may end this Agreement immediately.');
    P('law', 'Governing law', 'This Agreement is governed by the laws of the state where the Premises is located.');
    P('sever', 'Severability', 'If any part of this Agreement is invalid or cannot be enforced, the rest of it stays in effect and is enforced as fully as the law allows.');
    P('binding', 'Binding effect', 'This Agreement binds and benefits the parties and their heirs, legal representatives and permitted assigns.');
    P('interp', 'Headings and wording', 'Headings are for convenience only and do not change the meaning of this Agreement. Words in the singular include the plural, and each pronoun includes every gender.');
    P('waiver', 'No waiver', 'Landlord\'s failure or delay in enforcing any term, or acceptance of a partial payment, does not waive Landlord\'s rights under this Agreement.');
    P('entire', 'Entire agreement', 'This Agreement is the entire agreement between the parties. It may be changed only by a written amendment signed by all parties.');
    var addrLine = function (p, role) { var m = p.noAddr ? '' : p.subj ? addrOf(s) : p.mail; return '<p class="ind">' + role + ': ' + lsFv(p.name, 2.2) + ', ' + lsFv(m || (role === 'Tenant' ? T.address : ''), 3) + '</p>'; };
    P('notices', 'Notices', 'Notices under this Agreement are given in writing, by certified mail with return receipt requested or by hand delivery, to the addresses below. Either party may change its address for notices by written notice to the other.', (ll.length ? ll : [{}]).map(function (p) { return addrLine(p, 'Landlord'); }).join('') + (tt.length ? tt : [{}]).map(function (p) { return addrLine(p, 'Tenant'); }).join(''));
    P('additional', 'Additional provisions and disclosures', s.additional ? esc(s.additional) : 'None, other than any disclosures attached to this Agreement.');
    P('sig', 'Signatures', '', '', {special: 'sigC', tail: true, noEdit: true, num: false});
    return L;
  };
  B.lease.docClauses = function (s) {
    var n = 0, body = leaseSecs(s, B.lease.sections(s)).map(function (x) {
      if (x.special === 'sigC') return leaseSigLines(s, false);
      if (!x.num || !x.h) return '<p>' + x.lead + '</p>' + x.html;
      return '<h4 class="lc">' + (++n) + '. ' + esc(x.h) + '</h4><p>' + x.lead + '</p>' + x.html;
    }).join('');
    return page('tnr', '<h1 class="lc">' + esc(s.docTitle || B.lease.title(s)) + '</h1>' + body + (s.initials ? '<i data-ini="Tenant initials ________" hidden></i>' : ''), CSS_LEASE3);
  };
  /* check-one options, with an agent, notary and deposit receipt that can be added */
  B.lease.secsCheck = function (s) {
    var T = leaseTokens(s), monthly = s.leaseType === 'monthly', ll = lsNamed(s.landlords), tt = lsNamed(s.tenants), L = [], P = function (k, h, lead, html, x) { var o = {k: k, h: h, lead: lead, html: html || ''}; for (var q in x || {}) o[q] = x[q]; L.push(o); };
    var row = function (h, v) { return '<tr><th>' + h + '</th><td>' + (v ? esc(v) : '&nbsp;') + '</td></tr>'; }, fee = N(s.lateFee), nsf = N(s.nsfFee), occ = String(s.occupants || '').trim();
    var llRows = (ll.length ? ll : [{}]).map(function (p, i) { return row('Landlord' + (ll.length > 1 ? ' ' + (i + 1) : '') + ' - full legal name', p.name) + row('Mailing address', p.noAddr ? '' : p.subj ? addrOf(s) : p.mail); }).join('') + row('Phone', s.llPhone) + row('Email', s.llEmail);
    var ttRows = (tt.length ? tt : [{}]).map(function (p, i) { return row('Tenant ' + (i + 1) + ' - full legal name', p.name); }).join('');
    P('parties', 'The parties', 'This Residential Lease Agreement (the "Agreement") is made on ' + lsFv(when(s.date)) + ' between the Landlord and the Tenant(s) named below (together, the "Parties"). The Tenant(s) agree to lease the Premises from the Landlord on the terms below.', '<table class="pt">' + llRows + ttRows + '</table>');
    P('premises', 'Premises', 'The Landlord leases to the Tenant(s) the following property (the "Premises"), to be used only as a private residence:', '<table class="pt">' + row('Street address', s.address) + row('City, state, ZIP', [s.city, [s.state, s.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ')) + row('County', s.county) + row('Unit / apartment', s.unit) + (s.descr ? row('Description', s.descr) : '') + '</table>');
    P('term', 'Lease term', monthly ? 'This is a month-to-month tenancy beginning on ' + lsFv(when(s.start)) + '. Either Party may end it with ' + esc(s.noticeDays || 30) + ' days\' written notice.' : 'This is a fixed-term lease beginning on ' + lsFv(when(s.start)) + ' and ending on ' + lsFv(when(s.end)) + '. When the term ends, the Tenant(s): (check one)',
      monthly ? '' : lsCk(s.holdover !== 'vacate', 'may continue month to month on the same terms; either Party may end the month-to-month tenancy with ' + esc(s.noticeDays || 30) + ' days\' written notice.') + lsCk(s.holdover === 'vacate', 'must move out and return the Premises by 11:59 p.m. on the end date.'));
    P('rent', 'Rent', 'Monthly rent is ' + lsFv(N(s.rent) ? usd(s.rent) : '') + ', due in full on the ' + lsFv(s.dueDay, .5) + ' day of each month without demand.', '<p>Payment method: ' + lsFv(s.payMethod, 2.6) + '</p><p>Payable to / remit to: ' + lsFv(s.payTo, 3.4) + '</p><p>Accepting a partial payment does not waive the Landlord\'s right to the balance.</p>');
    P('late', 'Late fee', 'If rent is not received by the due date: (check one)', lsCk(fee > 0, 'a late fee of ' + lsFv(fee ? usd(fee) : '', .9) + ' applies after a grace period of ' + lsFv(fee ? s.graceDays || 5 : '', .4) + ' days, where the law allows.') + lsCk(!fee, 'no late fee is charged.'));
    P('early', 'Early possession', 'Possession before the start date: (check one)', lsCk(!!s.earlyDate, 'the Tenant(s) take early possession on ' + lsFv(s.earlyDate ? when(s.earlyDate) : '') + ', with prorated rent of ' + lsFv(N(s.proRent) ? usd(s.proRent) : '', .9) + ' due when this Agreement is signed.') + lsCk(!s.earlyDate, 'no early possession; the Tenant(s) move in on the start date.'));
    P('deposit', 'Security deposit', 'Security deposit: (check one)', lsCk(!!s.depOn, 'a security deposit of ' + lsFv(s.depOn && N(s.deposit) ? usd(s.deposit) : '', .9) + ' is due ' + esc(s.depDue || 'when this lease is signed') + '. It is held and returned as the law where the Premises is located requires, within ' + lsFv(s.depReturn, .4) + ' days after the lease ends, less itemized lawful deductions, and may not be used as rent without the Landlord\'s written consent.') + lsCk(!s.depOn, 'no security deposit is required.'));
    P('nsf', 'Returned payments', 'If a payment is returned or dishonored: (check one)', lsCk(nsf > 0, 'a fee of ' + lsFv(nsf ? usd(nsf) : '', .8) + ' applies to each returned payment, where the law allows.') + lsCk(!nsf, 'no returned payment fee is charged.'));
    P('occupants', 'Authorized occupants', 'Besides the named Tenant(s), the Premises may be occupied only by: (check one)', lsCk(!!occ, 'these additional occupants: ' + lsFv(occ, 3)) + lsCk(!occ, 'no additional occupants.'));
    P('inspect', 'Move-in inspection', 'Move-in inspection: (check one)', lsCk(!!s.inspect, 'the Parties will inspect the Premises together before or at move-in and record any existing damage on a written checklist signed by both and attached to this Agreement.') + lsCk(!s.inspect, 'no formal move-in inspection will be made.'));
    P('furnish', 'Furnishings', 'The Premises are: (check one)', lsCk(!!s.furnished, 'furnished, including: ' + lsFv(s.furnished ? s.furnItems : '', 3)) + lsCk(!s.furnished, 'unfurnished.'));
    P('utilities', 'Utilities and services', 'The Landlord provides and pays for: ' + lsFv(s.utilities || 'none', 2.6) + '. The Tenant(s) set up and pay for every other utility and service.');
    P('parking', 'Parking', 'Parking: (check one)', lsCk(!!s.parkOn, lsFv(s.parkOn ? s.parkSpaces : '', .4) + ' parking space(s) are provided ' + (s.parkOn && N(s.parkFee) ? 'for ' + usd(s.parkFee) + ' a month, paid with the rent' : 'at no extra charge') + '.') + lsCk(!s.parkOn, 'no parking is provided.'));
    P('pets', 'Pets', 'Pets: (check one)', lsCk(!!s.petsOn, 'pets are allowed - up to ' + lsFv(s.petsOn ? s.petMax : '', .4) + ' pet(s) of these types: ' + lsFv(s.petsOn ? s.petTypes : '', 1.8) + ', with a refundable pet deposit of ' + lsFv(s.petsOn && N(s.petDeposit) ? usd(s.petDeposit) : '', .8) + '.') + lsCk(!s.petsOn, 'no pets of any kind are allowed.'));
    P('smoking', 'Smoking', 'Smoking: (check one)', lsCk(!!s.smokeArea, 'is allowed only in: ' + lsFv(s.smokeArea, 2.4) + '.') + lsCk(!s.smokeArea, 'is not allowed anywhere on the Premises, in common areas or within 25 feet of an entrance. Smoking against this section is a material breach.'));
    P('sale', 'Sale of the property', 'If the Premises are sold during the term, the Tenant(s) will be given the new owner\'s contact information. The new owner: (check one)', lsCk(!!s.saleDays, 'may end this Agreement with ' + lsFv(s.saleDays, .4) + ' days\' written notice.') + lsCk(!s.saleDays, 'may not end this Agreement only because of the sale.'));
    P('notices', 'Notices', 'Notices must be in writing and delivered by hand, first-class mail or overnight courier to:', '<p class="ind">Landlord: ' + lsFv(ll[0] ? [ll[0].name, ll[0].noAddr ? '' : ll[0].mail].filter(Boolean).join(', ') : '', 3.4) + '</p><p class="ind">Tenant(s): ' + lsFv(tt.length ? T.tenant + ', ' + T.address : '', 3.4) + '</p>');
    P('keys', 'Keys and access', 'At or before move-in the Landlord will give the Tenant(s) all keys, fobs, cards and codes needed for the Premises and common areas. The Tenant(s) will not copy them without the Landlord\'s written consent and will return all of them when this Agreement ends; anything not returned may be charged against the deposit.');
    P('entry', 'Landlord\'s entry', 'The Landlord may enter the Premises at reasonable times, with at least ' + esc(s.entryHours || 24) + ' hours\' notice, to inspect, repair, improve or show the Premises, and without notice in an emergency.');
    P('fees', 'Attorneys\' fees', 'In any legal action to enforce this Agreement, the winning Party may recover reasonable attorneys\' fees and court costs, where the law allows.');
    P('noise', 'Quiet enjoyment and noise', 'The Tenant(s), occupants and guests will not make noise or carry on activities that unreasonably disturb neighbors. As long as the Tenant(s) keep this Agreement, they may peacefully enjoy the Premises.');
    P('guests', 'Guests', 'Only the Tenant(s) and authorized occupants may live at the Premises. Guests may stay up to ' + esc(s.guestLimit || 'fourteen (14) days in any six-month period') + ' without the Landlord\'s written approval.');
    P('fair', 'Fair housing', 'The Landlord will not discriminate on the basis of race, color, religion, sex, national origin, familial status, disability or any other class protected by law. A Tenant or occupant who needs a reasonable accommodation or modification may ask the Landlord in writing.');
    P('waiver', 'No waiver', 'A delay or failure by the Landlord to enforce any term, or acceptance of a partial payment, does not waive the Landlord\'s rights.');
    P('maint', 'Maintenance, repairs and alterations', 'The Tenant(s) will keep the Premises clean, safe and sanitary, will pay to repair damage caused by their own or their guests\' misuse or negligence (beyond ordinary wear and tear), and will promptly tell the Landlord in writing about any damage or needed repair. No painting, alterations or changes may be made without the Landlord\'s written consent. The Landlord will make the repairs needed to keep the Premises safe and fit to live in.');
    P('uninhab', 'Damage and unlivable conditions', 'If the Premises become substantially unlivable through no fault of the Tenant(s), the Tenant(s) may end this Agreement by written notice and receive back any prepaid rent for the remaining period. If the damage is caused by the Tenant(s) or their guests, the Tenant(s) pay for the repairs and resulting losses.');
    P('default', 'Default and remedies', 'The Tenant(s) are in default if they do not pay rent or other charges when due, break a material term of this Agreement, abandon the Premises, gave false information in their rental application, or allow illegal drugs or illegal activity at the Premises. The Landlord will give written notice of the default; if it is not corrected within the time the law allows, the Landlord may end this Agreement and use any remedy the law allows, including an action for possession and damages.');
    P('abandon', 'Abandonment', 'If the Tenant(s) are absent without notice for the period the law treats as abandonment while rent is unpaid, the Landlord may retake and re-rent the Premises. Property left behind is handled as the law requires.');
    P('condition', 'Condition and possession', 'By moving in, the Tenant(s) confirm they have inspected the Premises and accept them in their current condition, except for items noted on the move-in checklist. If the Landlord cannot deliver possession on the start date, the Tenant(s) may cancel this Agreement and receive back all deposits and prepaid amounts.');
    P('assign', 'Assignment and subletting', 'The Tenant(s) may not assign this Agreement or sublet any part of the Premises without the Landlord\'s written consent, which will not be unreasonably withheld. An assignment or sublease without consent is void and a material breach.');
    P('joint', 'Joint and several liability', 'If more than one Tenant signs this Agreement, each is fully responsible for all of its obligations, including the full rent.');
    P('hazard', 'Hazardous materials', 'The Tenant(s) will not keep flammable, explosive or hazardous materials at the Premises beyond ordinary household products. Gasoline, kerosene, fireworks and compressed gas cylinders (other than a standard grill tank) are not allowed.');
    P('sever', 'Severability', 'If any part of this Agreement is invalid or cannot be enforced, the rest of it stays in effect and is carried out as fully as the law allows.');
    P('retal', 'No retaliation', 'The Landlord will not raise the rent, reduce services, restrict access or refuse repairs in retaliation for a Tenant\'s lawful complaint or use of a legal right.');
    P('indem', 'Liability and renters insurance', 'The Landlord is not liable for injury or property damage on or about the Premises unless caused by the Landlord\'s negligence. The Tenant(s) will hold the Landlord harmless from claims arising from their use of the Premises and are encouraged to carry renters insurance.');
    P('law', 'Governing law', 'This Agreement is governed by the laws of the state where the Premises is located. Any legal action is to be brought in the county where the Premises is located.');
    P('lead', 'Lead-based paint', 'The Premises: (check one)', lsCk(s.pre1978 === 'yes', 'were built before 1978. The federal lead-based paint disclosure and the "Protect Your Family From Lead in Your Home" pamphlet are attached and are to be signed by all Parties.') + lsCk(s.pre1978 === 'no', 'were built in 1978 or later; the lead-based paint disclosure does not apply.'));
    P('additional', 'Additional provisions', s.additional ? esc(s.additional) : 'None.');
    P('entire', 'Entire agreement', 'This Agreement, with its attachments, is the entire agreement between the Parties about the Premises and replaces all earlier discussions. It may be changed only in writing signed by all Parties. By signing, the Parties confirm they have read it and agree to it.');
    P('sig', 'Signatures', '', '', {special: 'sigK', tail: true, noEdit: true, num: false});
    P('agent', 'Landlord\'s agent', 'The following person may receive notices, demands and legal papers on behalf of the Landlord:', '<table class="pt">' + row('Name', s.agentName) + row('Mailing address', s.agentAddr) + row('Phone', s.agentPhone) + row('Email', s.agentEmail) + '</table>', {tail: true, num: false, defOff: !s.agentName});
    P('notary', 'Notary acknowledgment', 'State of ' + lsFv('', 1.6) + ' &nbsp; County of ' + lsFv(s.county, 1.6), '<p>On ' + lsFv('', 1.5) + ', before me, the undersigned notary public, personally appeared ' + lsFv('', 2.6) + ', known to me or who produced ' + lsFv('', 1.8) + ' as identification, and acknowledged signing this Agreement.</p>' + lsSl('Notary signature') + '<p>Printed name: ' + lsFv('', 2) + ' &nbsp; Commission number: ' + lsFv('', 1.2) + ' &nbsp; Commission expires: ' + lsFv('', 1.1) + '</p>', {tail: true, num: false, defOff: true});
    P('receipt', 'Security deposit receipt', 'Date: ' + lsFv(when(s.date)) + '. Received from ' + lsFv(tt.length ? T.tenant : '', 2.4) + ' a security deposit of ' + lsFv(s.depOn && N(s.deposit) ? usd(s.deposit) : '', .9) + ' for the Premises at ' + lsFv(T.address, 3) + '.',
      '<p>The deposit is held at: ' + lsFv(s.bankName, 2.2) + ', ' + lsFv(s.bankAddr, 2.6) + ', in an account that: (check one)</p>' + lsCk(s.depInterest === 'no', 'does not earn interest.') + lsCk(s.depInterest === 'yes', 'earns interest, paid or credited to the Tenant(s) as the law requires.') + '<p>When moving out, the Tenant(s) must give the Landlord a forwarding address for notices about the deposit.</p>' + lsSl('Landlord signature'), {tail: true, num: false, defOff: !s.bankName});
    return L;
  };
  B.lease.docCheck = function (s) {
    var n = 0, body = leaseSecs(s, B.lease.sections(s)).map(function (x) {
      if (x.special === 'sigK') return leaseSigLines(s, !!s.witness);
      if (x.tail) return '<h3 class="lc">' + esc(x.h) + '</h3>' + (x.lead ? '<p>' + x.lead + '</p>' : '') + x.html;
      if (!x.num || !x.h) return '<p>' + x.lead + '</p>' + x.html;
      return '<h4 class="lc">' + (++n) + '. ' + esc(x.h) + '</h4>' + (x.lead ? '<p>' + x.lead + '</p>' : '') + x.html;
    }).join('');
    return page('ari', '<h1 class="lc">' + esc(s.docTitle || B.lease.title(s)) + '</h1>' + body, CSS_LEASE3);
  };
  var CSS_LEASE3 = '.pg{padding:.7in .8in}h1.lc{text-align:center;font-size:16pt;margin:0 0 .18in;letter-spacing:.03em}h4.lc{font-size:10.5pt;margin:.13in 0 .03in;text-transform:uppercase}h3.lc{font-size:11pt;margin:.22in 0 .06in;text-transform:uppercase;letter-spacing:.04em;border-top:1px solid #999;padding-top:.08in}' +
    'p{font-size:10.5pt;line-height:1.38;margin:0 0 .07in}p.ind{margin-left:.3in}p.ck{margin:0 0 .05in .3in;padding-left:.24in;text-indent:-.24in}.fl{display:inline-block;border-bottom:1px solid #000;min-height:1.05em;vertical-align:baseline}.fv{border-bottom:1px solid #000;padding:0 2px}' +
    'table.pt{width:100%;border-collapse:collapse;font-size:10pt;margin:.04in 0 .08in}table.pt th{width:2.1in;text-align:left;font-weight:600;padding:3px 6px;border:1px solid #bbb;background:#f3f5f8;vertical-align:top}table.pt td{padding:3px 6px;border:1px solid #bbb;vertical-align:top}' +
    '.sgb{margin:.1in 0 .12in}.sgl{display:grid;grid-template-columns:3fr 1.1fr;gap:.3in;margin:.12in 0 .04in;font-size:10pt}.sgl .l{border-bottom:1px solid #000;height:24px}.sgr{font-size:8.5pt;color:#444}.tnr p,.tnr h4.lc{font-size:11.5pt}';
  var CSS_LEASE2 = 'h1.sh{text-align:center;font-size:15pt;letter-spacing:.05em;margin:0 0 .15in}p{font-size:10.5pt;line-height:1.4;margin:0 0 .1in}ol.sh{padding-left:.3in;margin:0 0 .15in}ol.sh li,ol.mo li{font-size:10.5pt;line-height:1.4;margin:0 0 .07in}.ml{color:#555;font-size:9pt}' +
    '.sg2{display:grid;grid-template-columns:1fr 1fr;gap:.15in .4in;margin-top:.25in}.sx{font-size:10pt}.sxl{border-bottom:1px solid #000;height:28px;margin-bottom:2px}.sxd{font-size:8.5pt;color:#555;margin-top:3px}' +
    '.mh{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #2d5a27;padding-bottom:6px;margin-bottom:12px}.mt{font-size:18pt;font-weight:700;color:#2d5a27}.md{font-size:10pt;color:#444}table.kt{width:100%;border-collapse:collapse;font-size:9.5pt;margin-bottom:12px}table.kt th{background:#eaf2e8;color:#2d5a27;text-align:left;padding:5px 7px;border:1px solid #c9dcc5;width:1.15in;vertical-align:top}table.kt td{padding:5px 7px;border:1px solid #c9dcc5;vertical-align:top}h2.mh2{font-size:11.5pt;color:#2d5a27;margin:6px 0 6px;text-transform:uppercase;letter-spacing:.06em}ol.mo{padding-left:.28in;margin:0}';
  var CSS_LEASE = '.pg{padding:.75in .85in .7in}h1{text-align:center;font-size:17pt;margin:0 0 .2in}p{margin:0 0 .09in;line-height:1.32;font-size:11.5pt}p.sh{margin-top:.14in}p.ind{margin-left:.35in}p.ind2{margin-left:.55in}.fl{display:inline-block;border-bottom:1px solid #000;font-size:8.5pt;padding:0 3px;vertical-align:baseline;line-height:1.3}u{text-underline-offset:2px}table.sg{width:100%;margin-top:.2in;font-size:11.5pt;border-collapse:collapse}table.sg td{padding:6px 10px 14px 0;width:50%;line-height:1.7}.bl{display:inline-block;width:1.7in;border-bottom:1px solid #000;vertical-align:baseline}';

  /* ======================================================= CONTRACTOR ESTIMATE */
  var TRADES = ['Kitchen', 'Bathroom', 'Roofing', 'Electrical', 'Plumbing', 'HVAC', 'Windows and doors', 'Flooring', 'Painting', 'Siding / exterior', 'Gutters and downspouts', 'Masonry', 'Foundation / structural', 'Drywall / plaster', 'Insulation', 'Trim and carpentry', 'Stairs and railings', 'Appliances', 'Decks / porches', 'Walks and driveways', 'Landscaping / site work', 'Demolition and debris', 'Lead paint / health and safety', 'Well / septic', 'Permits and plans', 'Other'];
  var EST_STYLES = [['classic', 'Classic proposal - labor and materials'], ['modern', 'Modern itemized - color header'], ['qty', 'Detailed bid - quantity, unit and unit price'], ['reno', 'Renovation loan bid - 203(k) / HomeStyle'], ['lump', 'Lump-sum bid - one page, scope and total'], ['letter', 'Proposal letter and contract - acceptance block'], ['grouped', 'Grouped by trade - subtotal for each trade'], ['invoice', 'Quote / invoice - item, quantity, unit price, totals box']];
  var EST_PRESETS = {
    kitchen: ['Kitchen remodel', [['Demolition and debris', 'Remove existing cabinets, counters, flooring and fixtures; haul away debris'], ['Kitchen', 'Supply and install base and wall cabinets, hardware and countertops'], ['Plumbing', 'Sink, faucet, dishwasher and supply/drain connections'], ['Electrical', 'GFCI receptacles, under-cabinet and recessed lighting, appliance circuits'], ['Flooring', 'Install new kitchen flooring with underlayment'], ['Painting', 'Patch, prime and paint walls and ceiling'], ['Appliances', 'Range, refrigerator, dishwasher and range hood']]],
    bath: ['Bathroom remodel', [['Demolition and debris', 'Remove tub/shower, vanity, toilet, tile and flooring'], ['Plumbing', 'New valve, tub/shower, toilet, vanity sink and faucet'], ['Bathroom', 'Cement board, waterproofing, wall and floor tile'], ['Electrical', 'GFCI receptacle, vanity light and exhaust fan vented to exterior'], ['Painting', 'Prime and paint walls, ceiling and trim']]],
    roof: ['Roof replacement', [['Demolition and debris', 'Tear off existing roofing to the deck; dumpster and disposal'], ['Roofing', 'Replace damaged sheathing as needed; ice and water shield, underlayment, architectural shingles, ridge vent, flashing'], ['Gutters and downspouts', 'New seamless gutters and downspouts']]],
    cosmetic: ['Cosmetic refresh', [['Painting', 'Interior paint throughout - walls, ceilings and trim'], ['Flooring', 'Refinish hardwood; new LVP in kitchen and baths'], ['Electrical', 'Replace light fixtures, switches and receptacles; smoke and CO detectors'], ['Trim and carpentry', 'Replace interior doors and hardware; repair trim']]],
    exterior: ['Exterior, siding and windows', [['Siding / exterior', 'Remove and replace siding, house wrap, trim and soffit'], ['Windows and doors', 'Replace windows and exterior doors, capped and sealed'], ['Painting', 'Exterior paint and caulking'], ['Walks and driveways', 'Repair walks, steps and driveway']]],
    full: ['Full renovation (FHA 203(k) / HomeStyle)', [['Permits and plans', 'Building permits, plans and inspections'], ['Demolition and debris', 'Interior demolition and debris removal'], ['Roofing', 'Roof replacement'], ['Electrical', 'Upgrade service to 200 amp; rewire as needed to code'], ['Plumbing', 'Replace supply and drain lines; new water heater'], ['HVAC', 'New furnace / boiler and distribution'], ['Kitchen', 'New kitchen cabinets, counters and appliances'], ['Bathroom', 'Remodel bathroom(s)'], ['Flooring', 'New flooring throughout'], ['Drywall / plaster', 'Repair or replace drywall'], ['Painting', 'Interior and exterior paint'], ['Lead paint / health and safety', 'Lead-safe work practices; handrails, smoke and CO detectors']]]
  };
  /* 57.6: labor and materials from a total - labor is typically 60-75% of a home renovation, materials 25-40% */
  function estSplitBlock(b, s) {
    var c = B.estimate.calc(s), base = c.sub || 0, lp = base ? Math.round((s.items || []).reduce(function (t, i) { return t + N(i.labor); }, 0) / base * 100) : 0;
    return '<fieldset><legend>Labor / materials split</legend><div class="g">' + field(b, 'laborPct', 'Labor share of each line (%)', {type: 'pct', ph: '65', list: ['60', '65', '70', '75']}) + field(b, 'splitTotal', 'Or split a lump-sum total ($)', {type: 'money'}) + field(b, 'splitTrade', 'For that total, the line is', {list: ['General construction', 'Kitchen', 'Bathroom', 'Roof', 'Whole-house renovation']}) + '</div>' +
      '<div class="row" style="margin-top:6px"><button type="button" class="btn" data-a="estSplit">Re-split every line by the labor %</button><button type="button" class="btn" data-a="estSplitAdd">Add the lump sum as a split line</button></div>' +
      '<p class="note">Labor usually runs 60-75% of renovation cost and materials 25-40%. ' + (base ? 'Now: labor ' + lp + '%, materials ' + (100 - lp) + '% of ' + usd(base) + '.' : '') + '</p></fieldset>';
  }
  B.estimate = {
    label: 'Contractor estimate', sub: 'Eight layouts, logo, draws',
    init: function () { var f = file(); return {style: 'classic', title: '', company: '', license: '', phone: '', email: '', companyAddr: '', number: 'EST-' + iso().replace(/-/g, '').slice(2), date: dateFromPicker(iso()), validDays: '30', customer: f.borrowers.join(' & '), custPhone: '', custEmail: '',
      address: f.address, city: f.city, state: stateName(f.state), zip: f.zip, county: f.county, addrFree: '', lender: '', loanNo: '', consultant: '', program: f.renovation ? (/fha/i.test(f.program) ? 'FHA 203(k)' : 'Fannie Mae HomeStyle') : '',
      startDate: '', duration: '', items: [{trade: 'Kitchen', desc: '', qty: '', unit: '', labor: '', materials: ''}], permits: '', ohp: '10', contingency: '0', tax: '0', deposit: '10', draws: '4', showPay: true, drawCustom: false, drawList: [], warranty: '1 year on workmanship; manufacturer warranties on materials.',
      intro: 'We propose to furnish all labor and materials to complete the work described below, in accordance with the drawings, specifications and the lender\'s work write-up where applicable.',
      notes: 'Price includes labor, materials and cleanup. Work to be completed in a workmanlike manner and to code. Owner to choose finishes before ordering.', accept: 'The above prices, specifications and conditions are satisfactory and are hereby accepted. You are authorized to do the work as specified. Payment will be made as outlined above.', signer: ''}; },
    fix: function (s) { (s.items || []).forEach(function (i) { if (i.qty == null) { i.qty = ''; i.unit = ''; } }); if (s.tax == null) s.tax = '0'; if (s.showPay == null) s.showPay = true; if (s.drawCustom == null) s.drawCustom = false; if (!Array.isArray(s.drawList)) s.drawList = []; },
    /* the draws after the deposit: none when the schedule is left out; your own list when set; otherwise equal draws */
    draws: function (s, c) {
      if (s.showPay === false) return [];
      var after = c.total - c.deposit;
      if (s.drawCustom) {
        var L = (s.drawList || []).filter(function (d) { return d && (d.label || String(d.pct).trim() !== ''); }), fixed = 0, open = 0;
        L.forEach(function (d) { if (String(d.pct).trim() !== '') fixed += N(d.pct); else open++; });
        var share = open ? Math.max(0, 100 - fixed) / open : 0;
        return L.map(function (d, i) { var pc = String(d.pct).trim() !== '' ? N(d.pct) : share; return {label: d.label || 'Draw ' + (i + 1), pct: pc, amt: after * pc / 100}; });
      }
      var n = Math.min(50, Math.max(1, Math.round(N(s.draws) || 1))), out = [];
      for (var d = 1; d <= n; d++) out.push({label: 'Draw ' + d + (d === n ? ' (final, on completion and inspection)' : ''), pct: 100 / n, amt: after / n});
      return out;
    },
    calc: function (s) { var lab = 0, mat = 0; (s.items || []).forEach(function (i) { lab += N(i.labor); mat += N(i.materials); }); var sub = lab + mat, ohp = sub * N(s.ohp) / 100, tax = mat * N(s.tax) / 100, cont = (sub + ohp) * N(s.contingency) / 100, total = sub + ohp + tax + cont + N(s.permits);
      return {labor: lab, materials: mat, sub: sub, ohp: ohp, tax: tax, cont: cont, permits: N(s.permits), total: total, deposit: total * N(s.deposit) / 100}; },
    form: function () {
      var b = 'estimate', s = drafts[b], q = s.style === 'qty';
      return dropZone('estfile', 'Drop a contractor\'s bid or estimate', 'Reads the company, phone, email, license, estimate number, date, customer and each priced line.') +
        '<fieldset><legend>Version</legend><div class="g">' + field(b, 'style', 'Estimate version', {type: 'select', options: EST_STYLES, wide: 1}) +
        '<label class="f w">Start from a sample scope<span class="row" style="flex-wrap:nowrap"><select id="mtBpreset" aria-label="Sample scope" style="flex:1"><option value="">Choose a scope…</option>' + Object.keys(EST_PRESETS).map(function (k) { return '<option value="' + k + '">' + EST_PRESETS[k][0] + '</option>'; }).join('') + '</select><button type="button" class="btn" data-a="estPreset">Replace lines</button><button type="button" class="btn" data-a="estPresetAdd">Add lines</button></span></label>' +
        field(b, 'title', 'Heading (blank = the version\'s heading)', {wide: 1, ph: s.style === 'reno' ? 'RENOVATION BID / WORK WRITE-UP' : s.style === 'letter' ? 'PROPOSAL AND CONTRACT' : s.style === 'invoice' ? 'QUOTE' : 'ESTIMATE'}) + '</div></fieldset>' + logoBlock(b) +
        '<fieldset><legend>Contractor</legend><div class="g">' + field(b, 'company', 'Company', {wide: 1}) + field(b, 'number', 'Estimate #') + field(b, 'license', 'License #') + field(b, 'phone', 'Phone') + field(b, 'email', 'Email') + field(b, 'companyAddr', 'Company address', {wide: 1, addrLine: 1}) + field(b, 'date', 'Date', {type: 'date'}) + field(b, 'validDays', 'Valid for (days)') + '</div></fieldset>' +
        '<fieldset><legend>Customer</legend><div class="g">' + field(b, 'customer', 'Customer / bill to', {wide: 1}) + field(b, 'custPhone', 'Customer phone') + field(b, 'custEmail', 'Customer email') +
        (s.style === 'reno' ? field(b, 'program', 'Renovation program', {list: ['FHA 203(k)', 'FHA Limited 203(k)', 'Fannie Mae HomeStyle', 'Freddie Mac CHOICERenovation', 'VA Renovation']}) + field(b, 'lender', 'Lender') + field(b, 'loanNo', 'Loan / FHA case #') + field(b, 'consultant', '203(k) consultant') : '') + '</div></fieldset>' + propertyBlock(b) +
        '<fieldset><legend>Schedule</legend><div class="g">' + field(b, 'startDate', 'Start', {type: 'date', ph: 'Within 10 days of closing'}) + field(b, 'duration', 'Time to complete', {list: ['30 days', '60 days', '90 days', '6 months'], ph: '90 days'}) + '</div></fieldset>' +
        '<fieldset><legend>Scope of work</legend><datalist id="mtBtrades">' + TRADES.map(function (t) { return '<option value="' + esc(t) + '">'; }).join('') + '</datalist><div class="list">' + (s.items || []).map(function (it, i) {
          var a = function (f) { return ' data-b="estimate" data-list="items" data-i="' + i + '" data-f="' + f + '"'; };
          return '<div class="it"><div class="hd"><input list="mtBtrades"' + a('trade') + ' value="' + esc(it.trade || '') + '" style="flex:1;font-weight:700" aria-label="Trade or category" placeholder="Trade - pick or type" autocomplete="off">' + (s.items.length > 1 ? '<button type="button" class="x" data-a="rm" data-b="estimate" data-list="items" data-i="' + i + '">Remove</button>' : '') + '</div>' +
            '<textarea' + a('desc') + ' rows="2" placeholder="Describe the work" style="margin-top:6px" aria-label="Description">' + esc(it.desc || '') + '</textarea><div class="g' + (q ? ' g3' : '') + '" style="margin-top:6px">' +
            (q ? '<label class="f">Quantity<input inputmode="decimal"' + a('qty') + ' value="' + esc(it.qty || '') + '"></label><label class="f">Unit<input list="mtBunits"' + a('unit') + ' value="' + esc(it.unit || '') + '" placeholder="sq ft" autocomplete="off"></label><span></span>' : '') +
            '<label class="f">Labor<input inputmode="decimal"' + a('labor') + ' value="' + esc(it.labor || '') + '"></label><label class="f">Materials<input inputmode="decimal"' + a('materials') + ' value="' + esc(it.materials || '') + '"></label></div></div>'; }).join('') +
        '</div><datalist id="mtBunits"><option value="sq ft"><option value="lin ft"><option value="each"><option value="lot"><option value="hours"><option value="squares"><option value="sq yd"></datalist><button type="button" class="btn" data-a="add" data-b="estimate" data-list="items">+ Add a line</button></fieldset>' +
        estSplitBlock(b, s) +
        '<fieldset><legend>Totals and payment</legend><div class="g">' + field(b, 'permits', 'Permits and fees ($)', {type: 'money'}) + field(b, 'ohp', 'Overhead & profit (%)', {type: 'pct'}) + field(b, 'tax', 'Sales tax on materials (%)', {type: 'pct'}) + field(b, 'contingency', 'Contingency (%)', {type: 'pct'}) + field(b, 'deposit', 'Deposit at signing (%)', {type: 'pct', ph: '0 = no deposit line'}) + field(b, 'signer', 'Signed by (contractor)') + '</div>' +
        '<div class="g" style="margin-top:6px">' + field(b, 'showPay', 'Show the payment / draw schedule', {type: 'check', wide: 1}) + (s.showPay !== false ? field(b, 'drawCustom', 'Set each draw myself (name, share, remove)', {type: 'check', wide: 1}) + (s.drawCustom ? '' : field(b, 'draws', 'Number of equal draws')) : '') + '</div>' +
        (s.showPay !== false && s.drawCustom ? '<div class="list" style="margin-top:6px">' + (s.drawList || []).map(function (d, i) { var a = function (f) { return ' data-b="estimate" data-list="drawList" data-i="' + i + '" data-f="' + f + '"'; };
          return '<div class="it"><div class="hd"><input' + a('label') + ' value="' + esc(d.label || '') + '" style="flex:1" placeholder="Draw ' + (i + 1) + ' - what it is paid for" aria-label="Draw ' + (i + 1) + ' name" autocomplete="off"><input inputmode="decimal"' + a('pct') + ' value="' + esc(d.pct || '') + '" style="width:110px" placeholder="% (blank = share)" aria-label="Draw ' + (i + 1) + ' percent of the balance"><button type="button" class="x" data-a="rm" data-b="estimate" data-list="drawList" data-i="' + i + '">Remove</button></div></div>'; }).join('') +
          '</div><button type="button" class="btn" data-a="add" data-b="estimate" data-list="drawList">+ Add a draw</button><p class="note">Each share is a percent of the balance after the deposit; draws left blank split what is left equally. Remove every draw to show the deposit alone.</p>' : '') +
        '<div id="mtBest"></div>' +
        '<div class="row" style="margin-top:8px"><button type="button" class="btn" data-a="estUse">Use total as the renovation cost</button></div></fieldset>' +
        '<fieldset><legend>Wording</legend><div class="g">' + (s.style === 'letter' || s.style === 'reno' ? field(b, 'intro', 'Opening paragraph', {type: 'textarea', wide: 1, rows: 3}) : '') + field(b, 'notes', 'Terms and notes', {type: 'textarea', wide: 1, rows: 3}) + field(b, 'warranty', 'Warranty', {type: 'textarea', wide: 1, rows: 2}) +
        (s.style === 'letter' || s.style === 'lump' || s.style === 'reno' ? field(b, 'accept', 'Acceptance wording', {type: 'textarea', wide: 1, rows: 3}) : '') + '</div></fieldset>';
    },
    preset: function (k, add) { var p = EST_PRESETS[k], s = drafts.estimate; if (!p) return; var rows = p[1].map(function (r) { return {trade: r[0], desc: r[1], qty: '', unit: '', labor: '', materials: ''}; });
      var keep = (s.items || []).filter(function (i) { return i.desc || N(i.labor) || N(i.materials); }); s.items = add ? keep.concat(rows) : rows; if (k === 'full' && !add) s.style = 'reno'; persist(); renderForm(); refresh(); say(p[0] + ': ' + rows.length + ' lines ' + (add ? 'added' : 'in place') + ' - enter the labor and materials for each.'); },
    side: function () { var c = B.estimate.calc(drafts.estimate), el = $('mtBest'); if (el) el.innerHTML = '<div class="kv"><span>Labor</span><b>' + usd(c.labor) + '</b><span>Materials</span><b>' + usd(c.materials) + '</b><span>Overhead & profit</span><b>' + usd(c.ohp) + '</b>' + (c.tax ? '<span>Sales tax</span><b>' + usd(c.tax) + '</b>' : '') + '<span>Contingency</span><b>' + usd(c.cont) + '</b><span>Permits</span><b>' + usd(c.permits) + '</b><span>Total</span><b>' + usd(c.total) + '</b>' + (function () { var dl = B.estimate.draws(drafts.estimate, c), sum = dl.reduce(function (t, d) { return t + d.pct; }, 0); return '<span>Deposit</span><b>' + usd(c.deposit) + '</b>' + (drafts.estimate.showPay === false ? '<span>Payment schedule</span><b>Left out</b>' : '<span>Draws</span><b>' + dl.length + ' totaling ' + usd(dl.reduce(function (t, d) { return t + d.amt; }, 0)) + '</b>' + (dl.length && Math.abs(sum - 100) > .01 ? '<span style="color:#f0b357">Draw shares add to</span><b style="color:#f0b357">' + sum.toFixed(2) + '% (not 100%)</b>' : '')); })() + '</div>'; },
    doc: function (s) {
      var c = B.estimate.calc(s), addr = addrOf(s), DL = B.estimate.draws(s, c), draws = DL.length, showPay = s.showPay !== false, st = s.style || 'classic', lines = (s.items || []).filter(function (i) { return i.trade || i.desc || N(i.labor) || N(i.materials); });
      var title = s.title || (st === 'reno' ? 'RENOVATION BID' : st === 'letter' ? 'PROPOSAL AND CONTRACT' : st === 'lump' ? 'BID PROPOSAL' : st === 'invoice' ? 'QUOTE' : 'ESTIMATE');
      var info = [s.companyAddr, s.phone, s.email, s.license ? 'License # ' + s.license : ''].filter(Boolean).map(esc).join(' &middot; '), amt = function (i) { return N(i.labor) + N(i.materials); };
      var sched = DL.map(function (d) { return '<tr><td>' + esc(d.label) + (s.drawCustom ? ' (' + (Math.round(d.pct * 100) / 100) + '%)' : '') + '</td><td class="n">' + usd(d.amt) + '</td></tr>'; }).join('');
      var depRow = function (lbl) { return c.deposit ? '<tr><td>' + lbl + ' (' + esc(s.deposit || 0) + '%)</td><td class="n">' + usd(c.deposit) + '</td></tr>' : ''; };
      var payTbl = showPay && (c.deposit || draws) ? '<h3>Payment schedule</h3><table class="ps">' + depRow('Deposit at signing') + sched + '</table>' : '';
      var equal = draws > 0 && DL.every(function (d) { return Math.abs(d.amt - DL[0].amt) < .005; });
      var payWords = !showPay ? '' : ', payable ' + (c.deposit ? esc(s.deposit || 0) + '% (' + usd(c.deposit) + ') at signing' + (draws ? ' and ' : '') : '') + (draws ? (c.deposit ? 'the balance ' : '') + 'in ' + draws + ' draw' + (draws > 1 ? 's' : '') + (equal ? ' of ' + usd(DL[0].amt) : ' as scheduled below') + ' as the work is completed' : '');
      var totTbl = '<table class="tot"><tr><td>Labor</td><td class="n">' + usd(c.labor) + '</td></tr><tr><td>Materials</td><td class="n">' + usd(c.materials) + '</td></tr><tr><td>Subtotal</td><td class="n">' + usd(c.sub) + '</td></tr>' + (c.ohp ? '<tr><td>Overhead & profit (' + esc(s.ohp) + '%)</td><td class="n">' + usd(c.ohp) + '</td></tr>' : '') + (c.tax ? '<tr><td>Sales tax on materials (' + esc(s.tax) + '%)</td><td class="n">' + usd(c.tax) + '</td></tr>' : '') + (c.cont ? '<tr><td>Contingency (' + esc(s.contingency) + '%)</td><td class="n">' + usd(c.cont) + '</td></tr>' : '') + (c.permits ? '<tr><td>Permits and fees</td><td class="n">' + usd(c.permits) + '</td></tr>' : '') + '<tr class="g"><td>TOTAL</td><td class="n">' + usd(c.total) + '</td></tr></table>';
      var sched2 = (s.startDate || s.duration ? '<p class="terms"><b>Schedule:</b> ' + (s.startDate ? 'Work to start ' + esc(isPhrase(s.startDate) ? s.startDate : 'on or about ' + longDate(s.startDate)) + '. ' : '') + (s.duration ? 'Estimated time to complete: ' + esc(s.duration) + '.' : '') + '</p>' : '');
      var terms = (s.notes || s.warranty || sched2 ? '<h3>Terms</h3>' : '') + (s.notes ? '<p class="terms">' + esc(s.notes).replace(/\n/g, '<br>') + '</p>' : '') + (s.warranty ? '<p class="terms"><b>Warranty:</b> ' + esc(s.warranty) + '</p>' : '') + sched2;
      var sigs = '<div class="sigs"><div><div class="sl"></div>Contractor' + (s.signer ? ' - ' + esc(s.signer) : '') + ' &nbsp; Date</div><div><div class="sl"></div>Customer acceptance &nbsp; Date</div></div>';
      var meta = '<table class="meta"><tr><td><b>Customer</b><br>' + esc(s.customer || '') + (s.custPhone ? '<br>' + esc(s.custPhone) : '') + (s.custEmail ? '<br>' + esc(s.custEmail) : '') + '</td><td><b>Job site</b><br>' + esc(addr) + '</td><td><b>Date</b><br>' + esc(when(s.date)) + '<br><b>Valid</b> ' + esc(s.validDays || '30') + ' days</td></tr></table>';
      var head = function (cls, right) { return logoHead(s, '<div class="co">' + esc(s.company || 'Contractor name') + '</div><div class="ci">' + info + '</div>', right || '<div class="tt">' + esc(title) + '<br><span>' + esc(s.number) + '</span></div>', 'hd ' + (cls || '')); };
      if (st === 'lump') {
        return page('cal', head() + meta + '<h3>Scope of work</h3><ul class="sc">' + (lines.map(function (i) { return '<li><b>' + esc(i.trade) + '</b>' + (i.desc ? ' - ' + esc(i.desc).replace(/\n/g, '<br>') : '') + '</li>'; }).join('') || '<li>Add scope lines</li>') + '</ul>' +
          '<div class="lump"><span>Total price for the work above</span><b>' + usd(c.total) + '</b></div>' + payTbl + terms + (s.accept ? '<p class="terms">' + esc(s.accept) + '</p>' : '') + sigs, CSS_EST);
      }
      if (st === 'letter') {
        return page('geo', logoHead(s, '<div class="co">' + esc(s.company || 'Contractor name') + '</div><div class="ci">' + info + '</div>', '', 'lh') + '<p>' + esc(when(s.date)) + '</p><p>' + esc(s.customer || '') + '<br>' + esc(addr) + '</p><h1 class="lt">' + esc(title) + (s.number ? ' <span>No. ' + esc(s.number) + '</span>' : '') + '</h1>' +
          '<p>' + esc(s.intro || '') + '</p><ol class="lt">' + lines.map(function (i) { return '<li><b>' + esc(i.trade) + '.</b> ' + esc(i.desc || '').replace(/\n/g, '<br>') + (amt(i) ? ' <span class="amt">' + usd(amt(i)) + '</span>' : '') + '</li>'; }).join('') + '</ol>' +
          '<p>We propose to do the work above for the sum of <b>' + usd(c.total) + '</b>' + (c.ohp || c.cont || c.permits || c.tax ? ' (including ' + [c.ohp ? 'overhead and profit' : '', c.tax ? 'sales tax' : '', c.cont ? 'a ' + esc(s.contingency) + '% contingency' : '', c.permits ? 'permits and fees' : ''].filter(Boolean).join(', ') + ')' : '') + payWords + '.</p>' + (showPay && draws && !equal ? '<table class="ps">' + depRow('Deposit at signing') + sched + '</table>' : '') +
          terms + '<p>This proposal may be withdrawn if not accepted within ' + esc(s.validDays || '30') + ' days.</p><div class="sigs"><div><div class="sl"></div>' + esc(s.signer || 'Authorized signature') + ', ' + esc(s.company || '') + '</div><div></div></div><h3>Acceptance of proposal</h3><p class="terms">' + esc(s.accept || '') + '</p>' + '<div class="sigs"><div><div class="sl"></div>Customer &nbsp; Date</div><div><div class="sl"></div>Customer &nbsp; Date</div></div>', CSS_EST);
      }
      if (st === 'grouped') {
        var groups = {}, order = []; lines.forEach(function (i) { var k = i.trade || 'Other'; if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(i); });
        var gl = function (g, f) { return g.reduce(function (t, i) { return t + N(i[f]); }, 0); };
        var gb = order.map(function (k) { var g = groups[k], L = gl(g, 'labor'), M = gl(g, 'materials'); return '<tr class="gh"><td colspan="4">' + esc(k) + '</td></tr>' + g.map(function (i) { return '<tr><td class="ind">' + (esc(i.desc || '').replace(/\n/g, '<br>') || esc(k)) + '</td><td class="n">' + usd(i.labor) + '</td><td class="n">' + usd(i.materials) + '</td><td class="n">' + usd(amt(i)) + '</td></tr>'; }).join('') + '<tr class="gs"><td>Subtotal - ' + esc(k) + '</td><td class="n">' + usd(L) + '</td><td class="n">' + usd(M) + '</td><td class="n">' + usd(L + M) + '</td></tr>'; }).join('');
        var summ = '<h3>Summary by trade</h3><table class="ps" style="width:4.6in">' + order.map(function (k) { var v = gl(groups[k], 'labor') + gl(groups[k], 'materials'); return '<tr><td>' + esc(k) + '</td><td class="n">' + usd(v) + '</td><td class="n" style="color:#666">' + (c.sub ? (v / c.sub * 100).toFixed(1) + '%' : '') + '</td></tr>'; }).join('') + '</table>';
        return page('cal', head() + meta + '<table class="it gr"><thead><tr><th>Work item</th><th>Labor</th><th>Materials</th><th>Amount</th></tr></thead><tbody>' + (gb || '<tr><td colspan="4" class="c">Add scope lines</td></tr>') + '</tbody></table>' + totTbl + summ + payTbl + terms + sigs, CSS_EST);
      }
      if (st === 'invoice') {
        var valid = parseDate(s.date) && N(s.validDays) ? longDate(addDays(s.date, N(s.validDays))) : (s.validDays || 30) + ' days';
        var qm = '<div class="tt">' + esc(title) + '</div><table class="qm"><tr><td>Quote #</td><td>' + esc(s.number || '') + '</td></tr><tr><td>Date</td><td>' + esc(when(s.date)) + '</td></tr><tr><td>Valid until</td><td>' + esc(valid) + '</td></tr></table>';
        var ir = lines.map(function (i, k) { var q = N(i.qty) || 1; return '<tr><td class="c">' + (k + 1) + '</td><td><b>' + esc(i.trade) + '</b></td><td>' + esc(i.desc || '').replace(/\n/g, '<br>') + '</td><td class="n">' + (N(i.qty) ? esc(i.qty) + (i.unit ? ' ' + esc(i.unit) : '') : '1') + '</td><td class="n">' + usd(amt(i) / q) + '</td><td class="n">' + usd(amt(i)) + '</td></tr>'; }).join('');
        var tb = '<table class="qt"><tr><td>Subtotal</td><td class="n">' + usd(c.sub) + '</td></tr>' + (c.ohp ? '<tr><td>Overhead & profit (' + esc(s.ohp) + '%)</td><td class="n">' + usd(c.ohp) + '</td></tr>' : '') + (c.tax ? '<tr><td>Sales tax on materials</td><td class="n">' + usd(c.tax) + '</td></tr>' : '') + (c.cont ? '<tr><td>Contingency (' + esc(s.contingency) + '%)</td><td class="n">' + usd(c.cont) + '</td></tr>' : '') + (c.permits ? '<tr><td>Permits and fees</td><td class="n">' + usd(c.permits) + '</td></tr>' : '') + '<tr class="g"><td>Total</td><td class="n">' + usd(c.total) + '</td></tr>' + (showPay ? depRow('Deposit due at signing') + (equal ? '<tr><td>Balance in ' + draws + ' payment' + (draws > 1 ? 's' : '') + ' of</td><td class="n">' + usd(DL[0].amt) + '</td></tr>' : sched) : '') + '</table>';
        return page('cal', head('', qm) + '<div class="bx"><div><b>Bill to</b><br>' + esc(s.customer || '') + (s.custPhone ? '<br>' + esc(s.custPhone) : '') + (s.custEmail ? '<br>' + esc(s.custEmail) : '') + '</div><div><b>Job site</b><br>' + esc(addr) + '</div></div>' +
          '<table class="it"><thead><tr><th>#</th><th>Item</th><th>Description</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>' + (ir || '<tr><td colspan="6" class="c">Add scope lines</td></tr>') + '</tbody></table>' + tb + terms + (s.accept ? '<p class="terms">' + esc(s.accept) + '</p>' : '') + sigs, CSS_EST);
      }
      var cols = st === 'qty' ? '<th>#</th><th>Description</th><th>Qty</th><th>Unit</th><th>Unit price</th><th>Labor</th><th>Materials</th><th>Amount</th>' : st === 'reno' ? '<th>#</th><th>Category / work item</th><th>Labor</th><th>Materials</th><th>Total</th>' : '<th>#</th><th>Scope of work</th><th>Labor</th><th>Materials</th><th>Amount</th>';
      var rows = lines.map(function (i, k) { var a = amt(i), q = N(i.qty); return '<tr><td class="c">' + (k + 1) + '</td><td><b>' + esc(i.trade) + '</b>' + (i.desc ? '<br>' + esc(i.desc).replace(/\n/g, '<br>') : '') + '</td>' +
        (st === 'qty' ? '<td class="n">' + (i.qty ? esc(i.qty) : '') + '</td><td>' + esc(i.unit || '') + '</td><td class="n">' + (q ? usd(a / q) : '') + '</td>' : '') + '<td class="n">' + usd(i.labor) + '</td><td class="n">' + usd(i.materials) + '</td><td class="n">' + usd(a) + '</td></tr>'; }).join('');
      var n = st === 'qty' ? 8 : 5;
      if (st === 'reno') {
        return page('cal', head('r') + '<table class="meta"><tr><td><b>Borrower / owner</b><br>' + esc(s.customer || '') + '</td><td><b>Property</b><br>' + esc(addr) + '</td><td><b>Date</b><br>' + esc(when(s.date)) + '</td></tr><tr><td><b>Program</b><br>' + esc(s.program || '') + '</td><td><b>Lender / loan #</b><br>' + esc([s.lender, s.loanNo].filter(Boolean).join(' / ')) + '</td><td><b>Consultant</b><br>' + esc(s.consultant || '') + '</td></tr></table>' +
          (s.intro ? '<p class="terms">' + esc(s.intro) + '</p>' : '') + '<table class="it"><thead><tr>' + cols + '</tr></thead><tbody>' + (rows || '<tr><td colspan="5" class="c">Add work items</td></tr>') + '</tbody></table>' + totTbl +
          (showPay && (c.deposit || draws) ? '<h3>Draw schedule</h3><table class="ps">' + depRow('Deposit / materials draw') + sched + '</table><p class="terms">Draws are released by the lender after each inspection. A holdback may be retained until the final inspection and lien waivers are received.' + (c.cont ? ' The contingency reserve is released only for documented additional work approved by the lender.' : '') + '</p>' : '') + terms +
          '<h3>Contractor certification</h3><p class="terms">I certify that this bid covers all work in the work write-up, that the work will be completed in compliance with local codes and the lender\'s requirements, and that I hold the licenses and insurance required for this work.</p>' + (s.accept ? '<p class="terms">' + esc(s.accept) + '</p>' : '') + sigs.replace('Customer acceptance', 'Borrower'), CSS_EST);
      }
      return page('cal', head(st === 'modern' ? 'm' : '') + meta + '<table class="it' + (st === 'qty' ? ' q' : '') + '"><thead><tr>' + cols + '</tr></thead><tbody>' + (rows || '<tr><td colspan="' + n + '" class="c">Add scope lines</td></tr>') + '</tbody></table>' + totTbl + payTbl + terms + sigs, CSS_EST);
    }
  };
  var CSS_EST = '.pg{padding:.6in .7in}.hd{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #1f3a5f;padding-bottom:10px;margin-bottom:14px}.hd.m{border:0;background:#1f3a5f;color:#fff;margin:-.6in -.7in 14px;padding:.4in .7in .25in}.hd.r{border-bottom:3px double #2d5a27}.hd.r .tt,.hd.r .co{color:#2d5a27}.co{font-size:19pt;font-weight:700}.ci{font-size:9pt;color:#555;margin-top:3px}.hd.m .ci{color:#d6e2f2}.tt{text-align:right;font-size:18pt;font-weight:700;color:#1f3a5f;letter-spacing:.08em}.hd.m .tt{color:#fff}.tt span{font-size:10pt;letter-spacing:0;color:#666}.hd.m .tt span{color:#d6e2f2}' +
    'table{width:100%;border-collapse:collapse;font-size:10pt}table.meta td{vertical-align:top;padding:4px 8px 10px 0;width:33%}table.it th{background:#1f3a5f;color:#fff;padding:5px 6px;text-align:left}table.it td{border-bottom:1px solid #ccd5e0;padding:6px;vertical-align:top}table.it.q{font-size:9pt}.n{text-align:right;white-space:nowrap}.c{text-align:center}table.tot{width:3.4in;margin:10px 0 0 auto}table.tot td{padding:3px 6px}table.tot tr.g td{border-top:2px solid #1f3a5f;font-weight:700;font-size:11.5pt}' +
    'h3{font-size:11pt;color:#1f3a5f;margin:16px 0 6px}table.ps{width:4.2in}table.ps td{padding:3px 6px;border-bottom:1px solid #e3e8ef}.terms{font-size:9.5pt;line-height:1.4;margin:0 0 6px}.sigs{display:grid;grid-template-columns:1fr 1fr;gap:.5in;margin-top:.45in;font-size:9.5pt}.sigs .sl{border-bottom:1px solid #000;height:28px;margin-bottom:3px}' +
    'ul.sc{margin:4px 0 10px;padding-left:.25in;font-size:10.5pt;line-height:1.45}.lump{display:flex;justify-content:space-between;align-items:center;border:2px solid #1f3a5f;border-radius:6px;padding:10px 14px;margin:12px 0;font-size:12pt}.lump b{font-size:16pt;color:#1f3a5f}' +
    '.lh{border-bottom:2px solid #1f3a5f;padding-bottom:8px;margin-bottom:18px}.geo p{line-height:1.45;margin:0 0 10px}h1.lt{font-size:14pt;letter-spacing:.06em;color:#1f3a5f;margin:14px 0 10px}h1.lt span{font-size:10pt;color:#666;letter-spacing:0}ol.lt li{margin:0 0 6px;line-height:1.4}ol.lt .amt{float:right;font-weight:700;padding-left:12px}' +
    '.lh{display:flex;justify-content:space-between;align-items:flex-start}table.it.gr tr.gh td{background:#e8eef6;font-weight:700;color:#1f3a5f;border-bottom:1px solid #9fb3cc}table.it.gr td.ind{padding-left:18px}table.it.gr tr.gs td{font-weight:700;border-top:1px solid #1f3a5f;border-bottom:2px solid #ccd5e0}' +
    'table.qm{width:auto;margin:6px 0 0 auto;font-size:9pt}table.qm td{padding:1px 0 1px 12px;text-align:right}table.qm td:first-child{color:#666}.bx{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:0 0 12px}.bx>div{border:1px solid #ccd5e0;border-radius:4px;padding:8px 10px;font-size:10pt;line-height:1.4}' +
    'table.qt{width:3.6in;margin:10px 0 6px auto;border:1px solid #1f3a5f}table.qt td{padding:4px 8px;border-bottom:1px solid #e3e8ef}table.qt tr.g td{background:#1f3a5f;color:#fff;font-weight:700;font-size:12pt}';
  /* ==================================================================== P & L */
  var PL_EXP = ['Advertising', 'Car and truck', 'Contract labor', 'Insurance', 'Interest', 'Legal and professional', 'Office expense', 'Rent or lease', 'Repairs and maintenance', 'Supplies', 'Taxes and licenses', 'Travel', 'Meals', 'Utilities', 'Wages', 'Other'];
  var PL_STYLES = [['summary', 'Accountant summary'], ['detailed', 'Detailed statement (% of income)'], ['condensed', 'Condensed one-page'], ['annualized', 'Annualized - monthly average and 12-month figures'], ['compare', 'Comparative - this period against a prior period']];
  B.pl = {
    label: 'Profit and loss', sub: 'Five layouts, logo, YTD or annual',
    init: function () { var f = file(), y = new Date().getFullYear(); return {style: 'summary', logo: savedLogo(), logoSize: '52', logoPos: 'center', business: '', owner: f.borrowers.join(' & '), bizAddr: '', from: '1/1/' + y, to: dateFromPicker(iso()), own: '100', preparer: '', prepTitle: 'Owner', prepDate: dateFromPicker(iso()), basis: 'Cash',
      curLabel: String(y), priorLabel: String(y - 1),
      income: [{label: 'Gross receipts / sales', amt: '', prior: ''}], cogs: [{label: 'Cost of goods sold', amt: '', prior: ''}], expenses: PL_EXP.slice(0, 6).map(function (l) { return {label: l, amt: '', prior: ''}; })}; },
    fix: function (s) { if (s.curLabel == null) { var y = new Date().getFullYear(); s.curLabel = String(y); s.priorLabel = String(y - 1); } if (s.logoPos == null) s.logoPos = 'center'; },
    calc: function (s) { var sum = function (a, k) { return (a || []).reduce(function (t, r) { return t + N(r[k || 'amt']); }, 0); }; var inc = sum(s.income), cogs = sum(s.cogs), exp = sum(s.expenses), gp = inc - cogs, net = gp - exp, from = parseDate(s.from), to = parseDate(s.to);
      var pinc = sum(s.income, 'prior'), pcogs = sum(s.cogs, 'prior'), pexp = sum(s.expenses, 'prior');
      var months = from && to ? Math.max(1, Math.round(((to - from) / 86400000 + 1) / 30.4375)) : 12; return {inc: inc, cogs: cogs, gp: gp, exp: exp, net: net, months: months, monthly: net / months * N(s.own) / 100, pinc: pinc, pcogs: pcogs, pgp: pinc - pcogs, pexp: pexp, pnet: pinc - pcogs - pexp}; },
    form: function () {
      var b = 'pl', s = drafts[b], cmp = s.style === 'compare', list = function (k, title, addLabel) { return '<fieldset><legend>' + title + '</legend>' + (cmp ? '<div class="g note" style="grid-template-columns:1fr 110px 110px auto;margin:0 0 4px"><span>Line</span><span>' + esc(s.curLabel || 'This period') + '</span><span>' + esc(s.priorLabel || 'Prior period') + '</span><span></span></div>' : '') + '<div class="list">' + (s[k] || []).map(function (r, i) { var a = ' data-b="pl" data-list="' + k + '" data-i="' + i + '"'; return '<div class="g" style="grid-template-columns:1fr ' + (cmp ? '110px 110px' : '130px') + ' auto;margin-bottom:5px"><input' + a + ' data-f="label" value="' + esc(r.label) + '" aria-label="Line"><input inputmode="decimal"' + a + ' data-f="amt" value="' + esc(r.amt) + '" placeholder="0.00" aria-label="Amount">' + (cmp ? '<input inputmode="decimal"' + a + ' data-f="prior" value="' + esc(r.prior || '') + '" placeholder="0.00" aria-label="Prior period amount">' : '') + '<button type="button" class="x" data-a="rm" data-b="pl" data-list="' + k + '" data-i="' + i + '" aria-label="Remove">×</button></div>'; }).join('') + '</div><button type="button" class="btn" data-a="add" data-b="pl" data-list="' + k + '">' + addLabel + '</button></fieldset>'; };
      return dropZone('plfile', 'Drop a profit and loss statement', 'Reads the business name, period and each income, cost and expense line with its amount.') +
        '<fieldset><legend>Business</legend><div class="g">' + field(b, 'style', 'Layout', {type: 'select', options: PL_STYLES, wide: 1}) +
        field(b, 'business', 'Business name', {wide: 1}) + field(b, 'owner', 'Owner(s)') + field(b, 'own', 'Ownership (%)', {type: 'pct'}) + field(b, 'bizAddr', 'Business address', {wide: 1, addrLine: 1}) + field(b, 'from', 'Period from', {type: 'date'}) + field(b, 'to', 'Period to', {type: 'date'}) +
        (cmp ? field(b, 'curLabel', 'Column heading - this period', {ph: '2026 YTD'}) + field(b, 'priorLabel', 'Column heading - prior period', {ph: '2025'}) : '') +
        field(b, 'basis', 'Accounting basis', {list: ['Cash', 'Accrual', 'Modified cash', 'None'], ph: 'None - not printed'}) + field(b, 'preparer', 'Prepared by') + field(b, 'prepTitle', 'Title', {list: ['Owner', 'Member', 'President', 'CPA', 'Bookkeeper', 'Tax preparer']}) + field(b, 'prepDate', 'Date prepared', {type: 'date'}) +
        field(b, 'sigLines', 'Signature lines', {type: 'select', wide: 1, options: [['', 'Preparer, and the owner when someone else prepared it'], ['prep', 'Preparer only'], ['owner', 'Owner only'], ['none', 'None']]}) + '</div></fieldset>' + logoBlock(b) +
        list('income', 'Income', '+ Add income line') + list('cogs', 'Cost of goods sold', '+ Add cost line') + list('expenses', 'Operating expenses', '+ Add expense') + '<div id="mtBpl"></div>' +
        '<div class="row" style="margin-top:8px"><button type="button" class="btn" data-a="plUse">Send to Non-QM profit and loss income</button></div>';
    },
    side: function () { var c = B.pl.calc(drafts.pl), el = $('mtBpl'); if (el) el.innerHTML = '<div class="kv"><span>Total income</span><b>' + usd(c.inc) + '</b><span>Gross profit</span><b>' + usd(c.gp) + '</b><span>Total expenses</span><b>' + usd(c.exp) + '</b><span>Net profit (' + c.months + ' months)</span><b class="' + (c.net < 0 ? 'bad' : '') + '">' + usd(c.net) + '</b><span>Monthly x ownership</span><b>' + usd(c.monthly) + '</b>' + (drafts.pl.style === 'compare' ? '<span>Prior period net</span><b>' + usd(c.pnet) + '</b>' : '') + '</div>'; },
    doc: function (s) {
      var c = B.pl.calc(s), st = s.style || 'summary', mo = c.months;
      /* the value columns each layout prints for a line (amount, prior amount) */
      var COLS = {summary: [['Amount', function (v) { return usd(v); }]], condensed: [['Amount', function (v) { return usd(v); }]],
        detailed: [['Amount', function (v) { return usd(v); }], ['% of income', function (v) { return c.inc ? pct(v / c.inc, 1) : ''; }, 'p']],
        annualized: [[esc(mo) + '-month amount', function (v) { return usd(v); }], ['Monthly average', function (v) { return usd(v / mo); }, 'p'], ['Annualized (12 months)', function (v) { return usd(v / mo * 12); }]],
        compare: [[esc(s.curLabel || 'This period'), function (v) { return usd(v); }], [esc(s.priorLabel || 'Prior period'), function (v, p) { return usd(p); }], ['Change', function (v, p) { return usd(v - p); }, 'p'], ['Change %', function (v, p) { return p ? pct((v - p) / Math.abs(p), 1) : ''; }, 'p']]}[st] || [['Amount', function (v) { return usd(v); }]];
      var n = COLS.length + 1, hdr = COLS.length > 1 ? '<tr class="hh"><td></td>' + COLS.map(function (k) { return '<td class="n">' + k[0] + '</td>'; }).join('') + '</tr>' : '';
      var cells = function (v, p) { return COLS.map(function (k) { return '<td class="n' + (k[2] ? ' ' + k[2] : '') + '">' + k[1](v, p || 0) + '</td>'; }).join(''); };
      var rows = function (a) { return (a || []).filter(function (r) { return r.label || N(r.amt) || N(r.prior); }).map(function (r) { return '<tr><td class="i">' + esc(r.label) + '</td>' + cells(N(r.amt), N(r.prior)) + '</tr>'; }).join(''); };
      var tot = function (l, v, p, cls) { return '<tr class="' + (cls || 't') + '"><td>' + l + '</td>' + cells(v, p) + '</tr>'; };
      var lg = s.logo ? '<img class="lg plg-' + (s.logoPos || 'center') + '" src="' + s.logo + '" alt="" style="height:' + (N(s.logoSize) || 52) + 'px">' : '';
      /* 57.41: the period and the accounting basis print only when filled in ("None" or a blank basis leaves it off), and
         each signature line can be left off */
      var bas = String(s.basis == null ? '' : s.basis).trim(), sl = s.sigLines || ''; if (/^(none|n\/?a|-+|no|not shown|leave off)$/i.test(bas)) bas = '';
      var sub = [s.from && s.to ? esc(when(s.from)) + ' through ' + esc(when(s.to)) : s.to ? 'Through ' + esc(when(s.to)) : s.from ? 'From ' + esc(when(s.from)) : '', bas ? esc(bas) + (/\bbasis$/i.test(bas) ? '' : ' basis') : ''].filter(Boolean).join(' &middot; ');
      var head = '<div class="h">' + lg + '<div class="b">' + esc(s.business || 'Business name') + '</div>' + (s.bizAddr ? '<div class="a">' + esc(s.bizAddr) + '</div>' : '') + '<div class="t">' + (st === 'compare' ? 'Comparative Profit and Loss Statement' : st === 'annualized' ? 'Profit and Loss Statement - Annualized' : 'Profit and Loss Statement') + '</div>' + (sub ? '<div class="a">' + sub + '</div>' : '') + '</div>';
      var body = st === 'condensed' ? '<table><tr><td>Total income</td><td class="n">' + usd(c.inc) + '</td></tr><tr><td>Less: cost of goods sold</td><td class="n">' + usd(c.cogs) + '</td></tr>' + tot('Gross profit', c.gp) + '<tr><td>Less: operating expenses</td><td class="n">' + usd(c.exp) + '</td></tr>' + tot('Net profit', c.net, 0, 'g') + '</table>' :
        '<table class="c' + COLS.length + '">' + hdr + '<tr class="s"><td colspan="' + n + '">INCOME</td></tr>' + rows(s.income) + tot('Total income', c.inc, c.pinc) +
        (c.cogs || c.pcogs ? '<tr class="s"><td colspan="' + n + '">COST OF GOODS SOLD</td></tr>' + rows(s.cogs) + tot('Total cost of goods sold', c.cogs, c.pcogs) : '') + tot('Gross profit', c.gp, c.pgp) +
        '<tr class="s"><td colspan="' + n + '">OPERATING EXPENSES</td></tr>' + rows(s.expenses) + tot('Total operating expenses', c.exp, c.pexp) + tot('NET PROFIT', c.net, c.pnet, 'g') + '</table>' +
        (st === 'annualized' ? '<p class="nt">Monthly average is the period\'s amount divided by ' + mo + ' month' + (mo > 1 ? 's' : '') + '; annualized is that average times 12. Net profit at ' + esc(s.own || 100) + '% ownership: ' + usd(c.net / mo * N(s.own || 100) / 100) + ' a month.</p>' : '');
      return page('cal', head + body + '<p class="cert">I certify that this profit and loss statement for ' + esc(s.business || 'the business') + ' is true and complete to the best of my knowledge and was prepared from the business\'s records.</p>' +
        (sl === 'none' || sl === 'owner' ? '' : '<div class="sg"><div><div class="sl"></div>' + esc(s.preparer || s.owner || '') + (s.prepTitle ? ', ' + esc(s.prepTitle) : '') + '</div><div><div class="sl"></div>Date ' + esc(when(s.prepDate, slashDate)) + '</div></div>') +
        (s.owner && (sl === 'owner' || (!sl && s.owner !== s.preparer)) ? '<div class="sg"><div><div class="sl"></div>' + esc(s.owner) + ', Owner (' + esc(s.own || 100) + '%)</div><div><div class="sl"></div>Date</div></div>' : ''), CSS_PL);
    }
  };
  var CSS_PL = '.h{text-align:center;margin-bottom:.25in;position:relative;min-height:.4in}.h .b{font-size:17pt;font-weight:700}.h .t{font-size:13pt;font-weight:700;margin-top:8px;letter-spacing:.04em}.h .a{font-size:9.5pt;color:#555}table{width:100%;border-collapse:collapse;font-size:10.5pt}table.c3,table.c4{font-size:9.5pt}td{padding:3px 6px}td.i{padding-left:22px}.n{text-align:right;white-space:nowrap}.p{color:#666;font-size:9pt}tr.s td{font-weight:700;padding-top:12px;border-bottom:1px solid #999}tr.t td{font-weight:700;border-top:1px solid #000}tr.g td{font-weight:700;font-size:12pt;border-top:2px solid #000;border-bottom:3px double #000}tr.hh td{font-size:8.5pt;color:#555;font-weight:600;border-bottom:1px solid #999}.cert{margin-top:.35in;font-size:9.5pt;line-height:1.4}.nt{font-size:9pt;color:#444;margin-top:10px}.sg{display:grid;grid-template-columns:2fr 1fr;gap:.4in;margin-top:.3in;font-size:9.5pt}.sg .sl{border-bottom:1px solid #000;height:26px;margin-bottom:3px}' +
    '.lg{display:block;max-width:2.8in;object-fit:contain}.plg-center{margin:0 auto 6px}.plg-left{position:absolute;left:0;top:0}.plg-right{position:absolute;right:0;top:0}';

  /* ========================================================= COMMITMENT LETTER */
  var COND_LIB = [
    ['prior', 'Property', 'Home Owner\'s Insurance (HOI) - Provide the declarations page for homeowners insurance showing coverage equal to replacement cost value, with a replacement cost estimator or other proof of replacement cost, and 12 months paid. Must list {mortgagee} as loss payee.'],
    ['prior', 'Property', 'Appraisal - Satisfactory full appraisal with value of no less than {value}. Subject to review, repairs and additional conditions, if applicable.'],
    ['prior', 'Property', 'AIR Disclosure/Proof of Delivery - Provide borrower signed acknowledgment of receipt of appraisal at least 3 days prior to closing.'],
    ['prior', 'Legal', 'Commitment Letter - Commitment letter to be signed by all borrowers.'],
    ['prior', 'Legal', 'Prelim Title Report - Provide preliminary title report with all schedules and tax search. Subject to review and approval by title and/or {short} legal department.'],
    ['prior', 'Credit', 'AUS - Subject to continual approval by the automated underwriting system.'],
    ['prior', 'Credit', 'Inquiry LOE - Provide written confirmation of whether new credit has been accepted or extended as a result of the inquiries listed on the credit report.'],
    ['prior', 'Assets', 'Bank Statements - Copy of all pages of the most recent 2 months statements for all accounts used to qualify. All large deposits must be documented from an acceptable source.'],
    ['prior', 'Assets', 'EMD - Provide the cancelled earnest money check with the statement showing the withdrawal, and two months statements before the check cleared to source the funds.'],
    ['prior', 'Assets', 'Gift Funds - Fully completed gift letter executed by an acceptable donor, with proof of donor ability and transfer to the borrower or closing agent.'],
    ['prior', 'Income', 'Transcripts - Provide IRS validation of W-2s and/or tax returns for the most recent 2 years or the number of years required by AUS.'],
    ['prior', 'Income', 'Paystubs - Most recent paystub(s) covering 30 days with year-to-date earnings.'],
    ['closing', 'Closing', 'Final 1003 - Signed final 1003 underwritten as {occupancy}.'],
    ['closing', 'Closing', 'Final VOE - Closer to confirm verbal verification of employment/self employment completed within 10 days prior to closing.'],
    ['closing', 'Closing', 'Max PITIA - Maximum payment of principal, interest, taxes and insurance (PITI) not to exceed {pitia}.'],
    ['closing', 'Closing', 'Max Cash to Close - Cash to close from borrower not to exceed {cash}.'],
    ['closing', 'Closing', 'Contract of Sale - All parties to sign contract and any riders/addendums; any changes to the contract, rider or addendum to be initialed by all parties.'],
    ['closing', 'Closing', 'Sales Price/Loan Amount - Closing Disclosure to reflect sales price of {price} and final loan amount of {loan}.']
  ];
  /* v57: commitment letter layouts */
  var COMMIT_STYLES = [['full', 'Commitment agreement - full terms and disclosures'], ['approval', 'Conditional approval letter - one page, terms and conditions'], ['checklist', 'Conditions checklist - status table for the borrower'], ['modern', 'Modern commitment - terms table, conditions by category'],
    ['congrats', 'Approval letter - "Congratulations", loan terms, signature block'], ['uwgrid', 'Underwriting conditional approval - lender grid, conditions by PTA / PTD / PTF / AC / PTP']];
  /* v57.3: when each condition is due, as approval systems list them */
  var STAGES = [['PTA', 'Prior to approval (PTA)', 'Prior to Approval'], ['PTD', 'Prior to docs (PTD)', 'Prior to Docs'], ['PTF', 'Prior to funding (PTF)', 'Prior to Funding'], ['AC', 'At closing (AC)', 'At Closing'], ['PTP', 'Prior to purchase (PTP)', 'Prior to Purchase']];
  function stageOf(c) { return c.stage || (c.group === 'closing' ? 'AC' : 'PTD'); }
  function stageGroup(st) { return /^(AC|PTF|PTP)$/.test(st) ? 'closing' : 'prior'; }
  function stageName(c) { var st = stageOf(c); return (STAGES.filter(function (x) { return x[0] === st; })[0] || STAGES[1])[1]; }
  function stageFrom(t) { t = String(t || ''); return /\bPTA\b|approv/i.test(t) ? 'PTA' : /\bPTF\b|fund/i.test(t) ? 'PTF' : /\bPTP\b|purchase/i.test(t) ? 'PTP' : /\bAC\b|clos/i.test(t) && !/\bPTD\b|docs?/i.test(t) ? 'AC' : 'PTD'; }
  var LIST_SET = [['all', 'Kept conditions (ticked to keep)'], ['done', 'Checked off - received / cleared'], ['need', 'Still needed'], ['ext', 'External (borrower) only'], ['int', 'Internal (lender) only'], ['every', 'Every condition, kept or not']];
  var LIST_FMT = [['check', 'Check boxes (\u2610 / \u2611)'], ['num', 'Numbered'], ['bullet', 'Bullets'], ['plain', 'Plain lines']];
  B.commit = {
    label: 'Commitment letter', sub: 'From a conditional approval',
    init: function () {
      var f = file();
      var d = {style: 'full', stateCode: stateAbbr(f.state) || 'NY', date: iso(), company: '', short: '', companyAddr1: '', companyAddr2: '', phone: '', nmls: '', mortgagee: '', loanNumber: '',
        borrowers: f.borrowers.length ? f.borrowers.map(function (n) { return {name: n}; }) : [{name: ''}], mail1: '', mail2: '',
        address: f.address, city: f.city, state: stateName(f.state), zip: f.zip, county: f.county,
        loanType: 'Fixed Rate', lien: 'first mortgage', amount: f.loan ? f.loan.toFixed(2) : '', rate: f.rate ? f.rate.toFixed(3) : '', apr: '', term: String(Math.round((f.term || 30) * 12)), balloon: 'N', negAm: 'N', payment: f.pi ? f.pi.toFixed(2) : '', purpose: 'Purchase', occupancy: f.occupancy || 'Primary Residence',
        locked: '', points: '', origination: '', commitFee: '', acceptDays: '7', expires: addDays(iso(), 90), lockExpires: '', price: f.price || '', value: f.value || '', pitia: f.payment ? f.payment.toFixed(2) : '', cash: '',
        pmiReq: /conv/i.test(f.program) && f.downPct < .2, escrow: true, escTaxes: f.taxes ? f.taxes.toFixed(2) : '', escHaz: f.ins ? f.ins.toFixed(2) : '', escMI: f.mi ? f.mi.toFixed(2) : '', flood: false,
        showNotes: true, hideDone: false, emailTo: '', emailCc: '', processor: '', procPhone: '', procEmail: '', lo: '', loNmls: '', loPhone: '', loEmail: '', underwriter: '', returnDays: '10', findText: '', replaceText: '',
        ltv: '', program: '', scores1: '', scores2: '', propType: '1 Unit', units: '1', projectType: '', qualRate: '', ratioFront: '', ratioBack: '', income: '', obligations: '', docType: 'Full Documentation', impoundType: 'Taxes and Insurance',
        subFin: '', lienPos: 'First Lien', lenderPhone: '', lenderFax: '', broker: '', brokerContact: '', brokerPhone: '', brokerFax: '', refNo: '', letterConds: true, disclaimer: '', listFmt: 'check', listGroup: true, listDone: true, listSet: 'all', listOpen: false, conditions: []};
      COND_LIB.forEach(function (c) { d.conditions.push({id: uid(), group: c[0], stage: c[0] === 'closing' ? 'AC' : 'PTD', cat: c[1], text: c[2], on: true}); });
      return profileFill(d);
    },
    form: function () {
      var b = 'commit', s = drafts[b];
      var conds = function (g, title) {
        var list = s.conditions.filter(function (c) { return c.group === g; });
        return '<fieldset><legend>' + title + ' (' + list.filter(function (c) { return c.on; }).length + ' of ' + list.length + ' kept)</legend>' + list.map(function (c) {
          return '<div class="cond"><input type="checkbox" data-cond="' + c.id + '" data-f="on"' + (c.on ? ' checked' : '') + ' aria-label="Keep this condition"><div><input data-cond="' + c.id + '" data-f="cat" value="' + esc(c.cat) + '" style="margin-bottom:4px;font-weight:700" aria-label="Category"><textarea data-cond="' + c.id + '" data-f="text" rows="2" aria-label="Condition">' + esc(c.text) + '</textarea>' + (c.note || c.src === 'grid' ? '<textarea data-cond="' + c.id + '" data-f="note" rows="1" style="margin-top:4px;font-style:italic" placeholder="Note (optional)" aria-label="Note for this condition">' + esc(c.note || '') + '</textarea>' : '') +
            '<div class="row" style="margin-top:4px;gap:14px"><label class="ck"><input type="checkbox" data-cond="' + c.id + '" data-f="done"' + (c.done ? ' checked' : '') + '><span>Received / cleared</span></label><label class="ck"><input type="checkbox" data-cond="' + c.id + '" data-f="internal"' + (condInternal(c) ? ' checked' : '') + '><span>Internal (lender task)</span></label></div>' + (c.src && c.src !== 'grid' ? '<div class="note">From the approval: ' + esc(c.src) + '</div>' : '') + '</div>' +
            '<div style="display:grid;gap:4px"><select data-cond="' + c.id + '" data-f="stage" aria-label="When">' + STAGES.map(function (x) { return '<option value="' + x[0] + '"' + (stageOf(c) === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select><button type="button" class="x" data-a="condDel" data-id="' + c.id + '">Delete</button></div></div>';
        }).join('') + '<div class="row" style="margin-top:6px"><button type="button" class="btn" data-a="condAdd" data-g="' + g + '">+ Add condition</button></div></fieldset>';
      };
      return '<fieldset><legend>Layout</legend><div class="g">' + field(b, 'style', 'Layout', {type: 'select', options: COMMIT_STYLES, wide: 1}) + '</div></fieldset>' + logoBlock(b) + dropZone('approval', 'Drop the lender\'s conditional approval', 'PDF or image. Fills the loan terms, borrowers and property, and lists every condition so you choose which stay.') +
        '<fieldset><legend>Issued by (your company)</legend><div class="g">' + field(b, 'company', 'Company name', {wide: 1}) + field(b, 'short', 'Short name used in the text', {ph: 'e.g. the Lender'}) + field(b, 'nmls', 'Company NMLS #') +
        field(b, 'companyAddr1', 'Street address', {addrPair: 'companyAddr2'}) + field(b, 'companyAddr2', 'City, state ZIP') + field(b, 'phone', 'Toll-free / main phone') + field(b, 'stateCode', 'Title prefix (state)', {ph: 'NY'}) + field(b, 'mortgagee', 'Mortgagee clause (blank = company, ISAOA/ATIMA and address)', {type: 'textarea', wide: 1, rows: 2}) + '</div></fieldset>' +
        people(b, 'borrowers', 'Borrowers', 4) + '<fieldset><legend>Borrower mailing address</legend><div class="g">' + field(b, 'mail1', 'Street', {addrPair: 'mail2'}) + field(b, 'mail2', 'City, state ZIP') + '</div></fieldset>' + propertyBlock(b) +
        '<fieldset><legend>Loan terms</legend><div class="g">' + field(b, 'date', 'Commitment date', {type: 'date'}) + field(b, 'loanNumber', 'Loan number') + field(b, 'loanType', 'Loan type', {list: ['Fixed Rate', 'Adjustable Rate', 'FHA Fixed Rate', 'FHA 203(k) Fixed Rate', 'VA Fixed Rate', 'USDA Fixed Rate', 'Fannie Mae HomeStyle', 'Non-QM Fixed Rate', 'Jumbo Fixed Rate']}) + field(b, 'lien', 'Lien', {list: ['first mortgage', 'second mortgage']}) +
        field(b, 'amount', 'Loan amount', {type: 'money'}) + field(b, 'rate', 'Interest rate (%)', {type: 'pct'}) + field(b, 'apr', 'APR (%)', {type: 'pct'}) + field(b, 'term', 'Loan term (months)') + field(b, 'payment', 'Monthly payment (P&I)', {type: 'money'}) + field(b, 'purpose', 'Loan purpose', {list: ['Purchase', 'Refinance', 'Cash-Out Refinance', 'Rate/Term Refinance', 'Streamline Refinance', 'Construction']}) +
        field(b, 'occupancy', 'Occupancy', {list: ['Primary Residence', 'Second Home', 'Investment']}) + field(b, 'balloon', 'Balloon', {list: ['N', 'Y']}) + field(b, 'negAm', 'Negative amortization', {list: ['N', 'Y']}) + field(b, 'locked', 'Rate locked on', {type: 'date'}) + field(b, 'lockExpires', 'Lock expires', {type: 'date'}) +
        field(b, 'points', 'Total points paid by borrower') + field(b, 'origination', 'Origination fee') + field(b, 'commitFee', 'Commitment fee') + field(b, 'acceptDays', 'Days to accept') + field(b, 'expires', 'Must close by', {type: 'date'}) + field(b, 'returnDays', 'Days to sign and return') + '</div></fieldset>' +
        '<fieldset><legend>Insurance and escrow</legend><div class="g">' + field(b, 'pmiReq', 'PMI is required', {type: 'check'}) + field(b, 'escrow', 'Escrow account will be established', {type: 'check'}) + field(b, 'escTaxes', 'Monthly taxes', {type: 'money'}) + field(b, 'escHaz', 'Monthly hazard insurance', {type: 'money'}) + field(b, 'escMI', 'Monthly mortgage insurance', {type: 'money'}) + field(b, 'flood', 'Property is in a flood zone', {type: 'check'}) + '</div></fieldset>' +
        '<fieldset><legend>Amounts used in conditions</legend><div class="g">' + field(b, 'price', 'Sales price', {type: 'money'}) + field(b, 'value', 'Appraised value', {type: 'money'}) + field(b, 'pitia', 'Maximum PITIA', {type: 'money'}) + field(b, 'cash', 'Maximum cash to close', {type: 'money'}) + '</div></fieldset>' +
        '<fieldset><legend>Contacts</legend><div class="g">' + field(b, 'processor', 'Loan processor') + field(b, 'procPhone', 'Processor phone') + field(b, 'procEmail', 'Processor email') + field(b, 'lo', 'Loan officer') + field(b, 'loNmls', 'Loan officer NMLS') + field(b, 'loPhone', 'Loan officer phone') + field(b, 'loEmail', 'Loan officer email') + field(b, 'underwriter', 'Underwriter') + '</div></fieldset>' +
        '<fieldset><legend>Approval details (approval letter and underwriting grid layouts)</legend><div class="g">' + field(b, 'program', 'Loan program as written', {ph: 'e.g. Conventional Fixed 30 Year', list: ['Conventional Fixed 30 Year', 'Fannie 30 Year Fixed', 'Freddie 30 Year Fixed', 'FHA Fixed 30 Year', 'VA Fixed 30 Year', 'USDA Fixed 30 Year', 'Conventional Fixed 15 Year', 'Jumbo Fixed 30 Year']}) +
          field(b, 'ltv', 'LTV % (blank = loan / lower of price and value)', {type: 'pct'}) + field(b, 'qualRate', 'Qualifying rate (%)', {type: 'pct'}) + field(b, 'scores1', 'Borrower credit scores', {ph: '739, 754, 736'}) + field(b, 'scores2', 'Co-borrower credit scores') +
          field(b, 'ratioFront', 'Front-end ratio (%)', {type: 'pct'}) + field(b, 'ratioBack', 'Back-end ratio (%)', {type: 'pct'}) + field(b, 'income', 'Total monthly income', {type: 'money'}) + field(b, 'obligations', 'Total monthly obligations', {type: 'money'}) +
          field(b, 'propType', 'Property type', {list: ['1 Unit', '2 Units', '3 Units', '4 Units', 'Condominium', 'Cooperative', 'PUD', 'Manufactured']}) + field(b, 'units', 'Units') + field(b, 'projectType', 'Project type') + field(b, 'lienPos', 'Lien position', {list: ['First Lien', 'Second Lien']}) + field(b, 'subFin', 'Subordinate financing', {type: 'money'}) +
          field(b, 'docType', 'Documentation type', {list: ['Full Documentation', 'Bank Statement', 'DSCR', 'Asset Depletion', 'Streamline']}) + field(b, 'impoundType', 'Impound type', {list: ['Taxes and Insurance', 'Taxes Only', 'Insurance Only']}) + field(b, 'lenderPhone', 'Lender phone (grid)') + field(b, 'lenderFax', 'Lender fax') +
          field(b, 'broker', 'Broker') + field(b, 'brokerContact', 'Broker contact') + field(b, 'brokerPhone', 'Broker phone') + field(b, 'brokerFax', 'Broker fax') + field(b, 'refNo', 'Broker ref. #') +
          field(b, 'letterConds', 'List the kept conditions in the approval letter', {type: 'check', wide: 1}) + field(b, 'disclaimer', 'Approval letter footer (blank = standard equal housing notice)', {type: 'textarea', wide: 1, rows: 2}) + '</div></fieldset>' +
        '<fieldset><legend>Conditions</legend><div class="note" id="mtBcondCount" style="margin:0 0 4px">' + condCountText(s) + '</div>' +
        '<div class="row"><button type="button" class="btn" data-a="condAll">Check all</button><button type="button" class="btn" data-a="condNone">Uncheck all</button><button type="button" class="btn" data-a="condIntOff">Uncheck all internal</button><button type="button" class="btn" data-a="condExtOff">Uncheck all external</button><button type="button" class="btn" data-a="condIntOn">Check all internal</button><button type="button" class="btn" data-a="condExtOn">Check all external</button><button type="button" class="btn" data-a="condBorrower">Borrower items only</button><button type="button" class="btn" data-a="condLib">Add standard conditions</button></div>' +
        catBoxes(s) + '<div class="note" style="margin:8px 0 4px">Received / cleared:</div><div class="row"><button type="button" class="btn" data-a="condDoneAll">Mark all kept as received</button><button type="button" class="btn" data-a="condDoneNone">Uncheck all received</button><button type="button" class="btn" data-a="condPop" style="font-weight:700">Borrower email (pop-up)</button></div>' +
        '<label class="f w" style="margin-top:10px">Paste conditions copied from your loan system or a spreadsheet<textarea id="mtBcondPaste" rows="3" placeholder="Copy the condition rows with the header row (Condition Name, Documents, External Description, Prior To, ... Latest Status, ... Internal Description) and paste here. A screenshot of the list can go in the drop box above."></textarea></label>' +
        '<div class="row" style="margin-top:6px"><button type="button" class="btn" data-a="condPasteRep">Replace the conditions with these</button><button type="button" class="btn" data-a="condPasteAdd">Add these to the list</button></div>' +
        '<div class="g" style="margin-top:10px">' + field(b, 'showNotes', 'Print the notes under each condition', {type: 'check', wide: 1}) + field(b, 'hideDone', 'Leave received conditions off the letter', {type: 'check', wide: 1}) + field(b, 'emailTo', 'Email to', {ph: 'borrower@example.com'}) + field(b, 'emailCc', 'Cc', {ph: 'processor, agent'}) + '</div>' +
        '<div class="row" style="margin-top:6px"><button type="button" class="btn" data-a="condMail">Email the conditions</button><button type="button" class="btn" data-a="condCopy">Copy for email (table with check boxes)</button><button type="button" class="btn" data-a="condTsv">Copy as spreadsheet rows</button></div>' +
        '<p class="note">The email lists the conditions you kept: still-needed items first with an empty box, received items checked off. Tick "Received / cleared" on each one as it comes in.</p>' +
        '<div class="g" style="margin-top:10px">' + field(b, 'listFmt', 'Conditions list style', {type: 'select', options: LIST_FMT}) + field(b, 'listGroup', 'Group by when each is due (PTD, at closing...)', {type: 'check'}) + field(b, 'listDone', 'Include received conditions', {type: 'check'}) + field(b, 'listSet', 'Which conditions', {type: 'select', options: LIST_SET}) + '</div>' +
        '<div class="row" style="margin-top:6px"><button type="button" class="btn" data-a="condList">' + (s.listOpen ? 'Make the list again' : 'Export / make the conditions list') + '</button>' + (s.listOpen ? '<button type="button" class="btn" data-a="condListCopy">Copy the list</button><button type="button" class="btn" data-a="condCopy">Copy as check-box table</button><button type="button" class="btn" data-a="condExpTxt">Download .txt</button><button type="button" class="btn" data-a="condExpCsv">Download .csv (Excel)</button><button type="button" class="btn" data-a="condExpJson">Download .json</button><button type="button" class="x" data-a="condListClose">Close the list</button>' : '') + '</div>' +
        (s.listOpen ? condListPanel(s) : '') +
        '<div class="g" style="margin-top:8px">' + field(b, 'findText', 'Replace this name in the conditions', {ph: 'e.g. the approving lender\'s name'}) + field(b, 'replaceText', 'With') + '</div><div class="row" style="margin-top:6px"><button type="button" class="btn" data-a="condReplace">Replace in all conditions</button></div></fieldset>' +
        conds('prior', 'Conditions to be satisfied prior to closing') + conds('closing', 'Conditions to be satisfied at closing');
    },
    fill: function (t, c) {
      var s = drafts.commit;
      return String(t).replace(/\{value\}/g, N(s.value) ? usd(s.value, 0) : '$________').replace(/\{price\}/g, N(s.price) ? usd(s.price) : '$________').replace(/\{loan\}/g, N(s.amount) ? usd(s.amount) : '$________')
        .replace(/\{pitia\}/g, N(s.pitia) ? usd(s.pitia) : '$________').replace(/\{cash\}/g, N(s.cash) ? usd(s.cash) : '$________').replace(/\{occupancy\}/g, s.occupancy || 'Primary Residence')
        .replace(/\{short\}/g, s.short || s.company || 'the Lender').replace(/\{mortgagee\}/g, (s.company || 'the Lender') + ' ISAOA ATIMA' + (s.companyAddr1 ? ', ' + s.companyAddr1 + ', ' + s.companyAddr2 : ''));
    },
    doc: function (s) {
      if (s.style && s.style !== 'full') return B.commit.docAlt(s);
      var co = s.company || 'Company Name', sh = s.short || s.company || 'the Lender', bor = names(s.borrowers), title = (s.stateCode ? s.stateCode.toUpperCase() + ' ' : '') + 'COMMITMENT AGREEMENT';
      var yn = function (on) { return on ? '<u>&nbsp;X&nbsp;</u>' : '<u>&nbsp;&nbsp;&nbsp;&nbsp;</u>'; }, F = function (t) { return esc(B.commit.fill(t)); };
      var head = '<div class="logo"><div class="mk"></div><div><div class="nm">' + esc(co) + '</div>' + (s.nmls ? '<div class="sb">NMLS # ' + esc(s.nmls) + '</div>' : '') + '</div></div><h1>' + esc(title) + '</h1>';
      var keep = function (c) { return c.on && c.text.trim() && !(s.hideDone && c.done); };
      var prior = s.conditions.filter(function (c) { return keep(c) && c.group === 'prior'; }), at = s.conditions.filter(function (c) { return keep(c) && c.group === 'closing'; });
      var ol = function (l) { return '<ol>' + l.map(function (c) { return '<li>' + (c.cat ? esc(c.cat) + '- ' : '') + F(c.text) + (c.done ? ' <b>(received)</b>' : '') + (s.showNotes !== false && c.note ? '<br><i style="font-size:.92em">' + esc(c.note) + '</i>' : '') + '</li>'; }).join('') + '</ol>'; };
      var mort = s.mortgagee ? esc(s.mortgagee).replace(/\n/g, '<br>') : esc(co) + '<br>ISAOA/ATIMA<br><b>' + esc(s.companyAddr1 || '') + '</b><br><b>' + esc(s.companyAddr2 || '') + '</b>' + (s.phone ? '<br>Toll Free: ' + esc(s.phone) : '');
      var body = head +
        '<p>' + esc(when(s.date, slashDate)) + '</p><div class="two"><div>' + bor.map(esc).join('<br>') + '<br>' + esc(s.mail1 || '') + '<br>' + esc(s.mail2 || '') + '</div><div>Loan Number: ' + esc(s.loanNumber || '') + '</div></div>' +
        '<div class="two" style="margin-top:14px"><div><b>Subject Property:</b><br>' + (String(s.addrFree || '').trim() ? esc(s.addrFree).replace(/\n/g, '<br>') : esc(s.address || '') + '<br>' + esc([s.city, [stateAbbr(s.state), s.zip].filter(Boolean).join(' ')].filter(Boolean).join(', '))) + '</div><div><b>Loan Type:</b> ' + esc(s.loanType) + '</div></div>' +
        '<p style="margin-top:16px">Dear Borrower(s):</p><p>' + esc(co) + ' is pleased to advise you that your application for a loan secured by a <b>' + esc(s.lien) + '</b> on the above referenced subject property has been approved subject to the following terms and conditions:</p>' +
        '<table class="terms"><tr><td>Loan Amount:</td><td>' + (N(s.amount) ? usd(s.amount) : '') + '</td><td>Interest Rate/APR</td><td>' + (s.rate ? N(s.rate).toFixed(3) + '%' : '') + (s.apr ? ' / ' + N(s.apr).toFixed(3) + '%' : '') + (/adjust/i.test(s.loanType) ? ' (ARM)' : ' (Fixed)') + '</td></tr>' +
        '<tr><td>Loan Term:</td><td>' + esc(s.term) + '</td><td>Interest Rate Locked:</td><td>' + esc(s.locked ? when(s.locked, slashDate) : '') + '</td></tr><tr><td>Balloon:</td><td>' + esc(s.balloon) + '</td><td>ARM - Initial Fixed Period:</td><td></td></tr>' +
        '<tr><td>Negative Amortization:</td><td>' + esc(s.negAm) + '</td><td>ARM - Adjustment Period:</td><td></td></tr><tr><td>Monthly Payment:</td><td>' + (N(s.payment) ? usd(s.payment) : '') + '</td><td>ARM - Periodic/Life Caps:</td><td>&nbsp;/</td></tr>' +
        '<tr><td>Loan Purpose:</td><td>' + esc(s.purpose) + '</td><td>ARM - Margin/Index/Source:</td><td>&nbsp;/ /</td></tr><tr><td>Occupancy:</td><td>' + esc(s.occupancy) + '</td><td>Total Points paid by Borrower:</td><td>' + esc(s.points || '$ (%)') + '</td></tr>' +
        '<tr><td></td><td></td><td>Origination Fee:</td><td>' + esc(s.origination || '') + '</td></tr><tr><td></td><td></td><td>Commitment Fee:</td><td>' + esc(s.commitFee || '$') + '</td></tr></table>' +
        '<p><b>Commitment</b>: The commitment fee is not included in the origination, discount or total points shown above. You have ' + esc(s.acceptDays || '7') + ' calendar days from the date of this commitment agreement to accept this commitment by signing and returning it to us.</p>' +
        '<p><b>Expiration:</b> If your closing does not take place prior to ' + esc(when(s.expires, slashDate)) + ', we have no obligation to honor the terms of this agreement. You may request an extension; however, we are not obligated to accept this request.</p>' +
        '<p><b>Rate Lock:</b> If your rate is locked, your rate lock and points expire on ' + esc(s.lockExpires ? when(s.lockExpires, slashDate) : '//') + '. You may request a rate lock extension; however, in no event will the interest rate and points be less than those stated in this commitment. There may be a cost to extend the lock at the same terms, or your lock may be subject to prevailing market rates and points at the time of the extension request. If your rate is not locked or expires, your interest rate will be determined at or before closing. The maximum interest rate at closing cannot be more than 1% higher than the rate disclosed in this commitment. If the prevailing rate and points exceed your current lock, this commitment will be subject to requalification and may become null and void.</p>' +
        '<p><b>Private Mortgage Insurance</b> (PMI): PMI ' + yn(s.pmiReq) + ' is or ' + yn(!s.pmiReq) + ' is not required as a condition of making this loan. If PMI is required you may request that your servicer terminate your PMI when the unpaid principal balance represents 80% or less of the sales price or appraised value at the time of loan origination, if you meet certain criteria. Your PMI will be canceled automatically when the principal balance represents 78% of the sales price or appraised value at the time of loan origination, if you are current on your payments on the anticipated cancellation date.</p>' +
        '<p><b>Escrow</b>: At closing an escrow account ' + yn(s.escrow) + 'will or ' + yn(!s.escrow) + 'will not be established. If established, you will be required to make an initial deposit into this account at closing. Your total monthly payment will include monies to be deposited so that these funds will be used by the servicer of your mortgage to pay taxes and insurance on the subject property when due. Based on current information, your escrow payment will consist of the following:</p>' +
        '<table class="esc"><tr><td>Taxes:</td><td>' + usd(s.escTaxes) + '</td></tr><tr><td>Hazard Insurance:</td><td>' + usd(s.escHaz) + '</td></tr><tr><td>Mortgage Insurance:</td><td>' + usd(s.escMI) + '</td></tr></table>' +
        '<p><b>Assumption</b>: Your loan is not assumable.</p><p><b>Closing Costs:</b> You will be required to pay closing costs and fees at the closing. You have been provided with a Loan Estimate of these costs and fees. You will receive a Closing Disclosure at least three (3) days prior to your closing that will include your final loan terms and closing costs, as well as your projected total monthly payment.</p>' +
        '<p><b>Prepayment Penalty</b>: Your loan is not subject to a prepayment penalty.</p><p><b>Evidence of Title</b>: Evidence of Title is to be provided to the Lender and must indicate no liens, encumbrances, or any adverse covenants or conditions to title unless approved by Lender. The Evidence of Title must be issued from a firm or source, and in a form acceptable to Lender. Borrower may be charged for the cost of providing such Title and the cost of recording documents, all of which will be ordered by Lender unless requested otherwise.</p>' +
        '<p><b>Hazard Insurance:</b> If the subject property is not in a cooperative project or a condominium project that carries insurance for your unit, <b>you are required to purchase property insurance as a condition of receiving the loan. You may secure insurance from a company or agent of your own choosing.</b> You must provide us with evidence of a fully paid hazard insurance policy prior to closing. We require the insurer have a minimum Best Rating of "B", and that your coverage is at minimum full replacement cost of the subject property. (Properties in a project may require that you purchase HO-6 coverage to insure the interior of your unit. Please refer to the conditions below.)</p>' +
        '<p>The mortgagee clause on your policy must read:</p><p>' + mort + '</p>' +
        '<p><b>Flood Insurance:</b> Your property ' + yn(s.flood) + 'is or ' + yn(!s.flood) + 'is not in a flood zone. If your property is in a federally designated flood zone, prior to closing you must provide us with copies of a satisfactory flood insurance policy and a paid receipt for the first year\'s premium. Coverage must be in the amount of full replacement cost, or the maximum available (whichever is less). If your loan requires the placement of flood insurance, the premium must be escrowed.</p>' +
        '<p><b>Refundability</b>: The commitment fee, if applicable, will be due at loan closing, but not before. Your Commitment Fee and/or points are non-refundable.</p>' +
        '<p><b>Cancelation:</b> ' + esc(sh) + ' reserves the right to cancel this commitment should any of the following occur after the acceptance of this commitment:</p><ol class="tab"><li>Adding or removing any applicant;</li><li>If any statement or communication received from the borrower is discovered to be false in any way;</li><li>Any change to the applicant\'s employment status, credit reputation, monthly income, or availability of assets required to consummate the transaction;</li><li>Failure to comply with any conditions the applicant is responsible for satisfying;</li><li>A change to the interest rate that has an adverse impact on the applicant\'s ability to repay;</li><li>If conditions change on the secondary market through no fault of ' + esc(sh) + '.</li></ol>' +
        '<p><b>Documentation:</b> The following is a list of information and conditions that we may require you to produce and/or satisfy prior to closing your loan:</p><ol class="tab"><li>If the subject property is a 1-4 family dwelling: title report and insurance, property survey, copy of Certificate of Occupancy for use, satisfactory final inspection (if new construction), evidence of appropriate hazard insurance, evidence of flood insurance as appropriate, master policy insurance certificate (for condominiums), termite inspection report, radon test, well water test report and septic inspection report.</li><li>If the subject property is a Co-Op: proprietary lease recognition agreement, pledge of shares of stock, warranty and representation that no outstanding claims against the proprietary lease or stock will exist at closing, and a copy of the certificate of occupancy and title policy for the entire building if conversion has occurred within the last six (6) months.</li></ol>' +
        (prior.length ? '<p><b>Conditions to be satisfied prior to closing:</b></p>' + ol(prior) : '') + (at.length ? '<p><b>Conditions to be satisfied at closing:</b></p>' + ol(at) : '') +
        '<p><b>Contact Us</b>: If you have any questions about this commitment or its conditions, or to schedule your closing, please contact your Loan Processor' + (s.processor ? ', ' + esc(s.processor) : '') + (s.procPhone ? ', by phone at ' + esc(s.procPhone) : '') + (s.procEmail ? ' or by email at ' + esc(s.procEmail) : '') + '.</p>' +
        '<p>If you have any questions regarding your rate, product, or terms of your loan, please contact your mortgage loan officer' + (s.lo ? ', ' + esc(s.lo) : '') + (s.loNmls ? ', NMLS: ' + esc(s.loNmls) : '') + (s.loPhone ? ' by phone at ' + esc(s.loPhone) : '') + (s.loEmail ? ' or by email at ' + esc(s.loEmail) : '') + '.</p>' +
        '<p>Please provide the above required documents and conditions to your Loan Processor for review prior to closing.</p><p><b>This commitment is binding upon both parties, subject to satisfactory fulfillment of all conditions contained herein. You are not obligated to accept this commitment. This agreement cannot be changed orally.</b></p>' +
        '<p>Please sign, date and return this commitment to your Loan Processor within ' + esc(s.returnDays || '10') + ' days of your receipt.</p><p style="margin-top:22px">Sincerely,</p><div class="lsig"></div><div>Lender\'s Signature</div>' +
        '<p style="margin-top:14px">' + esc(co) + (s.nmls ? '<br>NMLS # ' + esc(s.nmls) : '') + (s.underwriter ? '<br>' + esc(s.underwriter) + ' - Underwriter' : '') + (s.companyAddr1 ? '<br>' + esc(s.companyAddr1) : '') + (s.companyAddr2 ? '<br>' + esc(s.companyAddr2) : '') + '</p>' +
        '<table class="bs">' + [0, 2].map(function (k) { return '<tr><td>Borrower<br><span>' + esc(bor[k] || '') + '</span></td><td>Date</td><td>Borrower<br><span>' + esc(bor[k + 1] || '') + '</span></td><td>Date</td></tr>'; }).join('') + '</table>';
      return page('cmt', body, CSS_COMMIT);
    }
  };

  B.commit.docAlt = function (s) {
    if (s.style === 'congrats') return commitCongrats(s);
    if (s.style === 'uwgrid') return commitGrid(s);
    var co = s.company || 'Company Name', bor = names(s.borrowers), F = function (t) { return esc(B.commit.fill(t)); }, st = s.style;
    var addr = String(s.addrFree || '').trim() ? esc(s.addrFree).replace(/\n/g, ', ') : esc([s.address, s.city, [stateAbbr(s.state), s.zip].filter(Boolean).join(' ')].filter(Boolean).join(', '));
    var keep = function (c) { return c.on && c.text.trim() && !(s.hideDone && c.done); }, L = s.conditions.filter(keep);
    var prior = L.filter(function (c) { return c.group === 'prior'; }), at = L.filter(function (c) { return c.group === 'closing'; });
    var terms = [['Loan amount', N(s.amount) ? usd(s.amount) : ''], ['Interest rate / APR', (s.rate ? N(s.rate).toFixed(3) + '%' : '') + (s.apr ? ' / ' + N(s.apr).toFixed(3) + '%' : '')], ['Loan type', s.loanType], ['Term', s.term ? s.term + ' months' : ''],
      ['Monthly principal & interest', N(s.payment) ? usd(s.payment) : ''], ['Loan purpose', s.purpose], ['Occupancy', s.occupancy], ['Rate locked', s.locked ? when(s.locked, slashDate) + (s.lockExpires ? ' (expires ' + when(s.lockExpires, slashDate) + ')' : '') : 'Not locked'], ['Must close by', s.expires ? when(s.expires, slashDate) : '']];
    var termsTbl = '<table class="ct">' + terms.filter(function (t) { return t[1]; }).map(function (t) { return '<tr><th>' + esc(t[0]) + '</th><td>' + esc(t[1]) + '</td></tr>'; }).join('') + '</table>';
    var item = function (c, box) { return '<li>' + (box ? '<span class="bx">' + (c.done ? '&#9745;' : '&#9744;') + '</span>' : '') + (c.cat ? '<b>' + esc(c.cat) + ':</b> ' : '') + F(c.text) + (c.done ? ' <i class="rcv">(received)</i>' : '') + (s.showNotes !== false && c.note ? '<div class="nt">' + esc(c.note) + '</div>' : '') + '</li>'; };
    var contact = '<p class="sm">Questions about the conditions: ' + esc([s.processor, s.procPhone, s.procEmail].filter(Boolean).join(' · ') || 'your loan processor') + '. Questions about your rate or terms: ' + esc([s.lo, s.loNmls ? 'NMLS ' + s.loNmls : '', s.loPhone, s.loEmail].filter(Boolean).join(' · ') || 'your loan officer') + '.</p>';
    var lh = '<div class="lh2"><div><div class="co2">' + esc(co) + '</div><div class="sm">' + esc([s.nmls ? 'NMLS # ' + s.nmls : '', s.companyAddr1, s.companyAddr2, s.phone].filter(Boolean).join(' · ')) + '</div></div><div class="sm r">' + esc(when(s.date, slashDate)) + (s.loanNumber ? '<br>Loan # ' + esc(s.loanNumber) : '') + '</div></div>';
    var who = '<p>' + bor.map(esc).join('<br>') + (s.mail1 ? '<br>' + esc(s.mail1) : '') + (s.mail2 ? '<br>' + esc(s.mail2) : '') + '</p>';
    var sigs = function (n) { var h = '<div class="sg3">'; for (var k = 0; k < Math.max(1, Math.min(n, 4)); k++) h += '<div><div class="sl3"></div>' + esc(bor[k] || 'Borrower') + ' &nbsp; Date</div>'; return h + '</div>'; };
    if (st === 'approval') {
      return page('ari', lh + who + '<p><b>RE: Conditional loan approval' + (addr ? ' - ' + addr : '') + '</b></p><p>Dear ' + esc(bor.join(' and ') || 'Borrower') + ':</p><p>We are pleased to tell you that your loan has been conditionally approved on the terms below. Final approval depends on the conditions listed, which must be satisfied before or at closing.</p>' +
        termsTbl + (prior.length ? '<h3 class="h3c">Before closing</h3><ol class="cl">' + prior.map(function (c) { return item(c, true); }).join('') + '</ol>' : '') + (at.length ? '<h3 class="h3c">At closing</h3><ol class="cl">' + at.map(function (c) { return item(c, true); }).join('') + '</ol>' : '') +
        '<p>This approval expires if the loan does not close by ' + esc(s.expires ? when(s.expires, slashDate) : 'the date shown above') + '. Any change to your income, assets, credit or the property may change this approval.</p>' + contact +
        '<p style="margin-top:20px">Sincerely,</p><div class="sl3" style="width:3in"></div><div class="sm">' + esc(s.underwriter ? s.underwriter + ', Underwriter' : 'Authorized signature') + ' - ' + esc(co) + '</div>', CSS_COMMIT2);
    }
    if (st === 'checklist') {
      var need = L.filter(function (c) { return !c.done; }).length;
      var rows = L.slice().sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0); }).map(function (c) { return '<tr class="' + (c.done ? 'dn' : '') + '"><td class="bx">' + (c.done ? '&#9745;' : '&#9744;') + '</td><td>' + esc(c.cat || '') + '</td><td>' + F(c.text) + (s.showNotes !== false && c.note ? '<div class="nt">' + esc(c.note) + '</div>' : '') + '</td><td>' + esc(stageName(c)) + '</td><td><b>' + (c.done ? 'Received' : 'Needed') + '</b></td></tr>'; }).join('');
      return page('ari', lh + '<h1 class="h1c">Loan conditions</h1><p class="sm">' + esc(bor.join(' & ')) + (addr ? ' · ' + addr : '') + '</p><div class="cnt"><span><b>' + need + '</b> still needed</span><span><b>' + (L.length - need) + '</b> received</span><span><b>' + L.length + '</b> in all</span></div>' +
        '<table class="ck2"><thead><tr><th></th><th>Category</th><th>Condition</th><th>When</th><th>Status</th></tr></thead><tbody>' + (rows || '<tr><td colspan="5">No conditions are listed.</td></tr>') + '</tbody></table>' + contact, CSS_COMMIT2);
    }
    /* modern */
    var cats = {}; L.forEach(function (c) { var k = c.cat || 'General'; (cats[k] = cats[k] || []).push(c); });
    return page('ari', '<div class="bar2"><div><div class="co3">' + esc(co) + '</div><div class="sm3">' + esc(s.nmls ? 'NMLS # ' + s.nmls : '') + '</div></div><div class="t3">Mortgage Commitment<div class="sm3">' + esc(when(s.date, slashDate)) + (s.loanNumber ? ' · Loan # ' + esc(s.loanNumber) : '') + '</div></div></div>' +
      '<div class="two2"><div><div class="lab">Borrower' + (bor.length > 1 ? 's' : '') + '</div>' + bor.map(esc).join('<br>') + '</div><div><div class="lab">Property</div>' + (addr || '-') + '</div></div>' +
      '<h3 class="h3c">Key terms</h3>' + termsTbl +
      '<h3 class="h3c">Conditions</h3>' + Object.keys(cats).map(function (k) { return '<div class="cg"><div class="cgh">' + esc(k) + '</div><ul class="cl2">' + cats[k].map(function (c) { var x = Object.assign({}, c, {cat: ''}); return item(x, true).replace('<li>', '<li>' + (c.group === 'closing' ? '<span class="tag3">At closing</span> ' : '')); }).join('') + '</ul></div>'; }).join('') +
      '<h3 class="h3c">Acceptance</h3><p class="sm">This commitment is subject to the conditions above and to no material change in your finances or the property. Sign and return within ' + esc(s.returnDays || '10') + ' days to accept.</p>' + sigs(bor.length) + contact, CSS_COMMIT2);
  };
  /* v57.3: "Congratulations" approval letter - logo, date and loan number, the property, the approved terms in one paragraph,
     the kept conditions, "subject to final underwriting approval", the loan officer's signature block and an equal housing footer */
  function pad2(sv) { var d = parseDate(sv); return d ? ('0' + (d.getMonth() + 1)).slice(-2) + '/' + ('0' + d.getDate()).slice(-2) + '/' + d.getFullYear() : (sv || ''); }
  function commitLtv(s) { var a = N(s.amount), pr = N(s.price), v = N(s.value), base = pr && v ? Math.min(pr, v) : pr || v; return N(s.ltv) || (a && base ? a / base * 100 : 0); }
  function commitProgram(s) {
    if (String(s.program || '').trim()) return s.program.trim();
    var t = String(s.loanType || 'Fixed Rate').replace(/\s*Rate$/i, ''), yrs = Math.round(N(s.term) / 12) || 30;
    return (/^(FHA|VA|USDA|Non-QM|Jumbo|Fannie|Freddie)/i.test(t) ? t : 'Conventional ' + t) + ' ' + yrs + ' Year';
  }
  function commitCongrats(s) {
    var co = s.company || 'Company Name', bor = names(s.borrowers), F = function (t) { return esc(B.commit.fill(t)); };
    var first = bor.map(function (n) { return String(n).trim().split(/\s+/)[0]; }).filter(Boolean);
    var buy = /purchase/i.test(s.purpose || 'Purchase'), ltv = commitLtv(s), rate = N(s.rate);
    var L = s.letterConds === false ? [] : s.conditions.filter(function (c) { return c.on && c.text.trim() && !(s.hideDone && c.done); });
    var street = String(s.addrFree || '').trim() ? esc(s.addrFree).replace(/\n/g, '<br>') : esc(s.address || '') + '<br>' + esc([s.city, [stateAbbr(s.state), s.zip].filter(Boolean).join(' ')].filter(Boolean).join(', '));
    var head = s.logo ? '<div class="cgl">' + logoImg(s) + '</div>' : '<div class="cgl"><div class="cgn">' + esc(co) + '</div></div>';
    var foot = (String(s.disclaimer || '').trim() ? esc(s.disclaimer) : 'Equal Housing Opportunity. Programs and property exclusions apply. All the above terms and conditions are subject to the borrowers satisfying all underwriting guidelines and loan approval conditions and providing an acceptable property appraisal and title report. Not all applicants will qualify.') +
      '<br>' + esc([co, s.nmls ? 'NMLS #' + s.nmls : '', [s.companyAddr1, s.companyAddr2].filter(Boolean).join(', ')].filter(Boolean).join('. ')) + '.';
    var body = head + '<p class="cgd">' + esc(when(s.date)) + '<br>Loan #:&nbsp; ' + esc(s.loanNumber || '') + '</p>' +
      '<div class="cga"><div>Address:</div><div>' + street + '</div></div>' +
      '<p>Dear ' + esc(first.join(' and ') || 'Borrower') + ' :</p>' +
      '<p>Congratulations!!&nbsp; Your loan has been approved for a ' + esc(commitProgram(s)) + ' loan with a ' + (buy ? 'purchase price of ' + (N(s.price) ? usd(s.price) : '$________') : 'appraised value of ' + (N(s.value) ? usd(s.value) : '$________')) + ', loan amount of ' + (N(s.amount) ? usd(s.amount) : '$________') +
      ' and a maximum loan to value of ' + (ltv ? ltv.toFixed(3) : '____') + '% at the interest rate of ' + (rate ? rate.toFixed(3).replace(/0$/, '') : '____') + '%.&nbsp; The interest rate has ' + (s.locked || s.lockExpires ? 'been locked' : 'not been locked') + '.&nbsp; The terms contained in this approval letter will expire on ' + esc(s.expires ? pad2(s.expires) : '__________') + '.</p>' +
      '<p>Based on the information that you provided, ' + esc(co) + ' has determined that you are eligible and qualified to meet the financial requirements of the loan.</p>' +
      '<p>You are approved for the loan provided that your creditworthiness and financial position do not materially change prior to closing and provided that the following additional conditions are fully satisfied:</p>' +
      (L.length ? '<ol class="cgc">' + L.map(function (c) { return '<li>' + (c.cat ? esc(c.cat) + ' - ' : '') + F(c.text) + (c.done ? ' <i>(received)</i>' : '') + (s.showNotes !== false && c.note ? '<br><i class="nt">' + esc(c.note) + '</i>' : '') + '</li>'; }).join('') + '</ol>' : '<div style="height:.3in"></div>') +
      '<p class="sub">*Subject to final underwriting approval*</p>' +
      '<p>Please note that review of the listed above conditions that you supply could change the approval decision for this loan.&nbsp; It is imperative that you get the list of conditions over to us in a timely manner so that ' + esc(co) + ' may finalize your loan approval.</p>' +
      '<p>Respectfully,</p><div class="scr">' + esc(s.lo || '') + '</div>' +
      '<div class="sbk">' + [s.lo ? esc(s.lo) + (s.loNmls ? ', NMLS ID ' + esc(s.loNmls) : '') : '', esc(co) + (s.nmls ? ', NMLS #' + esc(s.nmls) : ''), esc(s.companyAddr1 || ''), esc(s.companyAddr2 || ''), (s.loPhone || s.phone) ? 'Telephone #: ' + esc(s.loPhone || s.phone) : '', s.loEmail ? esc(s.loEmail) : ''].filter(Boolean).join('<br>') + '</div>' +
      '<div class="ftr">' + foot + '</div>';
    return page('cal cg1', body, CSS_CONGRATS);
  }
  var CSS_CONGRATS = '.pg.cg1{padding:.75in .95in 1.25in;font-size:11pt}.cg1 p{margin:0 0 .17in;line-height:1.3}.cgl{margin:0 0 .3in}.cgl .lg{max-width:3.2in}.cgn{font-size:21pt;font-weight:700;color:#1b2a4a;letter-spacing:.01em}.cgd{margin-bottom:.2in}' +
    '.cga{display:grid;grid-template-columns:1in 1fr;margin:0 0 .25in;line-height:1.3}ol.cgc{margin:0 0 .1in .2in;padding-left:.3in}ol.cgc li{margin:0 0 .05in;line-height:1.3;font-size:10.5pt}ol.cgc .nt{color:#555;font-size:9.5pt}.sub{font-weight:700;margin:.2in 0 .22in .55in!important}' +
    '.scr{font-family:"Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif;font-size:21pt;margin:.28in 0 .02in}.sbk{line-height:1.38}.ftr{position:absolute;left:0;right:0;bottom:0;background:#f2f3f5;border-top:1px solid #d9dce1;padding:9px .95in 11px;font-size:7.5pt;color:#555;line-height:1.3}';

  /* v57.3: Underwriting Conditional Approval - the lender's grid (broker, lender, borrower, underwriting, property, lock),
     loan information, underwriter sign-off; then Section 2 with the conditions in PTA / PTD / PTF / AC / PTP boxes */
  function lastFirst(n) { var w = String(n || '').trim().split(/\s+/); return w.length > 1 ? w[w.length - 1] + ', ' + w.slice(0, -1).join(' ') : (w[0] || ''); }
  function commitGrid(s) {
    var co = s.company || 'Company Name', bor = names(s.borrowers), F = function (t) { return esc(B.commit.fill(t)); };
    var L = s.conditions.filter(function (c) { return c.on && c.text.trim() && !(s.hideDone && c.done); });
    var kv = function (l, v) { return '<div class="kv"><span>' + l + '</span><b>' + (v == null ? '' : esc(v)) + '</b></div>'; };
    var kv2 = function (l1, v1, l2, v2) { return '<div class="kv2">' + kv(l1, v1) + kv(l2, v2) + '</div>'; };
    var bx = function (h, inner) { return '<td class="bx"><div class="bh">' + h + '</div>' + inner + '</td>'; };
    var pc = function (v) { return v === '' || v == null || !N(v) ? '' : N(v).toFixed(3) + '%'; };
    var cty = esc([s.city, [stateAbbr(s.state), s.zip].filter(Boolean).join('  ')].filter(Boolean).join(', '));
    var typ = /fha/i.test(s.loanType) ? 'FHA' : /\bva\b/i.test(s.loanType) ? 'VA' : /usda/i.test(s.loanType) ? 'USDA' : 'Conventional', ltv = commitLtv(s), escrowOn = s.escrow !== false;
    var head = '<div class="ug0"><div class="uc">' + esc(co) + '</div><div class="ua">' + esc([s.companyAddr1, s.companyAddr2].filter(Boolean).join(' ')) + '</div><div class="ut">Underwriting Conditional Approval</div></div>';
    var grid = '<table class="ugr"><tr>' +
      bx('Broker', kv('Broker:', s.broker) + kv('Contact:', s.brokerContact) + kv2('Phone:', s.brokerPhone, 'Fax:', s.brokerFax) + '<div class="gap"></div>' + kv('Ref. #:', s.refNo)) +
      bx('Lender', kv('Lender:', co) + kv('Contact:', s.lo) + kv2('Phone:', s.lenderPhone || s.loPhone || s.phone, 'Fax:', s.lenderFax) + '<div class="gap"></div>' + kv('Loan #:', s.loanNumber)) + '</tr><tr>' +
      bx('Borrower', kv('Borrower:', lastFirst(bor[0])) + kv('Credit Scores:', s.scores1) + '<div class="gap"></div>' + kv('Co-Borr:', lastFirst(bor[1])) + kv('Credit Scores:', s.scores2)) +
      bx('Underwriting', kv2('Approved:', s.date ? pad2(s.date) : '', 'Must Close By:', s.expires ? pad2(s.expires) : '') + kv('Underwriter:', s.underwriter) + kv('Processor:', s.processor)) + '</tr><tr>' +
      bx('Subject Property', kv('Property:', String(s.addrFree || '').trim() ? s.addrFree.split('\n')[0] : s.address) + '<div class="kv"><span></span><b>' + (String(s.addrFree || '').trim() ? esc(s.addrFree.split('\n').slice(1).join(', ')) : cty) + '</b></div>' + kv2('Property Type:', s.propType, 'Units:', s.units) + kv('Project Type:', s.projectType)) +
      bx('Lock', kv2('Note Rate:', pc(s.rate), 'Qual Rate:', pc(s.qualRate || s.rate)) + kv('Expires:', s.lockExpires ? pad2(s.lockExpires) : '')) + '</tr></table>';
    var R = [['Approved Loan Amount:', N(s.amount) ? usd(s.amount) : '$', 'Loan Program:', commitProgram(s)], ['Subordinate Finance Amount:', N(s.subFin) ? usd(s.subFin) : '$', 'Purpose:', s.purpose], ['Note Rate:', pc(s.rate), 'Loan Type:', typ],
      ['Sales Price:', N(s.price) ? usd(s.price) : '$', 'Occupancy:', s.occupancy], ['Appraised Value:', N(s.value) ? usd(s.value, 0) : '$', 'Amortization Type:', /adjust|arm/i.test(s.loanType) ? 'ARM' : 'Fixed'],
      ['LTV / CLTV:', ltv ? ltv.toFixed(3) + '% / ' + ltv.toFixed(3) + '%' : '', 'Term / Due In:', s.term ? s.term + ' / ' + s.term : ''], ['Lien Position:', s.lienPos || 'First Lien', 'Margin:', '%'], null,
      ['Front / Back Debt Ratios:', (pc(s.ratioFront) || '%') + ' / ' + (pc(s.ratioBack) || '%'), 'Doc Type:', s.docType], ['Total Income:', N(s.income) ? usd(s.income) : '', 'Prepay Penalty:', ''], ['Proposed PITI:', N(s.pitia) ? usd(s.pitia) : '', 'Penalty Term:', ''],
      ['Total Obligations:', N(s.obligations) ? usd(s.obligations) : '', 'Impounds:', escrowOn ? 'Not Waived' : 'Waived'], ['Total Monthly Pmts:', N(s.pitia) || N(s.obligations) ? usd(N(s.pitia) + N(s.obligations)) : '', 'Impound Type:', escrowOn ? s.impoundType : '']];
    var info = '<h2 class="li">Loan Information</h2><table class="lit">' + R.map(function (r) { return r ? '<tr><td>' + r[0] + '</td><td>' + esc(r[1] || '') + '</td><td>' + r[2] + '</td><td>' + esc(r[3] || '') + '</td></tr>' : '<tr><td colspan="4" style="height:10px"></td></tr>'; }).join('') + '</table>' +
      '<p class="see">See Section 2 &ndash; Underwriting Conditions for required documentation.</p><table class="usg"><tr><td><div class="kv"><span>Underwriter Name:</span><b>' + esc(s.underwriter || '') + '</b></div><div class="kv"><span style="text-align:right">Date:</span><b>' + esc(s.date ? pad2(s.date) : '') + '</b></div></td><td>Underwriter Signature:</td></tr></table>';
    var p1 = head + grid + info + '<div class="uf">Underwriting Conditional Approval p1 of 2</div>';
    var p2 = '<div class="s2">Section 2 &ndash; Underwriting Conditions</div><div class="cb who"><b>' + esc(co) + '</b>' + kv('Borrower:', lastFirst(bor[0])) + kv('Co-borrower:', lastFirst(bor[1]) || ',') + '</div>' +
      STAGES.map(function (x) {
        var list = L.filter(function (c) { return stageOf(c) === x[0]; });
        return '<div class="cb"><div class="cbh">' + x[2] + ' ( &ldquo;' + x[0] + '&rdquo; ) Conditions:</div>' + list.map(function (c) { return '<div class="ci">' + (c.cat ? esc(c.cat) + ' - ' : '') + F(c.text) + (c.done ? ' <i>(received)</i>' : '') + (s.showNotes !== false && c.note ? '<div class="nt">' + esc(c.note) + '</div>' : '') + '</div><div class="sep">-</div>'; }).join('') + '</div>';
      }).join('') + '<div class="uf">Underwriting Conditional Approval p2 of 2</div>';
    return pages('ari ug', [p1, p2], CSS_UWGRID);
  }
  var CSS_UWGRID = '.pg.ug{padding:.55in .65in .7in;font-size:9.5pt}.ug0{text-align:center;margin-bottom:.16in}.uc{font-size:15pt;font-weight:700}.ua{font-size:9.5pt}.ut{font-size:14pt;font-weight:700;margin-top:.14in}' +
    'table.ugr{width:100%;border-collapse:collapse;font-size:9pt}table.ugr td.bx{border:1px solid #000;vertical-align:top;padding:2px 8px 12px;width:50%}.bh{font-weight:700;border-bottom:1px solid #000;margin:0 0 10px;padding:1px 0 2px}.kv{display:flex;gap:6px;min-height:15px;line-height:1.3}.kv span{min-width:.75in;white-space:nowrap}.kv b{font-weight:700}.kv2{display:flex;gap:10px}.kv2 .kv{flex:1}.gap{height:10px}' +
    'h2.li{font-size:12pt;margin:.3in 0 6px;border-top:1.5px solid #000;border-bottom:1px solid #000;padding:2px 0}table.lit{width:100%;border-collapse:collapse;font-size:9pt}table.lit td{padding:2px 4px;vertical-align:top}table.lit td:nth-child(1){width:1.75in}table.lit td:nth-child(3){width:1.25in}table.lit td:nth-child(2),table.lit td:nth-child(4){font-weight:700}' +
    '.see{font-size:9pt;font-weight:700;margin:.16in 0 .12in}table.usg{width:100%;border-collapse:collapse;font-size:9pt}table.usg td{border:1px solid #000;width:50%;padding:4px 8px 26px;vertical-align:top}table.usg .kv span{min-width:1.1in}.uf{position:absolute;left:.65in;bottom:.3in;font-size:7pt;color:#222}' +
    '.s2{font-weight:700;font-size:10pt;margin:0 0 8px}.cb{border:1px solid #000;padding:4px 8px 8px;margin:0 0 .2in;font-size:9pt;min-height:.75in}.cb.who{min-height:0}.cb.who .kv span{min-width:.85in}.cbh{font-weight:700;margin-bottom:9px}.ci{line-height:1.32}.ci .nt{font-style:italic;color:#444}.sep{margin:1px 0 5px}';
  var CSS_COMMIT2 = '.pg{padding:.6in .7in}p{font-size:10.5pt;line-height:1.42;margin:0 0 .09in}.sm{font-size:9pt;color:#444}.r{text-align:right}.lh2{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #1f3a5f;padding-bottom:6px;margin-bottom:.2in}.co2{font-size:16pt;font-weight:700;color:#1f3a5f}' +
    'table.ct{width:100%;border-collapse:collapse;font-size:10pt;margin:.06in 0 .12in}table.ct th{width:2.2in;text-align:left;background:#eef3fa;color:#1f3a5f;padding:5px 8px;border:1px solid #c5d3e4}table.ct td{padding:5px 8px;border:1px solid #c5d3e4}' +
    'h3.h3c{font-size:11pt;color:#1f3a5f;margin:.16in 0 .06in;text-transform:uppercase;letter-spacing:.04em}ol.cl,ul.cl2{padding-left:.25in;margin:0 0 .1in}ol.cl li,ul.cl2 li{font-size:10pt;line-height:1.38;margin:0 0 .06in}ul.cl2{list-style:none;padding-left:0}.bx{display:inline-block;width:1.3em;font-size:11pt}.nt{font-size:8.5pt;color:#555;font-style:italic;margin:2px 0 0 1.3em}.rcv{color:#2d6a3e}' +
    '.sl3{border-bottom:1px solid #000;height:30px;margin:.12in 0 3px}.sg3{display:grid;grid-template-columns:1fr 1fr;gap:.1in .4in;font-size:9.5pt}h1.h1c{font-size:17pt;color:#1f3a5f;margin:0 0 .04in}.cnt{display:flex;gap:18px;margin:.1in 0;font-size:10pt}.cnt span{background:#eef3fa;border:1px solid #c5d3e4;border-radius:4px;padding:4px 10px}' +
    'table.ck2{width:100%;border-collapse:collapse;font-size:9.5pt;margin-top:.08in}table.ck2 th{background:#1f3a5f;color:#fff;text-align:left;padding:5px 6px}table.ck2 td{border-bottom:1px solid #d5dde8;padding:5px 6px;vertical-align:top}table.ck2 td.bx{width:.3in;font-size:12pt}table.ck2 tr.dn td{color:#666}' +
    '.bar2{display:flex;justify-content:space-between;align-items:center;background:#1f3a5f;color:#fff;margin:-.6in -.7in .2in;padding:.35in .7in .25in}.co3{font-size:17pt;font-weight:700}.t3{text-align:right;font-size:15pt;font-weight:700;letter-spacing:.03em}.sm3{font-size:9pt;color:#d6e2f2;font-weight:400;letter-spacing:0}' +
    '.two2{display:grid;grid-template-columns:1fr 1fr;gap:.3in;font-size:10pt}.lab{font-size:8pt;text-transform:uppercase;letter-spacing:.06em;color:#1f3a5f;font-weight:700;margin-bottom:2px}.cg{margin:0 0 .08in}.cgh{font-weight:700;font-size:10pt;color:#1f3a5f;border-bottom:1px solid #c5d3e4;margin-bottom:4px;padding-bottom:2px}.tag3{font-size:7.5pt;background:#f0b357;color:#2a1a00;border-radius:3px;padding:0 4px;font-weight:700}';
  var CSS_COMMIT = '.cmt{font-family:Calibri,Carlito,"Segoe UI",Arial,sans-serif;font-size:10.5pt}.pg.cmt{padding:.5in .75in .6in}.logo{display:flex;justify-content:center;align-items:center;gap:8px}.logo .mk{width:26px;height:30px;background:linear-gradient(135deg,#2f4f8f 50%,transparent 50%),#2f4f8f;clip-path:polygon(0 30%,55% 0,100% 30%,100% 100%,60% 100%,60% 45%,0 45%)}.logo .nm{font-family:Georgia,"Times New Roman",serif;font-size:19pt;font-weight:700;color:#2f4f8f;line-height:1}.logo .sb{font-family:Georgia,serif;font-size:8pt;color:#555;letter-spacing:.06em}' +
    'h1{text-align:center;font-weight:400;font-size:20pt;margin:4px 0 14px}p{margin:0 0 8px;line-height:1.32}.two{display:flex;justify-content:space-between}.two>div:last-child{width:3.1in}table.terms{width:100%;border-collapse:collapse;margin:6px 0 12px}table.terms td{padding:0 4px 0 0;vertical-align:top}table.terms td:nth-child(1){width:1.85in}table.terms td:nth-child(2){width:1.6in}table.terms td:nth-child(3){width:2.05in}' +
    'table.esc{margin:4px 0 10px 1.6in;border-collapse:collapse}table.esc td{padding:0 40px 0 0}ol{margin:4px 0 10px;padding-left:.45in}ol li{margin:0 0 3px;line-height:1.3;padding-left:4px}.lsig{border-bottom:1px solid #000;width:3in;height:30px}table.bs{width:100%;border-collapse:collapse;margin-top:26px}table.bs td{border-top:1px solid #000;padding:2px 6px 34px;vertical-align:top;width:25%}table.bs td:nth-child(2n){text-align:right;width:15%}table.bs span{font-size:10pt}';
  var COND_HEAD = /(Prior\s*to\s*Approval|Prior\s*to\s*Docs|Prior\s*to\s*Funding|At\s*Closing|Prior\s*to\s*Purchase)\s*[({\[]\s*["“”'`]*\s*(PTA|PTD|PTF|AC|PTP)\s*["“”'`]*\s*[)}\]]\s*Conditions:?/gi;   /* 57.5: OCR reads ( as { or [ */
  /* 57.31: a section heading OCR garbled ("Prior to Apptoval (PTA) Conditives:", "Prior to Docs (PTD)-Conditions", "Pr1or t0
     Fund1ng PTF Cond1tions") is still a heading; its stage comes from its words when the code itself is misread. Tried after
     the exact heading, and only on a line of its own. */
  var COND_HEAD_LOOSE = /^[ \t"“”'‘’`.,]*(Pr[il1|]?or\s*t[o0]\s*(?:Ap\w{4,7}|D[o0]c\w{0,2}|F\w{2}d\w{2,4}|Pur\w{4,6})|At\s*C[l1I|][o0]s\w{2,4})\W{0,4}(P[T7][ADFP]|AC|A[C(]|P[T7][A-Z0-9])?\W{0,6}C[o0][nm]d\w{2,9}\W{0,3}$/gim;
  var STAGE_OF = function (words, code) { code = String(code || '').toUpperCase().replace(/7/g, 'T'); if (/^(PTA|PTD|PTF|AC|PTP)$/.test(code)) return code;
    return /^At/i.test(words) ? 'AC' : /D[o0]c/i.test(words) ? 'PTD' : /F\w{2}d/i.test(words) ? 'PTF' : /Pur/i.test(words) ? 'PTP' : 'PTA'; };
  function flipName(n) { n = String(n || '').trim(); var m = n.match(/^([A-Za-z'.-]+),\s*(.+)$/); return m ? m[2].trim() + ' ' + m[1] : n; }
  /* ---------------------------------------------------------- condition lists from a loan system (56.7)
     Rows copied from a conditions grid or spreadsheet (Condition Name, Documents, External Description, Prior To, ..., Latest Status,
     ..., Internal Description) arrive tab-separated, with quoted cells that may run over several lines. A screenshot of the same grid
     arrives as OCR lines with no tabs; each line that starts "Category - " becomes a condition. */
  function tsvRows(T) {
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < T.length; i++) {
      var ch = T[i];
      if (q) { if (ch === '"') { if (T[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
      if (ch === '"' && cell === '') { q = true; continue; }
      if (ch === '\t') { row.push(cell); cell = ''; continue; }
      if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; continue; }
      cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim(); }); });
  }
  var COND_STAFF = /^(Funder|FUNDER|Post\s*Closer|Approval|Disclosures|Escrow|Closing\s*Agent|Title\s*Company)/i;
  /* v57.4: internal = the lender's own tasks (funder, post closer, approval, disclosures, escrow / closing agent, title,
     underwriter and processor items); external = what the borrower provides */
  function condInternal(c) { return c.internal != null ? !!c.internal : /^(Funder|Post\s*Closer|Approval|Disclosures|Escrow|Title|Closing\s*Agent|QC\b)/i.test(c.cat || '') || /^(Underwriter|Funder|UW\b|Reno\s*Funder|Processor|QC\b|(File|Loan) (must|to) be (underwritten|reviewed) by)/i.test(c.text || ''); }
  function condNote(t) { t = String(t || '').replace(/\r/g, '').replace(/\n\s*-\s*$/, '').replace(/^\s*\*+\s*/, '').replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim(); return /^(-|\*|n\/?a|if applicable)?$/i.test(t) ? '' : t; }
  function condFrom(name, ext, prior, status, internal) {
    name = String(name || '').replace(/\s+/g, ' ').trim(); ext = condNote(ext); internal = condNote(internal);
    var cm = name.match(/^(.{2,60}?)\s+-\s*(.*)$/) || name.match(/^(.{2,60}?)\s*-\s*$/), cat = cm ? cm[1].trim() : '', rest = cm ? (cm[2] || '').trim() : name;
    /* a name that says nothing on its own ("Income -", "Mortgage rating needed for:") takes its detail from the note */
    var bare = !rest || /[:\-]$/.test(rest), text = ext || (bare && internal ? (rest ? rest + ' ' : '') + internal : rest), note = ext || bare ? (ext && internal ? internal : '') : internal;
    if (!text) return null;
    var p = String(prior || '').trim(), done = /^(cleared|waived|received|satisfied|completed?)$/i.test(String(status || '').trim());
    return {id: uid(), stage: stageFrom(p), group: /clos|fund|ptf|at\s*closing/i.test(p) && !/ptd|docs?/i.test(p) ? 'closing' : 'prior', cat: cat, text: text, note: note, on: !COND_STAFF.test(cat) && !/^(Underwriter|Processor\s*Cert)/i.test(rest), done: done, src: 'grid'};
  }
  function parseCondTable(text) {
    var T = String(text || '').replace(/\r\n?/g, '\n');
    if (/\t/.test(T)) {
      var rows = tsvRows(T), head = rows[0] ? rows[0].map(function (h) { return String(h).trim().toLowerCase(); }) : [], hasHead = head.indexOf('condition name') >= 0 || head.indexOf('condition') >= 0;
      var col = function (re, dflt) { for (var i = 0; i < head.length; i++) if (re.test(head[i])) return i; return hasHead ? -1 : dflt; };
      var cN = col(/^condition( name)?$|^title$|^description$/, 0), cE = col(/external/, 2), cP = col(/prior\s*to|^due$/, 3), cS = col(/latest\s*status|^status$/, 6), cI = col(/internal/, 9);
      var body = hasHead ? rows.slice(1) : rows;
      if (!hasHead && !body.some(function (r) { return r.length >= 4 && /\s-(\s|$)/.test(r[0] || ''); })) return null;
      var out = body.map(function (r) { return condFrom(r[cN], cE >= 0 ? r[cE] : '', cP >= 0 ? r[cP] : '', cS >= 0 ? r[cS] : '', cI >= 0 ? r[cI] : ''); }).filter(Boolean);
      return out.length ? out : null;
    }
    /* OCR of a screenshot of the grid: one row per line */
    var CATS = /^(Approval|Assets?|Credit|Income|Property|Appraisal|Title|Legal|Insurance|Hazard|Flood|Disclosures?|Escrow\s*\/\s*Closing\s*Agent|Escrow|Closing\s*Agent|Closing|FUNDER\s*TO\s*CLEAR\s*PTD|Funder|Post\s*Closer|Conventional\s*Renovation|FHA\s*203\s*\(?k\)?|FHA|VA|USDA|HomeStyle|Freddie[^-]{0,40}|Fannie[^-]{0,40}|Renovation|Underwriting|Compliance|Misc\w*|Other)\s*[-–—:]/i;
    var lines = T.split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(function (l) { return CATS.test(l); });
    if (lines.length < 3) return null;
    var out2 = lines.map(function (l) {
      var st = (l.match(/\b(Added|Cleared|Waived|Received|Expected|Requested|Rejected)\b(?=\s+\d{1,2}\/\d{1,2}\/\d{2,4})/i) || [])[1] || '';
      var main = l.replace(/\s+\b(Added|Cleared|Waived|Received|Expected|Requested|Rejected)\b\s+\d{1,2}\/\d{1,2}\/\d{2,4}.*$/i, '').replace(/\s+(Docs|PTD|Closing|Funding)\s*$/i, '');
      var m = main.match(/^(.*?)\s+\d{1,2}\s+(.*)$/), name = (m ? m[1] : main).replace(/\s+\d{1,2}$/, ''), ext = m ? m[2].replace(/\s+(Docs|PTD|Closing|Funding)(\s.*)?$/i, '') : '';
      return condFrom(name, ext, /\b(Closing|Funding)\b/i.test(l) ? 'Closing' : 'Docs', st, '');
    }).filter(Boolean);
    return out2.length ? out2 : null;
  }
  /* v57.3: the conditions list - kept conditions as plain text to paste into an email or a document, as check boxes,
     numbered or bulleted, grouped by when each is due; the panel under it ticks items off as they come in */
  function condListItems(s) {
    var set = s.listSet || 'all', L = s.conditions.filter(function (c) {
      if (!String(c.text).trim()) return false; if (set === 'every') return true; if (!c.on) return false;
      if (set === 'done') return !!c.done; if (set === 'need') return !c.done; if (set === 'ext') return !condInternal(c) && (s.listDone !== false || !c.done); if (set === 'int') return condInternal(c) && (s.listDone !== false || !c.done);
      return s.listDone !== false || !c.done; });
    var ord = function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0); };
    if (s.listGroup === false) return [{h: '', L: L.slice().sort(ord)}];
    return STAGES.map(function (x) { return {h: x[2] + ' (' + x[0] + ')', L: L.filter(function (c) { return stageOf(c) === x[0]; }).sort(ord)}; }).filter(function (g) { return g.L.length; });
  }
  function condListBuild(s) {
    var G2 = condListItems(s), fmt = s.listFmt || 'check', n = 0, T = [], H = [];
    var mark = function (c) { n++; return fmt === 'check' ? (c.done ? '\u2611' : '\u2610') + ' ' : fmt === 'num' ? n + '. ' : fmt === 'bullet' ? '\u2022 ' : ''; };
    var body = function (c) { return (c.cat ? c.cat + ' - ' : '') + B.commit.fill(c.text) + (c.done ? ' (received)' : ''); };
    G2.forEach(function (g) {
      if (g.h) { if (T.length) T.push(''); T.push(g.h.toUpperCase()); H.push('<p style="margin:10px 0 4px"><b>' + esc(g.h) + '</b></p>'); }
      if (fmt === 'num' && g.h) n = 0;
      H.push(fmt === 'num' ? '<ol style="margin:0 0 6px 18px;padding:0">' : '<ul style="margin:0 0 6px;padding:0 0 0 ' + (fmt === 'bullet' ? '18px' : '0') + ';list-style:' + (fmt === 'bullet' ? 'disc' : 'none') + '">');
      g.L.forEach(function (c) {
        var m = mark(c); T.push(m + body(c) + (s.showNotes !== false && c.note ? '\n      Note: ' + c.note : ''));
        H.push('<li style="margin:0 0 4px">' + (fmt === 'check' ? '<span style="font-size:15px">' + (c.done ? '&#9745;' : '&#9744;') + '</span> ' : '') + (c.cat ? '<b>' + esc(c.cat) + '</b> - ' : '') + esc(B.commit.fill(c.text)) + (c.done ? ' <i>(received)</i>' : '') + (s.showNotes !== false && c.note ? '<br><i style="color:#555">Note: ' + esc(c.note) + '</i>' : '') + '</li>');
      });
      H.push(fmt === 'num' ? '</ol>' : '</ul>');
    });
    var cnt = G2.reduce(function (t, g) { return t + g.L.length; }, 0);
    return {text: T.join('\n'), html: '<div style="font:13px Arial,sans-serif">' + H.join('') + '</div>', count: cnt};
  }
  /* v57.4: export the chosen conditions as a file - text as shown in the box (edits included), CSV for Excel, JSON */
  function condExport(kind) {
    var s = drafts.commit, O = condListBuild(s), ta = document.getElementById('mtBcondList');
    if (!O.count) { say('No conditions match the choice - change "Which conditions".'); return; }
    var items = [].concat.apply([], condListItems(s).map(function (g) { return g.L; }));
    var q = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var body = kind === 'txt' ? (ta && ta.value.trim() ? ta.value : O.text)
      : kind === 'csv' ? '\ufeff' + ['Status,Kept,Internal,When,Category,Condition,Note'].concat(items.map(function (c) { return [c.done ? 'Received' : 'Still needed', c.on ? 'Yes' : 'No', condInternal(c) ? 'Internal' : 'External', stageName(c), q(c.cat), q(B.commit.fill(c.text)), q(c.note)].join(','); })).join('\r\n')
      : JSON.stringify({loanNumber: s.loanNumber || '', borrowers: names(s.borrowers), exported: new Date().toISOString(), conditions: items.map(function (c) { return {stage: stageOf(c), category: c.cat || '', text: B.commit.fill(c.text), note: c.note || '', kept: !!c.on, received: !!c.done, internal: condInternal(c)}; })}, null, 2);
    var name = 'Conditions' + (s.loanNumber ? ' ' + s.loanNumber : '') + (names(s.borrowers)[0] ? ' - ' + names(s.borrowers)[0] : '') + '.' + kind;
    var blob = new Blob([body], {type: kind === 'csv' ? 'text/csv' : kind === 'json' ? 'application/json' : 'text/plain'}), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name.replace(/[\\/:*?"<>|]/g, ''); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    say('Saved ' + O.count + ' conditions as ' + a.download + '.');
  }
  /* 57.8: after a tick - counts, category boxes and the open list update in place (no form rebuild, fast with 100+ conditions) */
  function condLive() {
    var s = drafts.commit, el = document.getElementById('mtBcondCount'); if (el) el.innerHTML = condCountText(s);
    var byId = {}; s.conditions.forEach(function (c) { byId[c.id] = c; });
    [].forEach.call(document.querySelectorAll('#mtB input[data-cond][data-f="on"]'), function (b) { var c = byId[b.getAttribute('data-cond')]; if (c && b.checked !== !!c.on) b.checked = !!c.on; });
    [].forEach.call(document.querySelectorAll('#mtB input[data-a="condCat"]'), function (b) { var st = catState(s, b.getAttribute('data-cat')); b.checked = st === 1; b.indeterminate = st === 0.5; });
    var ta = document.getElementById('mtBcondList'); if (ta && s.listOpen) { ta.value = condListBuild(s).text || 'No conditions are kept.'; }
  }
  function condCountText(s) { return 'Keep in the letter (' + s.conditions.filter(function (c) { return c.on; }).length + ' of ' + s.conditions.length + ' kept - ' + s.conditions.filter(condInternal).length + ' internal, ' + s.conditions.filter(function (c) { return !condInternal(c); }).length + ' external; ' + s.conditions.filter(function (c) { return c.on && !c.done; }).length + ' still needed):'; }
  /* 57.8: condition categories for check / uncheck all */
  var COND_CATS = [['203k', '203(k)', function (c, t) { return /203\s*\(?k\)?/i.test(t); }], ['homestyle', 'HomeStyle', function (c, t) { return /home\s*style/i.test(t); }],
    ['income', 'Income', function (c, t) { return /^income/i.test(c.cat || '') || /\b(pay\s*stub|w-?2|voe|vvoe|tax return|1040|transcript|schedule c|1099|employ)/i.test(c.text || ''); }],
    ['assets', 'Assets', function (c, t) { return /^assets?/i.test(c.cat || '') || /\b(bank statement|gift|earnest money|emd|deposit|reserves|funds to close)/i.test(c.text || ''); }],
    ['credit', 'Credit', function (c, t) { return /^credit/i.test(c.cat || '') || /\b(credit report|inquir|fraud|ssa-89|quick look)/i.test(c.text || ''); }],
    ['property', 'Property', function (c, t) { return /^(property|appraisal|title|hazard|insurance|flood)/i.test(c.cat || '') || /\b(appraisal|survey|hoi|homeowners insurance|flood|title report)/i.test(c.text || ''); }]];
  function inCat(c, k) { var d = COND_CATS.filter(function (x) { return x[0] === k; })[0]; return d ? d[2](c, (c.cat || '') + ' ' + (c.text || '')) : false; }
  function catState(s, k) { var L = s.conditions.filter(function (c) { return inCat(c, k); }); if (!L.length) return -1; var on = L.filter(function (c) { return c.on; }).length; return on === L.length ? 1 : on ? 0.5 : 0; }
  function catBoxes(s) {
    return '<div class="note" style="margin:8px 0 4px">Check / uncheck by type:</div><div class="row" style="gap:14px;flex-wrap:wrap">' + COND_CATS.map(function (x) {
      var n = s.conditions.filter(function (c) { return inCat(c, x[0]); }).length, st = catState(s, x[0]);
      return '<label class="ck"' + (n ? '' : ' style="opacity:.45"') + '><input type="checkbox" data-a="condCat" data-cat="' + x[0] + '"' + (st === 1 ? ' checked' : '') + (n ? '' : ' disabled') + (st === 0.5 ? ' data-ind="1"' : '') + '><span>' + x[1] + ' (' + n + ')</span></label>';
    }).join('') + '</div>';
  }
  function condInd() { [].forEach.call(document.querySelectorAll('#mtB input[data-ind]'), function (b) { b.indeterminate = true; }); }
  function condListPanel(s) {
    var o = condListBuild(s), kept = s.conditions.filter(function (c) { return c.on && String(c.text).trim(); });
    return '<label class="f w" style="margin-top:8px">The list (' + o.count + ' condition' + (o.count === 1 ? '' : 's') + ') - select and copy, or use Copy the list<textarea id="mtBcondList" rows="' + Math.min(16, Math.max(4, o.text.split('\n').length + 1)) + '" style="font-family:Consolas,monospace;font-size:12px">' + esc(o.text || 'No conditions are kept.') + '</textarea></label>' +
      '<div class="note" style="margin-top:6px">Tick each condition as it comes in; the list and the letter update.</div><div style="display:grid;gap:4px;margin-top:4px">' + kept.map(function (c) { return '<label class="ck"><input type="checkbox" data-cond="' + c.id + '" data-f="done"' + (c.done ? ' checked' : '') + '><span>' + (c.cat ? '<b>' + esc(c.cat) + '</b> - ' : '') + esc(B.commit.fill(c.text)).slice(0, 160) + ' <i class="note">' + esc(stageName(c)) + '</i></span></label>'; }).join('') + '</div>';
  }
  /* the condition list as an email or for pasting: kept conditions, still needed first, received ones checked off */
  function condLists() { var L = drafts.commit.conditions.filter(function (c) { return c.on && String(c.text).trim(); }); return {need: L.filter(function (c) { return !c.done; }), got: L.filter(function (c) { return c.done; })}; }
  /* 57.8: the borrower email in a pop-up - opens after conditions are dropped or pasted, and from its button. Still-needed
     items by default; edit the text, then copy it (plain or with check boxes) or open it in your email program. */
  function condPopup() {
    var old = document.getElementById('mtBpop'); if (old) old.remove();
    var s = drafts.commit, E = condEmail({needOnly: s.popAll !== true}); if (!E.count && s.popAll !== true) E = condEmail({});
    var w = document.createElement('div'); w.id = 'mtBpop'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'Email to the borrower');
    w.innerHTML = '<div class="mtBp-in"><div class="mtBp-h"><b>Email to the borrower</b><button type="button" class="x" data-p="x">Close</button></div>' +
      '<div class="g"><label class="f">To<input id="mtBpTo" value="' + esc(E.to) + '" placeholder="borrower@example.com"></label><label class="f">Cc<input id="mtBpCc" value="' + esc(E.cc) + '"></label><label class="f w">Subject<input id="mtBpSub" value="' + esc(E.subject) + '"></label></div>' +
      '<label class="ck" style="margin:6px 0"><input type="checkbox" id="mtBpAll"' + (s.popAll ? ' checked' : '') + '><span>Include received items (checked off)</span></label>' +
      '<textarea id="mtBpText" rows="16" style="width:100%;font:12.5px/1.45 Consolas,Menlo,monospace">' + esc(E.text) + '</textarea>' +
      '<div class="row" style="margin-top:8px;flex-wrap:wrap"><button type="button" class="btn" data-p="copy" style="font-weight:700">Copy email text</button><button type="button" class="btn" data-p="rich">Copy with check boxes (Outlook / Gmail)</button><button type="button" class="btn" data-p="mail">Open in email program</button><span class="note" id="mtBpMsg" style="margin-left:6px"></span></div></div>';
    var css = document.getElementById('mtBpCss'); if (!css) { css = document.createElement('style'); css.id = 'mtBpCss'; css.textContent = '#mtBpop{position:fixed;inset:0;z-index:2147483200;background:rgba(3,10,24,.6);display:flex;align-items:flex-start;justify-content:center;padding:4vh 12px;overflow:auto}#mtBpop .mtBp-in{width:min(760px,100%);background:#0b1d3a;color:#e6eefb;border:1px solid #2b5590;border-radius:14px;padding:14px 16px;box-shadow:0 20px 50px rgba(0,0,0,.5);animation:mtBpIn .2s ease}#mtBpop .mtBp-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:15px}#mtBpop input,#mtBpop textarea{background:#071630;color:#fff;border:1px solid #2b5590;border-radius:8px;padding:6px 8px;box-sizing:border-box}@keyframes mtBpIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}'; document.head.appendChild(css); }
    document.getElementById('mtB').appendChild(w);
    var msg = function (t2) { var m = document.getElementById('mtBpMsg'); if (m) m.textContent = t2; };
    w.addEventListener('click', function (e) {
      if (e.target === w) { w.remove(); return; } var b = e.target.closest('[data-p]'); if (!b) return; var a = b.getAttribute('data-p'), txt = document.getElementById('mtBpText').value;
      if (a === 'x') w.remove();
      else if (a === 'copy') { var ta = document.getElementById('mtBpText'); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { msg('Copied - paste it into the email.'); }, function () { ta.focus(); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (er) {} msg(ok ? 'Copied - paste it into the email.' : 'Selected - press Ctrl+C.'); }); }
      else if (a === 'rich') { var E2 = condEmail({needOnly: !document.getElementById('mtBpAll').checked}); copyRich(E2.html, txt).then(function () { msg('Copied with check boxes - paste into Outlook or Gmail.'); }, function () { msg('The browser did not allow copying - use Copy email text.'); }); }
      else if (a === 'mail') { var to = document.getElementById('mtBpTo').value, cc = document.getElementById('mtBpCc').value, sub = document.getElementById('mtBpSub').value; var u = 'mailto:' + encodeURIComponent(to).replace(/%2C/g, ',') + '?' + (cc ? 'cc=' + encodeURIComponent(cc) + '&' : '') + 'subject=' + encodeURIComponent(sub) + '&body=' + encodeURIComponent(txt);
        if (u.length > 1900) { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () {}, function () {}); u = u.split('&body=')[0] + '&body=' + encodeURIComponent('(The condition list was copied - paste it here with Ctrl+V.)'); msg('The list is long, so it was copied - paste it into the email that opens.'); } window.location.href = u; }
    });
    w.addEventListener('change', function (e) { if (e.target.id === 'mtBpAll') { s.popAll = e.target.checked; persist(); var E3 = condEmail({needOnly: !s.popAll}); document.getElementById('mtBpText').value = E3.text; document.getElementById('mtBpSub').value = E3.subject; } if (e.target.id === 'mtBpTo') { s.emailTo = e.target.value; persist(); } });
    document.addEventListener('keydown', function esc2(e) { if (e.key === 'Escape') { w.remove(); document.removeEventListener('keydown', esc2); } });
  }
  function condEmail(opts) {
    opts = opts || {};
    var s = drafts.commit, L = condLists(); if (opts.needOnly) L = {need: L.need.filter(function (c) { return !condInternal(c); }), got: []}; var first = (s.borrowers || []).map(function (b) { return String(b && typeof b === 'object' ? b.name || '' : b || '').trim().split(/\s+/)[0]; }).filter(Boolean);
    var line = function (c, mark) { return mark + ' ' + (c.cat ? c.cat + ' - ' : '') + B.commit.fill(c.text) + (s.showNotes !== false && c.note ? '\n      Note: ' + c.note : ''); };
    var where = s.address ? ' for ' + s.address + (s.city ? ', ' + s.city : '') : '';
    var subject = 'Loan conditions' + (s.loanNumber ? ' - loan ' + s.loanNumber : '') + where + (L.need.length ? ' (' + L.need.length + ' still needed)' : ' (all received)');
    var text = 'Hi' + (first.length ? ' ' + first.join(' and ') : '') + ',\n\nHere are the conditions on your loan' + where + '. Items marked [X] have been received. Please send the items marked [ ] as soon as you can.\n\n' +
      'STILL NEEDED (' + L.need.length + ')\n' + (L.need.map(function (c) { return line(c, '[ ]'); }).join('\n') || 'Nothing - every condition has been received.') + '\n\n' +
      (L.got.length ? 'RECEIVED (' + L.got.length + ')\n' + L.got.map(function (c) { return line(c, '[X]'); }).join('\n') + '\n\n' : '') +
      'Thank you,\n' + [s.lo, s.loNmls ? 'NMLS ' + s.loNmls : '', s.loPhone, s.loEmail, s.company].filter(Boolean).join('\n');
    var html = '<p>Hi' + (first.length ? ' ' + esc(first.join(' and ')) : '') + ',</p><p>Here are the conditions on your loan' + esc(where) + '. Items checked off have been received. Please send the open items as soon as you can.</p>' +
      '<table style="border-collapse:collapse;font:13px Arial,sans-serif"><tr><th style="text-align:left;padding:4px 8px;border-bottom:2px solid #1f3a5f"></th><th style="text-align:left;padding:4px 8px;border-bottom:2px solid #1f3a5f">Condition</th><th style="text-align:left;padding:4px 8px;border-bottom:2px solid #1f3a5f">Status</th></tr>' +
      L.need.concat(L.got).map(function (c) { return '<tr><td style="padding:4px 8px;border-bottom:1px solid #ddd;font-size:15px">' + (c.done ? '&#9745;' : '&#9744;') + '</td><td style="padding:4px 8px;border-bottom:1px solid #ddd">' + (c.cat ? '<b>' + esc(c.cat) + '</b> - ' : '') + esc(B.commit.fill(c.text)) + (s.showNotes !== false && c.note ? '<br><i style="color:#555">Note: ' + esc(c.note) + '</i>' : '') + '</td><td style="padding:4px 8px;border-bottom:1px solid #ddd">' + (c.done ? 'Received' : '<b>Still needed</b>') + '</td></tr>'; }).join('') + '</table>' +
      '<p>Thank you,<br>' + [s.lo, s.loNmls ? 'NMLS ' + s.loNmls : '', s.loPhone, s.loEmail, s.company].filter(Boolean).map(esc).join('<br>') + '</p>';
    var tsv = ['Status\tCategory\tCondition\tWhen\tNote'].concat(L.need.concat(L.got).map(function (c) { var q = function (v) { v = String(v || ''); return /[\t\n"]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }; return [c.done ? 'Received' : 'Still needed', q(c.cat), q(B.commit.fill(c.text)), stageName(c), q(c.note)].join('\t'); })).join('\n');
    return {to: [s.emailTo].filter(Boolean).join(','), cc: s.emailCc || '', subject: subject, text: text, html: html, tsv: tsv, count: L.need.length + L.got.length};
  }
  function copyRich(html, text) {
    try { if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) return navigator.clipboard.write([new ClipboardItem({'text/html': new Blob([html], {type: 'text/html'}), 'text/plain': new Blob([text], {type: 'text/plain'})})]); } catch (e) {}
    return navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject(new Error('no clipboard'));
  }
  function condMail(kind) {
    var E = condEmail();
    if (!E.count) { say('No conditions are kept - tick the ones to send first.'); return; }
    if (kind === 'copy') return copyRich(E.html, E.text).then(function () { say('Copied ' + E.count + ' conditions as a table with check boxes - paste into Outlook or Gmail.'); }, function () { say('The browser did not allow copying - use Open email instead.'); });
    if (kind === 'tsv') return (navigator.clipboard ? navigator.clipboard.writeText(E.tsv) : Promise.reject()).then(function () { say('Copied ' + E.count + ' rows - paste into Excel or Google Sheets.'); }, function () { say('The browser did not allow copying.'); });
    var url = function (body) { return 'mailto:' + encodeURIComponent(E.to).replace(/%2C/g, ',') + '?' + (E.cc ? 'cc=' + encodeURIComponent(E.cc) + '&' : '') + 'subject=' + encodeURIComponent(E.subject) + '&body=' + encodeURIComponent(body); };
    var u = url(E.text);
    /* long lists are too much for a mail link: copy the list and open a short email to paste it into */
    if (u.length > 1900) { copyRich(E.html, E.text).then(function () {}, function () {}); u = url('(The condition list was copied - paste it here with Ctrl+V.)'); say('The list is long, so it was copied - paste it into the email that opens (Ctrl+V).'); }
    else say('Your email program opens with ' + E.count + ' conditions - check it and press Send.');
    window.location.href = u;
  }
  function condPaste(replace) {
    var ta = document.getElementById('mtBcondPaste'), raw = ta && ta.value; if (!raw || !raw.trim()) { say('Paste the rows first.'); return; }
    var L = parseCondTable(raw) || parseApproval(raw).conds;
    if (!L || !L.length) { say('No conditions were found in what was pasted. Copy the rows including the header row (Condition Name, External Description, Prior To...).'); return; }
    var s = drafts.commit;
    if (replace) s.conditions = L.concat(s.conditions.filter(function (c) { return c.lib && c.on; }));
    else L.forEach(function (c) { if (!s.conditions.some(function (x) { return x.text === c.text && x.cat === c.cat; })) s.conditions.push(c); });
    ta.value = ''; persist(); scheduleVersion('commit'); renderForm(); refresh(); setTimeout(condPopup, 200);
    say(L.length + ' conditions ' + (replace ? 'in place' : 'added') + ' (' + L.filter(function (c) { return c.on; }).length + ' kept for the borrower, ' + L.filter(function (c) { return c.done; }).length + ' already received). Untick any you do not want in the letter.');
  }
  function parseApproval(text) {
    var T = String(text || '').replace(/\r/g, ''), o = {conds: []};
    /* an approval with its own section headings (PTA / PTD / PTF / AC / PTP) is read by section; otherwise a grid or a
       screenshot of one supplies the conditions, and the header fields are still read below */
    COND_HEAD.lastIndex = 0; var heads = COND_HEAD.test(T); COND_HEAD.lastIndex = 0;
    if (!heads) { COND_HEAD_LOOSE.lastIndex = 0; heads = COND_HEAD_LOOSE.test(T); COND_HEAD_LOOSE.lastIndex = 0; }
    var grid = heads ? null : parseCondTable(T); if (grid) o.conds = grid;
    var g = function (re) { var m = T.match(re); return m ? String(m[1]).trim() : ''; };
    o.b1 = flipName(g(/\bBorrower:\s*([A-Za-z'.-]+,\s*[A-Za-z'.-]+)/)); o.b2 = flipName(g(/Co-?Borr(?:ower)?:\s*([A-Za-z'.-]+,\s*[A-Za-z'.-]+)/));
    o.loanNumber = g(/Loan\s*(?:#|No\.?|Number):?\s*([A-Z0-9][A-Z0-9-]{5,})/i);
    o.amount = g(/Approved\s*Loan\s*Amount:?\s*\$?\s*([\d,]+(?:\.\d{2})?)/i) || g(/Loan\s*Amount:?\s*\$?\s*([\d,]+(?:\.\d{2})?)/i);
    o.rate = g(/Note\s*Rate:?\s*([\d.]+)\s*%/i); o.price = g(/Sales\s*Price:?\s*\$?\s*([\d,]+(?:\.\d{2})?)/i); o.value = g(/Appraised\s*Value:?\s*\$?\s*([\d,]+(?:\.\d{2})?)/i);
    o.program = g(/Loan\s*Program:?\s*([A-Za-z0-9 ().\/-]+?)(?=\s{2,}|\s+Purpose|\n|$)/i); o.purpose = g(/Purpose:?\s*(Purchase|Cash[- ]?Out\s*Refi\w*|Rate\/Term\s*Refi\w*|No\s*Cash[- ]Out\s*Refi\w*|Refinance)/i);
    o.occupancy = g(/Occupancy:?\s*(Primary\s*Residence|Second\s*Home|Investment\s*Property|Investment)/i).replace(/Primary\s*Residence/i, 'Primary Residence').replace(/Second\s*Home/i, 'Second Home');
    o.loanType = g(/Loan\s*Type:?\s*(FHA|VA|USDA|Conventional|Conv)\b/i); o.amort = g(/Amortization\s*Type:?\s*(Fixed|ARM|Adjustable)/i); o.term = g(/Term\s*\/\s*Due\s*In:?\s*(\d{2,3})/i);
    o.approved = g(/Approved:?\s*(\d{1,2}\/\d{1,2}\/\d{2,4})/i); o.mustClose = g(/Must\s*Close\s*By:?\s*(\d{1,2}\/\d{1,2}\/\d{2,4})/i); o.piti = g(/Proposed\s*PIT[I1l|]?:?\s*\$?\s*([\d,]+(?:\.\d{2})?)/i);
    o.impounds = g(/Impounds:?\s*(Not\s*Waived|Waived)/i); o.processor = g(/Processor:[ \t]*([A-Z][A-Za-z.'-]+(?:[ \t][A-Z][A-Za-z.'-]+){0,2})/);
    var pm = T.match(/Property:\s*([^\n]+?)\s*\n\s*([A-Za-z .'-]+,\s*[A-Z]{2}\s+\d{5})/); if (pm) { o.street = pm[1].replace(/\s{2,}.*$/, '').replace(/\s+(Note\s*Rate|Qual\s*Rate|Expires|Lock|Property\s*Type)\b.*$/i, '').trim(); var cz = pm[2].match(/^(.+?),\s*([A-Z]{2})\s+(\d{5})/); if (cz) { o.city = cz[1].trim(); o.state = cz[2]; o.zip = cz[3]; } }
    /* v57.3: the rest of the approval's first page, for the underwriting grid and the approval letter */
    var sc = T.match(/Credit\s*Scores:?[ \t]*(\d{3}(?:\s*,\s*\d{3}){0,2})/gi) || []; o.scores1 = (sc[0] || '').replace(/^Credit\s*Scores:?\s*/i, ''); o.scores2 = (sc[1] || '').replace(/^Credit\s*Scores:?\s*/i, '');
    var rt = T.match(/Front\s*\/\s*Back\s*Debt\s*Ratios:?\s*([\d.]+)\s*%\s*\/\s*([\d.]+)\s*%/i); if (rt) { o.ratioFront = rt[1]; o.ratioBack = rt[2]; }
    o.income = g(/Total\s*Income:?\s*\$?\s*([\d,]+\.\d{2})/i); o.obligations = g(/Total\s*Obligations:?\s*\$?\s*([\d,]+\.\d{2})/i); o.ltv = g(/LTV\s*\/\s*CLTV:?\s*([\d.]+)\s*%/i);
    o.propType = g(/Property\s*Type:?[ \t]*(\d\s*Units?|Condo\w*|Co-?op\w*|PUD|Manufactured)/i); o.units = g(/Units:?[ \t]*(\d)\b/i); o.docType = g(/Doc\s*Type:?[ \t]*([A-Za-z][A-Za-z ]{2,30}?)(?=[ \t]{2,}|\n|$)/i);
    o.impoundType = g(/Impound\s*Type:?[ \t]*([A-Za-z][A-Za-z ]{2,30}?)(?=[ \t]{2,}|\n|$)/i); o.qualRate = g(/Qual\s*Rate:?\s*([\d.]+)\s*%/i); o.lockExpires = g(/\bExpires:?\s*(\d{1,2}\/\d{1,2}\/\d{2,4})/i);
    o.underwriter = g(/Underwriter(?:\s*Name)?:[ \t]*([A-Z][A-Za-z.'-]+(?:[ \t][A-Z][A-Za-z.'-]+){0,2})/); o.lenderName = g(/\bLender:[ \t]*([A-Z][A-Za-z0-9&.,' -]{2,60}?)(?=[ \t]{2,}|\n|$)/);
    var lc = T.match(/Contact:[ \t]*(?!Contact\b)([A-Z][A-Za-z.'-]+(?:[ \t][A-Z][A-Za-z.'-]+){0,2})/g) || []; lc = lc.map(function (x) { return x.replace(/^Contact:\s*/, ''); }).filter(function (x) { return !/^Contact\b/.test(x); }); o.lenderContact = lc[lc.length - 1] || '';
    var ph = T.match(/Phone:[ \t]*(\(?\d{3}\)?[ -.]?\d{3}-\d{4})/g) || []; o.lenderPhone = (ph[ph.length - 1] || '').replace(/^Phone:\s*/, '');
    var fx = T.match(/Fax:[ \t]*(\(?\d{3}\)?[ -.]?\d{3}-\d{4})/g) || []; o.lenderFax = (fx[fx.length - 1] || '').replace(/^Fax:\s*/, '');
    /* 57.5: a scanned approval read with OCR comes out column by column - "Lender: / Contact: / Phone: / Loan #" and then
       the values, "Loan Program: / Purpose: / ..." and then the values. Fill what the label-value reading missed from the
       values' own shapes (only blanks are filled). */
    var hcut = T.search(/Prior\s*to\s*(?:Approval|Docs)\s*[({\[]/i);
    if (hcut < 0) { COND_HEAD_LOOSE.lastIndex = 0; var lh = COND_HEAD_LOOSE.exec(T); COND_HEAD_LOOSE.lastIndex = 0; if (lh) hcut = lh.index; }   /* 57.31: a garbled first heading */
    var head = hcut > 0 ? T.slice(0, hcut) : T;   /* page 1's own 'See Section 2' line is not the end of it */
    var Lns = head.split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
    var line = function (re) { for (var i = 0; i < Lns.length; i++) { var mm = Lns[i].match(re); if (mm) return mm[1] != null ? mm[1].trim() : mm[0].trim(); } return ''; };
    var CO = /^([A-Z][A-Za-z0-9&.,' -]{2,60}?(?:,?\s*(?:LLC|L\.L\.C\.|Inc\.?|Corp\.?|Corporation|Company|Co\.|Bank|N\.A\.|FSB|LP|Ltd\.?)))$/;
    if (!o.lenderName) o.lenderName = line(CO);
    var ad = Lns.slice(0, 4).map(function (l) { return l.match(/^(.+?\d.+?),\s*([A-Za-z .'-]+),?\s+([A-Z]{2})\s+(\d{5})(?:-\d{4})?$/); }).filter(Boolean)[0];
    if (ad) { o.companyAddr1 = ad[1].trim(); o.companyAddr2 = ad[2].trim() + ', ' + ad[3] + ' ' + ad[4]; }
    if (!o.loanNumber) o.loanNumber = line(/^(\d{9,12})$/) || g(/Loan\s*#\s*:?\s*\n(?:[^\n]*\n){0,8}?\s*(\d{9,12})\s*\n/);
    var pf = line(/^(\(?\d{3}\)?[ .-]?\d{3}-\d{4})\s+Fax:?\s*(\(?\d{3}\)?[ .-]?\d{3}-\d{4})$/); if (pf) { var pm2 = head.match(/(\(?\d{3}\)?[ .-]?\d{3}-\d{4})[ \t]+Fax:?[ \t]*(\(?\d{3}\)?[ .-]?\d{3}-\d{4})/); if (pm2) { o.lenderPhone = o.lenderPhone || pm2[1]; o.lenderFax = o.lenderFax || pm2[2]; } }
    var PERSON = /^([A-Z][a-z'.-]+(?: [A-Z][a-z'.-]*\.?)?(?: [A-Z][A-Za-z'.-]+){1,2})$/;
    if (!o.lenderContact && o.lenderName) {   /* the person named within three lines after the lender's name (not the first line of the page) */
      Lns.forEach(function (l, i) { if (o.lenderContact || i === 0 || l.indexOf(o.lenderName) < 0) return; for (var j = i + 1; j <= i + 3 && j < Lns.length; j++) { var cand = Lns[j].replace(/^Contact:?\s*/i, ''); if (PERSON.test(cand) && !/Underwriting|Borrower|Property|Processor|Approved/i.test(cand)) { o.lenderContact = cand; break; } } });
    }
    if (!o.approved) o.approved = g(/(\d{1,2}\/\d{1,2}\/\d{4})\W{0,8}Must\s*Close\s*By/i);
    if (!o.processor) {   /* names after the approval dates and before the property: underwriter then processor, or the processor alone */
      var ai = Lns.findIndex(function (l) { return /Must\s*Close\s*By/i.test(l); }), pi = Lns.findIndex(function (l, i) { return i > ai && /Subject\s*Property|^Property:/i.test(l); });
      var nm = ai >= 0 ? Lns.slice(ai + 1, pi > ai ? pi : ai + 6).filter(function (l) { return PERSON.test(l); }) : [];
      if (nm.length >= 2) { o.underwriter = o.underwriter || nm[0]; o.processor = nm[1]; } else if (nm.length === 1) o.processor = nm[0];
    }
    if (!o.program) o.program = line(/^((?:FHA|VA|USDA|Conv\w*|Fannie|Freddie|Jumbo|Non-?QM|HomeStyle|Home\s*Ready|Home\s*Possible)[^\n]{0,40}?\d{2}\s*Year\s*(?:Fixed|ARM)[^\n]{0,12})$/i) || line(/^(\d{2}\s*Year\s*(?:Fixed|ARM)[^\n]{0,20})$/i);
    if (!o.purpose) o.purpose = line(/^(Purchase|No\s*Cash-?\s*Out\s*Refi\w*|Cash-?\s*Out\s*Refi\w*|Rate\s*\/\s*Term\s*Refi\w*|Refinance|Construction(?:\s*-?\s*Perm\w*)?)$/i);
    if (!o.loanType) o.loanType = line(/^(FHA|VA|USDA|Conventional|Conv)$/i);
    if (!o.occupancy) o.occupancy = line(/^(Primary\s*Residence|Second\s*Home|Investment(?:\s*Property)?|Investor)$/i);
    if (!o.amort) o.amort = line(/^(Fixed|ARM|Adjustable)$/i);
    if (!o.term) o.term = line(/^(\d{3})\s*\/\s*\d{3}$/);
    if (!o.docType) o.docType = line(/^(Full\s*Doc\w*|Alt\w*\s*Doc\w*|Bank\s*Statement\w*|DSCR|Streamline\w*|Asset\s*Depletion)$/i);
    if (!o.impounds) o.impounds = line(/^(Not\s*Waived|Waived)$/i);
    if (!o.impoundType) o.impoundType = line(/^(Taxes\s*(?:and|&)\s*Insurance|Taxes\s*Only|Insurance\s*Only)$/i);
    if (o.lockExpires && !/\d/.test(o.lockExpires)) o.lockExpires = '';
    /* 57.8: NMLS numbers - "Sal Rizzolo, NMLS ID 1489171" (the loan officer) and "New American Funding, LLC, NMLS #6606" (the company) - and the
       underwriter's name when OCR puts it on the line after "Underwriter Name:" */
    var nm2, NM = /([A-Z][A-Za-z.'-]+(?:[ \t]+[A-Z][A-Za-z.'-]+){0,4})[,\s]+NMLS[ \t]*(?:ID|#|No\.?)?[ \t]*:?[ \t]*#?[ \t]*(\d{3,10})/g;
    while ((nm2 = NM.exec(T))) { var who = nm2[1].trim(), num = nm2[2];
      if (/\b(LLC|L\.L\.C|Inc|Corp|Corporation|Company|Bank|Mortgage|Funding|Lending|Financial|Bankers|Group)\b\.?$/i.test(who)) { if (!o.nmls) o.nmls = num; }
      else if (!o.loNmls && !/^(Telephone|Phone|Fax|Loan|Address)/i.test(who)) { o.loNmls = num; if (!o.loNmlsName && /^[A-Z][a-z]+ [A-Z]/.test(who)) o.loNmlsName = who.split(/\s+/).slice(-3).join(' '); } }
    if (!o.nmls) o.nmls = g(/Company[ \t]*NMLS[ \t]*(?:ID|#)?[ \t]*:?[ \t]*#?[ \t]*(\d{3,10})/i); if (!o.loNmls) o.loNmls = g(/(?:Loan[ \t]*Officer|LO|Originator)[ \t]*NMLS[ \t]*(?:ID|#)?[ \t]*:?[ \t]*#?[ \t]*(\d{3,10})/i);
    if (!o.underwriter) { var un = T.match(/Underwriter(?:\s*Name)?\s*:?\s*\n?\s*([A-Z][a-z'.-]+(?:\s[A-Z][a-z'.-]*\.?)?\s[A-Z][A-Za-z'.-]+)(?=\s*(?:\n|$|Date|Processor|Underwriter))/); if (un && !/^(Date|Processor|Signature|Approved)/.test(un[1])) o.underwriter = un[1].trim(); }
    var marks = [], m; COND_HEAD.lastIndex = 0; while ((m = COND_HEAD.exec(T))) marks.push({i: m.index, end: m.index + m[0].length, code: m[2].toUpperCase()});
    /* 57.31: headings OCR garbled, where no exact heading starts within them */
    COND_HEAD_LOOSE.lastIndex = 0; while ((m = COND_HEAD_LOOSE.exec(T))) { var mi = m.index, me = mi + m[0].length; if (!marks.some(function (k) { return k.i < me && k.end > mi; })) marks.push({i: mi, end: me, code: STAGE_OF(m[1], m[2])}); }
    marks.sort(function (a, b) { return a.i - b.i; });
    marks.forEach(function (k, n) {
      var chunk = T.slice(k.end, n + 1 < marks.length ? marks[n + 1].i : T.length)
        .replace(/Underwriting\s*Conditional\s*Approval\s*p\d+[^\n]*/gi, '').replace(/Section\s*2\s*[-–]\s*Underwriting\s*Conditions/gi, '');
      var items = chunk.split(/\n\s*[-–—_~=]{1,3}\s*(?=\n|$)/);
      /* conditions whose separator line was lost in OCR: split again where a new "Category -" starts a line or follows a closing asterisk */
      /* 57.31: OCR also puts a quote, a dot or a comma before the category, and reads its dash as ~ */
      var SPLIT = /(?:\n|\*\s+)(?=["“”'‘’`.,]?\s*(?:FHA\s*203\s*\(?k\)?|FHA|VA|USDA|Conv(?:entional)?|Assets|Credit|Income|Property|Title|Legal|Approval|Disclosures|Escrow\s*\/\s*Closing\s*Agent|Closing\s*Agent|Funder\s*Task|FUNDER\s*TO\s*CLEAR\s*PTD|Post\s*Closer|Closing)\s*[-–—~:]\s)/;
      items = [].concat.apply([], items.map(function (it) { return it.split(SPLIT); }));
      items.forEach(function (it) {
        var t = it.replace(/\s*\n\s*/g, ' ').replace(/\s+\*+\s*$/, '').replace(/\s{2,}/g, ' ').trim().replace(/^[-–—*"“”'‘’`.,\s]+/, '');
        if (t.length < 8 || /^[A-Za-z0-9 \/&().]{1,40}\s*[-–—~]\s*\*?$/.test(t)) return;
        var cm = t.match(/^([A-Za-z0-9][A-Za-z0-9 /&().]{1,40}?)\s*[-–—~]\s+(.+)$/), cat = cm ? cm[1].trim() : '', body = cm ? cm[2].trim() : t;
        if (!body || /^\*?$/.test(body)) return;
        body = body.replace(/^\*+\s*/, '');
        var internal = /^(Funder|FUNDER|Post\s*Closer|Approval|Disclosures)/i.test(cat) || /^(Underwriter|Underwriters|Funder|UW\b|Reno\s*Funder|Processor\s*Cert)/i.test(body) || /\bby\s+U\/W\b|\bUnderwriter\s+to\b/i.test(body);
        o.conds.push({id: uid(), stage: k.code, group: k.code === 'AC' || k.code === 'PTF' || k.code === 'PTP' ? 'closing' : 'prior', cat: cat, text: body, on: !internal && k.code !== 'PTP', src: k.code});
      });
    });
    return o;
  }
  /* 57.5: your details - kept in this browser and offered on every commitment letter (and the CPA / LOX letters): the
     company, NMLS numbers, mortgagee clause, loan officer, processor and underwriter contacts. Typing in any of these saves
     it; a new letter or a read approval fills the blanks from it; every value used before is offered as a suggestion. */
  var PROFILE_KEYS = ['company', 'short', 'nmls', 'companyAddr1', 'companyAddr2', 'phone', 'mortgagee', 'lo', 'loNmls', 'loPhone', 'loEmail', 'processor', 'procPhone', 'procEmail', 'underwriter', 'lenderPhone', 'lenderFax'];
  var PKEY = 'mt.build.profile.v1', HKEY = 'mt.build.history.v1';
  function profile() { try { return JSON.parse(localStorage.getItem(PKEY) || '{}') || {}; } catch (e) { return {}; } }
  var HIST_ONLY = ['prepName', 'cred', 'firm', 'firmAddr1', 'firmAddr2', 'firmPhone', 'firmFax', 'firmEmail', 'firmWeb', 'license', 'ptin', 'lender'];
  function profileSave(k, v) {
    var inP = PROFILE_KEYS.indexOf(k) >= 0; if (!inP && HIST_ONLY.indexOf(k) < 0) return; v = String(v == null ? '' : v).trim();
    if (inP) try { var P = profile(); if (v) P[k] = v; localStorage.setItem(PKEY, JSON.stringify(P)); } catch (e) {}
    if (!v || v.length < 2) return;
    try { var H = JSON.parse(localStorage.getItem(HKEY) || '{}') || {}; var L = (H[k] || []).filter(function (x) { return x !== v; }); L.unshift(v); H[k] = L.slice(0, 10); localStorage.setItem(HKEY, JSON.stringify(H)); } catch (e) {}
  }
  function hist(k) { try { var H = JSON.parse(localStorage.getItem(HKEY) || '{}') || {}; return H[k] || []; } catch (e) { return []; } }
  /* the processor's phone and email go with the processor: fill them only when the name matches the saved one */
  function profileFill(s) {
    var P = profile();
    PROFILE_KEYS.forEach(function (k) { if (!String(s[k] || '').trim() && P[k] && !/^proc(Phone|Email)$/.test(k)) s[k] = P[k]; });
    if (P.processor && (!s.processor || s.processor === P.processor)) { if (!s.procPhone) s.procPhone = P.procPhone || ''; if (!s.procEmail) s.procEmail = P.procEmail || ''; }
    return s;
  }
  function applyApproval(o) {
    var s = drafts.commit, set = function (k, v) { if (v) s[k] = v; };
    if (o.b1) s.borrowers = [{name: o.b1}].concat(o.b2 ? [{name: o.b2}] : []);
    set('loanNumber', o.loanNumber); set('amount', o.amount && N(o.amount).toFixed(2)); set('rate', o.rate); set('price', o.price && N(o.price).toFixed(2)); set('value', o.value && N(o.value).toFixed(0));
    set('purpose', o.purpose && (/purchase/i.test(o.purpose) ? 'Purchase' : /no\s*cash/i.test(o.purpose) ? 'Rate/Term Refinance' : /cash/i.test(o.purpose) ? 'Cash-Out Refinance' : 'Refinance')); set('occupancy', o.occupancy && (/second/i.test(o.occupancy) ? 'Second Home' : /invest/i.test(o.occupancy) ? 'Investment' : 'Primary Residence'));
    set('term', o.term); set('pitia', o.piti && N(o.piti).toFixed(2)); set('processor', o.processor);
    if (o.mustClose) s.expires = iso(parseDate(o.mustClose)); if (o.approved) s.date = iso(parseDate(o.approved));
    var prog = (o.program || '') + ' ' + (o.loanType || ''); s.loanType = /203\s*\(?k/i.test(prog) ? 'FHA 203(k) Fixed Rate' : /homestyle/i.test(prog) ? 'Fannie Mae HomeStyle' : /\bfha\b/i.test(prog) ? 'FHA Fixed Rate' : /\bva\b/i.test(prog) ? 'VA Fixed Rate' : /usda/i.test(prog) ? 'USDA Fixed Rate' : /arm|adjust/i.test((o.amort || '') + prog) ? 'Adjustable Rate' : 'Fixed Rate';
    if (o.impounds) s.escrow = !/^waived/i.test(o.impounds);
    ['scores1', 'scores2', 'ratioFront', 'ratioBack', 'ltv', 'qualRate', 'underwriter', 'lenderPhone', 'lenderFax'].forEach(function (k) { set(k, o[k]); });
    set('income', o.income && N(o.income).toFixed(2)); set('obligations', o.obligations && N(o.obligations).toFixed(2)); set('propType', o.propType && o.propType.replace(/^(\d)\s*Units?$/i, function (x, d) { return d + (d === '1' ? ' Unit' : ' Units'); })); set('units', o.units);
    set('docType', o.docType && o.docType.replace(/FullDocumentation/i, 'Full Documentation')); set('impoundType', o.impoundType); if (o.lockExpires) s.lockExpires = iso(parseDate(o.lockExpires));
    if (o.program) s.program = o.program; if (o.lenderName) s.company = o.lenderName; if (o.companyAddr1) { s.companyAddr1 = o.companyAddr1; s.companyAddr2 = o.companyAddr2; }
    if (o.lenderContact) s.lo = o.lenderContact; if (o.lenderPhone && !s.loPhone) s.loPhone = o.lenderPhone; if (o.lenderPhone && !s.phone) s.phone = o.lenderPhone;
    if (o.nmls) s.nmls = o.nmls; if (o.loNmls) s.loNmls = o.loNmls; if (o.loNmlsName && !o.lenderContact) s.lo = o.loNmlsName; if (o.underwriter) s.underwriter = o.underwriter;
    profileFill(s);
    if (o.street) { s.address = o.street; s.city = o.city || s.city; s.state = stateName(o.state || s.state); s.zip = o.zip || s.zip; }
    if (o.amount && o.rate && o.term) { var L = N(o.amount), r = N(o.rate) / 1200, n = N(o.term); if (L && r && n) s.payment = (L * r / (1 - Math.pow(1 + r, -n))).toFixed(2); }
    if (o.conds.length) s.conditions = o.conds.concat(s.conditions.filter(function (c) { return c.lib; }));
    return o;
  }

  /* ============================================= MI & RENOVATION FEE WORKSHEET */
  function fhaAnnual(base, ltv, termMonths) {
    var big = base > 726200;
    if (termMonths > 180) return big ? (ltv > .95 ? .0075 : .007) : (ltv > .95 ? .0055 : .005);
    return big ? (ltv > .9 ? .0065 : ltv > .78 ? .004 : .0015) : (ltv > .9 ? .004 : .0015);
  }
  B.mi = {
    label: 'MI & renovation fees', sub: 'PMI, FHA MIP, draw fees',
    init: function () {
      var f = file(), a = f.inputs || {}, d = a.draws || {}, r = a.reno || {};
      return {program: /fha/i.test(f.program) ? 'FHA' : /\bva\b/i.test(f.program) ? 'VA' : 'Conventional', price: f.price || '', value: f.value || f.price || '', ltvValue: f.outputs && f.outputs.loan && f.renovation ? N(f.outputs.loan.valueBasis).toFixed(2) : '', downPct: f.downPct ? (f.downPct * 100).toFixed(2) : '3.5', base: f.base ? f.base.toFixed(2) : '', termYears: String(f.term || 30),
        ufmip: '1.75', miRate: f.miRate ? (f.miRate * 100).toFixed(3) : '', fico: '', renoOn: !!f.renovation, renoProgram: /fha/i.test(f.program) ? '203k' : 'homestyle', renoCost: N(r.baseCost) || '', contingency: r.contingencyPct != null ? (N(r.contingencyPct) * 100).toString() : '10',
        draws: N(d.manualDrawCount) || 5, feePerDraw: N(d.inspectionFeePerDraw) || (/fha/i.test(f.program) ? 375 : 150), titlePerDraw: N(d.titleFeePerDraw) || 75, inspTotal: r.syncDrawFees === false && r.inspectionFees != null ? N(r.inspectionFees) : '', titleTotal: r.syncDrawFees === false && r.titleUpdateFees != null ? N(r.titleUpdateFees) : '', consultant: N(r.consultant) || '', permits: N(r.permits) || '', architect: N(r.architectural) || '', reserveMonths: N(r.paymentReserveMonths) || 0, payment: f.payment ? f.payment.toFixed(2) : ''};
    },
    calc: function (s) {
      var price = N(s.price), value = N(s.value) || price, basis = N(s.ltvValue) || Math.min(price || value, value || price), base = N(s.base) || basis * (1 - N(s.downPct) / 100), ltv = basis ? base / basis : 0, n = N(s.termYears) * 12, fha = /fha|203/i.test(s.program || ''), va = /\bva\b/i.test(s.program || '');
      var up = fha ? base * N(s.ufmip) / 100 : 0, total = base + up, rate = N(s.miRate) / 100 || (fha ? fhaAnnual(base, ltv, n) : 0);
      var miBase = base * rate / 12, miTotal = total * rate / 12;
      var cost = N(s.renoCost), cont = cost * N(s.contingency) / 100, insp = s.inspTotal !== '' && s.inspTotal != null ? N(s.inspTotal) : N(s.draws) * N(s.feePerDraw), title = s.titleTotal !== '' && s.titleTotal != null ? N(s.titleTotal) : N(s.draws) * N(s.titlePerDraw);
      /* 203(k) supplemental origination: greater of $350 or 1.5% of the rehabilitation costs (the Loan Suite's subtotal, before this fee) */
      var supp = s.renoProgram === '203k' ? Math.max(350, (cost + cont + insp + title + N(s.consultant) + N(s.permits) + N(s.architect)) * .015) : 0;
      var reserve = N(s.payment) * N(s.reserveMonths), renoTotal = s.renoOn ? cost + cont + insp + title + supp + N(s.consultant) + N(s.permits) + N(s.architect) + reserve : 0;
      return {base: base, ltv: ltv, up: up, total: total, rate: rate, miBase: miBase, miTotal: miTotal, fha: fha, va: va, cost: cost, cont: cont, insp: insp, title: title, supp: supp, reserve: reserve, renoTotal: renoTotal,
        drop: fha ? (ltv <= .9 ? 'Annual MIP ends after 11 years (LTV 90% or less at origination)' : 'Annual MIP for the life of the loan (LTV over 90%)') : va ? 'VA loans have no monthly mortgage insurance' : ltv > .8 ? 'Borrower may request removal at 80% of original value; automatic at 78%' : 'No mortgage insurance at 80% LTV or less'};
    },
    form: function () {
      var b = 'mi', s = drafts[b];
      return dropZone('mifile', 'Drop an MI quote, Loan Estimate, fee sheet or renovation budget', 'Reads the price, value, loan amount, term, MI or MIP rate, UFMIP, renovation cost, contingency, draws and fees.') +
        '<fieldset><legend>Loan</legend><div class="g">' + field(b, 'program', 'Program', {list: ['FHA', 'FHA 203(k)', 'Conventional', 'HomeStyle', 'VA', 'USDA']}) + field(b, 'termYears', 'Term (years)') + field(b, 'price', 'Purchase price', {type: 'money'}) + field(b, 'value', 'Appraised / as-is value', {type: 'money'}) + field(b, 'ltvValue', 'Value for LTV (renovation: value basis; blank = lower of price and value)', {type: 'money', wide: 1}) +
        field(b, 'downPct', 'Down payment (%)', {type: 'pct'}) + field(b, 'base', 'Base loan (blank = price less down)', {type: 'money'}) + field(b, 'ufmip', 'UFMIP (%) - FHA only', {type: 'pct'}) +
        field(b, 'miRate', 'Annual MIP / PMI (%) - FHA blank uses the HUD table', {type: 'pct'}) + field(b, 'payment', 'Monthly payment (for reserves)', {type: 'money'}) + '</div></fieldset>' +
        '<fieldset><legend>Renovation</legend><div class="g">' + field(b, 'renoOn', 'Renovation loan', {type: 'check', wide: 1}) + field(b, 'renoProgram', 'Renovation program', {type: 'select', options: [['203k', 'FHA 203(k)'], ['homestyle', 'Fannie Mae HomeStyle']]}) + field(b, 'renoCost', 'Renovation / contractor cost', {type: 'money'}) +
        field(b, 'contingency', 'Contingency (%)', {type: 'pct'}) + field(b, 'draws', 'Number of draws') + field(b, 'feePerDraw', 'Inspection fee per draw', {type: 'money'}) + field(b, 'titlePerDraw', 'Title update per draw', {type: 'money'}) + field(b, 'inspTotal', 'Inspection fees total (blank = draws x fee)', {type: 'money'}) + field(b, 'titleTotal', 'Title updates total (blank = draws x fee)', {type: 'money'}) + field(b, 'consultant', 'Consultant fee', {type: 'money'}) +
        field(b, 'permits', 'Permits', {type: 'money'}) + field(b, 'architect', 'Architect / engineer', {type: 'money'}) + field(b, 'reserveMonths', 'Payment reserve (months)') + '</div><p class="note">Inspection fee per draw: HomeStyle $150, FHA 203(k) $375. Changing the program here does not change the Loan Suite.</p></fieldset><div id="mtBmi"></div>';
    },
    side: function () { var c = B.mi.calc(drafts.mi), el = $('mtBmi'); if (el) el.innerHTML = '<div class="kv"><span>Base loan / LTV</span><b>' + usd(c.base) + ' / ' + pct(c.ltv) + '</b>' + (c.fha ? '<span>UFMIP</span><b>' + usd(c.up) + '</b><span>Total loan</span><b>' + usd(c.total) + '</b>' : '') + '<span>Annual MI rate</span><b>' + pct(c.rate, 3) + '</b><span>Monthly MI on the base loan</span><b>' + usd(c.miBase) + '</b>' + (c.fha ? '<span>Monthly MI on the total loan</span><b>' + usd(c.miTotal) + '</b>' : '') + (drafts.mi.renoOn ? '<span>Renovation total financed</span><b>' + usd(c.renoTotal) + '</b>' : '') + '</div>'; },
    doc: function (s) {
      var c = B.mi.calc(s), row = function (l, v, n) { return '<tr><td>' + l + '</td><td class="n">' + v + '</td><td class="nt">' + (n || '') + '</td></tr>'; };
      var mi = '<h2>' + (c.fha ? 'FHA mortgage insurance premium' : c.va ? 'VA - no mortgage insurance' : 'Private mortgage insurance') + '</h2><table>' + row('Purchase price', usd(s.price)) + row('Appraised / as-is value', usd(s.value)) + row('Base loan amount', usd(c.base), 'Loan-to-value ' + pct(c.ltv)) +
        (c.fha ? row('Upfront MIP (' + esc(s.ufmip) + '%)', usd(c.up), 'Financed into the loan') + row('Total loan amount', usd(c.total)) : '') +
        row('Annual ' + (c.fha ? 'MIP' : 'PMI') + ' rate', pct(c.rate, 3), c.fha && !N(s.miRate) ? 'HUD table for a ' + esc(s.termYears) + '-year term, base loan ' + (c.base > 726200 ? 'over' : 'up to') + ' $726,200' : 'Entered') +
        row('Monthly ' + (c.fha ? 'MIP' : 'PMI') + ' on the base loan', usd(c.miBase), '') + (c.fha ? row('Monthly MIP on the total loan', usd(c.miTotal), 'Some lenders figure the first year on the balance including financed UFMIP') : '') + row('Duration', '', esc(c.drop)) + '</table>';
      var reno = s.renoOn ? '<h2>Renovation fees - ' + (s.renoProgram === '203k' ? 'FHA 203(k)' : 'Fannie Mae HomeStyle') + '</h2><table>' + row('Renovation / contractor cost', usd(c.cost)) + row('Contingency (' + esc(s.contingency) + '%)', usd(c.cont)) +
        row('Draw inspection fees', usd(c.insp), N(s.inspTotal) || s.inspTotal === 0 ? 'Entered total' : esc(s.draws) + ' draws x ' + usd(s.feePerDraw) + ' (HomeStyle $150, FHA $375 per draw)') + row('Title update fees', usd(c.title), N(s.titleTotal) || s.titleTotal === 0 ? 'Entered total' : esc(s.draws) + ' draws x ' + usd(s.titlePerDraw)) +
        (s.renoProgram === '203k' ? row('Supplemental origination fee', usd(c.supp), 'Greater of $350 or 1.5% of the rehabilitation costs') : '') + (N(s.consultant) ? row('Consultant fee', usd(s.consultant)) : '') + (N(s.permits) ? row('Permits', usd(s.permits)) : '') + (N(s.architect) ? row('Architect / engineer', usd(s.architect)) : '') +
        (c.reserve ? row('Mortgage payment reserve', usd(c.reserve), esc(s.reserveMonths) + ' months x ' + usd(s.payment)) : '') + '<tr class="t"><td>Total renovation amount</td><td class="n">' + usd(c.renoTotal) + '</td><td></td></tr></table>' : '';
      return page('cal', '<h1>Mortgage Insurance & Renovation Fees</h1><p class="sub">' + esc(s.program) + ' &middot; ' + esc(s.termYears) + '-year term &middot; prepared ' + esc(longDate(iso())) + '</p>' + mi + reno + '<p class="sub" style="margin-top:20px">Estimates for planning. Confirm mortgage insurance with the MI certificate or the FHA case, and renovation fees with the lender\'s fee sheet.</p>', '.pg{padding:.6in .7in}h1{font-size:18pt;margin:0;color:#1f3a5f}h2{font-size:12pt;color:#1f3a5f;border-bottom:2px solid #1f3a5f;padding-bottom:3px;margin:20px 0 6px}.sub{font-size:9.5pt;color:#555;margin:4px 0}table{width:100%;border-collapse:collapse;font-size:10.5pt}td{padding:4px 6px;border-bottom:1px solid #e1e6ee;vertical-align:top}.n{text-align:right;white-space:nowrap;width:1.4in;font-weight:600}.nt{font-size:9pt;color:#555;width:3.1in}tr.t td{border-top:2px solid #1f3a5f;font-weight:700}');
    }
  };

  /* ===================================================================== LOGO */
  /* a logo is resized in the browser and kept with the draft; the last one uploaded is offered to the other builders */
  var LOGO_KEY = 'mt.builder.logo';
  function savedLogo() { try { return localStorage.getItem(LOGO_KEY) || ''; } catch (e) { return ''; } }
  function logoBlock(b) {
    var s = drafts[b], other = savedLogo();
    return '<fieldset><legend>Logo</legend><div class="row">' + (s.logo ? '<img src="' + s.logo + '" alt="Current logo" style="max-height:52px;max-width:200px;background:#fff;padding:4px;border-radius:6px">' : '<span class="note" style="margin:0">No logo on this document.</span>') +
      '<label class="btn">' + (s.logo ? 'Replace logo' : 'Upload logo') + '<input type="file" accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml" data-a="logo" data-b="' + b + '" aria-label="Upload a logo"></label>' +
      (s.logo ? '<button type="button" class="x" data-a="logoRm" data-b="' + b + '">Remove</button>' : other ? '<button type="button" class="btn" data-a="logoReuse" data-b="' + b + '">Use the last logo uploaded</button>' : '') + '</div>' +
      (s.logo ? '<div class="g" style="margin-top:8px">' + field(b, 'logoSize', 'Logo size', {type: 'select', options: [['36', 'Small'], ['52', 'Medium'], ['72', 'Large'], ['96', 'Extra large']]}) + field(b, 'logoPos', 'Placement', {type: 'select', options: [['left', 'Left of the name'], ['center', 'Centered above'], ['right', 'Top right']]}) + '</div>' : '') +
      '<p class="note">PNG, JPG, GIF, WebP or SVG. It is resized and kept in this browser with the draft.</p></fieldset>';
  }
  function loadLogo(b, fl) {
    var svg = /svg/i.test(fl.type) || /\.svg$/i.test(fl.name || '');
    if (!drafts[b] || !(/^image\//.test(fl.type) || svg)) { say('Choose an image file for the logo - PNG, JPG, GIF, WebP or SVG.'); return; }
    var rd = new FileReader();
    rd.onload = function () {
      var img = new Image();
      if (svg) { var t = String(rd.result), vb = t.match(/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i); if (vb && !/<svg[^>]*\swidth\s*=\s*["'][\d.]+(px)?["']/i.test(t)) { var k0 = 640 / +vb[1]; t = t.replace(/<svg\b/i, '<svg width="' + Math.round(+vb[1] * k0) + '" height="' + Math.round(+vb[2] * k0) + '"'); } rd.svgSrc = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t); }
      img.onload = function () {
        var w = img.naturalWidth || 600, h = img.naturalHeight || 200, k = Math.min(1, 640 / w, 320 / h), cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k)); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        var url = cv.toDataURL('image/png'); if (url.length > 350000) { var c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height; var x = c2.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c2.width, c2.height); x.drawImage(cv, 0, 0); url = c2.toDataURL('image/jpeg', .9); }
        drafts[b].logo = url; if (!drafts[b].logoSize) drafts[b].logoSize = '52'; if (!drafts[b].logoPos) drafts[b].logoPos = 'left';
        try { localStorage.setItem(LOGO_KEY, url); } catch (e) {}
        persist(); renderForm(); refresh(true);
      };
      img.onerror = function () { say('That image could not be read - try a PNG or JPG.'); };
      img.src = rd.svgSrc || rd.result;
    };
    if (svg) rd.readAsText(fl); else rd.readAsDataURL(fl);
  }
  function logoImg(s) { return s.logo ? '<img class="lg" src="' + s.logo + '" alt="" style="height:' + (N(s.logoSize) || 52) + 'px">' : ''; }
  /* a header with the logo where the user placed it: left of the name, centered above, or top right */
  function logoHead(s, left, right, cls) {
    var im = logoImg(s), pos = s.logoPos || 'left'; if (pos === 'center' && / m\b/.test(' ' + cls)) pos = 'left';
    if (!im) return '<div class="' + cls + '"><div>' + left + '</div><div>' + right + '</div></div>';
    if (pos === 'center') return '<div class="lgc">' + im + '</div><div class="' + cls + '"><div>' + left + '</div><div>' + right + '</div></div>';
    if (pos === 'right') return '<div class="' + cls + '"><div>' + left + '</div><div style="text-align:right">' + im.replace('class="lg"', 'class="lg" style="margin-left:auto;margin-bottom:6px;height:' + (N(s.logoSize) || 52) + 'px"') + right + '</div></div>';
    return '<div class="' + cls + '"><div class="lgrow">' + im + '<div>' + left + '</div></div><div>' + right + '</div></div>';
  }
  var CSS_LOGO = '.lg{display:block;max-width:2.8in;object-fit:contain}.lgc{text-align:center;margin:0 0 8px}.lgc .lg{margin:0 auto}.lgrow{display:flex;gap:12px;align-items:center}';

  /* ============================================================ PAY STATEMENT */
  /* Moved here from the Income Calculator's Documents tab (55.x). Withholding: IRS Pub 15-T annualised percentage method;
     New York State, NYC and Yonkers annual tables; NY SDI and Paid Family Leave. Every rate is editable - the tables change each January. */
  var PAY_PPY = {Weekly: 52, 'Bi-Weekly': 26, 'Semi-Monthly': 24, Monthly: 12};
  var FED_SD = {single: 16100, mfj: 32200, hoh: 24150};
  var FED_BR = {single: [[0, .10], [12400, .12], [50400, .22], [105700, .24], [201775, .32], [256225, .35], [640600, .37]],
    mfj: [[0, .10], [24800, .12], [100800, .22], [211400, .24], [403550, .32], [512450, .35], [768700, .37]],
    hoh: [[0, .10], [17700, .12], [67450, .22], [105700, .24], [201750, .32], [256200, .35], [640600, .37]]};
  var NY_SD = {single: 8000, mfj: 16050};
  var NY_BR = {single: [[0, .04], [8500, .045], [11700, .0525], [13900, .055], [80650, .06], [215400, .0685], [1077550, .0965], [5000000, .103], [25000000, .109]],
    mfj: [[0, .04], [17150, .045], [23600, .0525], [27900, .055], [161550, .06], [323200, .0685], [2155350, .0965], [5000000, .103], [25000000, .109]]};
  var NYC_BR = {single: [[0, .03078], [12000, .03762], [25000, .03819], [50000, .03876]], mfj: [[0, .03078], [21600, .03762], [45000, .03819], [90000, .03876]]};
  var YONKERS = .1675;
  function bracketTax(income, table, div) { var d = div || 1, inc = Math.max(0, income), tax = 0; for (var i = table.length - 1; i >= 0; i--) { var floor = table[i][0] / d; if (inc > floor) { tax += (inc - floor) * table[i][1]; inc = floor; } } return tax; }
  var PAY_STYLES = [['classic', 'Classic earnings statement - framed sections'], ['modern', 'Modern - color header, cards and net pay panel'], ['compact', 'Compact stub - half page, earnings beside deductions'], ['statement', 'Earnings statement - two columns, this period and the year to date as their own tables (DRAFT watermark)']];
  B.pay = {
    label: 'Pay statement', sub: 'Withholding, YTD, logo',
    init: function () {
      var S = G('S'), w = S && S.w2 && S.w2[0] || {}, f = file(), end = new Date(); end.setHours(0, 0, 0, 0);
      var start = new Date(end); start.setDate(end.getDate() - 13); var pay = new Date(end); pay.setDate(end.getDate() + 5);
      var hourly = /hour/i.test(w.freq || '') || !w.freq;
      return {style: 'classic', logo: savedLogo(), logoSize: '52', logoPos: 'left', empName: w.employer || '', empAddr: '', empEin: '', empPhone: '',
        eeName: (S && S.b1) || f.borrowers[0] || '', eeAddr: '', eeSsn: '', eeId: '', dept: '', freq: hourly ? 'Bi-Weekly' : (PAY_PPY[w.freq] ? w.freq : 'Bi-Weekly'), payType: hourly ? 'hourly' : 'salary',
        rate: hourly && N(w.rate) ? String(N(w.rate)) : '', salary: !hourly && N(w.rate) ? String(N(w.rate) * (PAY_PPY[w.freq] || 26)) : '', hours: hourly && N(w.hours) ? String(N(w.hours) * 2) : '80',
        pStart: dateFromPicker(iso(start)), pEnd: dateFromPicker(iso(end)), payDate: dateFromPicker(iso(pay)), periodNo: '', checkNo: '', deposit: '',
        otHrs: '', otMult: '1.5', dtHrs: '', ptoHrs: '', holHrs: '', earn: [],
        fedFiling: 'single', fedStep2: false, fedCredit: '', fedOtherInc: '', fedDed: '', fedExtra: '',
        state: 'NY', nyFiling: 'single', nyAllow: '0', nyExtra: '', locality: 'none', nycAllow: '0', otherState: '', otherRate: '', otherSdiPct: '', otherSdiLbl: 'State disability',
        k401: '', med: '', hsa: '', fsa: '', post: [], ytdMode: 'auto', ytdBase: '', ytdOt: '', ytdComm: '', ytdBonus: '', ytdOther: '', loc: '', jobTitle: '', acctType: 'Checking', benefits: [], timeOff: [], empDba: '', deposits: [], taxMode: 'auto', taxLines: [], k401Py: '', medPy: '', hsaPy: '', fsaPy: '', fedTaxOv: '', ytdFedTaxOv: '', ytdNetOv: '',
        rSs: '6.2', rSsCap: '184500', rMedi: '1.45', rMediAdd: '0.9', rMediAddOver: '200000', rSdiPct: '0.5', rSdiWeekCap: '0.60', rPflPct: '0.388', rPflCap: '354.53'};
    },
    ppy: function (s) { return PAY_PPY[s.freq] || 26; },
    period: function (s) { if (N(s.periodNo)) return Math.max(1, Math.min(B.pay.ppy(s), Math.round(N(s.periodNo)))); var d = parseDate(s.payDate) || parseDate(s.pEnd); if (!d) return 1; var day = Math.round((d - new Date(d.getFullYear(), 0, 1)) / 864e5) + 1; return Math.max(1, Math.min(B.pay.ppy(s), Math.round(day / (365 / B.pay.ppy(s))))); },
    calc: function (s) {
      /* 57.56: what is typed for the earnings statement layout (units, taxes from a stub, plan year, more deposit accounts, printed
         totals) counts only on that layout; the other three stay as worked out */
      var st8 = s.style === 'statement', typed = function (v) { return v != null && String(v).trim() !== ''; };
      var ppy = B.pay.ppy(s), per = B.pay.period(s), prior = per - 1, hrs = N(s.hours), sal = s.payType === 'salary';
      var perPeriod = sal ? N(s.salary) / ppy : N(s.rate) * hrs, hourly = sal ? (hrs ? perPeriod / hrs : N(s.salary) / 2080) : N(s.rate);
      var ptoH = N(s.ptoHrs) + N(s.holHrs), pto = hourly * ptoH, regular = sal ? Math.max(0, perPeriod - pto) : perPeriod;
      var ot = hourly * (N(s.otMult) || 1.5) * N(s.otHrs), dt = hourly * 2 * N(s.dtHrs);
      var kind = function (l) { return /commiss/i.test(l) ? 'comm' : /bonus/i.test(l) ? 'bonus' : 'other'; };
      var E = [{k: 'base', lbl: sal ? 'Salary' : 'Regular', hrs: sal ? (hrs ? hrs - ptoH : null) : hrs, rate: sal ? null : hourly, amt: regular}];
      if (ptoH) E.push({k: 'base', lbl: 'PTO / Holiday', hrs: ptoH, rate: hourly, amt: pto});
      if (N(s.otHrs)) E.push({k: 'ot', lbl: 'Overtime', hrs: N(s.otHrs), rate: hourly * (N(s.otMult) || 1.5), amt: ot});
      if (N(s.dtHrs)) E.push({k: 'ot', lbl: 'Double Time', hrs: N(s.dtHrs), rate: hourly * 2, amt: dt});
      (s.earn || []).forEach(function (e) { if (N(e.amt)) E.push({k: kind(e.label || ''), lbl: e.label || 'Other Earnings', hrs: null, rate: null, amt: N(e.amt), units: st8 && typed(e.units) ? N(e.units) : null}); });
      var gross = E.reduce(function (t, r) { return t + r.amt; }, 0);
      var k401 = N(s.k401), s125 = N(s.med) + N(s.hsa) + N(s.fsa), fedTaxable = Math.max(0, gross - k401 - s125), ficaTaxable = Math.max(0, gross - s125);
      var div = s.fedStep2 ? 2 : 1, filing = FED_SD[s.fedFiling] ? s.fedFiling : 'single';
      var fedAnnual = Math.max(0, bracketTax(fedTaxable * ppy + N(s.fedOtherInc) - N(s.fedDed) - FED_SD[filing] / div, FED_BR[filing], div) - N(s.fedCredit));
      var fedWH = fedAnnual / ppy + N(s.fedExtra);
      var ssWage = Math.min(ficaTaxable, Math.max(0, N(s.rSsCap) - ficaTaxable * prior)), ss = ssWage * N(s.rSs) / 100, medi = ficaTaxable * N(s.rMedi) / 100;
      if (ficaTaxable * per > N(s.rMediAddOver)) medi += Math.min(ficaTaxable, ficaTaxable * per - N(s.rMediAddOver)) * N(s.rMediAdd) / 100;
      var taxes = [{lbl: 'Federal Income Tax', amt: fedWH}, {lbl: 'Social Security (OASDI)', amt: ss}, {lbl: 'Medicare', amt: medi}];
      if (s.state === 'NY') {
        var nf = NY_SD[s.nyFiling] ? s.nyFiling : 'single', nyTax = bracketTax(Math.max(0, fedTaxable * ppy - NY_SD[nf] - 1000 * N(s.nyAllow)), NY_BR[nf]) / ppy + N(s.nyExtra);
        taxes.push({lbl: 'NY State Income Tax', amt: nyTax});
        if (s.locality === 'nyc') taxes.push({lbl: 'NYC Resident Tax', amt: bracketTax(Math.max(0, fedTaxable * ppy - 1000 * N(s.nycAllow)), NYC_BR[nf]) / ppy});
        if (s.locality === 'yonkers') taxes.push({lbl: 'Yonkers Resident Tax', amt: nyTax * YONKERS});
        var weeks = 52 / ppy; taxes.push({lbl: 'NY Disability (SDI)', amt: Math.min(gross * N(s.rSdiPct) / 100, N(s.rSdiWeekCap) * weeks)});
        taxes.push({lbl: 'NY Paid Family Leave', amt: Math.min(gross * N(s.rPflPct) / 100, Math.max(0, N(s.rPflCap) - gross * N(s.rPflPct) / 100 * prior))});
      } else if (s.state === 'other') {
        if (N(s.otherRate)) taxes.push({lbl: (s.otherState ? stateAbbr(s.otherState) + ' ' : 'State ') + 'Income Tax', amt: fedTaxable * N(s.otherRate) / 100});
        if (N(s.otherSdiPct)) taxes.push({lbl: s.otherSdiLbl || 'State disability', amt: gross * N(s.otherSdiPct) / 100});
      }
      /* the taxes as typed from a stub replace the worked-out ones, and the net pay follows; a blank year to date is this period x the period number */
      var tLines = st8 && s.taxMode === 'manual' ? (s.taxLines || []).filter(function (r) { return r && (String(r.label || '').trim() || typed(r.amt) || typed(r.ytd)); }) : [];
      if (tLines.length) taxes = tLines.map(function (r) { return {lbl: String(r.label || '').trim() || 'Tax', amt: N(r.amt), ytdTyped: typed(r.ytd) ? N(r.ytd) : null}; });
      var preList = [[k401, '401(k) Pre-Tax', s.k401Py], [N(s.med), 'Medical (Sec. 125)', s.medPy], [N(s.hsa), 'HSA', s.hsaPy], [N(s.fsa), 'FSA', s.fsaPy]].filter(function (x) { return x[0] || (st8 && typed(x[2])); }).map(function (x) { return {lbl: x[1], amt: x[0], py: st8 && typed(x[2]) ? N(x[2]) : null}; });
      var postList = (s.post || []).filter(function (p) { return N(p.amt); }).map(function (p) { return {lbl: p.label || 'Deduction', amt: N(p.amt)}; });
      var sum = function (a) { return a.reduce(function (t, x) { return t + x.amt; }, 0); }, taxTotal = sum(taxes), preTotal = sum(preList), postTotal = sum(postList), net = gross - taxTotal - preTotal - postTotal;
      var auto = s.ytdMode !== 'manual', cur = {base: 0, ot: 0, comm: 0, bonus: 0, other: 0}; E.forEach(function (e) { cur[e.k] += e.amt; });
      var ytdE = {}; ['base', 'ot', 'comm', 'bonus', 'other'].forEach(function (k) { ytdE[k] = auto ? cur[k] * per : N(s['ytd' + k.charAt(0).toUpperCase() + k.slice(1)]); });
      var ytdGross = ytdE.base + ytdE.ot + ytdE.comm + ytdE.bonus + ytdE.other, scale = gross && !auto ? ytdGross / (gross * per) : 1;
      var yt = function (a) { return a.map(function (t) { return {lbl: t.lbl, amt: t.ytdTyped != null ? t.ytdTyped : t.amt * per * scale}; }); }, ytdTax = yt(taxes), ytdPre = yt(preList), ytdPost = yt(postList);
      var ytdNet = st8 && typed(s.ytdNetOv) ? N(s.ytdNetOv) : ytdGross - sum(ytdTax) - sum(ytdPre) - sum(ytdPost);
      /* more deposit accounts: each takes the amount typed, the direct deposit account takes the rest of the net pay */
      var digits = function (v) { return String(v == null ? '' : v).replace(/[^0-9]/g, ''); };
      var deps = st8 ? (s.deposits || []).filter(function (r) { return r && (digits(r.last4) || N(r.amt)); }).map(function (r) { return {type: r.type || 'Checking', last4: digits(r.last4).slice(-4), amt: N(r.amt)}; }) : [];
      /* each earnings row's YTD: its share of its kind's YTD */
      E.forEach(function (e) { e.ytd = cur[e.k] ? ytdE[e.k] * e.amt / cur[e.k] : 0; });
      return {E: E, gross: gross, fedTaxable: st8 && typed(s.fedTaxOv) ? N(s.fedTaxOv) : fedTaxable, ytdFedTaxable: st8 && typed(s.ytdFedTaxOv) ? N(s.ytdFedTaxOv) : fedTaxable * per * scale, taxTyped: tLines.length > 0, deposits: deps, depRest: net - sum(deps), hourly: hourly, taxes: taxes, preList: preList, postList: postList, taxTotal: taxTotal, preTotal: preTotal, postTotal: postTotal, net: net, per: per, ppy: ppy, ytdE: ytdE, ytdGross: ytdGross, ytdTax: ytdTax, ytdPre: ytdPre, ytdPost: ytdPost, ytdTaxTotal: sum(ytdTax), ytdNet: ytdNet, annual: gross * ppy};
    },
    form: function () {
      var b = 'pay', s = drafts[b], sal = s.payType === 'salary', st8 = s.style === 'statement', list = function (k, title, add, ph) { return '<fieldset><legend>' + title + '</legend><div class="list">' + (s[k] || []).map(function (r, i) { return '<div class="g" style="grid-template-columns:1fr 130px auto;margin-bottom:5px"><input list="mtBpay' + k + '" data-b="pay" data-list="' + k + '" data-i="' + i + '" data-f="label" value="' + esc(r.label) + '" aria-label="Description" placeholder="' + ph + '" autocomplete="off"><input inputmode="decimal" data-b="pay" data-list="' + k + '" data-i="' + i + '" data-f="amt" value="' + esc(r.amt) + '" placeholder="0.00" aria-label="Amount this period"><button type="button" class="x" data-a="rm" data-b="pay" data-list="' + k + '" data-i="' + i + '" aria-label="Remove">×</button></div>'; }).join('') + '</div><button type="button" class="btn" data-a="add" data-b="pay" data-list="' + k + '">' + add + '</button></fieldset>'; };
      return dropZone('payfile', 'Drop a pay stub', 'Reads the employer, employee, pay date, period, rate, hours, gross and year-to-date earnings.') +
        '<fieldset><legend>Layout</legend><div class="g">' + field(b, 'style', 'Style', {type: 'select', options: PAY_STYLES, wide: 1}) + '</div>' + (st8 ? '<p class="note" style="margin:6px 0 0">This layout always prints DRAFT across the page and says the employer did not issue it - it has no setting to turn that off.</p>' : '') + '</fieldset>' + logoBlock(b) +
        '<fieldset><legend>Employer</legend><div class="g">' + field(b, 'empName', 'Employer name', {wide: 1}) + (st8 ? field(b, 'empDba', 'Doing business as (DBA)', {wide: 1}) : '') + field(b, 'empAddr', 'Employer address', {wide: 1, addrLine: 1}) + field(b, 'empEin', 'EIN') + field(b, 'empPhone', 'Phone') + '</div></fieldset>' +
        '<fieldset><legend>Employee</legend><div class="g">' + field(b, 'eeName', 'Employee name', {wide: 1}) + field(b, 'eeAddr', 'Employee address', {wide: 1, addrLine: 1}) + field(b, 'eeSsn', 'SSN (last 4 only)', {ph: '1234'}) + field(b, 'eeId', 'Employee ID') + field(b, 'dept', 'Department / title') + field(b, 'deposit', 'Direct deposit account (last 4)', {ph: '6789'}) + (st8 ? field(b, 'acctType', 'Deposit account type', {type: 'select', options: ['Checking', 'Savings']}) + field(b, 'loc', 'Location') + field(b, 'jobTitle', 'Business title') : '') + '</div></fieldset>' +
        '<fieldset><legend>Pay period</legend><div class="g">' + field(b, 'freq', 'Pay frequency', {type: 'select', options: ['Weekly', 'Bi-Weekly', 'Semi-Monthly', 'Monthly']}) + field(b, 'payType', 'Paid', {type: 'select', options: [['hourly', 'Hourly'], ['salary', 'Salary']]}) +
        field(b, 'pStart', 'Period start', {type: 'date'}) + field(b, 'pEnd', 'Period end', {type: 'date'}) + field(b, 'payDate', 'Pay date', {type: 'date'}) + field(b, 'periodNo', 'Pay period # of the year (blank = from the pay date)', {ph: String(B.pay.period(s))}) + field(b, 'checkNo', 'Check / advice #') + '</div></fieldset>' +
        '<fieldset><legend>Earnings this period</legend><div class="g">' + (sal ? field(b, 'salary', 'Annual salary', {type: 'money'}) : field(b, 'rate', 'Hourly rate', {type: 'money'})) + field(b, 'hours', 'Hours this period') +
        field(b, 'otHrs', 'Overtime hours') + field(b, 'otMult', 'Overtime multiplier') + field(b, 'dtHrs', 'Double-time hours') + field(b, 'ptoHrs', 'PTO hours') + field(b, 'holHrs', 'Holiday hours') + '</div><div id="mtBpay"></div></fieldset>' +
        (st8 ? payRowsForm(s, 'earn', 'Other earnings this period (commission, bonus, tips…)', [['label', 'Description', '1fr', {list: 'mtBpayearn', ph: 'Commission'}], ['units', 'Units', '70px', {ph: ''}], ['amt', 'This period', '110px']], null, '+ Add earnings', 'Units (pieces, shifts, miles) print in their own column - leave them blank if there are none.') : list('earn', 'Other earnings this period (commission, bonus, tips…)', '+ Add earnings', 'Commission')) + '<datalist id="mtBpayearn"><option value="Commission"><option value="Bonus"><option value="Tips"><option value="Shift differential"><option value="Retro pay"><option value="Reimbursement"></datalist>' +
        '<fieldset><legend>Withholding</legend><div class="g">' + (st8 ? field(b, 'taxMode', 'Tax amounts', {type: 'select', options: [['auto', 'Work them out from these settings'], ['manual', 'Enter them (from a real stub)']], wide: 1}) : '') + field(b, 'fedFiling', 'Federal filing status', {type: 'select', options: [['single', 'Single / MFS'], ['mfj', 'Married filing jointly'], ['hoh', 'Head of household']]}) + field(b, 'fedStep2', 'W-4 Step 2 (two jobs) checked', {type: 'check'}) +
        field(b, 'fedCredit', 'W-4 Step 3 credits ($/yr)', {type: 'money'}) + field(b, 'fedOtherInc', 'W-4 Step 4a other income', {type: 'money'}) + field(b, 'fedDed', 'W-4 Step 4b deductions', {type: 'money'}) + field(b, 'fedExtra', 'Extra federal per period', {type: 'money'}) +
        field(b, 'state', 'State tax', {type: 'select', options: [['NY', 'New York (state tables, SDI, PFL)'], ['other', 'Another state - flat rate'], ['none', 'No state income tax']], wide: 1}) +
        (s.state === 'NY' ? field(b, 'nyFiling', 'NY filing status', {type: 'select', options: [['single', 'Single'], ['mfj', 'Married']]}) + field(b, 'nyAllow', 'NY allowances (IT-2104)') + field(b, 'locality', 'Locality', {type: 'select', options: [['none', 'None - NY State only'], ['nyc', 'New York City resident'], ['yonkers', 'Yonkers resident']]}) + (s.locality === 'nyc' ? field(b, 'nycAllow', 'NYC allowances') : '') + field(b, 'nyExtra', 'Extra NY per period', {type: 'money'}) : '') +
        (s.state === 'other' ? field(b, 'otherState', 'State', {list: STATE_NAMES}) + field(b, 'otherRate', 'State income tax (% of taxable pay)', {type: 'pct'}) + field(b, 'otherSdiLbl', 'Other state deduction label', {list: ['State disability', 'SUI / SDI', 'Paid family leave', 'Local income tax']}) + field(b, 'otherSdiPct', 'Its rate (% of gross)', {type: 'pct'}) : '') + '</div></fieldset>' +
        (st8 && s.taxMode === 'manual' ? payRowsForm(s, 'taxLines', 'Taxes as on the stub', [['label', 'Tax', '1fr'], ['amt', 'This period', '96px'], ['ytd', 'Year to date', '96px', {ph: 'auto'}]], null, '+ Add tax', 'These replace the worked-out taxes on this layout, and the net pay follows. A blank year to date is this period x the pay period number.') : '') +
        '<fieldset><legend>Deductions before tax</legend><div class="g">' + field(b, 'k401', '401(k)', {type: 'money'}) + field(b, 'med', 'Medical / dental (Sec. 125)', {type: 'money'}) + field(b, 'hsa', 'HSA', {type: 'money'}) + field(b, 'fsa', 'FSA', {type: 'money'}) +
        (st8 ? field(b, 'k401Py', '401(k) plan year to date', {type: 'money'}) + field(b, 'medPy', 'Medical plan year to date', {type: 'money'}) + field(b, 'hsaPy', 'HSA plan year to date', {type: 'money'}) + field(b, 'fsaPy', 'FSA plan year to date', {type: 'money'}) : '') + '</div>' +
        (st8 ? '<p class="note" style="margin:6px 0 0">A plan year to date prints in a Plan Year column - for a plan year that does not start in January. Blank = not printed.</p>' : '') + '</fieldset>' +
        list('post', 'Deductions after tax', '+ Add deduction', 'Roth 401(k)') + '<datalist id="mtBpaypost"><option value="Roth 401(k)"><option value="401(k) loan"><option value="Union dues"><option value="Garnishment"><option value="Life insurance"><option value="Charity"></datalist>' +
        (st8 ? payRowsForm(s, 'benefits', 'Company-paid benefits', [['label', 'Benefit', '1fr'], ['amt', 'This period', '96px'], ['ytd', 'Year to date', '96px']], ['tax', 'Taxable'], '+ Add benefit', 'Printed on the statement only - not added to the pay, the taxes or the deductions.') +
          payRowsForm(s, 'timeOff', 'Time off balances (hours)', [['label', 'Plan', '1fr'], ['start', 'Start', '58px'], ['earned', '+ Earned', '58px'], ['taken', '- Taken', '58px'], ['adj', '+ Adj.', '58px'], ['end', 'End', '58px', {ph: 'auto'}]], null, '+ Add time off plan', 'The end balance is worked out (start + earned - taken + adjustment) unless you type it.') +
          payRowsForm(s, 'deposits', 'More deposit accounts', [['type', 'Type', '96px', {opts: ['Checking', 'Savings']}], ['last4', 'Account (last 4)', '1fr', {ph: '1234'}], ['amt', 'Amount', '96px']], null, '+ Add deposit account', 'Each of these gets the amount typed; the direct deposit account under Employee gets the rest of the net pay.') : '') +
        '<fieldset><legend>Year to date</legend><div class="g">' + field(b, 'ytdMode', 'Year-to-date figures', {type: 'select', options: [['auto', 'This period x the pay period number'], ['manual', 'Enter them (from a real stub)']], wide: 1}) +
        (s.ytdMode === 'manual' ? field(b, 'ytdBase', 'YTD regular / salary', {type: 'money'}) + field(b, 'ytdOt', 'YTD overtime', {type: 'money'}) + field(b, 'ytdComm', 'YTD commission', {type: 'money'}) + field(b, 'ytdBonus', 'YTD bonus', {type: 'money'}) + field(b, 'ytdOther', 'YTD other', {type: 'money'}) : '') + '</div>' +
        (st8 ? '<div class="g" style="margin-top:8px">' + field(b, 'fedTaxOv', 'Fed taxable gross this period', {type: 'money'}) + field(b, 'ytdFedTaxOv', 'Fed taxable gross YTD', {type: 'money'}) + field(b, 'ytdNetOv', 'Net pay YTD', {type: 'money'}) + '</div>' +
          '<p class="note" style="margin:6px 0 0">Blank = worked out. A figure typed here is printed as typed - nothing else is worked out from it.</p>' : '') +
        '<div class="row" style="margin-top:8px"><button type="button" class="btn" data-a="payToCalc">Send to the Income Calculator employment record</button></div></fieldset>' +
        '<details><summary class="note" style="cursor:pointer;margin:0 0 8px">Tax rate table - 2026 figures; edit each January</summary><fieldset><div class="g">' + field(b, 'rSs', 'Social Security %', {type: 'pct'}) + field(b, 'rSsCap', 'SS wage base', {type: 'money'}) + field(b, 'rMedi', 'Medicare %', {type: 'pct'}) + field(b, 'rMediAdd', 'Additional Medicare %', {type: 'pct'}) + field(b, 'rMediAddOver', 'Additional Medicare over', {type: 'money'}) +
        field(b, 'rSdiPct', 'NY SDI %', {type: 'pct'}) + field(b, 'rSdiWeekCap', 'NY SDI weekly cap', {type: 'money'}) + field(b, 'rPflPct', 'NY PFL %', {type: 'pct'}) + field(b, 'rPflCap', 'NY PFL annual cap', {type: 'money'}) + '</div></fieldset></details>';
    },
    side: function () { var c = B.pay.calc(drafts.pay), el = $('mtBpay'); if (el) el.innerHTML = '<div class="kv"><span>Gross pay</span><b>' + usd(c.gross) + '</b><span>Taxes</span><b>' + usd(c.taxTotal) + '</b><span>Deductions</span><b>' + usd(c.preTotal + c.postTotal) + '</b><span>Net pay</span><b>' + usd(c.net) + '</b><span>Period ' + c.per + ' of ' + c.ppy + ' - YTD gross</span><b>' + usd(c.ytdGross) + '</b><span>Annualized gross</span><b>' + usd(c.annual) + '</b></div>' + (c.depRest < -0.004 ? '<p class="note" style="color:#c62828;margin:6px 0 0">The other deposit accounts add up to ' + usd(-c.depRest) + ' more than the net pay - lower them.</p>' : ''); },
    doc: function (s) {
      var c = B.pay.calc(s), st = s.style || 'classic', d = function (x) { return esc(when(x, slashDate)) || '-'; }, m = function (v) { return usd(v); };
      var earnRows = c.E.map(function (e) { return '<tr><td>' + esc(e.lbl) + '</td><td class="n">' + (e.rate ? m(e.rate) : '') + '</td><td class="n">' + (e.hrs ? (+e.hrs).toFixed(2) : '') + '</td><td class="n">' + m(e.amt) + '</td><td class="n">' + m(e.ytd) + '</td></tr>'; }).join('');
      var dedRows = function (list, ytd) { return list.map(function (t, i) { return '<tr><td>' + esc(t.lbl) + '</td><td class="n">' + m(t.amt) + '</td><td class="n">' + m(ytd[i].amt) + '</td></tr>'; }).join(''); };
      var fil = {single: 'Single / MFS', mfj: 'Married filing jointly', hoh: 'Head of household'}[s.fedFiling] + (s.fedStep2 ? ' - Step 2' : '');
      var stateInfo = s.state === 'NY' ? 'NY ' + (s.nyFiling === 'mfj' ? 'Married' : 'Single') + ' - ' + N(s.nyAllow) + ' allow.' + (s.locality === 'nyc' ? ' - NYC' : s.locality === 'yonkers' ? ' - Yonkers' : '') : s.state === 'other' ? (stateAbbr(s.otherState) || 'State') + ' ' + (N(s.otherRate) || 0) + '%' : 'No state tax';
      var emp = '<div class="en">' + esc(s.empName || 'Employer name') + '</div><div class="ea">' + esc(s.empAddr || '') + (s.empEin ? ' &middot; EIN ' + esc(s.empEin) : '') + (s.empPhone ? ' &middot; ' + esc(s.empPhone) : '') + '</div>';
      var hdr = '<div class="tt">' + (st === 'compact' ? 'PAY STUB' : 'EARNINGS STATEMENT') + '</div><div>Pay date <b>' + d(s.payDate) + '</b></div><div>Period ' + d(s.pStart) + ' - ' + d(s.pEnd) + '</div><div>Pay period ' + c.per + ' of ' + c.ppy + (s.checkNo ? ' &middot; No. ' + esc(s.checkNo) : '') + '</div>';
      var eeTbl = '<table class="ee"><tr><td><span>Employee</span><b>' + esc(s.eeName || '') + '</b></td><td><span>Employee ID</span><b>' + esc(s.eeId || '') + '</b></td><td><span>SSN</span><b>' + (s.eeSsn ? 'XXX-XX-' + esc(String(s.eeSsn).replace(/\D/g, '').slice(-4)) : '') + '</b></td><td><span>Pay frequency</span><b>' + esc(s.freq) + (s.payType === 'salary' ? ' salary' : ' hourly') + '</b></td></tr>' +
        '<tr><td colspan="2"><span>Address</span><b>' + esc(s.eeAddr || '') + '</b></td><td><span>Federal</span><b>' + esc(fil) + '</b></td><td><span>State</span><b>' + esc(stateInfo) + '</b></td></tr>' + (s.dept ? '<tr><td colspan="4"><span>Department / title</span><b>' + esc(s.dept) + '</b></td></tr>' : '') + '</table>';
      var earnT = '<table class="t"><thead><tr><th>Earnings</th><th class="n">Rate</th><th class="n">Hours</th><th class="n">Current</th><th class="n">Year to date</th></tr></thead><tbody>' + earnRows + '<tr class="tot"><td>Gross pay</td><td></td><td></td><td class="n">' + m(c.gross) + '</td><td class="n">' + m(c.ytdGross) + '</td></tr></tbody></table>';
      var taxT = '<table class="t"><thead><tr><th>Taxes</th><th class="n">Current</th><th class="n">Year to date</th></tr></thead><tbody>' + dedRows(c.taxes, c.ytdTax) + '<tr class="tot"><td>Total taxes</td><td class="n">' + m(c.taxTotal) + '</td><td class="n">' + m(c.ytdTaxTotal) + '</td></tr></tbody></table>';
      var dedT = c.preList.length || c.postList.length ? '<table class="t"><thead><tr><th>Deductions</th><th class="n">Current</th><th class="n">Year to date</th></tr></thead><tbody>' + dedRows(c.preList, c.ytdPre) + dedRows(c.postList, c.ytdPost) + '</tbody></table>' : '';
      var netBox = '<div class="net"><div><b>Net pay</b><div class="sm">Year-to-date net ' + m(c.ytdNet) + ' &middot; gross ' + m(c.ytdGross) + (s.deposit ? ' &middot; Direct deposit to account ending ' + esc(String(s.deposit).replace(/\D/g, '').slice(-4)) : '') + '</div></div><div class="nv">' + m(c.net) + '</div></div>';
      var foot = c.taxTyped ? '<p class="ft">Prepared as a worksheet illustration. The taxes are as entered from a pay stub, not worked out from the withholding tables.</p>' : '<p class="ft">Prepared as a worksheet illustration. Federal withholding uses the IRS Publication 15-T annualised percentage method' + (s.state === 'NY' ? '; New York State, New York City and Yonkers use the annual tables with the allowances shown. NY disability is capped at ' + m(s.rSdiWeekCap) + ' a week and Paid Family Leave at ' + m(s.rPflCap) + ' a year' : s.state === 'other' ? '; state tax is a flat rate as entered' : '') + '. Confirm the current tables before relying on the withholding figures.</p>';
      if (st === 'statement') return payStatementDoc(s, c, foot);
      if (st === 'modern') return page('cal', logoHead(s, emp, hdr, 'ph m') + eeTbl + '<div class="cols"><div>' + earnT + '</div><div>' + taxT + dedT + '</div></div>' + netBox + foot, CSS_PAY + CSS_LOGO);
      if (st === 'compact') return page('cal', '<div class="cmp">' + logoHead(s, emp, hdr, 'ph c') + eeTbl + '<div class="cols"><div>' + earnT + '</div><div>' + taxT + dedT + '</div></div>' + netBox + foot + '</div><div class="cut">detach here</div>', CSS_PAY + CSS_LOGO);
      return page('cal', logoHead(s, emp, hdr, 'ph') + eeTbl + '<div class="cols"><div>' + earnT + '</div><div>' + taxT + dedT + '</div></div>' + netBox + foot, CSS_PAY + CSS_LOGO);
    }
  };
  var CSS_PAY = '.pg{padding:.55in .6in}.ph{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:2px solid #444;padding-bottom:8px;margin-bottom:10px}.ph .en{font-size:15pt;font-weight:800}.ph .ea{font-size:8.5pt;color:#555;margin-top:2px}.ph>div:last-child{text-align:right;font-size:9pt;line-height:1.45}.ph .tt{font-size:12pt;font-weight:800;letter-spacing:.06em}' +
    '.ph.m{background:#1f3a5f;color:#fff;border:0;margin:-.55in -.6in 12px;padding:.35in .6in .2in}.ph.m .ea{color:#d6e2f2}.ph.c{border-bottom:1px solid #444;padding-bottom:5px;margin-bottom:6px}.ph.c .en{font-size:12pt}' +
    'table{width:100%;border-collapse:collapse;font-size:9pt}table.ee{border:1px solid #999;margin-bottom:10px}table.ee td{border:1px solid #ccc;padding:3px 6px;vertical-align:top}table.ee span{display:block;font-size:7pt;color:#666;text-transform:uppercase;letter-spacing:.04em}table.ee b{font-weight:600}' +
    '.cols{display:grid;grid-template-columns:1.35fr 1fr;gap:10px;align-items:start}table.t{border:1px solid #999;margin-bottom:8px}table.t th{background:#5f5f5f;color:#fff;text-align:left;padding:3px 6px;font-weight:600}table.t td{padding:3px 6px;border-top:1px solid #e3e3e3}.n{text-align:right;white-space:nowrap}tr.tot td{font-weight:700;background:#efefef;border-top:1px solid #999}' +
    '.net{display:flex;justify-content:space-between;align-items:center;border:1px solid #999;background:#fde9d9;padding:8px 12px;margin-top:4px}.net .nv{font-size:17pt;font-weight:700}.net .sm{font-size:8.5pt;color:#444;margin-top:2px}.ft{font-size:7.5pt;color:#555;line-height:1.4;margin-top:8px}' +
    '.ph.m~table.ee{border-color:#1f3a5f}.ph.m~.cols table.t th{background:#1f3a5f}.ph.m~.net{background:#e8f0fb;border-color:#1f3a5f}' +
    '.cmp{border:1px solid #999;padding:10px 12px}.cmp table{font-size:8pt}.cmp .cols{gap:8px}.cut{border-top:1px dashed #999;margin-top:14px;text-align:center;font-size:7pt;color:#999;letter-spacing:.2em;text-transform:uppercase}';
  /* 57.55: rows typed for the earnings statement layout (company-paid benefits, time off balances) - a box per column, an optional tick */
  function payRowsForm(s, k, title, cols, chk, add, note) {
    var arr = s[k] || [], grid = cols.map(function (c) { return c[2]; }).join(' ') + (chk ? ' auto' : '') + ' auto';
    return '<fieldset><legend>' + title + '</legend>' + (note ? '<p class="note" style="margin:0 0 6px">' + note + '</p>' : '') +
      (arr.length ? '<div class="g note" style="grid-template-columns:' + grid + ';margin:0 0 4px">' + cols.map(function (c) { return '<span>' + c[1] + '</span>'; }).join('') + (chk ? '<span></span>' : '') + '<span></span></div>' : '') +
      '<div class="list">' + arr.map(function (r, i) {
        var a = ' data-b="pay" data-list="' + k + '" data-i="' + i + '"';
        return '<div class="g" style="grid-template-columns:' + grid + ';margin-bottom:5px">' + cols.map(function (c, ci) {
          var o = c[3] || {};
          if (o.opts) return '<select' + a + ' data-f="' + c[0] + '" aria-label="' + c[1] + '">' + o.opts.map(function (x) { return '<option' + (String(r[c[0]] || o.opts[0]) === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>';
          return '<input' + a + ' data-f="' + c[0] + '"' + (o.list ? ' list="' + o.list + '"' : '') + (ci ? ' inputmode="decimal"' : '') + ' placeholder="' + esc(o.ph != null ? o.ph : ci ? '0.00' : c[1]) + '" value="' + esc(r[c[0]] == null ? '' : r[c[0]]) + '" aria-label="' + c[1] + '" autocomplete="off">';
        }).join('') +
          (chk ? '<label class="ck"><input type="checkbox"' + a + ' data-f="' + chk[0] + '"' + (r[chk[0]] ? ' checked' : '') + '><span>' + chk[1] + '</span></label>' : '') +
          '<button type="button" class="x" data-a="rm"' + a + ' aria-label="Remove">×</button></div>';
      }).join('') + '</div><button type="button" class="btn" data-a="add" data-b="pay" data-list="' + k + '">' + add + '</button></fieldset>';
  }
  /* 57.55: the earnings statement layout - the employer and the employee side by side, this period and the year to date as their own
     tables, the withholding settings, company-paid benefits, taxes and deductions, time off and the deposit. Always a draft: DRAFT
     across the page and a line saying the employer did not issue it. The watermark is a picture, so the preview, Print, the PDF
     and the picture PDF all carry it, and a reader that reads the PDF's text finds the words "DRAFT - NOT EMPLOYER-ISSUED". */
  var PAY_WM = '<img class="wm" alt="" aria-hidden="true" src="data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640"><text x="320" y="320" transform="rotate(-38 320 320)" text-anchor="middle" dominant-baseline="central" font-family="Arial, Helvetica, sans-serif" font-size="176" font-weight="700" letter-spacing="10" fill="#b71c1c" fill-opacity="0.15" stroke="#b71c1c" stroke-opacity="0.3" stroke-width="2">DRAFT</text></svg>') + '">';
  function payStatementDoc(s, c, foot) {
    var m = function (v) { return usd(v).replace(/^(-?)\$/, '$1'); }, d = function (x) { return esc(when(x, slashDate)) || ''; }, sal = s.payType === 'salary', auto = s.ytdMode !== 'manual';
    var typed = function (v) { return v != null && String(v).trim() !== ''; };
    var kv = function (rows) { return '<table class="kv">' + rows.filter(function (r) { return r[1]; }).map(function (r) { return '<tr><td>' + r[0] + ':</td><td>' + r[1] + '</td></tr>'; }).join('') + '</table>'; };
    var panel = function (title, head, body) { return '<div class="pb"><div class="bar">' + title + '</div><table><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div>'; };
    var th = function (a) { return a.map(function (x, i) { return '<th' + (i && x.charAt(0) !== '!' ? ' class="n"' : '') + '>' + x.replace(/^!/, '') + '</th>'; }).join(''); };
    var row = function (cls, cells) { return '<tr' + (cls ? ' class="' + cls + '"' : '') + '>' + cells.map(function (x, i) { return '<td' + (i && x !== '' && !/^!/.test(x) ? ' class="n"' : '') + '>' + String(x).replace(/^!/, '') + '</td>'; }).join('') + '</tr>'; };
    var sub = function (t, n) { return '<tr class="sub"><td colspan="' + n + '">' + t + '</td></tr>'; };
    var rate = sal ? (N(s.salary) ? usd(N(s.salary)) + ' Annual' : '') : (N(s.rate) ? usd(N(s.rate)) + ' Hourly' : '');
    var ssn = s.eeSsn ? 'XXX-XX-' + esc(String(s.eeSsn).replace(/\D/g, '').slice(-4)) : '';
    var emp = '<div class="en">' + esc(s.empName || 'Employer name') + '</div>' + (s.empDba ? '<div>DBA: ' + esc(s.empDba) + '</div>' : '') + (s.empAddr ? '<div>' + esc(s.empAddr) + '</div>' : '') + (s.empEin ? '<div>EIN ' + esc(s.empEin) + '</div>' : '') +
      kv([['Check No', esc(s.checkNo || '')], ['Check Date', d(s.payDate)], ['Pay Period', d(s.pStart) + ' - ' + d(s.pEnd)]]);
    var ee = '<div class="en">' + esc(s.eeName || 'Employee name') + '</div>' + (s.eeAddr ? '<div>' + esc(s.eeAddr) + '</div>' : '') +
      kv([['Employee ID', esc(s.eeId || '')], ['SSN', ssn], ['Department', esc(s.dept || '')], ['Location', esc(s.loc || '')], ['Pay Rate', rate], ['Business Title', esc(s.jobTitle || '')]]);
    var range = d(s.pStart) + ' - ' + d(s.pEnd);
    /* a Units column when an earnings line has units */
    var hasU = c.E.some(function (e) { return e.units != null; }), U = function (v) { return hasU ? [v] : []; };
    var cur = panel('Current Hours and Earnings', th(['Description', '!Earnings Range', 'Rate', 'Hours'].concat(U('Units'), ['Earnings'])),
      c.E.map(function (e) { return row('', [esc(e.lbl), '!' + range, e.rate ? m(e.rate) : '', e.hrs ? (+e.hrs).toFixed(2) : ''].concat(U(e.units != null ? m(e.units) : ''), [m(e.amt)])); }).join('') +
      row('tot', ['Gross Pay', '', '', ''].concat(U(''), [m(c.gross)])) + row('tot', ['Fed Taxable Gross', '', '', ''].concat(U(''), [m(c.fedTaxable)])));
    var fil = ({single: 'Single', mfj: 'Married', hoh: 'Head of Household'}[s.fedFiling] || 'Single') + (s.fedStep2 ? ' (Step 2)' : ''), ny = s.state === 'NY', oth = s.state === 'other';
    var wh = panel('Tax Withholding', th(['Description', 'Federal', ny ? 'NY State' : oth ? esc(stateAbbr(s.otherState) || 'State') : 'State']),
      row('', ['Marital Status', fil, ny ? (s.nyFiling === 'mfj' ? 'Married' : 'Single') : oth ? (N(s.otherRate) || 0) + '%' : 'None']) +
      row('', ['Allowance/Credit', m(N(s.fedCredit)), ny ? String(N(s.nyAllow)) : '']) + row('', ['Addl. Income', m(N(s.fedOtherInc)), '']) +
      row('', ['Deductions', m(N(s.fedDed)), '']) + row('', ['Addl. Amt.', m(N(s.fedExtra)), ny ? m(N(s.nyExtra)) : '']));
    /* the year to date: each row of this period, then a kind with a year to date but nothing this period (typed from a real stub) */
    var seen = {}, LBL = {base: sal ? 'Salary' : 'Regular', ot: 'Overtime', comm: 'Commission', bonus: 'Bonus', other: 'Other Earnings'};
    var yr = c.E.map(function (e) { seen[e.k] = 1; return row('', [esc(e.lbl), auto && e.hrs ? m(e.hrs * c.per) : ''].concat(U(auto && e.units != null ? m(e.units * c.per) : ''), [m(e.ytd)])); }).join('') +
      Object.keys(LBL).filter(function (k) { return !seen[k] && c.ytdE[k] > 0; }).map(function (k) { return row('', [LBL[k], ''].concat(U(''), [m(c.ytdE[k])])); }).join('');
    var ytd = panel('YTD Hours and Earnings', th(['Description', 'Hours'].concat(U('Units'), ['Earnings'])), yr + row('tot', ['Gross Pay', ''].concat(U(''), [m(c.ytdGross)])) + row('tot', ['Fed Taxable Gross', ''].concat(U(''), [m(c.ytdFedTaxable)])));
    var bl = (s.benefits || []).filter(function (x) { return x && (String(x.label || '').trim() || N(x.amt) || N(x.ytd)); }), ben = '';
    if (bl.length) {
      var part = function (list, title, tot) { var a = list.reduce(function (t, x) { return t + N(x.amt); }, 0), y = list.reduce(function (t, x) { return t + N(x.ytd); }, 0); return {a: a, y: y, h: sub(title, 3) + list.map(function (x) { return row('', [esc(x.label || 'Benefit'), m(N(x.amt)), m(N(x.ytd))]); }).join('') + row('tot', [tot, m(a), m(y)])}; };
      var bt = part(bl.filter(function (x) { return x.tax; }), 'Taxable Benefits', 'Total Taxable'), bn = part(bl.filter(function (x) { return !x.tax; }), 'Non-Taxable Benefits', 'Total Non-Taxable');
      ben = panel('Company-Paid Benefits', th(['Description', 'Current', 'Year-to-Date']), bt.h + bn.h + row('gt', ['Total Benefits', m(bt.a + bn.a), m(bt.y + bn.y)]));
    }
    /* a Plan Year column when a before-tax deduction has a plan year to date */
    var hasPy = c.preList.some(function (x) { return x.py != null; }), P = function (a, py, y) { return hasPy ? [a, py, y] : [a, y]; }, nc = hasPy ? 4 : 3;
    var lines = function (list, ytdList) { return list.map(function (t, i) { return row('', [esc(t.lbl)].concat(P(m(t.amt), t.py != null ? m(t.py) : '', m(ytdList[i].amt)))); }).join(''); };
    var sumY = function (a) { return a.reduce(function (t, x) { return t + x.amt; }, 0); };
    var tx = panel('Taxes and Deductions', th(['Description'].concat(P('Current', 'Plan Year', 'Year-to-Date'))),
      sub('Taxes', nc) + lines(c.taxes, c.ytdTax) + row('tot', ['Total Taxes'].concat(P(m(c.taxTotal), '', m(c.ytdTaxTotal)))) +
      sub('Before-Tax Deductions', nc) + lines(c.preList, c.ytdPre) + row('tot', ['Total Before-Tax Deductions'].concat(P(m(c.preTotal), m(c.preList.reduce(function (t, x) { return t + (x.py || 0); }, 0)), m(sumY(c.ytdPre))))) +
      sub('After-Tax Deductions', nc) + lines(c.postList, c.ytdPost) + row('tot', ['Total After-Tax Deductions'].concat(P(m(c.postTotal), '', m(sumY(c.ytdPost))))) +
      row('tot', ['Total Deductions'].concat(P(m(c.preTotal + c.postTotal), '', m(sumY(c.ytdPre) + sumY(c.ytdPost))))) + row('gt', ['Net Pay'].concat(P(m(c.net), '', m(c.ytdNet)))));
    var tl = (s.timeOff || []).filter(function (x) { return x && (String(x.label || '').trim() || N(x.start) || N(x.earned) || N(x.taken) || N(x.adj) || typed(x.end)); });
    var to = tl.length ? panel('Time Off', th(['Description', 'Start Bal', '+Earned', '-Taken', '+Adj', 'End Bal']), tl.map(function (x) { var h = function (v) { return m(N(v)); }; return row('', [esc(x.label || 'Time off'), h(x.start), h(x.earned), h(x.taken), h(x.adj), h(typed(x.end) ? N(x.end) : N(x.start) + N(x.earned) - N(x.taken) + N(x.adj))]); }).join('')) : '';
    var last4 = String(s.deposit || '').replace(/\D/g, '').slice(-4);
    /* the direct deposit account takes what the other accounts leave; with no account number that rest is a check */
    var ex = c.deposits || [], rest = Math.max(0, c.depRest), restOn = !!last4 || (ex.length > 0 && rest > 0.004);
    var ddTot = (restOn ? rest : 0) + ex.reduce(function (t, x) { return t + x.amt; }, 0);
    var dd = last4 || ex.length ? panel('Direct Deposit', th(['Account Type', '!Account No.', 'Deposit Amount']), (last4 ? row('', [esc(s.acctType || 'Checking'), '!XXXXXX' + esc(last4), m(rest)]) : restOn ? row('', ['Check', '', m(rest)]) : '') +
      ex.map(function (x) { return row('', [esc(x.type), x.last4 ? '!XXXXXX' + esc(x.last4) : '', m(x.amt)]); }).join('') + row('tot', ['Total', '', m(ddTot)])) : '';
    var top = '<div class="sb"><div>' + (logoImg(s) || '') + '</div><div><div class="tt">DRAFT EARNINGS STATEMENT</div><div class="dm">DRAFT - NOT EMPLOYER-ISSUED</div></div></div>';
    var np = '<div class="np"><span>Pay period ' + c.per + ' of ' + c.ppy + ' &middot; ' + esc(s.freq) + (sal ? ' salary' : ' hourly') + '</span><span>Net Pay <b>USD ' + usd(c.net) + '</b></span></div>';
    var sf = '<div class="sf"><div>' + esc(s.empName || '') + (s.empPhone ? ' &middot; ' + esc(s.empPhone) : '') + '</div><div>' + (s.checkNo ? 'Check #' + esc(s.checkNo) + ', ' : '') + 'Page 1 of 1</div></div>' +
      '<p class="ft dr"><b>DRAFT</b> - prepared for review. Not issued by the employer or its payroll provider, and not proof of income or employment.</p>';
    return page('ari', top + '<div class="mg"><div>' + emp + '</div><div>' + ee + '</div></div>' + np + '<div class="tc"><div>' + cur + wh + ytd + ben + '</div><div>' + tx + to + dd + '</div></div>' + sf + foot + PAY_WM, CSS_PAYST + CSS_LOGO);
  }
  var CSS_PAYST = '.pg{padding:.45in .5in}.sb{display:flex;justify-content:space-between;align-items:center;gap:16px;border-bottom:3px solid #1f3a5f;padding-bottom:6px;margin-bottom:8px;min-height:.45in}.sb .lg{max-height:.6in}' +
    '.sb .tt{font-size:14pt;font-weight:800;color:#1f3a5f;text-align:right}.sb .dm{font-size:8pt;font-weight:700;color:#b71c1c;text-align:right;margin-top:2px}' +
    '.mg{display:grid;grid-template-columns:1fr 1fr;gap:16px;font-size:8.5pt;line-height:1.35;margin-bottom:8px}.mg .en{font-size:11pt;font-weight:800;margin-bottom:2px}' +
    'table.kv{border-collapse:collapse;margin-top:4px;font-size:8.5pt}table.kv td{padding:0 10px 0 0;vertical-align:top}table.kv td:first-child{color:#555;font-weight:600;white-space:nowrap}' +
    '.np{display:flex;justify-content:space-between;align-items:center;background:#eef2f7;border:1px solid #9fb0c6;padding:5px 10px;margin-bottom:8px;font-size:8.5pt}.np b{font-size:12pt;margin-left:6px}' +
    '.tc{display:grid;grid-template-columns:1.15fr 1fr;gap:8px;align-items:start}.pb{border:1px solid #9fb0c6;margin-bottom:7px}.pb .bar{background:#1f3a5f;color:#fff;font-weight:700;font-size:8pt;padding:3px 6px}' +
    '.pb table{width:100%;border-collapse:collapse;font-size:7.5pt}.pb th{text-align:left;font-weight:700;border-bottom:1px solid #9fb0c6;padding:2px 5px;background:#f4f6f9}.pb th.n{text-align:right}.pb td{padding:2px 5px;border-top:1px solid #edf0f4}' +
    '.pb tr.sub td{font-weight:700;font-style:italic;background:#fafbfc}.pb tr.tot td{font-weight:700;border-top:1px solid #9fb0c6}.pb tr.gt td{font-weight:800;background:#eef2f7;border-top:1.5px solid #1f3a5f}.n{text-align:right;white-space:nowrap}' +
    '.sf{display:flex;justify-content:space-between;font-size:7.5pt;color:#444;border-top:1px solid #9fb0c6;padding-top:4px;margin-top:4px}.ft{font-size:7pt;color:#555;line-height:1.35;margin-top:4px}.ft.dr{color:#b71c1c}' +
    '.wm{position:absolute;left:50%;top:50%;width:6.6in;height:6.6in;margin:-3.3in 0 0 -3.3in;pointer-events:none;z-index:3}';
  /* send the stub's YTD to the Income Calculator's employment record (here, or the next time the calculator opens) */
  var PAY_PENDING = 'mt.pay.pending';
  function payRecord() { var s = drafts.pay, c = B.pay.calc(s), ppy = B.pay.ppy(s), hourly = s.payType !== 'salary', end = parseDate(s.pEnd) || parseDate(s.payDate) || new Date();
    return {employer: s.empName, employee: s.eeName, freq: hourly ? 'Hourly' : s.freq, rate: hourly ? N(s.rate) : N(s.salary) / ppy, hours: hourly ? Math.round(N(s.hours) * ppy / 52 * 100) / 100 : N(s.hours) * ppy / 52, ytdThru: iso(end), base: c.ytdE.base, ot: c.ytdE.ot, comm: c.ytdE.comm, bonus: c.ytdE.bonus, other: c.ytdE.other}; }
  function applyW2(rec) {
    /* only on the Income Calculator page: the Full Suite still carries a hidden copy of the old built-in calculator */
    if (window.mortgageSuite && mortgageSuite.store) return false;
    var S = G('S'), newW2 = G('newW2'); if (!S || !S.w2 || typeof newW2 !== 'function') return false;
    var r2 = function (v) { return Math.round(N(v) * 100) / 100; }, blank = function (x) { return !(x.employer || '').trim() && !N(x.rate); };
    var j = rec.employer && S.w2.filter(function (x) { return (x.employer || '').trim().toLowerCase() === rec.employer.trim().toLowerCase(); })[0] || S.w2.filter(blank)[0];
    if (!j) { j = newW2(); S.w2.push(j); }
    j.employer = rec.employer || j.employer; j.freq = rec.freq; j.rate = r2(rec.rate); j.hours = r2(rec.hours) || j.hours; j.ytdThru = rec.ytdThru || j.ytdThru;
    ['base', 'ot', 'comm', 'bonus', 'other'].forEach(function (k) { j.y1[k] = r2(rec[k]); });
    if (rec.employee && !S.b1) { S.b1 = rec.employee; S.borrower = rec.employee; var el = document.getElementById('b1Name'); if (el) el.value = rec.employee; }
    try { G('renderW2')(); G('RECALC')(); } catch (e) {}
    return true;
  }
  function payToCalc() {
    var rec = payRecord();
    if (applyW2(rec)) { close(); try { G('switchTab')('w2'); } catch (e) {} say('Pay stub applied to the employment record - year-to-date figures loaded.'); return; }
    try { localStorage.setItem(PAY_PENDING, JSON.stringify(rec)); } catch (e) {}
    say('Saved - the year-to-date figures go into the employment record when the Income Calculator opens.');
  }
  /* on the Income Calculator, a stub sent from the Full Suite is applied once */
  setTimeout(function () { var p = null; try { p = JSON.parse(localStorage.getItem(PAY_PENDING) || 'null'); } catch (e) {} if (p && applyW2(p)) { try { localStorage.removeItem(PAY_PENDING); } catch (e) {} say('Pay statement from the Document Builder applied to the employment record.'); } }, 2500);
  setTimeout(function () { var p = null; try { p = JSON.parse(localStorage.getItem(VOE_PENDING) || 'null'); } catch (e) {} if (!p || !p.jobs || !p.jobs.length) return;
    if (Date.now() - (p.at || 0) > 864e5) { try { localStorage.removeItem(VOE_PENDING); } catch (e) {} return; }
    var d = applyVoeJobs(p.jobs); if (d) { try { localStorage.removeItem(VOE_PENDING); } catch (e) {} try { G('switchTab')('w2'); } catch (e) {} say(p.jobs.length + ' job' + (p.jobs.length === 1 ? '' : 's') + ' from the Document Builder added to the W-2 tab.'); } }, 400);
  function parseGift(text) {
    var T = String(text || '').replace(/\r/g, ''), o = {}, g = function (re) { return grab(T, re).replace(/_{2,}/g, '').trim(); };
    o.type = /gift\s*of\s*equity/i.test(T) ? 'equity' : /source\s*of\s*funds|bank\s*name/i.test(T) ? 'full' : /up\s*to\s*\$/i.test(T) ? 'conv' : /gift\s*letter/i.test(T) ? 'gov' : '';
    o.upTo = /up\s*to\s*\$/i.test(T);
    var am = T.match(/(?:amount[^$]{0,25}?|gift(?:\s*of\s*equity)?[^$]{0,90}?)\$\s?([\d,]+(?:\.\d{1,2})?)/i); if (am) { var raw = am[1]; o.amount = /,\d{2}$/.test(raw) ? N(raw.replace(/,(\d{2})$/, '.$1')) : N(raw); }
    /* the printed forms' labels first, then the looser ones people type in an email or notes ("Donor: …", "Relationship: …") */
    var d = {name: g(/Donor[’'`]?s?\s*name\s*:?[ \t]*([^\n]+)/i) || g(/^[ \t]*(?:Gift\s*)?Donor[ \t]*:[ \t]*([^\n]+)/im), relationship: g(/Relationship\s*to\s*Borrower\s*:?[ \t]*([^\n]+)/i) || g(/gift\s*of\s*equity\s*to\s*our\s+([A-Za-z ]{3,30}?)\s*\(/i) || g(/^[ \t]*Relationship[ \t]*:[ \t]*([^\n]+)/im),
      addr: g(/Street\s*address\s*:?[ \t]*([^\n]+)/i), phone: g(/Donor[’'`]?s?\s*Tele?phone\s*:?[ \t]*([\d() .\-]{7,})/i), email: ''};
    var cz = T.match(/City\s*:?[ \t]*([A-Za-z .'-]{2,40}?)[ \t_]*State\s*:?[ \t]*([A-Z]{2})[ \t_]*Zip\s*:?[ \t]*(\d{5})/); if (cz) { d.city = cz[1].trim(); d.state = cz[2]; d.zip = cz[3]; }
    if (!d.addr) { var da = g(/^[ \t]*Donor[’'`]?s?[ \t]*(?:mailing[ \t]*)?address[ \t]*:[ \t]*([^\n]+)/im); if (da) { var sp = splitAddr(da); d.addr = sp.address || da; if (sp.city) { d.city = sp.city; d.state = sp.state; d.zip = sp.zip; } } }
    if (d.name || d.relationship || d.addr) o.donor = d;
    var pm = T.match(/property\s*located\s*at\s*:?\s*\n\s*([^\n]+)\n\s*([A-Za-z .'-]+,\s*[A-Z]{2}\s+\d{5})/i); if (pm) o.addr = splitAddr(pm[1].trim() + ', ' + pm[2].trim());
    else { var pq = T.match(/for\s*the\s*purchase\s*of\s*([^\n]{6,120}?\d{5})/i); if (pq) o.addr = splitAddr(pq[1].replace(/,?\s+([A-Z]{2})\s+(\d{5})$/, ', $1 $2')); }
    var bm = T.match(/recipient\.?\s*\n([\s\S]{2,160}?)\n\s*This\s*gift\s*is\s*to\s*be\s*applied/i); if (bm) o.borrowers = bm[1].split('\n').map(function (x) { return x.trim(); }).filter(function (x) { return /^[A-Z][A-Za-z.'-]+(?: [A-Za-z.'-]+){1,3}$/.test(x); }).slice(0, 4);
    o.bankName = g(/Bank\s*Name\s*:?[ \t]*([^\n]+)/i); o.acctNo = g(/Account\s*No\.?\s*:?[ \t]*([0-9Xx*\-]{4,})/i); o.bankAddr = g(/Bank\s*Address\s*:?[ \t]*([^\n]+)/i); o.transferDate = g(/Date\s*Funds\s*Transferred\s*:?[ \t_]*([^\n]+)/i);
    var ty = T.match(/\[\s*x\s*\]\s*(Checking|Savings|Other)/i); if (ty) o.acctType = ty[1].charAt(0).toUpperCase() + ty[1].slice(1).toLowerCase();
    return o;
  }
  /* 57.55: a pay stub dropped on the Pay statement. Read with each word's place on the page, so a statement that prints this period
     and the year to date as two tables (beside the taxes) is read table by table: the one-line reader first (Regular / Overtime /
     Gross rows with this period and the year to date on one line), then the Income Calculator's reader - the one the VOE request
     uses - for what it missed: the employer's and the employee's addresses, a rate printed with its period ("Pay Rate: $80,000.00
     Annual"), the year-to-date table, the hours, the job title. A stub marked as not the employer's own is read and said so. */
  var PAY_YR = {Annually: 1, Monthly: 12, 'Semi-Monthly': 24, 'Bi-Weekly': 26, Weekly: 52};
  function payRead(fl, sid) {
    var f = fl.__many ? fl.__many[0] : fl, nm = f.name || 'the file';
    var reader = needDocCenter().then(function (M) { return M && M.readWords ? M.readWords(f) : readText(f).then(function (t) { return {pages: [], text: t}; }); });
    return reader.then(function (rd) {
      var text = String(rd.text || '');
      if (!text.trim()) { status(sid, 'No text could be read from ' + esc(nm) + ' - try a clearer scan or photo.', 'warn'); return; }
      var xs = {}, rows = rd.pages && rd.pages.some(function (pg) { return pg.words && pg.words.length; }) ? voeRows(rd.pages, xs) : text;
      return voeIncome().then(function (T) { var ps = null, mk = ''; try { ps = voePaystub(rows, T, xs); } catch (e) {} try { mk = T.IR.docMark ? T.IR.docMark(text) : ''; } catch (e) {} return {PS: ps, mark: mk}; }, function () { return {}; }).then(function (X) {
        var Y = parsePay(text), s6 = drafts.pay, g6 = [], PS = X.PS || {}, rq = PS.req || {}, j = PS.job || null;
        var two = /\bYTD\s*Hours\s*and\s*Earnings\b|\bYear[\s-]*to[\s-]*Date\s*Hours\b/i.test(rows);
        var lab = function (re) { var m = rows.match(re); return m ? m[1].replace(/\s+/g, ' ').trim() : ''; };
        if (rq.empName) Y.empName = rq.empName;
        [['empName', 'employer'], ['eeName', 'employee'], ['eeId', 'employee ID'], ['empEin', 'EIN'], ['payDate', 'pay date'], ['pStart', 'period start'], ['pEnd', 'period end'], ['freq', 'frequency']].forEach(function (r) { if (Y[r[0]]) { s6[r[0]] = Y[r[0]]; g6.push(r[1]); } });
        /* what the one-line reader has no rule for */
        var ea = [rq.empAddr1, rq.empAddr2].filter(Boolean).join(', '); if (ea) { s6.empAddr = ea; g6.push('employer address'); }
        if (!Y.eeName && rq.appName) { s6.eeName = rq.appName; g6.push('employee'); }
        var aa = [rq.appAddr, rq.appAddr2].filter(Boolean).join(', '); if (aa) { s6.eeAddr = aa; g6.push('employee address'); }
        if (!Y.eeId && rq.appId) { s6.eeId = rq.appId; g6.push('employee ID'); }
        if (!Y.freq && PAY_PPY[PS.freq]) { s6.freq = PS.freq; g6.push('frequency'); }
        var dep = lab(/^\s*Department\s*:\s*([^\n]{1,40}?)\s*$/im), loc = lab(/^\s*Location\s*:\s*([^\n]{1,40}?)\s*$/im), jt = (j && j.jobTitle) || lab(/^\s*(?:Business|Job)\s*Title\s*:\s*([^\n]{1,40}?)\s*$/im);
        if (dep) s6.dept = dep; if (loc) s6.loc = loc; if (jt) { s6.jobTitle = jt; if (!dep) s6.dept = jt; g6.push('job title'); }
        if (!Y.pEnd && j && j.ytdThru) { var te = parseDate(j.ytdThru); if (te) { s6.pEnd = dateFromPicker(iso(te)); g6.push('period end'); } }
        /* the pay: a yearly (or monthly...) rate printed with its period is a salary, whatever the one-line reader took it for */
        var salJ = j && j.rate > 0 && PAY_YR[j.freq], hrJ = j && j.rate > 0 && j.freq === 'Hourly';
        if (salJ) { s6.payType = 'salary'; s6.salary = (j.rate * PAY_YR[j.freq]).toFixed(2); g6.push('salary ' + usd(j.rate * PAY_YR[j.freq]) + ' a year'); }
        else if (Y.rate) { s6.payType = 'hourly'; s6.rate = String(Y.rate); g6.push('rate ' + usd(Y.rate)); }
        else if (hrJ) { s6.payType = 'hourly'; s6.rate = String(j.rate); g6.push('rate ' + usd(j.rate)); }
        if (Y.hours) { s6.hours = String(Y.hours); g6.push(Y.hours + ' hours'); }
        else if (j && j.hours > 0 && VOE_WEEKS[s6.freq]) { var ph = Math.round(j.hours * VOE_WEEKS[s6.freq] * 100) / 100; s6.hours = String(ph); g6.push(ph + ' hours'); }
        if (!salJ && !Y.rate && !hrJ && Y.current && s6.freq) { s6.payType = 'salary'; s6.salary = (Y.current * (PAY_PPY[s6.freq] || 26)).toFixed(2); g6.push('salary from the current pay'); }
        if (Y.otHrs) { s6.otHrs = String(Y.otHrs); if (Y.otMult) s6.otMult = String(Y.otMult); }
        if (Y.rate || Y.current || Y.gross || salJ || hrJ) s6.earn = [];
        if (Y.commission || Y.bonus) { s6.earn = []; if (Y.commission) s6.earn.push({label: 'Commission', amt: Y.commission.toFixed(2)}); if (Y.bonus) s6.earn.push({label: 'Bonus', amt: Y.bonus.toFixed(2)}); }
        /* the year to date: a table of its own is read from that table (the one-line rows there are this period's) */
        var jy = j && j.y1 || {}, jyt = (+jy.base || 0) + (+jy.ot || 0) + (+jy.comm || 0) + (+jy.bonus || 0);
        if (jyt > 0 && (two || !(Y.ytdBase || Y.ytdGross))) { s6.ytdMode = 'manual'; s6.ytdBase = String(+jy.base || ''); s6.ytdOt = String(+jy.ot || ''); s6.ytdComm = String(+jy.comm || ''); s6.ytdBonus = String(+jy.bonus || ''); s6.ytdOther = ''; g6.push('year-to-date earnings' + (two ? ' (from the year-to-date table)' : '')); }
        else if (Y.ytdBase || Y.ytdGross) { s6.ytdMode = 'manual'; s6.ytdBase = String(Y.ytdBase || (Y.ytdGross - (Y.ytdOt || 0) - (Y.ytdComm || 0) - (Y.ytdBonus || 0))); s6.ytdOt = String(Y.ytdOt || ''); s6.ytdComm = String(Y.ytdComm || ''); s6.ytdBonus = String(Y.ytdBonus || ''); s6.ytdOther = ''; g6.push('year-to-date earnings'); }
        var gp = Y.gross || (two ? N((rows.match(/\bGross\s*Pay\b[^\n\d$]{0,20}\$?\s?([\d,]+\.\d{2})/i) || [])[1]) : 0);
        if (gp) { var cg = B.pay.calc(s6).gross; g6.push('gross ' + usd(gp) + (Math.abs(cg - gp) > 1 ? ' (the stub rebuilt here shows ' + usd(cg) + ' - check hours and other pay)' : ' (matches)')); }
        persist(); pageEdit(false); renderForm(); refresh(true);
        var mk = X.mark ? ' It is marked "' + esc(X.mark) + '" - the employer did not issue it, so it verifies nothing.' : '';
        status(sid, g6.length ? 'Read from ' + esc(nm) + ': ' + esc(g6.filter(function (x, i) { return g6.indexOf(x) === i; }).join(', ')) + '. Check each against the stub.' + mk : 'Nothing recognisable was found in ' + esc(nm) + ' - fill the form by hand.' + mk, g6.length && !mk ? 'ok' : 'warn');
      });
    });
  }
  function parsePay(text) {
    var T = String(text || '').replace(/\r/g, ''), o = {}, D = '(\\d{1,2}\\/\\d{1,2}\\/\\d{2,4}|[A-Z][a-z]{2,8}\\.?\\s+\\d{1,2},?\\s+\\d{4})', g = function (re) { return grab(T, re); };
    var top = T.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    o.empName = top.filter(function (l) { return !/earnings|statement|pay\s*(stub|date|period)|advice|employee|period|page|^\d|ssn|social|\bdraft\b|employer[\s-]*issued|not\s+an?\s+actual|projected|mock[\s-]?up|sample\s*-/i.test(l) && /[A-Za-z]{3}/.test(l) && l.length < 60; })[0] || '';
    o.eeName = (g(/Employee(?:\s*Name)?\s*:?[ \t]*([A-Z][A-Za-z.'-]+(?: [A-Z][A-Za-z.'-]+){1,3})/) || g(/\bName\s*:?[ \t]*([A-Z][A-Za-z.'-]+(?: [A-Z][A-Za-z.'-]+){1,3})/)).replace(/\s+(Employee|ID|SSN|Pay|Date|Dept|Department)\b.*$/, '');
    o.eeId = g(/Employee\s*(?:ID|#|No\.?)\s*:?\s*([A-Z0-9-]{3,})/i); o.empEin = g(/EIN\s*:?\s*(\d{2}-?\d{7})/i);
    o.payDate = g(new RegExp('(?:Pay|Check|Advice)\\s*Date\\s*:?\\s*' + D, 'i'));
    var per = T.match(new RegExp('(?:Pay\\s*)?Period(?:\\s*(?:Beginning|Start|Dates?))?\\s*:?\\s*' + D + '\\s*(?:-|–|to|through|thru)\\s*(?:Period\\s*End(?:ing)?\\s*:?\\s*)?' + D, 'i'));
    if (per) { o.pStart = per[1]; o.pEnd = per[2]; } else { o.pStart = g(new RegExp('Period\\s*(?:Beginning|Start)\\s*:?\\s*' + D, 'i')); o.pEnd = g(new RegExp('Period\\s*(?:Ending|End)\\s*:?\\s*' + D, 'i')); }
    o.freq = /semi-?\s*monthly/i.test(T) ? 'Semi-Monthly' : /bi-?\s*weekly/i.test(T) ? 'Bi-Weekly' : /\bweekly\b/i.test(T) ? 'Weekly' : /\bmonthly\b/i.test(T) ? 'Monthly' : '';
    var num = '\\$?\\s?([\\d,]+\\.\\d{2,4})', line = function (re) { var m = T.match(re); return m ? m.slice(1).map(N) : null; };
    var reg = line(new RegExp('(?:Regular|Reg\\.?\\s*Pay|Salary|Hourly)[^\\n\\d$]{0,50}' + num + '\\s+([\\d.]+)\\s+' + num + '\\s+' + num, 'i'));
    if (reg) { o.rate = reg[0]; o.hours = reg[1]; o.current = reg[2]; o.ytdBase = reg[3]; }
    var ot = line(new RegExp('Overtime[^\\n\\d$]{0,50}' + num + '\\s+([\\d.]+)\\s+' + num + '\\s+' + num, 'i')); if (ot) { o.otHrs = ot[1]; o.otMult = ot[0] && o.rate ? +(ot[0] / o.rate).toFixed(2) : ''; o.ytdOt = ot[3]; }
    var gross = line(new RegExp('Gross\\s*(?:Pay|Earnings|Wages)?[^\\n\\d$]{0,50}' + num + '\\s+' + num, 'i')); if (gross) { o.gross = gross[0]; o.ytdGross = gross[1]; }
    ['Commission', 'Bonus'].forEach(function (k) { var x = line(new RegExp(k + '[^\\n\\d$]{0,50}' + num + '\\s+' + num, 'i')); if (x) o['ytd' + (k === 'Commission' ? 'Comm' : 'Bonus')] = x[1], o[k.toLowerCase()] = x[0]; });
    /* 57.55: a statement that prints the year to date as a table of its own - this period's rows carry the rate, the hours and the
       amount, often with the period's dates after the description ("Regular 11/16/2026 - 11/29/2026 45.00 80.00 3,600.00") */
    var yAt = T.search(/\bYTD\s*Hours\s*and\s*Earnings\b|\bYear[\s-]*to[\s-]*Date\s*Hours\b/i);
    if (yAt > 0) {
      var CUR = T.slice(0, yAt), RG = /(?:[ \t]*\d{1,2}\/\d{1,2}\/\d{2,4}[ \t]*(?:-|–|to)[ \t]*\d{1,2}\/\d{1,2}\/\d{2,4})?/.source;
      var row3 = function (lbl) { var m = CUR.match(new RegExp(/(?:^|\n)[ \t]*/.source + '(?:' + lbl + ')' + RG + /[ \t]+/.source + num + /[ \t]+([\d.]+)[ \t]+/.source + num, 'i')); return m ? m.slice(1).map(N) : null; };
      var r3 = !reg && row3(/Regular|Reg\.?\s*Pay|Hourly/.source); if (r3) { o.rate = r3[0]; o.hours = r3[1]; o.current = r3[2]; }
      var o3 = !ot && row3('Overtime'); if (o3) { o.otHrs = o3[1]; o.otMult = o3[0] && o.rate ? +(o3[0] / o.rate).toFixed(2) : ''; }
      var g3 = !gross && CUR.match(new RegExp(/Gross\s*Pay[^\n\d$]{0,20}/.source + num, 'i')); if (g3) o.gross = N(g3[1]);
    }
    if (!o.rate) { o.rate = N(g(/(?:Hourly\s*)?Rate\s*:?\s*\$?\s?([\d,]+\.\d{2,4})(?!\s*(?:\/\s*|per\s+)?(?:annual|year|yr|month|week|salary))/i)) || ''; o.hours = N(g(/(?:Regular\s*)?Hours\s*:?\s*([\d.]+)/i)) || ''; }
    return o;
  }

  /* ============================================================== GIFT LETTER */
  /* Four letters: Conventional ("up to" amount), Government (exact amount), Full (with the source of funds) and Gift of equity.
     Up to 4 borrowers and 4 donors; every section can be turned off and every sentence reworded. */
  var GIFT_TYPES = [['conv', 'Conventional gift letter - "in an amount of up to"'], ['gov', 'Government gift letter (FHA / VA / USDA) - exact amount'], ['full', 'Full gift letter - with the source of funds'], ['equity', 'Gift of equity letter - seller / owner to buyer']];
  var GIFT_REL = ['Mother', 'Father', 'Parents', 'Son', 'Daughter', 'Brother', 'Sister', 'Grandmother', 'Grandfather', 'Grandparents', 'Aunt', 'Uncle', 'Spouse', 'Husband', 'Wife', 'Fiancé(e)', 'Domestic partner', 'Cousin', 'Godparent', 'Employer', 'Labor union', 'Close friend', 'Charitable organization', 'Government agency'];
  var GIFT_OPT = [
    ['oCertify', 'Opening line ("I/We do hereby certify to the following")', 1, 'all'],
    ['oNoRepay', 'No repayment expected or implied', 1, 'all'],
    ['oSource', 'Source of funds (bank, account, transfer date)', 0, 'full'],
    ['oRel', 'Relationship to borrower', 1, 'all'],
    ['oDonorAddr', 'Donor address', 1, 'all'],
    ['oDonorPhone', 'Donor telephone', 1, 'all'],
    ['oBorrInfo', 'Borrower address and telephone', 0, 'equity'],
    ['oOwners', 'Donors are the legal owners (gift of equity)', 0, 'equity'],
    ['oPrice', 'Sales price and gift of equity amounts', 0, 'equity'],
    ['oNotLoan', 'The gift is not a loan and was not borrowed', 0, 'gov'],
    ['oNoInterest', 'Donor is not a party with an interest in the sale', 0, 'none'],
    ['oNote', 'Certification note (funds not from the seller, agent, builder or loan officer)', 1, 'all'],
    ['oDonorSig', 'Donor signature lines', 1, 'all'],
    ['oBorrSig', 'Borrower signature lines', 1, 'all'],
    ['oFooter', 'Footer line', 1, 'all']];
  function giftDefaults(type) { var o = {}; GIFT_OPT.forEach(function (x) { o[x[0]] = !!x[2] || x[3] === type; }); if (type === 'gov') o.oNotLoan = true; if (type === 'equity') { o.oOwners = true; o.oPrice = true; o.oBorrInfo = true; o.oNote = false; } return o; }
  B.gift = {
    label: 'Gift letter', sub: 'Conventional, government, full, equity',
    init: function (type) {
      var f = file(), t = type || 'conv', d = {type: t, logo: '', logoSize: '52', logoPos: 'center', title: '', date: dateFromPicker(iso()), amount: '', upTo: t === 'conv', purpose: 'purchase', price: f.price || '', loanProgram: f.program || '',
        borrowers: f.borrowers.length ? f.borrowers.map(function (n) { return {name: n, addr: '', phone: ''}; }) : [{name: '', addr: '', phone: ''}],
        donors: [{name: '', relationship: '', addr: '', city: '', state: '', zip: '', phone: '', email: ''}],
        address: f.address, city: f.city, state: stateName(f.state), zip: f.zip, county: f.county, addrFree: '',
        bankName: '', acctType: 'Checking', acctNo: '', bankAddr: '', transferDate: '', transferTo: 'Borrower', extra: [''], certText: '', giftText: '', noteText: '', footerLeft: '', footerRight: ''};
      var o = giftDefaults(t); for (var k in o) d[k] = o[k];
      return d;
    },
    fix: function (s) { if (!s.donors) s.donors = [{name: ''}]; if (!s.extra) s.extra = ['']; },
    form: function () {
      var b = 'gift', s = drafts[b], eq = s.type === 'equity';
      var multi = function (k, title, max, cols, extra) {
        var arr = s[k] = s[k] || [{}];
        return '<fieldset><legend>' + title + ' (up to ' + max + ')</legend><div class="list">' + arr.map(function (p, i) {
          var a = function (f) { return ' data-b="gift" data-list="' + k + '" data-i="' + i + '" data-f="' + f + '"'; };
          return '<div class="it"><div class="hd"><b style="flex:1">' + title.replace(/s$/, '') + ' ' + (i + 1) + '</b>' + (arr.length > 1 ? '<button type="button" class="x" data-a="rm" data-b="gift" data-list="' + k + '" data-i="' + i + '">Remove</button>' : '') + '</div><div class="g" style="margin-top:6px">' +
            cols.map(function (c) { var o = c[2] || {}, v = p[c[0]] == null ? '' : p[c[0]];
              return '<label class="f' + (o.wide ? ' w' : '') + '">' + c[1] + '<input type="text"' + a(c[0]) + (o.list ? ' list="mtBgl-' + c[0] + '"' : '') + (o.addr ? ' data-addr-item="1"' : '') + (o.addrLine ? ' data-addr-line="1"' : '') + ' value="' + esc(v) + '" placeholder="' + esc(o.ph || (o.list ? 'Pick or type' : '')) + '" autocomplete="off"></label>'; }).join('') + '</div></div>';
        }).join('') + '</div>' + (arr.length < max ? '<button type="button" class="btn" data-a="add" data-b="gift" data-list="' + k + '">+ Add ' + title.toLowerCase().replace(/s$/, '') + '</button>' : '') + (extra || '') + '</fieldset>';
      };
      var opts = GIFT_OPT.map(function (x) { return field(b, x[0], x[1], {type: 'check', wide: 1}); }).join('');
      return dropZone('giftfile', 'Drop a gift letter', 'Reads the amount, borrowers, donor, relationship, addresses, phone and the bank, account and transfer date.') +
        '<fieldset><legend>Letter</legend><div class="g">' + field(b, 'type', 'Type of gift letter', {type: 'select', options: GIFT_TYPES, wide: 1}) +
        '<div class="w note" style="margin:-2px 0 2px">Changing the type turns on that type\'s usual sections; each one can still be turned on or off below.</div>' +
        field(b, 'title', 'Title (blank = the type\'s title)', {wide: 1, ph: eq ? 'GIFT OF EQUITY LETTER' : 'Gift Letter'}) + field(b, 'date', 'Letter date (optional)', {type: 'date'}) + field(b, 'loanProgram', 'Loan program (optional)', {list: ['Conventional', 'FHA', 'FHA 203(k)', 'VA', 'USDA', 'HomeStyle', 'Jumbo']}) + '</div></fieldset>' + logoBlock(b) +
        '<fieldset><legend>Gift</legend><div class="g">' + field(b, 'amount', eq ? 'Gift of equity ($)' : 'Gift amount ($)', {type: 'money', ph: 'Leave blank for a blank line'}) + (s.type === 'conv' ? field(b, 'upTo', 'Say "in an amount of up to"', {type: 'check'}) : '<span></span>') +
        field(b, 'purpose', 'Applied toward the', {list: ['purchase', 'refinance', 'down payment and closing costs', 'down payment', 'closing costs', 'construction'], ph: 'purchase'}) + (eq || s.oPrice ? field(b, 'price', 'Sales price ($)', {type: 'money'}) : '') + '</div><div id="mtBgift"></div></fieldset>' +
        multi('borrowers', 'Borrowers', 4, [['name', 'Name', {wide: 1}], ['addr', 'Address', {wide: 1, addrLine: 1}], ['phone', 'Telephone']]) +
        multi('donors', 'Donors', 4, [['name', 'Name', {wide: 1}], ['relationship', 'Relationship to borrower', {list: 1}], ['phone', 'Telephone'], ['addr', 'Street address - start typing for suggestions', {wide: 1, addr: 1}], ['city', 'City'], ['state', 'State'], ['zip', 'ZIP'], ['email', 'Email (optional)']]) +
        '<datalist id="mtBgl-relationship">' + GIFT_REL.map(function (r) { return '<option value="' + esc(r) + '">'; }).join('') + '</datalist>' + propertyBlock(b) +
        '<fieldset><legend>Source of funds</legend><div class="g">' + field(b, 'bankName', 'Bank name') + field(b, 'acctType', 'Type of account', {list: ['Checking', 'Savings', 'Money market', 'Brokerage', 'Certificate of deposit', 'Retirement']}) + field(b, 'acctNo', 'Account number (or last 4)') + field(b, 'transferDate', 'Date funds transferred', {type: 'date', ph: 'or "at closing"'}) + field(b, 'bankAddr', 'Bank address', {wide: 1, addrLine: 1}) +
        field(b, 'transferTo', 'Funds go to', {list: ['Borrower', 'Closing agent / title company', 'Escrow / attorney', 'At closing']}) + '</div><p class="note">Printed when "Source of funds" is on below.</p></fieldset>' +
        '<fieldset><legend>Sections - turn each on or off</legend>' + opts + '</fieldset>' +
        '<fieldset><legend>Other statements</legend><div class="list">' + s.extra.map(function (c, i) { return '<div class="it"><div class="hd"><b style="flex:1">Statement ' + (i + 1) + '</b>' + (s.extra.length > 1 ? '<button type="button" class="x" data-a="rm" data-b="gift" data-list="extra" data-i="' + i + '">Remove</button>' : '') + '</div><textarea data-b="gift" data-list="extra" data-i="' + i + '" rows="2" placeholder="Any other statement, in your words">' + esc(c) + '</textarea></div>'; }).join('') +
        '</div><button type="button" class="btn" data-a="add" data-b="gift" data-list="extra">+ Add a statement</button></fieldset>' +
        '<fieldset class="wd"><legend>Wording - blank keeps the standard text</legend><div class="g">' + field(b, 'certText', 'Opening line', {wide: 1, ph: 'I/We do hereby certify to the following:'}) + field(b, 'giftText', 'Gift statement', {type: 'textarea', wide: 1, rows: 3, ph: B.gift.stmt(s, true)}) +
        field(b, 'noteText', 'Certification note', {type: 'textarea', wide: 1, rows: 3, ph: GIFT_NOTE}) + field(b, 'footerLeft', 'Footer, left', {ph: B.gift.foot(s)}) + field(b, 'footerRight', 'Footer, right', {ph: 'e.g. Rev. 01.2027'}) + '</div></fieldset>';
    },
    foot: function (s) { return {conv: 'Gift Letter - Conventional', gov: 'Gift Letter - Government', full: 'Gift Letter', equity: 'Gift of Equity Letter'}[s.type] || 'Gift Letter'; },
    amt: function (s, blank) { return N(s.amount) ? usd(s.amount) : blank ? '$________________' : '$________________'; },
    /* the main sentence, built from the type, the amount and the borrowers */
    stmt: function (s, plain) {
      var many = (s.donors || []).filter(function (d) { return d.name; }).length > 1, we = many ? 'We' : 'I/We', amt = N(s.amount) ? usd(s.amount) : '$____________';
      if (s.type === 'equity') { var rel = (s.donors || []).map(function (d) { return d.relationship; }).filter(Boolean); return 'We have made a gift of equity to our ' + (rel.length ? joinNames(rel.filter(function (x, i) { return rel.indexOf(x) === i; })).toLowerCase() : '________________') + ' (relationship) in the amount of ' + amt + ' for the ' + (s.purpose || 'purchase') + ' of ' + (addrOf(s) || '________________') + '.'; }
      var rep = s.oNoRepay ? (s.type === 'conv' ? ' No repayment of this gift is expected or implied, either in the form of cash or future services from the recipient.' : ', and no repayment of this gift is expected or implied either in the form of cash or future services of the recipient.') : '.';
      if (s.type === 'conv') return we + ' (Donor) have made a gift to the Borrower(s) named below in an amount of ' + (s.upTo ? 'up to ' : '') + amt + '.' + (s.oNoRepay ? rep : '');
      return we + ' (Donor) have made a gift of ' + amt + ' dollars to the Borrower(s) named below' + rep;
    },
    side: function () { var s = drafts.gift, el = $('mtBgift'); if (!el) return; var p = N(s.price), a = N(s.amount);
      el.innerHTML = '<div class="kv"><span>Gift</span><b>' + (a ? usd(a) : '-') + '</b>' + (p ? '<span>Sales price</span><b>' + usd(p) + '</b><span>Gift as % of price</span><b>' + (a ? pct(a / p, 2) : '-') + '</b>' + (s.type === 'equity' ? '<span>Price less gift of equity</span><b>' + usd(p - a) + '</b>' : '') : '') + '<span>Borrowers / donors</span><b>' + names(s.borrowers).length + ' / ' + (s.donors || []).filter(function (d) { return d.name; }).length + '</b></div>'; },
    doc: function (s) {
      var eq = s.type === 'equity', bor = (s.borrowers || []).filter(function (p) { return p && p.name; }), don = (s.donors || []).filter(function (d) { return d && (d.name || d.relationship); });
      if (!don.length) don = [{}]; var u = function (v, w) { return '<span class="ul" style="min-width:' + (w || 2) + 'in">' + esc(v || '') + '</span>'; };
      var stmt = s.giftText || B.gift.stmt(s), extra = (s.extra || []).filter(function (x) { return x && x.trim(); });
      var lines = [];
      if (s.oNotLoan) lines.push('This gift is not a loan. No part of these funds was borrowed, and the gift will not be repaid in any form.');
      if (s.oNoInterest) lines.push('The donor is not the seller, real estate agent, builder, developer or any other party with an interest in the sale of the property.');
      if (eq && s.oOwners) lines.push('We further verify we are the legal owners of said property and are therefore able to give this gift of equity.' + (s.oNoRepay ? ' No repayment of this gift is expected or implied either in the form of cash or future services of the recipient.' : ''));
      if (eq && s.oPrice && (N(s.price) || N(s.amount))) lines.push('The sales price of the property is ' + (N(s.price) ? usd(s.price) : '$____________') + ', and the gift of equity of ' + (N(s.amount) ? usd(s.amount) : '$____________') + ' is to be credited to the borrower(s) at closing' + (N(s.price) && N(s.amount) ? ', leaving ' + usd(N(s.price) - N(s.amount)) + ' as the balance of the price' : '') + '.');
      lines = lines.concat(extra);
      var lg = s.logo ? '<div class="glg glg-' + (s.logoPos || 'center') + '"><img class="lg" src="' + s.logo + '" alt="" style="height:' + (N(s.logoSize) || 52) + 'px"></div>' : '';
      var note = s.oNote ? '<p class="nt">* Please Note: ' + esc(s.noteText || GIFT_NOTE) + '</p>' : '';
      var foot = s.oFooter ? '<div class="gf"><span>' + esc(s.footerLeft || B.gift.foot(s)) + '</span><span>' + esc(s.footerRight || '') + '</span></div>' : '';
      if (eq) {
        var rows = Math.max(bor.length, don.length, 1), info = '';
        for (var i = 0; i < rows; i++) { var bp = bor[i] || {}, dp = don[i] || {};
          info += '<table class="eqt"><tr><td>' + (i < bor.length || i === 0 ? '<div class="lnv">' + esc(bp.name || '') + '</div>Borrower\'s Name' + (s.oBorrInfo ? '<div class="lnv">' + esc(bp.addr || '') + '</div>Borrower\'s Address' + '<div class="lnv">' + esc(bp.phone || '') + '</div>Borrower\'s Telephone' : '') : '') + '</td>' +
            '<td>' + (i < don.length || i === 0 ? '<div class="lnv">' + esc(dp.name || '') + (dp.relationship && s.oRel ? ' <i>(' + esc(dp.relationship) + ')</i>' : '') + '</div>Donor\'s Name' + (s.oDonorAddr ? '<div class="lnv">' + esc(dp.addr || '') + '</div>Donor\'s Address<div class="lnv">' + esc([dp.city, [dp.state, dp.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ')) + '</div>Donor\'s City, State, ZIP' : '') + (s.oDonorPhone ? '<div class="lnv">' + esc(dp.phone || '') + '</div>Donor\'s Telephone' : '') : '') + '</td></tr></table>'; }
        var sg = ''; for (var j = 0; j < rows; j++) sg += '<table class="eqs"><tr><td>' + (s.oBorrSig && (j < bor.length || j === 0) ? '<div class="lnv"></div><span>Signature of Borrower' + (bor[j] ? ' - ' + esc(bor[j].name) : '') + '</span><span>Date</span>' : '') + '</td><td>' + (s.oDonorSig && (j < don.length || j === 0) ? '<div class="lnv"></div><span>Signature of Donor' + (don[j] && don[j].name ? ' - ' + esc(don[j].name) : '') + '</span><span>Date</span>' : '') + '</td></tr></table>';
        return page('tnr', lg + '<h1 class="eqh">' + esc(s.title || 'GIFT OF EQUITY LETTER') + '</h1>' + (s.oCertify && s.certText ? '<p>' + esc(s.certText) + '</p>' : '') + '<p class="eqp">' + esc(stmt) + '</p>' + lines.map(function (l) { return '<p class="eqp">' + esc(l) + '</p>'; }).join('') +
          (s.oSource ? srcBlock(s, u) : '') + info + sg + note + (s.date ? '<p class="dt">Dated: ' + esc(when(s.date)) + '</p>' : '') + foot, CSS_GIFT);
      }
      var donors = don.map(function (d, i) { return (don.length > 1 ? '<p class="dh">Donor ' + (i + 1) + '</p>' : '') +
        (s.oRel ? '<p class="rw">Relationship to Borrower: ' + u(d.relationship, 4.6) + '</p>' : '') +
        '<p class="rw">Donor\'s name: ' + u(d.name, 5.3) + '</p>' + (s.oDonorAddr ? '<p class="rw">Street address: ' + u(d.addr, 5.1) + '</p><p class="rw">City: ' + u(d.city, 2.9) + ' State: ' + u(d.state, .8) + ' Zip: ' + u(d.zip, 1.1) + '</p>' : '') +
        (s.oDonorPhone ? '<p class="rw">Donor Telephone: ' + u(d.phone, 2.4) + (d.email ? ' &nbsp; Email: ' + u(d.email, 2.2) : '') + '</p>' : ''); }).join('');
      var sig = function (who, n) { return '<div class="sgr"><div><div class="ln"></div>* ' + who + (n ? ' - ' + esc(n) : '') + '</div><div><div class="ln"></div>Date</div></div>'; };
      var sigs = (s.oDonorSig ? don.map(function (d) { return sig('Donor Signature', d.name); }).join('') : '') + (s.oBorrSig ? (bor.length ? bor : [{}, {}]).map(function (b2) { return sig('Borrower Signature (Recipient)', b2.name); }).join('') + (bor.length === 1 ? sig('Borrower Signature (Recipient)', '') : '') : '');
      return page('ari', lg + '<h1 class="gh">' + esc(s.title || 'Gift Letter') + '</h1>' + (s.oCertify ? '<p>' + esc(s.certText || 'I/We do hereby certify to the following:') + '</p>' : '') + '<p>' + esc(stmt) + '</p>' +
        '<p class="bn">' + (bor.map(function (p) { return esc(p.name); }).join('<br>') || '&nbsp;') + '</p>' + (s.oBorrInfo ? bor.map(function (p) { return p.addr || p.phone ? '<p class="sm">' + esc(p.name) + ': ' + esc([p.addr, p.phone].filter(Boolean).join(' - ')) + '</p>' : ''; }).join('') : '') +
        '<p>This gift is to be applied toward the ' + esc(s.purpose || 'purchase') + ' of the property located at:</p><p class="pa">' + (String(s.addrFree || '').trim() ? esc(s.addrFree).replace(/\n/g, '<br>') : esc(s.address || '') + '<br>' + esc([s.city, [stateAbbr(s.state), s.zip].filter(Boolean).join('  ')].filter(Boolean).join(', '))) + '</p>' +
        lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + (s.oSource ? srcBlock(s, u) : '') + donors + '<div class="sgs">' + sigs + '</div>' + note + (s.date ? '<p class="dt">Dated: ' + esc(when(s.date)) + '</p>' : '') + foot, CSS_GIFT);
    }
  };
  var GIFT_NOTE = 'Upon the signature(s) of this gift letter, I/We hereby certify that any funds given to the homebuyer were not made available to the donor from any person or entity with an interest in the sale of the property including the seller, real estate agent, broker, builder, or loan officer, or any other entity associated with this transaction.';
  function srcBlock(s, u) { var ty = String(s.acctType || ''), std = ['Checking', 'Savings'], other = ty && std.indexOf(ty) < 0;
    return '<p class="sh">The source of funds for this gift is:</p><p class="rw">Bank Name: ' + u(s.bankName, 3.6) + '</p><p class="rw">Type of Account: [' + (ty === 'Checking' ? 'x' : '&nbsp;') + '] Checking &nbsp; [' + (ty === 'Savings' ? 'x' : '&nbsp;') + '] Savings &nbsp; [' + (other ? 'x' : '&nbsp;') + '] Other' + (other ? ': ' + esc(ty) : '') + '</p>' +
      '<p class="rw">Account No.: ' + u(s.acctNo, 3) + '</p><p class="rw">Bank Address: ' + u(s.bankAddr, 4.6) + '</p><p class="rw">Date Funds Transferred: ' + u(s.transferDate ? when(s.transferDate) : '', 2.2) + (s.transferTo ? ' &nbsp; To: ' + u(s.transferTo, 2) : '') + '</p>'; }
  var CSS_GIFT = '.pg{padding:.7in .85in .6in}h1.gh{text-align:center;font-size:17pt;margin:.1in 0 .3in}p{font-size:10pt;line-height:1.45;margin:0 0 .1in}p.bn{font-size:11.5pt;margin:.05in 0 .25in}p.pa{font-size:11.5pt;line-height:1.6;margin:0 0 .22in}p.sm{font-size:9.5pt;color:#333}p.rw{margin:0 0 .07in}p.sh{margin-top:.15in}p.dh{font-weight:700;margin:.15in 0 .05in}' +
    '.ul{display:inline-block;border-bottom:1px solid #000;padding:0 4px;vertical-align:bottom;min-height:15px}.sgs{margin-top:.25in}.sgr{display:grid;grid-template-columns:4.6in 1.6in;gap:.55in;margin:0 0 .22in;font-size:9.5pt}.sgr .ln{border-bottom:1px solid #000;height:26px;margin-bottom:2px}p.nt{font-size:9.5pt;line-height:1.3;margin-top:.15in}p.dt{font-size:9.5pt}.gf{display:flex;justify-content:space-between;font-size:7.5pt;color:#555;margin-top:.35in}' +
    'h1.eqh{text-align:center;font-size:13pt;letter-spacing:.06em;margin:.15in 0 .3in;font-variant:small-caps}p.eqp{font-size:12pt;line-height:1.9;text-align:justify;margin:0 0 .15in}table.eqt,table.eqs{width:100%;border-collapse:collapse;margin-top:.15in}table.eqt td,table.eqs td{width:50%;vertical-align:top;padding:0 .25in 0 0;font-size:11pt}table.eqt .lnv{border-bottom:1px solid #000;min-height:20px;margin-top:.18in;padding:0 2px;font-size:11pt}table.eqs .lnv{border-bottom:1px solid #000;height:30px;margin-top:.25in}table.eqs span{display:inline-block;font-size:11pt}table.eqs span+span{float:right}' +
    '.glg{margin:0 0 6px}.glg-center{text-align:center}.glg-center .lg{margin:0 auto}.glg-right .lg{margin-left:auto}';

  /* ===================================================== SCHEDULE C CASH FLOW */
  /* The self-employed income analysis the Income Calculator uses (Fannie Mae Form 1084 style): Schedule C line 31 plus the
     non-cash add-backs, less non-recurring income and the meals exclusion, for two tax years. A worksheet, not a tax form. */
  var SCHC_ROWS = [['net31', 'Line 31 - Net profit or (loss)', 1], ['depl12', 'Line 12 - Depletion', 1], ['depr13', 'Line 13 - Depreciation', 1], ['home30', 'Line 30 - Business use of home', 1],
    ['amort', 'Amortization / casualty loss (Part V)', 1], ['meals', 'Line 24b - Meals exclusion', -1], ['nonrec6', 'Line 6 - Non-recurring other income', -1]];
  function mileRate(yr) { var f = G('wsMileRate'); var r = typeof f === 'function' ? f(yr) : undefined; return r != null ? r : null; }
  B.schc = {
    label: 'Schedule C analysis', sub: 'Self-employed cash flow, 2 years',
    init: function () { var f = file(), y = new Date().getFullYear(); var blank = function (yr) { var o = {yr: String(yr), miles: '', rate: ''}; SCHC_ROWS.forEach(function (r) { o[r[0]] = ''; }); return o; };
      return {style: 'analysis', logo: '', logoSize: '52', logoPos: 'left', borrower: f.borrowers.join(' & '), business: '', ein: '', own: '100', preparer: '', prepDate: dateFromPicker(iso()), notes: '', y1: blank(y - 1), y2: blank(y - 2)}; },
    yearTotal: function (s, k) { var Y = s[k], t = 0; SCHC_ROWS.forEach(function (r) { t += r[2] * N(Y[r[0]]); }); var rate = Y.rate !== '' && Y.rate != null ? N(Y.rate) : (mileRate(Y.yr) || 0); return {base: t, mileage: N(Y.miles) * rate, rate: rate, total: t + N(Y.miles) * rate}; },
    calc: function (s) {
      var a = B.schc.yearTotal(s, 'y1'), b = B.schc.yearTotal(s, 'y2'), own = (N(s.own) || 100) / 100, one = !(b.total || SCHC_ROWS.some(function (r) { return N(s.y2[r[0]]); }) || N(s.y2.miles));
      /* a decline (older year higher) uses the most recent year alone; otherwise the two years are averaged (docs/v57 D9) */
      /* the first column is normally the most recent year; if the years were typed the other way round, go by the years */
      var swap = /^\d{4}$/.test(String(s.y1.yr).trim()) && /^\d{4}$/.test(String(s.y2.yr).trim()) && +s.y2.yr > +s.y1.yr, recent = swap ? b : a, prior = swap ? a : b;
      var declining = !one && prior.total > recent.total, annual = one ? a.total : declining ? recent.total : (a.total + b.total) / 2;
      return {y1: a, y2: b, one: one, declining: declining, recentYr: swap ? s.y2.yr : s.y1.yr, change: prior.total ? (recent.total - prior.total) / Math.abs(prior.total) : 0, annual: annual * own, monthly: annual * own / 12, own: own};
    },
    form: function () {
      var b = 'schc', s = drafts[b], yr = function (k) { var Y = s[k], a = function (f) { return ' data-b="schc" data-list="' + k + '" data-f="' + f + '"'; };
        return '<fieldset><legend>Tax year ' + esc(Y.yr || '') + (k === 'y1' ? ' (most recent)' : ' (prior)') + '</legend><div class="g"><label class="f">Tax year<input' + a('yr') + ' value="' + esc(Y.yr) + '" inputmode="numeric"></label><span></span>' +
          SCHC_ROWS.map(function (r) { return '<label class="f">' + r[1] + (r[2] < 0 ? ' (subtracted)' : '') + '<input inputmode="decimal"' + a(r[0]) + ' value="' + esc(Y[r[0]]) + '" placeholder="0.00"></label>'; }).join('') +
          '<label class="f">Business miles (Part IV line 44a)<input inputmode="decimal"' + a('miles') + ' value="' + esc(Y.miles) + '" placeholder="0"></label><label class="f">Depreciation per mile<input inputmode="decimal"' + a('rate') + ' value="' + esc(Y.rate) + '" placeholder="' + (mileRate(Y.yr) != null ? mileRate(Y.yr) : 'e.g. 0.30') + '"></label></div></fieldset>'; };
      return dropZone('schcfile', 'Drop a Schedule C (Form 1040)', 'Reads the tax year, net profit (line 31), depletion, depreciation, business use of home, meals and business miles.') +
        '<fieldset><legend>Business</legend><div class="g">' + field(b, 'style', 'Layout', {type: 'select', options: [['analysis', 'Cash-flow analysis - every line, both years'], ['summary', 'One-page summary']], wide: 1}) +
        field(b, 'borrower', 'Borrower', {wide: 1}) + field(b, 'business', 'Business name') + field(b, 'ein', 'EIN (optional)') + field(b, 'own', 'Ownership (%)', {type: 'pct'}) + field(b, 'preparer', 'Prepared by') + field(b, 'prepDate', 'Date', {type: 'date'}) + '</div>' +
        (G('S') && (G('S').schc || []).length ? '<div class="row" style="margin-top:8px"><button type="button" class="btn" data-a="schcPull">Pull from the Income Calculator\'s Schedule C</button></div>' : '') + '</fieldset>' + logoBlock(b) +
        yr('y1') + yr('y2') + '<fieldset><legend>Notes</legend>' + field(b, 'notes', 'Notes for the file', {type: 'textarea', wide: 1, rows: 3, ph: 'e.g. 2025 decline explained by a one-time equipment purchase'}) + '</fieldset><div id="mtBschc"></div>';
    },
    side: function () { var c = B.schc.calc(drafts.schc), el = $('mtBschc'); if (el) el.innerHTML = '<div class="kv"><span>' + esc(drafts.schc.y1.yr) + ' cash flow</span><b>' + usd(c.y1.total) + '</b>' + (c.one ? '' : '<span>' + esc(drafts.schc.y2.yr) + ' cash flow</span><b>' + usd(c.y2.total) + '</b><span>Change</span><b class="' + (c.declining ? 'warn' : '') + '">' + pct(c.change, 1) + '</b>') + '<span>Method</span><b>' + (c.one ? 'One year' : c.declining ? 'Declining - most recent year' : '24-month average') + '</b><span>Monthly qualifying income</span><b>' + usd(c.monthly) + '</b></div>'; },
    doc: function (s) {
      var c = B.schc.calc(s), row = function (lbl, v1, v2, cls) { return '<tr class="' + (cls || '') + '"><td>' + lbl + '</td><td class="n">' + v1 + '</td>' + (c.one ? '' : '<td class="n">' + v2 + '</td>') + '</tr>'; };
      var head = logoHead(s, '<div class="tt">Schedule C Cash-Flow Analysis</div><div class="sb">' + esc(s.borrower || '') + (s.business ? ' &middot; ' + esc(s.business) : '') + (s.ein ? ' &middot; EIN ' + esc(s.ein) : '') + '</div>', '<div class="sb">Prepared ' + esc(when(s.prepDate)) + (s.preparer ? '<br>' + esc(s.preparer) : '') + '</div>', 'hh');
      var body = s.style === 'summary' ? '' : SCHC_ROWS.map(function (r) { return row((r[2] < 0 ? 'Less: ' : r[0] === 'net31' ? '' : 'Plus: ') + esc(r[1]), usd(r[2] * N(s.y1[r[0]])), usd(r[2] * N(s.y2[r[0]]))); }).join('') +
        row('Plus: business miles x depreciation rate', usd(c.y1.mileage) + '<small>' + (N(s.y1.miles) ? ' (' + N(s.y1.miles).toLocaleString() + ' x ' + c.y1.rate + ')' : '') + '</small>', usd(c.y2.mileage) + '<small>' + (N(s.y2.miles) ? ' (' + N(s.y2.miles).toLocaleString() + ' x ' + c.y2.rate + ')' : '') + '</small>');
      return page('cal', head + '<table class="sc"><thead><tr><th></th><th class="n">' + esc(s.y1.yr) + '</th>' + (c.one ? '' : '<th class="n">' + esc(s.y2.yr) + '</th>') + '</tr></thead><tbody>' + body +
        row('<b>Cash flow</b>', '<b>' + usd(c.y1.total) + '</b>', '<b>' + usd(c.y2.total) + '</b>', 't') + '</tbody></table>' +
        '<table class="sm"><tr><td>Method</td><td>' + (c.one ? 'One year of returns - the most recent year is used' : c.declining ? 'Income declined (' + pct(c.change, 1) + ') - the most recent year (' + esc(c.recentYr) + ') is used, not the two-year average' : 'Stable or increasing - the 24-month average is used') + '</td></tr>' +
        '<tr><td>Ownership</td><td>' + esc(s.own || 100) + '%</td></tr><tr><td>Annual qualifying income</td><td><b>' + usd(c.annual) + '</b></td></tr><tr class="t"><td>Monthly qualifying income</td><td><b>' + usd(c.monthly) + '</b></td></tr></table>' +
        (s.notes ? '<p class="nt"><b>Notes:</b> ' + esc(s.notes).replace(/\n/g, '<br>') + '</p>' : '') +
        '<p class="ft">Worksheet prepared from the borrower\'s Schedule C (Form 1040) for income analysis. It is not a tax form. Confirm against the signed returns and IRS transcripts; a declining trend needs the lender\'s analysis that the income is stable.</p>', CSS_SCHC);
    }
  };
  var CSS_SCHC = '.pg{padding:.6in .7in}.hh{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #1f3a5f;padding-bottom:8px;margin-bottom:14px}.hh .tt{font-size:17pt;font-weight:700;color:#1f3a5f}.hh .sb{font-size:9.5pt;color:#444;text-align:right}.hh>div:first-child .sb{text-align:left}' +
    'table{width:100%;border-collapse:collapse;font-size:10.5pt}table.sc th{background:#1f3a5f;color:#fff;padding:5px 8px;text-align:left}table.sc td{padding:5px 8px;border-bottom:1px solid #e1e6ee}table.sc td small{color:#666;font-size:8.5pt}.n{text-align:right;white-space:nowrap;width:1.6in}tr.t td{border-top:2px solid #1f3a5f;font-size:11pt}' +
    'table.sm{margin-top:16px;width:5.6in}table.sm td{padding:5px 8px;border-bottom:1px solid #e1e6ee}table.sm td:first-child{width:2in;color:#444}.nt{font-size:9.5pt;margin-top:12px}.ft{font-size:8pt;color:#555;margin-top:16px;line-height:1.4}';
  function schcPull() {
    var S = G('S'), list = (S && S.schc || []).filter(function (x) { return x.form === 'C' || !x.form; }); if (!list.length) { say('The Income Calculator has no Schedule C entries.'); return; }
    var x = list[0], s = drafts.schc; saveVersion('schc', 'Before pulling from the Income Calculator');
    ['y1', 'y2'].forEach(function (k) { var Y = x[k] || {}; s[k].yr = String(Y.yr || s[k].yr); SCHC_ROWS.forEach(function (r) { s[k][r[0]] = N(Y[r[0]]) ? String(Y[r[0]]) : ''; }); s[k].miles = N(Y.miles) ? String(Y.miles) : ''; s[k].rate = x.rate && mileRate(Y.yr) == null ? String(x.rate) : ''; });
    if (x.name) s.business = x.name; if (S.b1 && !s.borrower) s.borrower = S.b1;
    persist(); renderForm(); refresh(true); say('Schedule C' + (x.name ? ' for ' + x.name : '') + ' pulled from the Income Calculator' + (list.length > 1 ? ' (the first of ' + list.length + ' businesses)' : '') + '.');
  }
  function parseSchc(text) {
    var T = String(text || '').replace(/\r/g, ''), o = {}, amt = '\\(?-?\\$?\\s?([\\d,]+(?:\\.\\d{2})?)\\)?', g = function (re) { var m = T.match(re); if (!m) return ''; var v = N(m[1]); return /\(\s*\$?\s?[\d,.]+\s*\)/.test(m[0]) ? String(-v) : String(v); };
    o.yr = (T.match(/\b(20\d{2})\b/) || [])[1] || ''; o.business = (T.match(/Name of proprietor[^\n]*\n\s*([^\n]{3,60})/i) || T.match(/Business name[^\n]*\n\s*([^\n]{3,60})/i) || [])[1] || '';
    o.net31 = g(new RegExp('(?:^|\\n)\\s*31\\b[^\\n]*?(?:net profit|profit or \\(loss\\))[^\\n]*?' + amt + '\\s*$', 'im')) || g(new RegExp('Net profit or \\(loss\\)[^\\n]{0,120}?' + amt, 'i'));
    o.depl12 = g(new RegExp('(?:^|\\n)\\s*12\\b\\s*Depletion[^\\n]*?' + amt, 'i')); o.depr13 = g(new RegExp('(?:^|\\n)\\s*13\\b\\s*Depreciation[^\\n]*?' + amt, 'i'));
    o.home30 = g(new RegExp('(?:^|\\n)\\s*30\\b[^\\n]*?(?:business use of (?:your )?home)[^\\n]*?' + amt, 'i')); o.meals = g(new RegExp('24b\\b[^\\n]*?meals[^\\n]*?' + amt, 'i'));
    o.nonrec6 = ''; o.miles = (T.match(/44a?\b[^\n]*?business[^\n]*?(\d[\d,]{2,})/i) || [])[1] ? String(N(T.match(/44a?\b[^\n]*?business[^\n]*?(\d[\d,]{2,})/i)[1])) : '';
    return o;
  }

  /* ===================================================== LOAN ESTIMATE DRAFT */
  /* A working draft laid out like the Loan Estimate, filled from the loan file, for reviewing figures before the official
     disclosure is issued from the loan origination system. Clearly marked DRAFT - not a disclosure. */
  var LE_SECTIONS = [['A', 'Origination charges'], ['B', 'Services you cannot shop for'], ['C', 'Services you can shop for'], ['E', 'Taxes and other government fees'], ['F', 'Prepaids'], ['G', 'Initial escrow payment at closing'], ['H', 'Other']];
  var LE_MAP = {lenderOrigination: 'A', lenderProcessing: 'A', points: 'A', appraisal: 'B', creditReport: 'B', floodTaxService: 'B', titleInsurance: 'C', titleSearchSettlement: 'C', attorney: 'C', survey: 'C',
    recording: 'E', mortgageTax: 'E', transferBuyer: 'E', luxuryBuyer: 'E', prepaidInsurance: 'F', perDiem: 'F', prepaidTaxes: 'G', initialEscrow: 'G', inspections: 'H', other: 'H'};
  B.le = {
    label: 'Loan Estimate draft', sub: 'Terms, payments, costs A-J',
    init: function () {
      var f = file(), o = f.outputs || {}, L = o.loan || {}, P = o.payment || {}, C = o.closing || {}, a = f.inputs || {};
      var lines = {}; LE_SECTIONS.forEach(function (x) { lines[x[0]] = []; });
      (C.lines || []).filter(function (l) { return l.payer === 'buyer' && N(l.amount); }).forEach(function (l) { var sec = LE_MAP[l.key] || 'H'; lines[sec].push({label: l.label, amt: N(l.amount).toFixed(2)}); });
      var purchase = (o.purchase || {}).finalPurchasePrice || f.price;
      return {lender: '', loanId: '', applicants: f.borrowers.join(' & '), property: fullAddress(f), salePrice: purchase ? String(purchase) : '', date: dateFromPicker(iso()), purpose: a.transactionType || 'Purchase',
        product: (f.term || 30) + ' Year Fixed Rate', loanType: /fha/i.test(f.program) ? 'FHA' : /va/i.test(f.program) ? 'VA' : 'Conventional', lockStatus: 'Not locked', loanTerm: String(f.term || 30) + ' years',
        loanAmount: L.totalLoan ? N(L.totalLoan).toFixed(2) : f.loan ? String(f.loan) : '', rate: f.rate ? N(f.rate).toFixed(3) : '', pi: P.principalAndInterest ? N(P.principalAndInterest).toFixed(2) : f.pi ? N(f.pi).toFixed(2) : '',
        mi: f.mi ? N(f.mi).toFixed(2) : '', escrow: (N(f.taxes) + N(f.ins)) ? (N(f.taxes) + N(f.ins)).toFixed(2) : '', escrowTaxes: true, escrowIns: true, hoa: a.hoaMonthly ? String(a.hoaMonthly) : '',
        acquisition: (L.totalAcquisitionCost || purchase) ? N(L.totalAcquisitionCost || purchase).toFixed(2) : '', baseLoan: L.maximumBaseLoan ? N(L.maximumBaseLoan).toFixed(2) : '',
        deposit: f.emd ? String(f.emd) : '', sellerCredit: (o.purchase && N(o.purchase.sellerConcessionAllowed)) ? N(o.purchase.sellerConcessionAllowed).toFixed(2) : f.concession ? String(f.concession) : '', lenderCredit: '', lines: lines, notes: ''};
    },
    fix: function (s) { if (!s.lines) s.lines = {}; LE_SECTIONS.forEach(function (x) { if (!s.lines[x[0]]) s.lines[x[0]] = []; }); },
    calc: function (s) {
      var sec = {}; LE_SECTIONS.forEach(function (x) { sec[x[0]] = (s.lines[x[0]] || []).reduce(function (t, l) { return t + N(l.amt); }, 0); });
      var D = sec.A + sec.B + sec.C, I = sec.E + sec.F + sec.G + sec.H, J = D + I - N(s.lenderCredit);
      /* cash to close the v57 way: the borrower funds the purchase cost the loan does not cover, and a seller credit pays closing costs only */
      var downPayment = Math.max(0, N(s.acquisition) - N(s.baseLoan)), credit = Math.min(N(s.sellerCredit), Math.max(0, J)), unused = Math.max(0, N(s.sellerCredit) - credit);
      var cash = J + downPayment - N(s.deposit) - credit;
      var payment = N(s.pi) + N(s.mi) + N(s.escrow) ;
      return {sec: sec, D: D, I: I, J: J, downPayment: downPayment, credit: credit, unusedCredit: unused, cash: cash, payment: payment};
    },
    form: function () {
      var b = 'le', s = drafts[b], c = B.le.calc(s);
      var secForm = function (k, title) { var list = s.lines[k] || []; return '<fieldset><legend>' + k + '. ' + title + ' - ' + usd(c.sec[k]) + '</legend><div class="list">' + list.map(function (l, i) { var a = ' data-b="le" data-list="lines.' + k + '" data-i="' + i + '"'; return '<div class="g" style="grid-template-columns:1fr 120px auto;margin-bottom:5px"><input' + a + ' data-f="label" value="' + esc(l.label) + '" aria-label="Fee"><input inputmode="decimal"' + a + ' data-f="amt" value="' + esc(l.amt) + '" aria-label="Amount"><button type="button" class="x" data-a="leRm" data-k="' + k + '" data-i="' + i + '" aria-label="Remove">×</button></div>'; }).join('') + '</div><button type="button" class="btn" data-a="leAdd" data-k="' + k + '">+ Add a fee</button></fieldset>'; };
      return dropZone('lefile', 'Drop a fee sheet or Loan Estimate', 'Reads fee lines with amounts and sorts them into sections A-H.') +
        '<fieldset><legend>Loan</legend><div class="g">' + field(b, 'lender', 'Lender') + field(b, 'loanId', 'Loan ID #') + field(b, 'applicants', 'Applicants', {wide: 1}) + field(b, 'property', 'Property', {wide: 1, addrLine: 1}) +
        field(b, 'salePrice', 'Sale price', {type: 'money'}) + field(b, 'date', 'Date issued', {type: 'date'}) + field(b, 'purpose', 'Purpose', {list: ['Purchase', 'Refinance', 'Construction', 'Home equity']}) + field(b, 'product', 'Product', {list: ['30 Year Fixed Rate', '15 Year Fixed Rate', '20 Year Fixed Rate', '5/6 ARM', '7/6 ARM']}) +
        field(b, 'loanType', 'Loan type', {list: ['Conventional', 'FHA', 'VA', 'USDA']}) + field(b, 'loanTerm', 'Loan term') + field(b, 'lockStatus', 'Rate lock', {list: ['Not locked', 'Locked until …']}) + '</div></fieldset>' +
        '<fieldset><legend>Loan terms and payments</legend><div class="g">' + field(b, 'loanAmount', 'Loan amount (total)', {type: 'money'}) + field(b, 'rate', 'Interest rate (%)', {type: 'pct'}) + field(b, 'pi', 'Monthly principal & interest', {type: 'money'}) + field(b, 'mi', 'Mortgage insurance / month', {type: 'money'}) +
        field(b, 'escrow', 'Estimated escrow / month', {type: 'money'}) + field(b, 'hoa', 'HOA / other assessments / month', {type: 'money'}) + field(b, 'escrowTaxes', 'Escrow includes property taxes', {type: 'check'}) + field(b, 'escrowIns', 'Escrow includes homeowner\'s insurance', {type: 'check'}) + '</div></fieldset>' +
        LE_SECTIONS.map(function (x) { return secForm(x[0], x[1]); }).join('') +
        '<fieldset><legend>Calculating cash to close</legend><div class="g">' + field(b, 'acquisition', 'Purchase price + renovation (total cost)', {type: 'money'}) + field(b, 'baseLoan', 'Base loan (before financed fees)', {type: 'money'}) + field(b, 'deposit', 'Deposit', {type: 'money'}) +
        field(b, 'sellerCredit', 'Seller credit (allowed)', {type: 'money'}) + field(b, 'lenderCredit', 'Lender credits', {type: 'money'}) + field(b, 'notes', 'Notes', {type: 'textarea', wide: 1, rows: 2}) + '</div><div id="mtBle"></div></fieldset>';
    },
    side: function () { var c = B.le.calc(drafts.le), el = $('mtBle'); if (el) el.innerHTML = '<div class="kv"><span>D. Total loan costs</span><b>' + usd(c.D) + '</b><span>I. Total other costs</span><b>' + usd(c.I) + '</b><span>J. Total closing costs</span><b>' + usd(c.J) + '</b><span>Down payment / funds from borrower</span><b>' + usd(c.downPayment) + '</b><span>Seller credit applied</span><b>' + usd(c.credit) + '</b>' + (c.unusedCredit ? '<span class="warn">Seller credit not usable (above closing costs)</span><b class="warn">' + usd(c.unusedCredit) + '</b>' : '') + '<span>Estimated cash to close</span><b>' + usd(c.cash) + '</b></div>'; },
    doc: function (s) {
      var c = B.le.calc(s), m = function (v) { return usd(v, 0); }, secRows = function (k, title) { var list = (s.lines[k] || []).filter(function (l) { return l.label || N(l.amt); }); return '<tr class="sh"><td>' + k + '. ' + title + '</td><td class="n">' + m(c.sec[k]) + '</td></tr>' + list.map(function (l) { return '<tr><td class="i">' + esc(l.label) + '</td><td class="n">' + usd(l.amt) + '</td></tr>'; }).join(''); };
      var p1 = '<div class="dr">DRAFT - for review only. Not a Loan Estimate disclosure; the official Loan Estimate is issued from the loan origination system.</div>' +
        '<div class="hd"><div><div class="tt">Loan Estimate - working draft</div><table class="mt"><tr><td>Date issued</td><td>' + esc(when(s.date)) + '</td></tr><tr><td>Applicants</td><td>' + esc(s.applicants) + '</td></tr><tr><td>Property</td><td>' + esc(s.property) + '</td></tr><tr><td>Sale price</td><td>' + (N(s.salePrice) ? m(s.salePrice) : '') + '</td></tr></table></div>' +
        '<table class="mt"><tr><td>Loan term</td><td>' + esc(s.loanTerm) + '</td></tr><tr><td>Purpose</td><td>' + esc(s.purpose) + '</td></tr><tr><td>Product</td><td>' + esc(s.product) + '</td></tr><tr><td>Loan type</td><td>' + esc(s.loanType) + '</td></tr><tr><td>Loan ID #</td><td>' + esc(s.loanId) + '</td></tr><tr><td>Rate lock</td><td>' + esc(s.lockStatus) + '</td></tr></table></div>' +
        '<h3>Loan terms</h3><table class="bx"><tr><td>Loan amount</td><td class="n">' + usd(s.loanAmount) + '</td></tr><tr><td>Interest rate</td><td class="n">' + (N(s.rate) ? N(s.rate).toFixed(3) + '%' : '') + '</td></tr><tr><td>Monthly principal & interest</td><td class="n">' + usd(s.pi) + '</td></tr><tr><td>Prepayment penalty</td><td class="n">NO</td></tr><tr><td>Balloon payment</td><td class="n">NO</td></tr></table>' +
        '<h3>Projected payments</h3><table class="bx"><tr><td>Principal & interest</td><td class="n">' + usd(s.pi) + '</td></tr><tr><td>Mortgage insurance</td><td class="n">' + usd(s.mi) + '</td></tr><tr><td>Estimated escrow</td><td class="n">' + usd(s.escrow) + '</td></tr><tr class="t"><td>Estimated total monthly payment</td><td class="n">' + usd(c.payment) + '</td></tr>' +
        '<tr><td>Estimated taxes, insurance & assessments</td><td class="n">' + usd(N(s.escrow) + N(s.hoa)) + '<small> a month - in escrow: ' + [s.escrowTaxes ? 'property taxes' : '', s.escrowIns ? 'homeowner\'s insurance' : ''].filter(Boolean).join(', ') + (N(s.hoa) ? '; HOA dues paid separately' : '') + '</small></td></tr></table>' +
        '<h3>Costs at closing</h3><table class="bx"><tr><td>Estimated closing costs</td><td class="n">' + usd(c.J) + '</td></tr><tr class="t"><td>Estimated cash to close</td><td class="n">' + usd(c.cash) + '</td></tr></table>';
      var p2 = '<h3>Closing cost details</h3><div class="two"><table class="cd">' + secRows('A', 'Origination charges') + secRows('B', 'Services you cannot shop for') + secRows('C', 'Services you can shop for') + '<tr class="t"><td>D. Total loan costs (A + B + C)</td><td class="n">' + m(c.D) + '</td></tr></table>' +
        '<table class="cd">' + secRows('E', 'Taxes and other government fees') + secRows('F', 'Prepaids') + secRows('G', 'Initial escrow payment at closing') + secRows('H', 'Other') + '<tr class="t"><td>I. Total other costs (E + F + G + H)</td><td class="n">' + m(c.I) + '</td></tr>' +
        (N(s.lenderCredit) ? '<tr><td>Lender credits</td><td class="n">-' + m(s.lenderCredit) + '</td></tr>' : '') + '<tr class="t"><td>J. Total closing costs</td><td class="n">' + m(c.J) + '</td></tr></table></div>' +
        '<h3>Calculating cash to close</h3><table class="bx"><tr><td>Total closing costs (J)</td><td class="n">' + usd(c.J) + '</td></tr><tr><td>Down payment / funds from borrower</td><td class="n">' + usd(c.downPayment) + '</td></tr><tr><td>Deposit</td><td class="n">-' + usd(s.deposit) + '</td></tr><tr><td>Seller credits</td><td class="n">-' + usd(c.credit) + '</td></tr><tr class="t"><td>Estimated cash to close</td><td class="n">' + usd(c.cash) + '</td></tr></table>' +
        (c.unusedCredit ? '<p class="nt">A seller credit of ' + usd(s.sellerCredit) + ' was entered; only ' + usd(c.credit) + ' can be used because a seller credit pays closing costs and prepaids only - ' + usd(c.unusedCredit) + ' is not used.</p>' : '') +
        (s.notes ? '<p class="nt"><b>Notes:</b> ' + esc(s.notes) + '</p>' : '');
      return pages('ari', [p1, p2], CSS_LE);
    }
  };
  var CSS_LE = '.pg{padding:.55in .6in}.dr{background:#fff4d6;border:1px solid #e0b84a;color:#6b4e00;font-size:8.5pt;padding:5px 8px;margin-bottom:10px;text-align:center;font-weight:700}.hd{display:flex;justify-content:space-between;gap:20px;border-bottom:2px solid #333;padding-bottom:8px}.tt{font-size:16pt;font-weight:700;margin-bottom:6px}' +
    'table{border-collapse:collapse;font-size:9.5pt}table.mt td{padding:1px 8px 1px 0;vertical-align:top}table.mt td:first-child{color:#555;width:1in}h3{font-size:11pt;background:#333;color:#fff;padding:3px 8px;margin:14px 0 6px}table.bx{width:100%}table.bx td{padding:4px 8px;border-bottom:1px solid #ddd}table.bx td small{color:#555;font-size:8pt}.n{text-align:right;white-space:nowrap}tr.t td{font-weight:700;border-top:2px solid #333}' +
    '.two{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}table.cd{width:100%}table.cd td{padding:2px 6px;border-bottom:1px solid #eee}table.cd tr.sh td{font-weight:700;background:#eef1f5;border-top:1px solid #bbb}table.cd td.i{padding-left:14px}.nt{font-size:9pt;margin-top:10px}';
  function parseFees(text) {
    var out = {}; LE_SECTIONS.forEach(function (x) { out[x[0]] = []; });
    var KEY = [['A', /origination|underwriting|processing|points|application|lender fee|admin/i], ['B', /appraisal|credit report|flood|tax service|verification|mers/i], ['C', /title|settlement|closing fee|attorney|survey|notary|courier|endorsement/i],
      ['E', /recording|transfer tax|mortgage tax|government|intangible|stamp/i], ['F', /prepaid|homeowner'?s insurance premium|insurance premium|per[- ]?diem|interest/i], ['G', /escrow|reserve|impound|property tax(?:es)? \(\d+ ?mo/i], ['H', /inspection|pest|hoa|home warranty|other/i]];
    String(text || '').replace(/\r/g, '').split('\n').forEach(function (l) { var m = l.trim().match(/^(.{3,80}?)[\s.:_$-]*\$\s?([\d,]+\.\d{2})\s*$/); if (!m || /total|subtotal|cash to close|loan amount|payment/i.test(m[1])) return; var sec = (KEY.filter(function (k) { return k[1].test(m[1]); })[0] || ['H'])[0]; out[sec].push({label: m[1].trim(), amt: N(m[2]).toFixed(2)}); });
    return out;
  }
  /* loads the mortgage engine on pages that do not have it (the Income Calculator), so a recent scenario can be calculated */
  var engineLoading = null;
  function ensureEngine() {
    if (window.__amdGet) return Promise.resolve(window.__amdGet);
    if (window.__mtbAmd) return Promise.resolve(window.__mtbAmd);
    if (engineLoading) return engineLoading;
    engineLoading = new Promise(function (res) {
      var reg = {}, cache = {}, prev = window.define;
      var req = function (name) { if (cache[name]) return cache[name]; var d = reg[name]; if (!d) throw new Error('Module not found: ' + name); var ex = cache[name] = {}; var args = d.deps.map(function (x) { return x === 'exports' ? ex : x === 'require' ? req : req(x); }); var r = d.factory.apply(null, args); if (r !== undefined) cache[name] = r; return cache[name]; };
      window.define = function (n, d, f) { reg[n] = {deps: d, factory: f}; }; window.define.amd = true;
      var sc = document.createElement('script'); sc.src = 'assets/js/20-createbinding-this-this-createbindin.js';
      var done = function () { window.define = prev; window.__mtbAmd = Object.keys(reg).length ? req : null; res(window.__mtbAmd); };
      sc.onload = done; sc.onerror = done; document.head.appendChild(sc);
    });
    return engineLoading;
  }

  /* ================================================================ shell / UI */
  /* ======================================================= LETTER OF EXPLANATION (57.5)
     One letter at a time, of the kind the condition asks for. Each kind has its own details, its own wording (always
     editable - type over the generated text), and the right signer: the borrowers, or a third party for rent-free and
     business-access letters. Drop the approval (or paste its conditions) to list every explanation it asks for; drop a
     bank statement or a credit report to fill the deposits or inquiries. */
  /* 57.6: formatting for the letter builders - font, size, spacing, no bold, letter case, justified text */
  /* 57.6 / 57.8: formatting for the letter builders - font, size, spacing, bold and italics (all / none), letter case, underlines, alignment */
  var FMT_FONTS = [['', 'Layout default'], ['"Times New Roman", Times, serif', 'Times New Roman (classic CPA letter)'], ['Garamond, "EB Garamond", Georgia, serif', 'Garamond'], ['"Book Antiqua", "Palatino Linotype", Palatino, serif', 'Book Antiqua / Palatino'],
    ['Cambria, Georgia, serif', 'Cambria'], ['Georgia, serif', 'Georgia'], ['Calibri, Carlito, "Segoe UI", Arial, sans-serif', 'Calibri'], ['Arial, Helvetica, sans-serif', 'Arial'], ['Verdana, Geneva, sans-serif', 'Verdana'], ['"Courier New", Courier, monospace', 'Courier']];
  function fmtFields(b) {
    var s = drafts[b]; if (s.fNoBold && !s.fWeight) s.fWeight = 'none'; if (s.fNoItalic && !s.fItal) s.fItal = 'none';
    return '<fieldset><legend>Formatting</legend><div class="g">' + field(b, 'fFont', 'Font', {type: 'select', options: FMT_FONTS}) + field(b, 'fSize', 'Text size', {type: 'select', options: [['', 'Layout default'], ['9.5', '9.5 pt'], ['10', '10 pt'], ['10.5', '10.5 pt'], ['11', '11 pt'], ['11.5', '11.5 pt'], ['12', '12 pt'], ['13', '13 pt'], ['14', '14 pt']]}) +
      field(b, 'fLine', 'Line spacing', {type: 'select', options: [['', 'Layout default'], ['1.15', 'Tight (1.15)'], ['1.35', 'Normal (1.35)'], ['1.5', '1.5 lines'], ['1.8', 'Loose (1.8)'], ['2', 'Double']]}) +
      field(b, 'fWeight', 'Bold', {type: 'select', options: [['', 'As designed'], ['none', 'None - remove all bold'], ['bold', 'All bold']]}) + field(b, 'fItal', 'Italics', {type: 'select', options: [['', 'As designed'], ['none', 'None - remove all italics'], ['italic', 'All italic']]}) +
      field(b, 'fCase', 'Letter case', {type: 'select', options: [['', 'As typed'], ['sentence', 'Sentence case - proper grammar (names kept)'], ['lower', 'all lowercase'], ['upper', 'ALL UPPERCASE'], ['title', 'Title Case Every Word'], ['smallcaps', 'Small Caps']]}) +
      field(b, 'fAlign', 'Paragraphs', {type: 'select', options: [['', 'Left aligned'], ['justify', 'Justified'], ['center', 'Centered']]}) + field(b, 'fNoUnder', 'Remove all underlines', {type: 'check'}) + '</div></fieldset>';
  }
  function fmtCss(s) {
    var c = [], wt = s.fWeight || (s.fNoBold ? 'none' : ''), it = s.fItal || (s.fNoItalic ? 'none' : '');
    if (s.fFont) c.push('.pg,.pg *{font-family:' + s.fFont + '!important}');
    if (N(s.fSize)) c.push('.pg p,.pg li,.pg td,.pg div{font-size:' + N(s.fSize) + 'pt}');
    if (N(s.fLine)) c.push('.pg p,.pg li{line-height:' + N(s.fLine) + '!important}');
    if (wt) c.push('.pg *{font-weight:' + (wt === 'bold' ? 700 : 400) + '!important}');
    if (it) c.push('.pg *{font-style:' + (it === 'italic' ? 'italic' : 'normal') + '!important}');
    if (s.fNoUnder) c.push('.pg *{text-decoration:none!important}.pg u{text-decoration:none!important}');
    if (s.fCase && s.fCase !== 'sentence') c.push('.pg .fitw{' + (s.fCase === 'smallcaps' ? 'font-variant:small-caps' : 'text-transform:' + ({lower: 'lowercase', upper: 'uppercase', title: 'capitalize'}[s.fCase])) + '}');
    if (s.fAlign) c.push('.pg p{text-align:' + s.fAlign + '}');
    return c.join('');
  }
  /* 57.8: sentence case with proper grammar - every sentence starts with a capital, "I" stays capital, and the names, places,
     months, days and acronyms in the letter keep their own capitals */
  function sentenceCase(html, s) {
    var keep = [];
    var add = function (v) { String(v || '').split(/[,\n]| and | & /).forEach(function (x) { x = x.trim(); if (x.length > 1) keep.push(x); x.split(/\s+/).forEach(function (w) { if (/^[A-Z]/.test(w) && w.length > 1) keep.push(w.replace(/[.,;:]$/, '')); }); }); };
    ['borrowers', 'clients'].forEach(function (k) { names(s[k]).forEach(add); });
    ['signer', 'biz', 'biz2', 'firm', 'prepName', 'address', 'city', 'state', 'county', 'lender', 'company', 'bizAddr', 'employer', 'landlord', 'exName', 'grantee', 'business', 'currentAddr', 'firmAddr1', 'firmAddr2', 'clientAddr'].forEach(function (k) { if (typeof s[k] === 'string' && /[A-Z]/.test(s[k])) add(s[k]); });
    keep = keep.concat(['January', 'February', 'March', 'April', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Schedule C', 'Schedule E', 'Form', 'LLC', 'CPA', 'EA', 'PTIN', 'NMLS', 'SSN', 'IRS', 'FHA', 'VA', 'USDA', 'HUD', 'EMD', 'HOA', 'RE', 'U.S.', 'Inc.', 'Corp.']);
    keep = keep.filter(function (w, i) { return keep.indexOf(w) === i; }).sort(function (x, y) { return y.length - x.length; });
    var res = keep.map(function (w) { return [new RegExp('(^|[^A-Za-z])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=[^A-Za-z]|$)', 'gi'), w]; });
    var start = true;
    return html.replace(/(<[^>]+>)|([^<]+)/g, function (all, tag, text) {
      if (tag) { if (/^<\/?(p|li|h\d|div|td|br)\b/i.test(tag)) start = true; return tag; }
      if (!/[A-Za-z]/.test(text)) return text;
      var out = text.toLowerCase().replace(/(&[a-z]+;|&#\d+;)/g, function (e) { return e; });
      out = out.replace(/([.!?]\s+)([a-z])/g, function (m0, p, ch) { return p + ch.toUpperCase(); });
      if (start) out = out.replace(/^([^a-z]*?)([a-z])/, function (m0, p, ch) { return /&[a-z]*$/.test(p) ? m0 : p + ch.toUpperCase(); });
      out = out.replace(/\bi\b/g, 'I');
      res.forEach(function (r) { out = out.replace(r[0], function (m0, p) { return p + r[1]; }); });
      var lower = (text.match(/[a-z]/g) || []).length, upper = (text.match(/[A-Z]/g) || []).length;
      if (lower > upper) (text.match(/\b[A-Z][A-Z0-9&]{1,5}\b/g) || []).forEach(function (w) { out = out.replace(new RegExp('\\b' + w.toLowerCase().replace(/&/g, '\\&') + '\\b'), w); });
      out = out.replace(/\bmay(?=,? \d)|(\d(?:st|nd|rd|th)?(?: of)? )may\b/g, function (m0, p) { return (p || '') + 'May'; });
      start =/[.!?:]\s*$/.test(text);
      return out;
    });
  }
  function caseHtml(body, s) { return s.fCase === 'sentence' ? sentenceCase(body, s) : body; }
  var LOX_STYLES = [['plain', 'Plain letter - "To Whom It May Concern"'], ['re', 'Letter with RE: line - borrower, property, loan number'], ['formal', 'Formal - sender address, lender, signature lines'], ['table', 'Modern - details table and lists as tables']];
  var LOX_COLS = {
    deposits: [['date', 'Date'], ['amount', 'Amount'], ['account', 'Account (bank, last 4)'], ['source', 'Source of the funds']],
    inquiries: [['creditor', 'Creditor'], ['date', 'Date'], ['result', 'Result']],
    addresses: [['address', 'Address'], ['from', 'From'], ['to', 'To'], ['note', 'Why it appears']],
    lates: [['creditor', 'Creditor'], ['date', 'Date(s)'], ['note', 'What happened']],
    names: [['name', 'Name as it appears'], ['note', 'Where it appears']],
    payments: [['date', 'Date'], ['amount', 'Amount'], ['payee', 'Paid to'], ['purpose', 'What it was for']],
    people: [['name', 'Name'], ['age', 'Age'], ['relationship', 'Relationship']]
  };
  var LOX_TYPES = [
    {id: 'deposits', label: 'Large deposits', re: 'Large deposits', rows: 'deposits', f: [['useFunds', 'These funds', {type: 'select', options: [['will not', 'will NOT be used for this transaction'], ['will', 'WILL be used for this transaction']]}]],
      t: function (s, x) { return ['I am writing to explain the following deposit' + x.pl(s.deposits) + ' to my account' + x.pl(s.deposits) + ':', x.rows('deposits'), 'These funds ' + (s.useFunds === 'will' ? 'will' : 'will not') + ' be used ' + (x.buy ? 'toward the purchase of' : 'in the refinance of') + ' the property' + (x.prop ? ' at ' + x.prop : '') + '.']; }},
    {id: 'payments', label: 'Payments on a bank statement', re: 'Payments on my bank statement', rows: 'payments', f: [['notDebt', 'These are not loans or new debts', {type: 'check', wide: 1}]],
      t: function (s, x) { return ['The following payment' + x.pl(s.payments) + ' shown on my bank statement ' + (x.n(s.payments) === 1 ? 'is' : 'are') + ' explained below:', x.rows('payments'), s.notDebt !== false ? (x.n(s.payments) === 1 ? 'This payment is' : 'These payments are') + ' not for any loan, debt or obligation that is not already listed on my loan application.' : '']; }},
    {id: 'inquiries', label: 'Credit inquiries', re: 'Credit inquiries', rows: 'inquiries', f: [['noNew', 'No new credit was opened from these inquiries', {type: 'check', wide: 1}]],
      t: function (s, x) { return ['The following credit inquiries appear on my credit report:', x.rows('inquiries'), s.noNew !== false ? 'No new credit accounts were opened and no new debt was taken on as a result of these inquiries, other than any account listed above.' : 'Any new account opened from these inquiries is listed above with its terms.']; }},
    {id: 'address', label: 'Address discrepancy / additional addresses', re: 'Addresses on my credit report and documents', rows: 'addresses', f: [['currentAddr', 'My current address', {wide: 1}]],
      t: function (s, x) { return ['The address' + x.pl(s.addresses, 'es') + ' below appear' + (x.n(s.addresses) === 1 ? 's' : '') + ' on my credit report, identification or other documents. ' + (x.n(s.addresses) === 1 ? 'It is explained' : 'Each is explained') + ' below:', x.rows('addresses'), s.currentAddr ? 'My current address is ' + s.currentAddr + '.' : '']; }},
    {id: 'gap', label: 'Gap in employment', re: 'Gap in employment', f: [['gapFrom', 'Not working from', {type: 'date'}], ['gapTo', 'Until', {type: 'date'}], ['gapWhy', 'Reason', {list: ['I was caring for a family member', 'I was looking for a new position after a layoff', 'I was recovering from a medical condition', 'I was attending school', 'I relocated', 'I was on maternity / paternity leave']}], ['employer', 'Current employer'], ['position', 'Position'], ['startDate', 'Started there on', {type: 'date'}]],
      t: function (s, x) { return ['From ' + x.d(s.gapFrom) + ' to ' + x.d(s.gapTo) + ' I was not employed because ' + x.lc(s.gapWhy || '________') + '.', 'I returned to work on ' + x.d(s.startDate) + (s.employer ? ' with ' + s.employer : '') + (s.position ? ' as ' + s.position : '') + ', where I am currently employed full time.']; }},
    {id: 'empchange', label: 'Employment change (hourly to salary, new position, past employer)', re: 'Change in employment', f: [['employer', 'Employer'], ['change', 'What changed', {list: ['my pay changed from hourly to salary', 'I was promoted to a new position', 'my pay increased', 'I changed employers in the same line of work', 'my previous employment ended']}], ['startDate', 'Effective date', {type: 'date'}], ['position', 'Position'], ['pay', 'Current pay (e.g. $85,000 per year)']],
      t: function (s, x) { return ['Effective ' + x.d(s.startDate) + ', ' + (s.change || 'my employment changed') + (s.employer ? ' at ' + s.employer : '') + '.', (s.position || s.pay ? 'I am currently employed' + (s.position ? ' as ' + s.position : '') + (s.pay ? ' earning ' + s.pay : '') + '.' : '') + ' This change is permanent and my employment is ongoing.']; }},
    {id: 'remote', label: 'Remote employment', re: 'Remote employment', f: [['employer', 'Employer'], ['empLocation', 'Employer location'], ['startDate', 'Working remotely since', {type: 'date'}], ['onsite', 'Time on site (if any)', {ph: 'e.g. one day a month'}]],
      t: function (s, x) { return ['I am employed by ' + (s.employer || '________') + (s.empLocation ? ', located in ' + s.empLocation : '') + '. I have worked remotely from home since ' + x.d(s.startDate) + (s.onsite ? ', and I report to the office ' + s.onsite : '') + '.', 'My employer has approved my remote work arrangement, and my move to ' + (x.prop || 'the new property') + ' will not affect my employment or income.']; }},
    {id: 'rentfree', label: 'Living rent free (from the host)', re: 'Rent-free living arrangement', third: 'Host (signs the letter)', f: [['hostRel', 'Host is the borrower\'s', {list: ['mother', 'father', 'parents', 'sister', 'brother', 'grandmother', 'aunt', 'uncle', 'friend']}], ['hostOwns', 'The host', {type: 'select', options: [['owns', 'owns the home'], ['leases', 'leases the home']]}], ['currentAddr', 'Address where they live', {wide: 1}], ['since', 'Living there since', {type: 'date'}], ['signerPhone', 'Host phone']],
      t: function (s, x) { var who = x.who(); return ['This letter is to confirm that ' + who + ' currently reside' + (x.many ? '' : 's') + ' at ' + (s.currentAddr || '________') + ' with ' + (x.many ? 'their ' : 'my ') + (s.hostRel || 'relative') + ', ' + (s.signer || '________') + ', who ' + (s.hostOwns === 'leases' ? 'is the leaseholder of' : 'owns') + ' the property. ' + (x.many ? 'They do' : 'They do') + ' not pay rent or contribute to the housing payments; all rent and household expenses are paid by ' + (s.signer || 'me') + '.', 'This arrangement has been in place since ' + x.d(s.since) + ', and there is no lease between us, as this is a family living arrangement.', 'If you need any further information, please contact ' + (s.signer || 'me') + (s.signerPhone ? ' at ' + s.signerPhone : '') + '.']; }},
    {id: 'rent', label: 'Rent expense / housing history', re: 'Housing payment history', f: [['landlord', 'Landlord'], ['rentAmt', 'Monthly rent'], ['currentAddr', 'Rental address', {wide: 1}], ['since', 'Renting since', {type: 'date'}], ['method', 'Paid by', {list: ['check', 'bank transfer', 'Zelle', 'cash with receipts', 'money order']}]],
      t: function (s, x) { return ['I rent ' + (s.currentAddr || 'my home') + ' from ' + (s.landlord || '________') + ' for ' + (s.rentAmt ? x.money(s.rentAmt) : '$________') + ' per month, and have since ' + x.d(s.since) + '.', 'I pay the rent ' + (s.method ? 'by ' + s.method : 'each month') + ' and have made every payment on time.']; }},
    {id: 'occupancy', label: 'Occupancy - primary residence', re: 'Occupancy of the subject property', f: [['moveIn', 'Moving in by', {type: 'date', ph: 'within 60 days of closing'}], ['currentPlan', 'Current home', {list: ['will be sold', 'will be rented out', 'is rented and the lease ends', 'will be returned to the landlord']}]],
      t: function (s, x) { return ['I intend to occupy ' + (x.prop || 'the subject property') + ' as my primary residence ' + (s.moveIn ? 'by ' + x.d(s.moveIn) : 'within 60 days of closing') + ' and to live there for at least one year.', s.currentPlan ? 'My current home ' + s.currentPlan + '.' : '']; }},
    {id: 'motivation', label: 'Reason for the move / keeping the current home', re: 'Purchase of a new primary residence', f: [['why', 'Reason for buying', {list: ['I relocated for work', 'my family needs more space', 'I want to be closer to family', 'a shorter commute to work', 'a better school district']}], ['currentAddr', 'Current home address', {wide: 1}], ['currentPlan', 'The current home', {type: 'select', options: [['sell', 'will be sold'], ['rent', 'will be rented out'], ['keep', 'will be kept for now and sold']]}]],
      t: function (s, x) { var p = s.currentPlan === 'rent' ? 'I will rent out my current home' + (s.currentAddr ? ' at ' + s.currentAddr : '') + '.' : s.currentPlan === 'keep' ? 'I am temporarily keeping my current home' + (s.currentAddr ? ' at ' + s.currentAddr : '') + ' until it can be sold, and do not intend to keep it as a long-term residence.' : 'I am selling my current home' + (s.currentAddr ? ' at ' + s.currentAddr : '') + '.'; return ['I am purchasing ' + (x.prop || 'a new home') + ' as my new primary residence because ' + x.lc(s.why || '________') + '.', p]; }},
    {id: 'cashout', label: 'Purpose of cash-out', re: 'Use of cash-out proceeds', f: [['amount', 'Approximate cash-out'], ['use', 'Use of the funds', {list: ['home improvements', 'paying off consumer debt', 'college tuition', 'reserves and savings', 'investment in another property', 'business purposes']}]],
      t: function (s, x) { return ['The cash-out proceeds of approximately ' + (s.amount ? x.money(s.amount) : '$________') + ' from the refinance of ' + (x.prop || 'my property') + ' will be used for ' + (s.use || '________') + '.']; }},
    {id: 'business', label: 'Business purpose (investment property)', re: 'Business purpose of the loan', f: [['use', 'Use of the property', {list: ['rental to tenants', 'resale after renovation', 'my business operations']}]],
      t: function (s, x) { return ['The property at ' + (x.prop || '________') + ' is being ' + (x.buy ? 'purchased' : 'refinanced') + ' for business purposes (' + (s.use || 'rental to tenants') + '). It will not be occupied by me or any member of my family, and the loan proceeds will be used for business purposes only.']; }},
    {id: 'divorce', label: 'Divorce / separation', re: 'Divorce', f: [['exName', 'Former spouse'], ['divDate', 'Divorce final on', {type: 'date'}], ['support', 'Support paid or received', {ph: 'e.g. I pay $1,200 a month in child support until 2031', wide: 1}]],
      t: function (s, x) { return ['I was divorced from ' + (s.exName || '________') + ' on ' + x.d(s.divDate) + '.', s.support ? s.support.replace(/\.?$/, '.') : 'I do not pay or receive alimony or child support.', 'Any accounts we held jointly are listed with their status in my loan application.']; }},
    {id: 'lates', label: 'Late payments / derogatory credit', re: 'Late payments on my credit report', rows: 'lates', f: [['why', 'Cause', {list: ['a temporary loss of income', 'a medical emergency', 'a billing error by the creditor', 'an oversight while I was moving', 'a change in autopay accounts']}]],
      t: function (s, x) { return ['The late payment' + x.pl(s.lates) + ' shown below occurred because of ' + (s.why || '________') + ':', x.rows('lates'), 'This was an isolated situation that has been resolved. All of my accounts are current, and I have taken steps so it does not happen again.']; }},
    {id: 'names', label: 'Name variations / AKA', re: 'Names on my credit report', rows: 'names', f: [],
      t: function (s, x) { return ['The names below appear on my credit report and documents, and all of them refer to me:', x.rows('names'), 'I have not used any other names.']; }},
    {id: 'access', label: 'Full access to business funds (from a co-owner)', re: 'Access to business funds', third: 'Co-owner (signs the letter)', f: [['business', 'Business'], ['ownerPct', 'Co-owner\'s ownership %'], ['accounts', 'Account(s)', {ph: 'e.g. Chase checking ending 4023'}]],
      t: function (s, x) { return ['I, ' + (s.signer || '________') + ', am ' + (s.ownerPct ? s.ownerPct.replace(/%?$/, '%') + ' ' : 'a ') + 'owner of ' + (s.business || '________') + '. ' + x.who() + (x.many ? ' have' : ' has') + ' full access to the business account' + (s.accounts ? 's (' + s.accounts + ')' : 's') + ' and my permission to use these funds toward ' + (x.buy ? 'the purchase of ' : 'the refinance of ') + (x.prop || 'the property') + '.', 'The use of these funds will not have a negative effect on the business.']; }},
    {id: 'emd', label: 'Source of the earnest money deposit', re: 'Earnest money deposit', f: [['amount', 'Deposit amount'], ['date1', 'Paid on', {type: 'date'}], ['account', 'From account', {ph: 'e.g. Chase checking ending 1126'}]],
      t: function (s, x) { return ['The earnest money deposit of ' + (s.amount ? x.money(s.amount) : '$________') + ' paid on ' + x.d(s.date1) + ' came from my ' + (s.account || '________') + ' account. These funds are my own savings and were not borrowed.']; }},
    {id: 'dependents', label: 'Dependents', re: 'Dependents', rows: 'people', f: [],
      t: function (s, x) { return ['The following ' + (x.n(s.people) === 1 ? 'is my dependent' : 'are my dependents') + ':', x.rows('people')]; }},
    {id: 'permission', label: 'Permission / authorization', re: 'Authorization', f: [['grantee', 'I authorize'], ['action', 'To', {list: ['update my insurance policy for the purposes of a refinance', 'speak with my insurance agent about my policy', 'obtain a payoff statement for my current mortgage', 'verify my employment and income']}]],
      t: function (s, x) { return ['I grant permission to ' + (s.grantee || '________') + ' to ' + (s.action || '________') + '.']; }},
    {id: 'custom', label: 'Other (write your own)', re: 'Letter of explanation', f: [], t: function () { return ['']; }}
  ];
  function loxType(s) { return LOX_TYPES.filter(function (t) { return t.id === s.type; })[0] || LOX_TYPES[0]; }
  B.lox = {
    label: 'Letter of explanation', sub: 'Deposits, inquiries, addresses, gaps, rent free, occupancy and more',
    init: function () {
      var f = file();
      return {style: 'plain', type: 'deposits', date: dateFromPicker(iso()), salutation: 'To Whom It May Concern:', subject: '', loanNumber: '', lender: '',
        borrowers: f.borrowers.length ? f.borrowers.map(function (n) { return {name: n, mail: ''}; }) : [{name: '', mail: ''}], signer: '', signerPhone: '',
        address: f.address, city: f.city, state: stateName(f.state), zip: f.zip, county: f.county, addrFree: '', purpose: /refi/i.test(String((f.inputs || {}).loanPurpose || '')) ? 'Refinance' : 'Purchase',
        deposits: [{date: '', amount: '', account: '', source: ''}], inquiries: [{creditor: '', date: '', result: 'No new credit was opened'}], addresses: [{address: '', from: '', to: '', note: ''}], lates: [{creditor: '', date: '', note: ''}], names: [{name: '', note: ''}], people: [{name: '', age: '', relationship: ''}], payments: [{date: '', amount: '', payee: '', purpose: ''}], notDebt: true,
        useFunds: 'will not', noNew: true, body: '', extra: '', closing: 'Sincerely,', cond: '', sigDates: true, logo: '', logoSize: '52', logoPos: 'left'};
    },
    fix: function (s) { Object.keys(LOX_COLS).forEach(function (k) { if (!Array.isArray(s[k]) || !s[k].length) { var o = {}; LOX_COLS[k].forEach(function (c) { o[c[0]] = ''; }); s[k] = [o]; } }); },
    gen: function (s) {   /* the generated wording for the kind of letter chosen */
      var T = loxType(s), bor = names(s.borrowers), pa = String(s.addrFree || '').trim() ? s.addrFree.replace(/\n/g, ', ') : fullAddress(s);
      var x = {prop: pa, buy: !/refi/i.test(s.purpose || ''), many: bor.length > 1, n: function (a) { return (a || []).filter(function (r) { return Object.keys(r).some(function (k) { return String(r[k] || '').trim(); }); }).length; },
        pl: function (a, suf) { return x.n(a) === 1 ? '' : (suf || 's'); }, d: function (v) { return v ? when(v, slashDate) : '________'; }, lc: function (v) { return String(v).charAt(0).toLowerCase() + String(v).slice(1); },
        money: function (v) { return /^\$/.test(String(v).trim()) || !N(v) ? String(v) : usd(v); }, who: function () { return bor.join(' and ') || '________'; }, rows: function (k) { return {rows: k}; }};
      return T.t(s, x).filter(function (p) { return p && (typeof p === 'object' || String(p).trim()); });
    },
    form: function () {
      var b = 'lox', s = drafts[b], T = loxType(s);
      var rowsBlock = function (k) {
        var cols = LOX_COLS[k], arr = s[k];
        return '<fieldset><legend>' + esc({deposits: 'Deposits', inquiries: 'Inquiries', addresses: 'Addresses', lates: 'Late payments', names: 'Names', people: 'Dependents'}[k]) + '</legend>' + arr.map(function (r, i) {
          return '<div class="g" style="margin-bottom:6px">' + cols.map(function (c) { return '<label class="f">' + esc(c[1]) + '<input data-b="lox" data-list="' + k + '" data-i="' + i + '" data-f="' + c[0] + '" value="' + esc(r[c[0]] || '') + '"' + (k === 'inquiries' && c[0] === 'result' ? ' list="mtBlx-res"' : '') + '></label>'; }).join('') +
            (arr.length > 1 ? '<div class="row" style="align-items:end"><button type="button" class="x" data-a="rm" data-b="lox" data-list="' + k + '" data-i="' + i + '">Remove</button></div>' : '') + '</div>';
        }).join('') + '<button type="button" class="btn" data-a="add" data-b="lox" data-list="' + k + '">+ Add a row</button>' + (k === 'inquiries' ? '<datalist id="mtBlx-res"><option value="No new credit was opened"><option value="Shopping for this mortgage - no other loan"><option value="New account opened - included in my application"><option value="Not authorized by me - disputed"></datalist>' : '') + '</fieldset>';
      };
      var sugg = (s.suggest || []).length ? '<fieldset><legend>Explanations the conditions ask for (' + s.suggest.length + ')</legend>' + s.suggest.map(function (g, i) { return '<div class="row" style="align-items:flex-start;gap:8px;margin-bottom:6px"><button type="button" class="btn" data-a="loxUse" data-i="' + i + '">Write this one</button><div class="note" style="margin:0">' + esc(g.text) + ' <i>(' + esc((LOX_TYPES.filter(function (t) { return t.id === g.type; })[0] || {}).label || '') + ')</i></div></div>'; }).join('') + '</fieldset>' : '';
      var fromCommit = (drafts.commit && drafts.commit.conditions || []).some(function (c) { return LOX_RE.test(c.text) || LOX_RE.test(c.cat); });
      return dropZone('loxfile', 'Drop the approval, a bank statement or a credit report', 'An approval or condition list: every explanation it asks for is listed below. A bank statement: its deposits fill the table. A credit report: its inquiries fill the table.') +
        (fromCommit ? '<div class="row" style="margin:6px 0"><button type="button" class="btn" data-a="loxFromCommit">List the explanations the commitment letter\'s conditions ask for</button></div>' : '') + sugg +
        '<fieldset><legend>Letter</legend><div class="g">' + field(b, 'type', 'Kind of letter', {type: 'select', options: LOX_TYPES.map(function (t) { return [t.id, t.label]; }), wide: 1}) + field(b, 'style', 'Layout', {type: 'select', options: LOX_STYLES, wide: 1}) +
        field(b, 'date', 'Date', {type: 'date'}) + field(b, 'subject', 'Subject (RE:)', {ph: T.re}) + field(b, 'salutation', 'Greeting', {list: ['To Whom It May Concern:', 'Dear Underwriter:', 'Dear Sir or Madam:']}) + field(b, 'loanNumber', 'Loan number') + field(b, 'lender', 'Lender (formal layout)') + field(b, 'purpose', 'Transaction', {type: 'select', options: ['Purchase', 'Refinance']}) + '</div>' +
        (s.cond ? '<div class="note">Condition: ' + esc(s.cond) + '</div>' : '') + '</fieldset>' +
        people(b, 'borrowers', 'Borrowers', 4, {extra: ['mail', 'Mailing address (formal layout)']}) +
        (T.third ? '<fieldset><legend>' + esc(T.third) + '</legend><div class="g">' + field(b, 'signer', 'Name') + '</div></fieldset>' : '') +
        (T.f.length ? '<fieldset><legend>' + esc(T.label) + '</legend><div class="g">' + T.f.map(function (q) { return field(b, q[0], q[1], q[2] || {}); }).join('') + '</div></fieldset>' : '') +
        (T.rows ? rowsBlock(T.rows) : '') + propertyBlock(b) +
        '<fieldset><legend>Wording</legend><div class="g">' + field(b, 'body', 'Letter text (blank = the wording for this kind of letter; type here to write your own)', {type: 'textarea', wide: 1, rows: 7, ph: B.lox.gen(s).filter(function (p) { return typeof p === 'string'; }).join('\n\n')}) +
        field(b, 'extra', 'Add a paragraph (optional)', {type: 'textarea', wide: 1, rows: 2}) + field(b, 'closing', 'Closing', {list: ['Sincerely,', 'Thank you for your consideration.\nSincerely,', 'Respectfully,', 'Signed,']}) + field(b, 'sigDates', 'Date line under each signature', {type: 'check'}) + '</div>' +
        '<div class="row" style="margin-top:6px"><button type="button" class="btn" data-a="loxUseGen">Copy the generated wording into the text box to edit</button></div></fieldset>' + fmtFields(b) + logoBlock(b);
    },
    doc: function (s) {
      var T = loxType(s), bor = names(s.borrowers), st = s.style || 'plain', table = st === 'table';
      var pa = String(s.addrFree || '').trim() ? esc(s.addrFree).replace(/\n/g, ', ') : esc(fullAddress(s)), subj = s.subject || T.re;
      var rowsHtml = function (k) {
        var cols = LOX_COLS[k], L = (s[k] || []).filter(function (r) { return cols.some(function (c) { return String(r[c[0]] || '').trim(); }); });
        if (!L.length) return '';
        var val = function (r, c) { var v = String(r[c[0]] || ''); return c[0] === 'amount' && N(v) && !/^\$/.test(v.trim()) ? usd(v) : v; };
        if (table) return '<table class="lxt"><thead><tr>' + cols.map(function (c) { return '<th>' + esc(c[1]) + '</th>'; }).join('') + '</tr></thead><tbody>' + L.map(function (r) { return '<tr>' + cols.map(function (c) { return '<td>' + esc(val(r, c)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
        return '<ul class="lxl">' + L.map(function (r) { var v = cols.map(function (c) { return val(r, c); }); var hd = k === 'deposits' ? [v[2], v[1] ? 'deposit of ' + v[1] : '', v[0] ? 'on ' + v[0] : ''].filter(Boolean).join(' - ') : '', src = String(v[3] || '').replace(/\s*-\s*$/, ''); return '<li>' + esc(k === 'deposits' ? hd + (hd && src ? ': ' : '') + src : k === 'addresses' ? v[0] + (v[1] || v[2] ? ' (' + [v[1], v[2]].filter(Boolean).join(' to ') + ')' : '') + (v[3] ? ': ' + v[3] : '') : k === 'people' ? [v[0], v[1] ? 'age ' + v[1] : '', v[2]].filter(Boolean).join(', ') : v.filter(Boolean).join(' - ')) + '</li>'; }).join('') + '</ul>';
      };
      var paras = String(s.body || '').trim() ? s.body.split(/\n\s*\n/).map(function (p) { return '<p>' + esc(p.trim()).replace(/\n/g, '<br>') + '</p>' + (T.rows && /:\s*$/.test(p.trim()) ? rowsHtml(T.rows) : ''); }).join('') + (T.rows && !/:\s*(\n|$)/.test(s.body) ? rowsHtml(T.rows) : '')
        : B.lox.gen(s).map(function (p) { return typeof p === 'object' ? rowsHtml(p.rows) : '<p>' + esc(p) + '</p>'; }).join('');
      if (String(s.extra || '').trim()) paras += '<p>' + esc(s.extra).replace(/\n/g, '<br>') + '</p>';
      var signers = T.third && s.signer ? [s.signer] : bor.length ? bor : [''];
      var sig = '<p class="lxc">' + esc(s.closing || 'Sincerely,').replace(/\n/g, '<br>') + '</p><div class="lxs">' + signers.map(function (n) { return '<div class="sg"><div class="ln"></div><div>' + esc(n || 'Borrower') + '</div>' + (T.third && s.signerPhone ? '<div class="sm">' + esc(s.signerPhone) + '</div>' : '') + (s.sigDates !== false ? '<div class="sm">Date: ____________________</div>' : '') + '</div>'; }).join('') + '</div>';
      var date = '<p>' + esc(when(s.date, slashDate)) + '</p>', hi = '<p class="lxh">' + esc(s.salutation || 'To Whom It May Concern:') + '</p>';
      var re = '<table class="lxr"><tr><td>RE:</td><td><b>' + esc(subj) + '</b></td></tr>' + (bor.length ? '<tr><td>Borrower' + (bor.length > 1 ? 's' : '') + ':</td><td>' + esc(bor.join(' & ')) + '</td></tr>' : '') + (pa ? '<tr><td>Property:</td><td>' + pa + '</td></tr>' : '') + (s.loanNumber ? '<tr><td>Loan #:</td><td>' + esc(s.loanNumber) + '</td></tr>' : '') + '</table>';
      var lg = s.logo ? '<div style="margin-bottom:.2in">' + logoImg(s) + '</div>' : '';
      var body;
      if (st === 're') body = lg + date + re + hi + paras + sig;
      else if (st === 'formal') { var sender = (s.borrowers || []).map(function (p) { return typeof p === 'object' ? p : {name: p}; }).filter(function (p) { return p.name; }); body = lg + '<div class="lxf">' + sender.map(function (p) { return '<div><b>' + esc(p.name) + '</b>' + (p.mail ? '<br>' + esc(p.mail) : '') + '</div>'; }).join('') + '</div>' + date + (s.lender ? '<p>' + esc(s.lender) + '<br>Underwriting Department</p>' : '') + re + hi + paras + sig; }
      else if (table) body = lg + '<h1 class="lxti">Letter of Explanation</h1><table class="lxk"><tr><th>Date</th><td>' + esc(when(s.date, slashDate)) + '</td></tr><tr><th>Subject</th><td>' + esc(subj) + '</td></tr>' + (bor.length ? '<tr><th>Borrower' + (bor.length > 1 ? 's' : '') + '</th><td>' + esc(bor.join(' & ')) + '</td></tr>' : '') + (pa ? '<tr><th>Property</th><td>' + pa + '</td></tr>' : '') + (s.loanNumber ? '<tr><th>Loan #</th><td>' + esc(s.loanNumber) + '</td></tr>' : '') + '</table>' + hi + paras + sig;
      else body = lg + date + hi + paras + sig;
      return page(st === 'table' ? 'ari' : 'cal', caseHtml(body, s), CSS_LOX + fmtCss(s));
    }
  };
  var CSS_LOX = 'p{margin:0 0 .16in;line-height:1.45}.lxh{margin-top:.18in}ul.lxl{margin:-.06in 0 .16in .3in;padding:0}ul.lxl li{margin:0 0 4px;line-height:1.4}table.lxr{border-collapse:collapse;margin:.12in 0 .1in}table.lxr td{padding:1px 10px 1px 0;vertical-align:top}table.lxr td:first-child{font-weight:700;white-space:nowrap}' +
    '.lxc{margin-top:.28in}.lxs{display:grid;grid-template-columns:1fr 1fr;gap:.35in .5in;margin-top:.1in}.lxs .ln{border-bottom:1px solid #000;height:34px;margin-bottom:3px}.lxs .sm{font-size:9.5pt;color:#333;margin-top:2px}.lxf{display:flex;gap:.4in;margin-bottom:.25in}' +
    'h1.lxti{font-size:16pt;color:#1f3a5f;border-bottom:2px solid #1f3a5f;padding-bottom:5px;margin:0 0 .14in}table.lxk{border-collapse:collapse;width:100%;margin-bottom:.12in;font-size:10pt}table.lxk th{text-align:left;width:1.4in;background:#eef3fa;color:#1f3a5f;padding:5px 8px;border:1px solid #c5d3e4}table.lxk td{padding:5px 8px;border:1px solid #c5d3e4}' +
    'table.lxt{border-collapse:collapse;width:100%;margin:-.04in 0 .16in;font-size:10pt}table.lxt th{background:#1f3a5f;color:#fff;text-align:left;padding:5px 7px}table.lxt td{border-bottom:1px solid #d5dde8;padding:5px 7px}' + CSS_LOGO;
  /* conditions that ask for an explanation, and which kind of letter fits each */
  var LOX_RE = /letter\s*of\s*explanation|\bLO[XE]\b|to\s*explain|explanation|explain\b/i;
  function loxGuess(t) {
    t = String(t || '');
    return /payments?\s*to\b/i.test(t) ? 'payments' : /deposit|large\s*dep|transfer|sourc/i.test(t) ? 'deposits' : /inquir/i.test(t) ? 'inquiries' : /address|photo\s*ID|driver/i.test(t) ? 'address' : /gap|employment\s*history|unemploy/i.test(t) ? 'gap'
      : /remote|work\s*from\s*home/i.test(t) ? 'remote' : /rent\s*free|living\s*with/i.test(t) ? 'rentfree' : /late|derog|delinq|collection|charge.?off/i.test(t) ? 'lates' : /occup|primary\s*res/i.test(t) ? 'occupancy'
      : /cash.?out/i.test(t) ? 'cashout' : /business\s*purpose|investment/i.test(t) ? 'business' : /divorce|separat/i.test(t) ? 'divorce' : /\bAKA\b|name/i.test(t) ? 'names' : /access|business\s*(fund|account)/i.test(t) ? 'access'
      : /EMD|earnest/i.test(t) ? 'emd' : /depend/i.test(t) ? 'dependents' : /hourly|salary|employ/i.test(t) ? 'empchange' : /payment/i.test(t) ? 'deposits' : 'custom';
  }
  /* names and addresses the condition quotes go straight into the rows: "deposits from A, B, C", "payments to X",
     "address on photo ID is 9017 186th Street" */
  function loxPrefill(s, g) {
    var t = g.text.replace(/\s+/g, ' '), who = function (re) { var m = t.match(re); return m ? m[1].split(/\s*,\s*|\s+and\s+|\s*&\s*/).map(function (x) { return x.trim(); }).filter(function (x) { return /^[A-Z][a-z'.-]+(\s[A-Z][A-Za-z'.-]+){1,3}$/.test(x); }) : []; };
    if (g.type === 'deposits') { var from = who(/deposits?\s*from\s+(.+?)(?:\s+noted|\s+on\s+(?:the\s+)?bank|\.|$)/i); if (from.length) s.deposits = from.map(function (n) { return {date: '', amount: '', account: '', source: 'Deposit from ' + n}; }); }
    if (g.type === 'payments') { var to = who(/payments?\s*to\s+(.+?)(?:\s+noted|\s+on\s+(?:the\s+)?bank|\.|$)/i); if (to.length) s.payments = to.map(function (n) { return {date: '', amount: '', payee: n, purpose: ''}; }); }
    if (g.type === 'address') { var ad = t.match(/\bis\s+(\d{1,6}[\w .'#-]{3,60}?)(?:\s*[.,;]|\s+(?:and|-)\s|$)/i); if (ad) s.addresses = [{address: ad[1].trim(), from: '', to: '', note: ''}]; }
  }
  function loxSuggest(conds) { return conds.filter(function (c) { return LOX_RE.test(c.text || '') || LOX_RE.test(c.cat || ''); }).filter(function (c) { return !/CPA|tax\s*preparer|accountant/i.test(c.text || ''); }).map(function (c) { var t = (c.cat ? c.cat + ' - ' : '') + c.text; return {text: t, type: loxGuess(c.text)}; }); }
  /* a bank statement's deposits over $1,000, a credit report's inquiries */
  function loxDeposits(text) {
    var out = [], seen = {};
    String(text || '').split('\n').forEach(function (l) {
      if (!/deposit|transfer\s*(from|in)|zelle\s*from|mobile\s*dep|credit\b|incoming/i.test(l) || /withdraw|debit\s*card|purchase|fee\b/i.test(l)) return;
      var d = l.match(/\b(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\b/), a = (l.match(/\$?\s?\d{1,3}(?:,\d{3})*\.\d{2}/g) || []).map(function (v) { return N(v); }).filter(function (v) { return v >= 1000; });
      if (!a.length) return; var k = (d ? d[1] : '') + a[0]; if (seen[k]) return; seen[k] = 1;
      out.push({date: d ? d[1] : '', amount: a[0].toFixed(2), account: '', source: l.replace(/\s{2,}/g, ' ').replace(/\$?\s?\d{1,3}(?:,\d{3})*\.\d{2}/g, '').replace(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g, '').trim().slice(0, 60)});
    });
    return out.slice(0, 20);
  }
  function loxInquiries(text) {
    var out = [], T = String(text || ''), i = T.search(/inquir/i); if (i < 0) return out;
    T.slice(i, i + 6000).split('\n').forEach(function (l) { var d = l.match(/\b(\d{1,2}\/\d{1,2}\/\d{2,4})\b/); if (!d) return; var nm = l.replace(d[0], '').replace(/inquir\w*|\bdate\b|\bINDIRECT\b|\bDIRECT\b/gi, '').replace(/\s{2,}/g, ' ').trim(); if (nm.length > 2 && nm.length < 60) out.push({creditor: nm, date: d[1], result: 'No new credit was opened'}); });
    return out.slice(0, 15);
  }

  /* ======================================================= CPA / TAX PREPARER LETTER (57.5)
     The preparer confirms the facts a lender asks for: how long they have prepared the returns, ownership, when the
     business started, that it is active and current on taxes, and that using business funds will not hurt it. Five
     letterheads, a logo, statements switched on and off, your own statements, the businesses from the Income Calculator,
     and the preparer's details read from an earlier letter. */
  var CPA_STYLES = [['letterhead', 'Firm letterhead - centered name, "based upon the records available to us" list'], ['certify', 'Certification letter - "CPA LETTER" title, narrative paragraphs'], ['sideband', 'Side-band letterhead - colored band, firm block on the right'], ['modern', 'Modern - firm bar, facts table, statements'], ['brief', 'Brief - logo left, short confirmation'],
    ['reblock', 'Ownership & liquidity - logo, "Re:" block, footer address bar'], ['split', 'Good standing & wages - logo box left, preparer right'], ['transmittal', 'Return transmittal - returns prepared, no balance due'], ['centered', 'Centered letterhead - firm name stacked in the middle, "Re:" line, one paragraph, signed on the right']];
  var CPA_ENT = ['Sole proprietorship (Schedule C)', 'Single-member LLC (Schedule C)', 'LLC taxed as a partnership (Form 1065)', 'Partnership (Form 1065)', 'S corporation (Form 1120-S)', 'C corporation (Form 1120)'];
  var CPA_ST = [['stSince', 'Years we have prepared the returns'], ['stOwner', 'Ownership'], ['stEst', 'When the business started / self-employed since'], ['stPrior', 'How it filed before (e.g. Schedule C before the LLC)'], ['stStanding', 'Active and in good standing'],
    ['stTaxes', 'Current on tax obligations'], ['stAck', 'IRS e-file acceptances attached (Form 9325)'], ['stSubst', 'Income checked against source documents (W-2s, 1099s)'], ['stFunds', 'Use of business funds will not harm the business'], ['stAccess', 'Full access to the business account'], ['stOngoing', 'Business is stable and ongoing'], ['stDebts', 'Debts paid by the business'], ['stExt', 'Extension filed'], ['stWage', 'Wage income on the return (owner-officer wages)'], ['stExplain', 'Explanation the lender asked for'], ['stDisclaim', 'Prepared for mortgage purposes (disclaimer)']];
  B.cpa = {
    label: 'CPA / tax preparer letter', sub: 'Self-employment, ownership, use of business funds',
    init: function () {
      var f = file(), y = new Date().getFullYear(), d = {style: 'letterhead', date: dateFromPicker(iso()), voice: 'I', cred: 'CPA', prepName: '', firm: '', firmAddr1: '', firmAddr2: '', firmPhone: '', firmFax: '', firmEmail: '', firmWeb: '', firm2: '', license: '', ptin: '', members: '',
        clients: f.borrowers.length ? f.borrowers.map(function (n) { return {name: n}; }) : [{name: ''}], title: 'Mr.', ssn4: '', biz: '', ent: CPA_ENT[0], ownPct: '100', bizType: '', bizAddr: '', bizPhone: '', estDate: '', selfSince: '', since: String(y - 3), years: (y - 2) + ' and ' + (y - 1), priorForm: '', priorUntil: '',
        state: stateName(f.state), fundsAmt: '', acct: '', debts: '', extYear: String(y - 1), explain: '', extra: [''], substDocs: 'W-2s and 1099s', closing: 'Should you require any additional information, please feel free to contact ' + 'me.', signoff: 'Sincerely,', biz2: '', wageAmt: '', wageLine: 'Line 7 of Form 1120-S', wageTitle: 'president and sole owner', returnsList: 'U.S. Return of Partnership Income (Form 1065)\nNew York Partnership Return (Form IT-204)', fedForm: (y - 1) + ' Form 1065', stForm: 'New York ' + (y - 1) + ' Form IT-204', clientAddr: '', color: '#2f5d50', logo: '', logoSize: '52', logoPos: 'left'};
      CPA_ST.forEach(function (x) { d[x[0]] = /stSince|stOwner|stEst|stStanding|stTaxes|stDisclaim/.test(x[0]); });
      return d;
    },
    fix: function (s) { if (!s.extra) s.extra = ['']; if (!s.clients) s.clients = [{name: ''}]; },
    stmts: function (s) {
      var we = s.voice === 'We', I = we ? 'we' : 'I', my = we ? 'our' : 'my', Ihave = we ? 'We have' : 'I have', cl = names(s.clients), c = cl.join(' and ') || '________', are = cl.length > 1 ? 'are' : 'is', has = cl.length > 1 ? 'have' : 'has';
      var biz = s.biz || 'the business', own = String(s.ownPct || '').replace(/%?$/, '%'), corp = /corporation|LLC|partnership/i.test(s.ent || '');
      var yrs = function (v) { var d = parseDate(v); if (!d) return 0; return Math.floor((Date.now() - d) / (365.25 * 864e5)); }, ey = yrs(s.estDate);
      var L = [];
      if (s.stSince) L.push(Ihave + ' prepared the federal' + (corp ? ' and business' : '') + ' tax returns for ' + c + (s.ssn4 ? ' (SSN ending ' + s.ssn4 + ')' : '') + ' since ' + (s.since || '________') + (s.years ? ', including tax years ' + s.years : '') + '.');
      if (s.stOwner) L.push(c + ' ' + are + (cl.length > 1 ? ' owners' : ' the owner') + ' of ' + biz + (s.bizType ? ', a ' + s.bizType + ' business,' : '') + ' with ' + (cl.length > 1 ? 'a combined ' : 'an ') + 'ownership interest of ' + own + '. The business files as a ' + (s.ent || 'sole proprietorship').replace(/\s*\(.*\)/, '').toLowerCase() + (/\((.*)\)/.test(s.ent || '') ? ' (' + s.ent.match(/\((.*)\)/)[1] + ')' : '') + '.');
      if (s.stEst) L.push(biz.charAt(0).toUpperCase() + biz.slice(1) + ' was established on ' + (s.estDate ? when(s.estDate) : '________') + (ey >= 1 ? ' and has been in operation for ' + ey + ' year' + (ey === 1 ? '' : 's') : '') + '. ' + c + ' ' + has + ' been self-employed since ' + (s.selfSince ? when(s.selfSince) : s.estDate ? when(s.estDate) : '________') + '.');
      if (s.stPrior && s.priorForm) L.push('Prior to ' + (s.priorUntil ? when(s.priorUntil) : 'its formation') + ', the business operated and filed its federal income tax returns as ' + s.priorForm + '.');
      if (s.stStanding) L.push('The business is currently open, operating and in good standing' + (s.state ? ' in the State of ' + s.state : '') + (s.bizAddr ? ', with its address at ' + s.bizAddr : '') + (s.bizPhone ? ' and phone number ' + s.bizPhone : '') + '.');
      if (s.stTaxes) L.push('To the best of ' + my + ' knowledge, ' + c + ' ' + are + ' current with all federal and state tax obligations, and no balance is due' + (s.years ? ' for tax years ' + s.years : '') + '.');
      if (s.stAck) { var yl0 = String(s.years || '').match(/\b(?:19|20)\d{2}\b/g) || []; L.push('The IRS e-file acknowledgements (Form 9325)' + (yl0.length ? ' for tax year' + (yl0.length > 1 ? 's ' : ' ') + String(s.years).trim() : '') + ' are attached, confirming that the returns were filed and accepted.'); }
      if (s.stSubst) L.push('The income reported in the returns was substantiated from primary source documents' + (String(s.substDocs || '').trim() ? ', including ' + String(s.substDocs).trim() : '') + ', which can be provided by the taxpayer.');
      if (s.stFunds) L.push('Based on ' + my + ' review of the business\'s financial records, the business has sufficient funds' + (s.fundsAmt ? ' (approximately ' + (N(s.fundsAmt) ? usd(s.fundsAmt) : s.fundsAmt) + ')' : '') + ' available, and the withdrawal of ' + (s.fundsAmt ? 'these funds' : 'business funds') + ' toward ' + (cl.length > 1 ? 'their' : 'the') + ' home purchase will not have a material adverse effect on the ongoing operations or financial stability of the business.');
      if (s.stAccess) L.push(c + ' ' + has + ' full access to the business bank account' + (s.acct ? ' (' + s.acct + ')' : 's') + ' and may use those funds without affecting ' + (cl.length > 1 ? 'their' : 'the') + ' personal finances.');
      if (s.stOngoing) L.push('Based on ' + my + ' review of the financial records and tax filings, the business is stable and ongoing, and ' + I + ' have no knowledge of any plan to close or sell it.');
      if (s.stDebts && s.debts) L.push('The following obligations in ' + c + '\'s name are paid by the business: ' + s.debts + '.');
      if (s.stExt) L.push('An extension has been filed for tax year ' + (s.extYear || '________') + '.');
      if (s.stWage) L.push((I === 'we' ? 'We' : 'I') + ' can also confirm that the ' + (s.wageAmt ? (N(s.wageAmt) ? usd(s.wageAmt, 0) : s.wageAmt) : '$________') + ' reported on ' + (s.wageLine || '________') + ' is the wage income for ' + c + ', the ' + (s.wageTitle || 'owner') + ' of ' + biz + '.');
      if (s.stExplain && s.explain) { var ex = String(s.explain).trim(); if (/[:\-–]$/.test(ex)) ex += ' ________'; L.push(ex.replace(/([^.])\s*$/, '$1.')); }
      (s.extra || []).forEach(function (t) { if (String(t || '').trim()) L.push(String(t).trim()); });
      return L;
    },
    form: function () {
      var b = 'cpa', s = drafts[b], S0 = G('S'), biz = S0 ? (S0.schc || []).concat(S0.corp || []).filter(function (x) { return x.name; }) : [];
      var conds = (drafts.commit && drafts.commit.conditions || []).filter(function (c) { return /CPA|tax\s*preparer|accountant/i.test(c.text || ''); });
      return dropZone('cpafile', 'Drop an earlier letter from this preparer, or the approval', 'An earlier CPA letter: the preparer\'s name, firm, address, phone, fax, email and PTIN are filled in. A letter for this client, with or without its IRS e-file acknowledgements (Form 9325): also the client, how the business files and since when, the tax years and the statements it makes. An approval or condition list: the CPA conditions are listed so the letter answers them.') +
        (conds.length || (s.condList || []).length ? '<fieldset><legend>What the conditions ask the CPA for</legend>' + (s.condList || conds.map(function (c) { return (c.cat ? c.cat + ' - ' : '') + c.text; })).map(function (t, i) { return '<div class="row" style="align-items:flex-start;gap:8px;margin-bottom:6px"><button type="button" class="btn" data-a="cpaUse" data-t="' + esc(t) + '">Answer it</button><div class="note" style="margin:0">' + esc(t) + '</div></div>'; }).join('') + '</fieldset>' : '') +
        '<fieldset><legend>Layout</legend><div class="g">' + field(b, 'style', 'Style', {type: 'select', options: CPA_STYLES, wide: 1}) + field(b, 'date', 'Date', {type: 'date'}) + field(b, 'voice', 'Written as', {type: 'select', options: [['I', 'I (the preparer)'], ['We', 'We (the firm)']]}) + field(b, 'color', 'Accent color', {list: ['#2f5d50', '#1f3a5f', '#6b2c2c', '#333333']}) + '</div></fieldset>' + logoBlock(b) +
        '<fieldset><legend>Preparer</legend><div class="g">' + field(b, 'prepName', 'Name', {list: hist('prepName')}) + field(b, 'cred', 'Credential', {list: ['CPA', 'EA (Enrolled Agent)', 'Tax Preparer', 'CPA, CGMA', 'Attorney']}) + field(b, 'firm', 'Firm', {list: hist('firm')}) + field(b, 'firm2', 'Firm legal name (second line)', {ph: 'e.g. Sample Tax Group LLC'}) + field(b, 'license', 'License #') + field(b, 'ptin', 'PTIN', {list: hist('ptin')}) +
        field(b, 'firmAddr1', 'Street address', {addrPair: 'firmAddr2'}) + field(b, 'firmAddr2', 'City, state ZIP') + field(b, 'firmPhone', 'Phone') + field(b, 'firmFax', 'Fax') + field(b, 'firmEmail', 'Email') + field(b, 'firmWeb', 'Website') + field(b, 'members', 'Partners / memberships (letterhead)', {type: 'textarea', wide: 1, rows: 2, ph: 'One per line, e.g. Members - New York State Society of CPAs'}) + '</div></fieldset>' +
        people(b, 'clients', 'Clients (borrowers)', 4) +
        '<fieldset><legend>Business</legend>' + (biz.length ? '<div class="row" style="margin-bottom:6px">' + biz.map(function (x, i) { return '<button type="button" class="btn" data-a="cpaBiz" data-i="' + i + '">Use ' + esc(x.name) + '</button>'; }).join('') + '</div>' : '') + '<div class="g">' +
        field(b, 'biz', 'Business name') + field(b, 'ent', 'Entity / how it files', {list: CPA_ENT}) + field(b, 'ownPct', 'Ownership %') + field(b, 'bizType', 'Kind of business', {ph: 'e.g. consulting services'}) + field(b, 'bizAddr', 'Business address', {wide: 1}) + field(b, 'bizPhone', 'Business phone') + field(b, 'state', 'State of good standing') +
        field(b, 'estDate', 'Established on', {type: 'date'}) + field(b, 'selfSince', 'Self-employed since', {type: 'date'}) + field(b, 'since', 'Preparing the returns since (year)') + field(b, 'years', 'Tax years prepared', {ph: '2024 and 2025'}) + field(b, 'title', 'Client title (certification style)', {list: ['Mr.', 'Mrs.', 'Ms.', 'Mx.', '']}) + field(b, 'ssn4', 'SSN last 4 (optional)') + field(b, 'biz2', 'Other businesses (Re: block)', {wide: 1, ph: 'e.g. VIVI Global Holdings LLC'}) + '</div></fieldset>' +
        '<fieldset><legend>Wages and return transmittal</legend><div class="g">' + field(b, 'wageAmt', 'Wages reported') + field(b, 'wageLine', 'Reported on', {list: ['Line 7 of Form 1120-S', 'Line 7 of Schedule C (and Line 7 of Form 1120-S)', 'Line 12 of Form 1120', 'Line 1 of Form W-2']}) + field(b, 'wageTitle', 'Owner\'s role', {list: ['president and sole owner', 'managing member', 'officer and shareholder']}) +
          field(b, 'clientAddr', 'Client mailing address (transmittal)', {type: 'textarea', wide: 1, rows: 2}) + field(b, 'returnsList', 'Returns prepared (one per line)', {type: 'textarea', wide: 1, rows: 3}) + field(b, 'fedForm', 'Federal return') + field(b, 'stForm', 'State return') + '</div></fieldset>' +
        '<fieldset><legend>Statements in the letter</legend><div class="g">' + CPA_ST.map(function (x) { return field(b, x[0], x[1], {type: 'check'}); }).join('') + '</div><div class="g" style="margin-top:8px">' +
        field(b, 'priorForm', 'Filed before as', {ph: 'a sole proprietorship on Schedule C'}) + field(b, 'priorUntil', 'Until', {type: 'date'}) + field(b, 'fundsAmt', 'Business funds to be used (optional)') + field(b, 'acct', 'Business account', {ph: 'Chase checking ending 8720'}) + field(b, 'debts', 'Debts paid by the business', {wide: 1}) + field(b, 'extYear', 'Extension filed for') + field(b, 'substDocs', 'Source documents the income was checked against', {ph: 'W-2s and 1099s'}) +
        field(b, 'explain', 'Explanation the lender asked for', {type: 'textarea', wide: 1, rows: 3, ph: 'e.g. The client reported two Schedule C businesses for 2025 because ...'}) + '</div>' +
        '<div class="note" style="margin-top:8px">Your own statements:</div>' + s.extra.map(function (t, i) { return '<div class="row" style="gap:6px;margin-bottom:4px"><textarea data-b="cpa" data-list="extra" data-i="' + i + '" rows="2" style="flex:1">' + esc(t) + '</textarea>' + (s.extra.length > 1 ? '<button type="button" class="x" data-a="rm" data-b="cpa" data-list="extra" data-i="' + i + '">Remove</button>' : '') + '</div>'; }).join('') +
        '<button type="button" class="btn" data-a="add" data-b="cpa" data-list="extra">+ Add a statement</button><div class="g" style="margin-top:8px">' + field(b, 'closing', 'Closing sentence', {wide: 1}) + field(b, 'signoff', 'Sign-off', {list: ['Sincerely,', 'Very truly yours,', 'Regards,', 'Respectfully,']}) + '</div></fieldset>' + fmtFields(b);
    },
    doc: function (s) {
      var st = s.style || 'letterhead', L = B.cpa.stmts(s), cl = names(s.clients), c = cl.join(' and ') || '________', we = s.voice === 'We', col = s.color || '#2f5d50';
      var credLine = esc([s.prepName, s.cred ? s.cred.replace(/\s*\(.*\)/, '') : ''].filter(Boolean).join(', '));
      var contact = [s.firmAddr1, s.firmAddr2].filter(Boolean).map(esc).join('<br>'), phones = [s.firmPhone ? 'Phone ' + s.firmPhone : '', s.firmFax ? 'Fax ' + s.firmFax : ''].filter(Boolean).map(esc).join(' &middot; '), web = [s.firmEmail, s.firmWeb].filter(Boolean).map(esc).join(' &middot; ');
      var ids = [s.license ? 'License # ' + s.license : '', s.ptin ? 'PTIN ' + s.ptin : ''].filter(Boolean).map(esc).join(' &middot; ');
      var isCpa = /CPA/i.test(s.cred || ''), who = we ? (isCpa ? 'We are the certified public accountants' : 'We are the tax preparers') : 'I, ' + (credLine || '________') + ', am the ' + (isCpa ? 'certified public accountant' : 'tax preparer');
      var hello = '<p class="cph">To Whom It May Concern:</p>', bye = '<p>' + esc(String(s.closing || '').replace(/\bme\.$/, we ? 'our office.' : 'me.')) + '</p>';
      var disc = s.stDisclaim ? '<p class="cpd">This letter has been prepared at the request of ' + (we ? 'our' : 'my') + ' client for mortgage lending purposes only. It is based on information provided by the client and contained in the tax filings and accounting records, has not been audited, and should not be construed as a guarantee of future financial performance.</p>' : '';
      var sig = '<p style="margin-top:.25in">Sincerely,</p><div class="cps"></div><div><b>' + credLine + '</b></div>' + (s.firm ? '<div>' + esc(s.firm) + '</div>' : '') + (ids ? '<div class="cpm">' + ids + '</div>' : '');
      var intro = '<p>' + who + ' for ' + (s.biz && !/Schedule C/i.test(s.ent || '') ? esc(s.biz) + ' and ' + esc(c) : esc(c)) + ' and ' + (we ? 'have' : 'have') + ' prepared ' + (cl.length > 1 || s.biz ? 'the' : 'the') + ' tax returns and related financial information.</p>';
      var lg = logoImg(s), body;
      if (st === 'letterhead') {
        var mem = String(s.members || '').trim() ? '<div class="cpmem">' + esc(s.members).replace(/\n/g, '<br>') + '</div>' : '';
        body = '<div class="cpl" style="--c:' + col + '">' + (lg ? '<div class="cplg">' + lg + '</div>' : '') + '<div class="cpn">' + esc(s.firm || s.prepName || 'Firm Name') + '</div><div class="cpa">' + contact + '</div><div class="cpr"></div><div class="cpa">' + phones + (web ? '<br>' + web : '') + '</div><div class="cpr"></div></div>' + mem +
          '<p><b>Date:</b> ' + esc(when(s.date)) + '</p>' + hello + intro + (L.length ? '<p>Based upon the records available to ' + (we ? 'us' : 'me') + ':</p><ul class="cpb">' + L.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') + disc + bye + sig;
      } else if (st === 'certify') {
        var nm = (s.title ? s.title + ' ' : '') + c;
        body = (lg ? '<div style="margin-bottom:.1in">' + lg + '</div>' : '') + '<h1 class="cpt">' + (isCpa ? 'CPA LETTER' : 'TAX PREPARER LETTER') + '</h1><p>' + esc(new Date(parseDate(s.date) || Date.now()).toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'})) + '</p>' + hello +
          '<p>This letter certifies that ' + (we ? 'we, ' + esc(s.firm || '________') + ',' : 'I, ' + esc(credLine || '________') + ',') + ' ' + (we ? 'have' : 'have') + ' been preparing (or have reviewed) the federal tax returns for ' + esc(nm) + (s.ssn4 ? ' (SSN: XXX-XX-' + esc(s.ssn4) + ')' : '') + ' since ' + esc(s.since || '________') + '.</p>' +
          L.filter(function (t) { return !/^(I|We) have prepared the federal/.test(t); }).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + disc + bye +
          '<div class="cpsg"><div><p style="margin:0">Sincerely,</p><b>' + credLine + '</b>' + (s.firm ? '<br>' + esc(s.firm) : '') + (s.firmPhone ? '<br>' + esc(s.firmPhone) : '') + (s.ptin ? '<br>PTIN No. ' + esc(s.ptin) : '') + (s.license ? '<br>License # ' + esc(s.license) : '') + (s.firmEmail ? '<br>' + esc(s.firmEmail) : '') + (contact ? '<br>' + contact : '') + '</div><div class="cpsl"><div class="cps"></div>Signature</div></div>';
      } else if (st === 'sideband') {
        body = '<div class="cpsw" style="--c:' + col + '"><div class="cpbd"><i></i></div><div class="cpsb"><div class="cpsf">' + (lg ? lg : '<div class="cpn2">' + esc(s.firm || 'Firm Name') + '</div>') + '<div><b>' + esc(s.prepName || '') + '</b></div><div><i>' + esc(isCpa ? 'Certified Public Accountant' : s.cred || '') + '</i></div><div>' + contact + '</div><div>' + phones + '</div><div>' + web + '</div></div>' +
          '<p>Date: ' + esc(when(s.date)) + '</p>' + hello + intro + L.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + disc + bye + sig + '</div></div>';
      } else if (st === 'modern') {
        var facts = [['Client' + (cl.length > 1 ? 's' : ''), c], ['Business', s.biz], ['Entity', s.ent], ['Ownership', s.ownPct ? String(s.ownPct).replace(/%?$/, '%') : ''], ['Established', s.estDate ? when(s.estDate) : ''], ['Returns prepared since', s.since], ['Tax years', s.years], ['Status', s.stStanding ? 'Active, in good standing' : '']].filter(function (r) { return r[1]; });
        body = '<div class="cpmb" style="--c:' + col + '"><div>' + (lg ? lg : '') + '<div class="cpn3">' + esc(s.firm || s.prepName || 'Firm Name') + '</div></div><div class="cpmr">' + contact + (phones ? '<br>' + phones : '') + (web ? '<br>' + web : '') + '</div></div>' +
          '<p>' + esc(when(s.date)) + '</p>' + hello + intro + '<table class="cpft" style="--c:' + col + '">' + facts.map(function (r) { return '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>' +
          (L.length ? '<ol class="cpo">' + L.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' : '') + disc + bye + sig;
      } else if (st === 'reblock') {
        var re = [c].concat([s.biz, s.biz2].filter(function (x) { return String(x || '').trim(); }));
        body = (lg ? '<div style="margin-bottom:.45in">' + lg + '</div>' : '<div class="cpn4" style="--c:' + col + '">' + esc(s.firm || 'Firm Name') + '</div>') + '<p style="margin-left:.4in">' + esc(when(s.date)) + '</p>' +
          '<table class="cpre"><tr><td>Re:</td><td>' + re.map(esc).join('<br>') + '</td></tr></table>' + hello +
          L.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + disc + '<p style="margin-top:.3in">' + esc(String(s.closing || '').replace(/^Should you require any additional information, please feel free to contact me\.$/, 'Please let me know if I can provide you with any additional information.')) + '</p>' +
          '<p style="margin-top:.25in">' + esc(s.signoff || 'Very truly yours,') + '</p><div class="cps"></div><div>' + credLine + '</div>' +
          '<div class="cpfb" style="--c:' + col + '"><div>' + esc([s.firmAddr1, s.firmAddr2].filter(Boolean).join(' - ')) + (s.firmPhone ? ' | ' + esc(s.firmPhone) : '') + '</div><div><b>' + esc(s.firmWeb || s.firmEmail || '') + '</b></div></div>';
      } else if (st === 'split') {
        body = '<div class="cpsp"><div class="cpsx">' + (lg || '<div class="cpbox"><b>' + esc(s.firm || 'FIRM') + '</b></div>') + '</div><div class="cpsr"><div class="cpn5">' + esc(s.prepName || '') + (s.cred ? ' ' + esc(s.cred.replace(/\s*\(.*\)/, '')) : '') + '</div><div class="cpcr">' + esc(isCpa ? 'Certified Public Accountant' : /EA/.test(s.cred || '') ? 'Enrolled Agent' : s.cred || '') + '</div><div style="margin-top:8px">' + contact + (s.firmPhone ? '<br>Tel: ' + esc(s.firmPhone) : '') + (s.firmFax ? '<br>Fax: ' + esc(s.firmFax) : '') + (s.firmEmail ? '<br>E-Mail: ' + esc(s.firmEmail) : '') + '</div></div></div>' +
          '<p style="margin-top:.5in">' + esc(when(s.date)) + '</p><p style="margin-top:.2in">To whom it may concern,</p>' +
          (s.stStanding ? '<p>Please be advised that ' + esc(s.biz || '________') + ' is currently active and is in good standing as of the date of this letter.</p>' : '') +
          L.filter(function (t) { return !/^The business is currently open, operating and in good standing/.test(t); }).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + disc +
          '<p style="margin-top:.3in">' + esc(s.signoff || 'Regards,') + '</p><div class="cps"></div><div>' + credLine + '</div>' + (ids ? '<div class="cpm">' + ids + '</div>' : '');
      } else if (st === 'transmittal') {
        var rl = String(s.returnsList || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
        body = '<div class="cptr"><div class="cptrh"><b>' + esc((s.firm || 'FIRM NAME').toUpperCase()) + '</b><br><b>' + esc([s.firmAddr1, s.firmAddr2].filter(Boolean).join('<br>').toUpperCase()).replace(/&lt;br&gt;/gi, '<br>') + '</b>' + (s.firmPhone ? '<br><b>' + esc(s.firmPhone) + '</b>' : '') + '</div>' +
          '<p>' + esc(when(s.date)) + '</p><p><b>CONFIDENTIAL</b></p><p>' + esc((s.biz || c).toUpperCase()) + (s.clientAddr ? '<br>' + esc(s.clientAddr.toUpperCase()).replace(/\n/g, '<br>') : '') + '</p><p>Dear ' + esc(c) + ':</p>' +
          '<p>We have prepared the following returns from information provided by you without verification or audit.</p>' + (rl.length ? '<div class="cptl">' + rl.map(esc).join('<br>') + '</div>' : '') +
          '<p>We suggest that you examine these returns carefully to fully acquaint yourself with all items contained therein to ensure that there are no omissions or misstatements.</p>' +
          (s.fedForm ? '<p><b>Federal Filing Instructions</b></p><p class="cphl">Your ' + esc(s.fedForm) + ' shows no balance due.</p>' : '') + (s.stForm ? '<p><b>State Filing Instructions</b></p><p class="cphl">Your ' + esc(s.stForm) + ' shows no balance due.</p>' : '') +
          L.filter(function (t) { return !/^(I|We) have prepared the federal/.test(t); }).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + disc +
          '<p>If you have any questions, or if we can be of assistance in any way, please call.</p><p>' + esc(s.signoff || 'Sincerely,') + '</p><p>' + esc((s.firm || '').toUpperCase()) + '</p></div>';
      } else if (st === 'centered') {
        /* 57.43: a tax preparer's own letterhead - the firm's name stacked in the middle with the address, phone and email
           under it, the date centered, a "Re:" line, one indented paragraph, the closing sentence centered and the sign-off
           on the right */
        var hd = esc(s.firm || s.prepName || 'Firm Name'); if (hd.length > 16) hd = hd.replace(/\s+(&amp;|and)\s+/i, '<br>$1 ');
        var sup = function (t) { return esc(t).replace(/\b(\d+)(st|nd|rd|th)\b/gi, '$1<sup>$2</sup>'); };
        var cAddr = String(s.firmAddr1 || '').split(/,\s*(?=(?:suite|ste\.?|floor|fl\.?|office|unit|room|rm\.?|#|\d+(?:st|nd|rd|th)\s+fl(?:oor)?)\b)/i).concat([s.firmAddr2]).filter(function (x) { return String(x || '').trim(); }).map(sup)
          .concat([s.firmPhone ? esc(s.firmPhone) : '', s.firmFax ? 'Fax ' + esc(s.firmFax) : '', s.firmEmail ? esc(s.firmEmail) : '', s.firmWeb ? esc(s.firmWeb) : '']).filter(Boolean).join('<br>');
        var role = isCpa ? 'certified public accountant' : /\bEA\b|enrolled/i.test(s.cred || '') ? 'enrolled agent' : /attorney/i.test(s.cred || '') ? 'attorney' : 'tax preparer', many = cl.length > 1;
        var P1 = [we ? 'We are the ' + role + 's for ' + c + '.' : 'I am the ' + role + ' for ' + c + '.'];
        if (s.stEst || s.stOwner) {
          var e0 = String(s.ent || CPA_ENT[0]).replace(/^sole proprietorship/i, 'sole proprietor').replace(/^[A-Z](?=[a-z])/, function (m) { return m.toLowerCase(); }), sv = s.selfSince || s.estDate, op = N(s.ownPct);
          P1.push(c + (many ? ' have' : ' has') + ' operated ' + (s.biz ? s.biz + ' ' : '') + 'as ' + (/^(?:[aeiou]|S\s|LLC)/i.test(e0) ? 'an ' : 'a ') + e0 + (sv ? ' from ' + when(sv) + ' to the current date' : s.since ? ' since ' + s.since : '') +
            (s.stOwner && op && op < 100 ? ', with ' + (many ? 'a combined ' : 'an ') + 'ownership interest of ' + String(s.ownPct).replace(/%?$/, '%') : '') + '.');
        }
        if (s.stStanding || s.stTaxes) P1.push(s.stStanding ? 'The business is in good standing' + (s.state ? ' in the State of ' + s.state : '') + (s.stTaxes ? ', and current with all tax filings.' : '.') : c + (many ? ' are' : ' is') + ' current with all tax filings.');
        var yl = String(s.years || '').match(/\b(?:19|20)\d{2}\b/g) || [];
        if (s.stAck) P1.push('Attached below are the acceptance letters from the IRS confirming ' + (s.stStanding || s.stTaxes ? 'this' : 'that the returns were filed') + ' for ' + (yl.length > 1 ? 'the prior ' + yl.length + ' years (' + String(s.years).trim() + ')' : yl.length ? 'tax year ' + yl[0] : 'the years prepared') + '.');
        if (s.stSubst) P1.push('The income reported in the returns was substantiated from primary source documents' + (String(s.substDocs || '').trim() ? ' including ' + String(s.substDocs).trim() : '') + ', which can be provided to you by the taxpayer.');
        var rest = B.cpa.stmts(Object.assign({}, s, {stEst: false, stOwner: false, stStanding: false, stTaxes: false, stAck: false, stSubst: false}));
        var cl0 = String(s.closing || '').trim(); if (cl0 === 'Should you require any additional information, please feel free to contact me.') cl0 = 'If you should have any questions, please do not hesitate to contact me.'; if (we) cl0 = cl0.replace(/\bme\.$/, 'us.');
        var nmLine = (!s.cred || /^tax preparer$/i.test(String(s.cred).trim()) ? esc(s.prepName || '') : credLine) || esc(s.firm || '');
        body = '<div class="cpc">' + (lg ? '<div class="cplg">' + lg + '</div>' : '') + '<div class="cpcn">' + hd + '</div>' + (String(s.firm2 || '').trim() ? '<div class="cpcn">' + esc(s.firm2) + '</div>' : '') + (cAddr ? '<div class="cpca">' + cAddr + '</div>' : '') + '<div class="cpcd">' + esc(when(s.date)) + '</div></div>' +
          '<p class="cpcre">Re: ' + esc(c) + '</p><p>To whom it may concern,</p><p class="cpci">' + esc(P1.join(' ')) + '</p>' + (rest.length ? '<p class="cpci">' + esc(rest.join(' ')) + '</p>' : '') + disc +
          (cl0 ? '<p class="cpcc">' + esc(cl0) + '</p>' : '') + '<div class="cpcs"><p style="margin:0">' + esc(s.signoff || 'Sincerely,') + '</p><div class="cps"></div><div>' + nmLine + '</div>' + (ids ? '<div class="cpm">' + ids + '</div>' : '') + '</div>';
      } else {
        body = '<div class="cpbr">' + (lg || '') + '<div><b>' + esc(s.firm || '') + '</b><div class="cpm">' + [s.firmAddr1, s.firmAddr2, s.firmPhone].filter(Boolean).map(esc).join(' &middot; ') + '</div></div></div><p>' + esc(when(s.date)) + '</p>' + hello +
          '<p>' + L.map(esc).join(' ') + '</p>' + disc + bye + sig;
      }
      return page(st === 'certify' || st === 'transmittal' || st === 'split' || st === 'centered' ? 'tnr' : st === 'sideband' ? 'geo' : 'cal', caseHtml(body, s), CSS_CPA + fmtCss(s));
    }
  };
  var CSS_CPA = 'p{margin:0 0 .14in;line-height:1.42}.cph{font-weight:700;margin-top:.15in}.cps{border-bottom:1px solid #000;width:2.8in;height:34px;margin:.06in 0 3px}.cpm{font-size:9pt;color:#444}.cpd{font-size:9.5pt;color:#333}' +
    '.cpl{text-align:center;margin-bottom:.25in}.cplg .lg{margin:0 auto 6px}.cpn{font-size:17pt;letter-spacing:.08em;text-transform:uppercase;color:var(--c)}.cpa{font-size:9.5pt;letter-spacing:.05em;text-transform:uppercase;margin-top:3px;line-height:1.5}.cpr{width:.8in;border-top:1.5px solid #000;margin:6px auto}.cpmem{font-size:8pt;letter-spacing:.05em;text-transform:uppercase;text-align:right;margin:-.1in 0 .2in}' +
    'ul.cpb{margin:0 0 .14in .25in;padding-left:.2in}ul.cpb li{margin:0 0 .09in;line-height:1.4}h1.cpt{text-align:center;font-size:14pt;margin:0 0 .25in}.cpsg{display:flex;justify-content:space-between;align-items:flex-end;margin-top:.2in;line-height:1.35}.cpsl{text-align:center}' +
    '.cpsw{display:grid;grid-template-columns:.62in 1fr;gap:.32in;min-height:9.2in}.cpbd{position:relative;background:linear-gradient(90deg,#4a4a4a 0 .22in,transparent .22in)}.cpbd i{position:absolute;left:.07in;top:0;width:.55in;height:1.9in;background:var(--c);box-shadow:2px 2px 6px rgba(0,0,0,.25)}.cpsb{min-width:0}.cpsf{text-align:right;font-size:10pt;line-height:1.35;margin-bottom:.45in}.cpsf .lg{margin-left:auto;margin-bottom:4px}.cpn2{font-variant:small-caps;font-size:20pt;color:var(--c)}' +
    '.cpmb{display:flex;justify-content:space-between;align-items:center;background:var(--c);color:#fff;margin:-1in -1in .3in;padding:.45in 1in .3in}.cpmb .lg{max-height:46px;margin-bottom:4px;background:#fff;padding:3px;border-radius:3px}.cpn3{font-size:16pt;font-weight:700}.cpmr{text-align:right;font-size:9pt;line-height:1.45}' +
    'table.cpft{border-collapse:collapse;width:100%;margin:0 0 .16in;font-size:10pt}table.cpft th{text-align:left;width:1.8in;padding:5px 8px;border:1px solid #cfd8d4;background:#f1f5f3;color:var(--c)}table.cpft td{padding:5px 8px;border:1px solid #cfd8d4}ol.cpo{padding-left:.25in}ol.cpo li{margin:0 0 .08in;line-height:1.4}' +
    '.cpbr{display:flex;gap:14px;align-items:center;border-bottom:1px solid #999;padding-bottom:8px;margin-bottom:.3in}' +
    '.cpn4{font-size:24pt;font-weight:700;color:var(--c);margin-bottom:.45in}table.cpre{border-collapse:collapse;margin:.1in 0 .3in .4in;font-size:12pt}table.cpre td{vertical-align:top;padding:0 18px 0 0;line-height:1.35}.cpfb{position:absolute;left:1in;right:1in;bottom:.45in;border-top:1px solid #7fb2dc;padding-top:6px;display:flex;justify-content:space-between;font-size:8pt;color:#333}.cpfb b{color:var(--c)}' +
    '.cpsp{display:flex;justify-content:space-between;align-items:flex-start}.cpsx .lg{max-width:2.2in}.cpbox{border:1.5px solid #000;padding:8px 14px;font-size:14pt;text-align:center;max-width:2.2in}.cpsr{text-align:left;max-width:3.3in}.cpn5{font-size:18pt;font-weight:700}.cpcr{font-size:10pt;letter-spacing:.06em;text-transform:uppercase}' +
    '.cptr{border:2px solid #000;padding:.3in .35in;min-height:9in}.cptrh{text-align:center;font-size:12.5pt;margin-bottom:.3in;line-height:1.3}.cptl{margin:0 0 .14in .4in;line-height:1.4}.cphl{background:#fff35c;display:inline}' +
    '.cpc{text-align:center;line-height:1.24}.cpcn{font-size:16pt;font-weight:700;line-height:1.18}.cpca{margin-top:2px;line-height:1.3}.cpca sup{font-size:.62em;line-height:0}.cpcd{margin-top:.2in}p.cpcre{margin-top:.6in}p.cpci{text-indent:.5in}p.cpcc{text-align:center;margin-top:.3in}.cpcs{margin-left:58%;line-height:1.3}.cpcs .cps{border-bottom-color:transparent;width:2.3in;height:52px}' + CSS_LOGO;
  /* an earlier letter from this preparer: name, firm, address, phone, fax, email, PTIN. 57.43: also a letter written for this
     client, with its IRS e-file acknowledgements (Form 9325) behind it - a firm name set over several lines, a floor or suite
     line, the client on the "Re:" line, how the business files and since when, the tax years the IRS accepted, the statements
     the letter makes, its closing sentence and sign-off. The firm's phone, email and website come from the letter, never from
     the IRS pages. */
  var MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December';
  function parseCpaLetter(text) {
    var T = String(text || '').replace(/\r/g, ''), o = {}, cut = T.search(/Department of the Treasury\s*[-–—]?\s*Internal Revenue Service|Acknowledg(?:e)?ment and General Information for/i), Lt = cut > 0 ? T.slice(0, cut) : cut === 0 ? '' : T;
    var g = function (re) { var m = Lt.match(re); return m ? m[1].trim() : ''; }, tc = function (x) { return /[a-z]/.test(x) ? x : x.toLowerCase().replace(/(^|[\s'-])([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); }); };
    var ord = function (n) { n = +n; return n + (n % 100 > 10 && n % 100 < 14 ? 'th' : {1: 'st', 2: 'nd', 3: 'rd'}[n % 10] || 'th'); }, i;
    o.ptin = g(/PTIN\s*(?:No\.?|#)?:?\s*(P\d{8})/i); o.license = g(/License\s*(?:No\.?|#)\s*:?\s*([A-Z0-9-]{4,})/i);
    o.firmEmail = g(/([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/); o.firmWeb = g(/\b(www\.(?!irs\.gov)[A-Za-z0-9.-]+\.[A-Za-z]{2,})/i);
    var ph = Lt.match(/(?<![\d-])\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{4}(?!\d)/g) || [], fx = g(/Fax:?\s*(\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{4})/i); o.firmFax = fx; o.firmPhone = (ph.filter(function (p) { return p.replace(/\D/g, '') !== fx.replace(/\D/g, ''); })[0] || '').trim();
    var nm = Lt.match(/\n\s*([A-Z][a-z]+(?:\s[A-Z]\.?)?(?:\s[A-Z][A-Za-z'-]+){1,2}),?\s*(CPA|EA|C\.P\.A\.)\b/); if (nm) { o.prepName = nm[1]; o.cred = nm[2].replace(/\./g, '') === 'CPA' ? 'CPA' : 'EA (Enrolled Agent)'; }
    /* the letterhead: the firm's lines, then the street, any floor or suite line, and the city line */
    var lines = Lt.split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean), ci = -1, si = -1;
    var CITY = /^([A-Za-z][A-Za-z .'-]{1,40}),?\s+([A-Z]{2})\.?,?\s+(\d{5}(?:-\d{4})?)$/, SUITE = /^(?:suite|ste\b|floor|fl\b|office|unit|room|rm\b|#|p\.?\s?o\.?\s?box|\d{1,3}\s*(?:st|nd|rd|th|m|™|"|”|°|\^)?\s+(?:floor|fl)\b)/i;
    for (i = 0; i < Math.min(lines.length, 16); i++) if (CITY.test(lines[i])) { ci = i; break; }
    for (i = ci - 1; ci > 0 && i >= Math.max(0, ci - 3); i--) if (/^\d{1,6}[A-Za-z]?\s+[A-Za-z0-9]/.test(lines[i]) && !SUITE.test(lines[i]) && !/\b(LLC|L\.L\.C\.|Inc\.?|Corp\.?|LLP|PLLC|P\.C\.|Ltd\.?)$/i.test(lines[i])) { si = i; break; }
    if (si >= 0) {
      var suite = lines.slice(si + 1, ci).join(' ').replace(/^(\d{1,3})\s*(?:st|nd|rd|th|m|™|"|”|°|\^)?\s+(?=(?:floor|fl)\b)/i, function (m, n) { return ord(n) + ' '; }), cm = lines[ci].match(CITY), head = [];
      o.firmAddr1 = lines[si] + (suite ? ', ' + suite : ''); o.firmAddr2 = cm[1].trim() + ', ' + cm[2] + ' ' + cm[3];
      lines.slice(0, si).forEach(function (l) {
        if (/certified public accountants?/i.test(l) && !o.cred) o.cred = 'CPA';
        if (/^(re\b|date\b|to whom|dear\b|tel\b|phone|fax|e-?mail|www\.|\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{4})|@|^(certified public accountants?|tax (preparation|services?|consultants?|preparers?)|enrolled agents?|accountants? (&|and) |members?\b)|letter$|^\d{1,2}\/\d{1,2}\/\d{2,4}$/i.test(l) || new RegExp('^(' + MONTHS + ')\\.?\\s+\\d{1,2},?\\s+\\d{4}$', 'i').test(l)) return;
        if (head.length && (/^(&|and\b)/i.test(l) || /(&|\band)$/i.test(head[head.length - 1]))) head[head.length - 1] += ' ' + l; else head.push(l);
      });
      head.forEach(function (h) { var pn = h.match(/^([A-Z][A-Za-z'.-]+(?:\s+[A-Z][A-Za-z'.-]*){1,3}),\s*(CPA|EA|C\.P\.A\.)$/); if (pn) { if (!o.prepName) { o.prepName = tc(pn[1]); o.cred = /C\.?P\.?A/.test(pn[2]) ? 'CPA' : 'EA (Enrolled Agent)'; } } else if (!o.firm) o.firm = h; else if (!o.firm2) o.firm2 = h; });
    } else {
      var ad = Lt.match(/\n\s*(\d{1,6}[A-Za-z0-9 .'#-]{3,60})\s*\n\s*([A-Za-z .'-]{2,40},\s*[A-Z]{2}\s+\d{5})/) || Lt.match(/(\d{1,6}\s[A-Za-z0-9 .'#-]{3,50}),?\s+([A-Za-z .'-]{2,40},\s*(?:NY|NJ|CT|FL|PA|CA|TX|MA|[A-Z]{2})\s+\d{5})/);
      if (ad) { o.firmAddr1 = ad[1].trim(); o.firmAddr2 = ad[2].trim(); }
      var first = lines[0] || ''; if (/(&|CPA|C\.P\.A|LLP|LLC|Inc|Co\.?|Group|Associates|Tax|Accounting|Solutions)/i.test(first) && first.length < 70 && !/letter/i.test(first)) o.firm = first;
    }
    /* who the letter is about: the "Re:" line, "the tax preparer for ...", or the taxpayer on the IRS acknowledgement */
    var flat = Lt.replace(/\s+/g, ' '), gi = flat.search(/to whom it may concern|\bdear\s/i), bd = gi >= 0 ? flat.slice(gi) : '', cl = [];
    var re = g(/(?:^|\n)[ \t]*Re\s*:\s*([^\n]+)/i).replace(/\s*\(.*$|\s+[-–—|]\s+.*$|[.,;:]+$/g, '').trim();
    if (re) { var two = re.match(/^([A-Za-z'.-]+(?:\s[A-Z]\.?)?)\s+(?:&|and)\s+([A-Za-z'.-]+(?:\s[A-Z]\.?)?)\s+([A-Za-z'.-]+)$/i); cl = two ? [two[1] + ' ' + two[3], two[2] + ' ' + two[3]] : re.split(/\s+(?:&|and)\s+/i); }
    if (!cl.length && bd) { var fm = bd.match(/\b(?:tax preparer|accountant|CPA|enrolled agent|preparers|accountants)\s+for\s+([A-Z][a-z]+(?:\s[A-Z]\.?)?(?:\s[A-Z][A-Za-z'-]+){1,2})/); if (fm) cl = [fm[1]]; }
    if (!cl.length) { var tp = T.match(/Taxpayer name:?\s*([A-Z][A-Z .'-]*?)\s*(?:&\s*([A-Z][A-Z .'-]*?))?\s*$/m); if (tp) { var p1 = tp[1].trim(), p2 = (tp[2] || '').trim(), ln = p2.split(' ').pop(); cl = p2 ? [/\s[A-Z]$|^[A-Z]+$/.test(p1) ? p1 + ' ' + ln : p1, p2] : [p1]; } }
    o.clients = cl.map(function (n) { return tc(n.trim()); }).filter(function (n) { return n.length > 2; }).slice(0, 4);
    /* the body: how it is written, the preparer's role, how the business files and since when, the statements it makes */
    if (bd) {
      var has = function (r) { return r.test(bd); };
      if (/\bwe (?:are|have)\b/i.test(bd)) o.voice = 'We'; else if (/(?:^|[\s,])[I\[|l1!] (?:am|have)\b/.test(bd)) o.voice = 'I';
      if (!o.cred) o.cred = has(/certified public accountant|\bam (?:the|a|your) CPA\b|\bare the CPAs\b/i) ? 'CPA' : has(/enrolled agent/i) ? 'EA (Enrolled Agent)' : has(/tax preparer/i) ? 'Tax Preparer' : '';
      var clo = bd.match(/((?:If you (?:should )?have any (?:further |additional )?questions|Should you (?:have any (?:further |additional )?questions|require|need)|Please (?:do not|don['’]t) hesitate|Please feel free to (?:contact|call))[^.]*\.)/i); if (clo) o.closing = clo[1].trim();
      o.ent = has(/single[- ]member LLC/i) ? CPA_ENT[1] : has(/\bS[- ]?corp(?:oration)?\b|1120-?S\b/i) ? CPA_ENT[4] : has(/\bC[- ]corp(?:oration)?\b|Form 1120\b(?!-)/i) ? CPA_ENT[5] : has(/partnership|Form 1065/i) ? (has(/\bLLC\b/) ? CPA_ENT[2] : CPA_ENT[3]) : has(/sole proprietor|Schedule C\b/i) ? CPA_ENT[0] : '';
      var sm = bd.match(new RegExp('(?:operat(?:ed|ing)|self[- ]employed|in business|established|formed|started)[^.]{0,80}?\\b(?:from|since|on|in)\\s+((?:' + MONTHS + ')\\.?\\s+(?:\\d{1,2},?\\s+)?(?:19|20)\\d{2})', 'i'));
      if (sm) o.selfSince = sm[1].replace(/\.(?=\s)/, '').replace(/^./, function (c) { return c.toUpperCase(); });
      var sy = bd.match(/\bprepar(?:ed|ing)\b[^.]{0,100}\bsince\s+((?:19|20)\d{2})\b/i); if (sy) o.since = sy[1];
      var sd = bd.match(/source documents?,?\s+including\s+([^.]*?)(?:,?\s+(?:which|that)\b|\.)/i); if (sd) o.substDocs = sd[1].replace(/\bW-?2['’]?s\b/gi, 'W-2s').replace(/\b1099['’]?s\b/g, '1099s').trim();
      o.st = {stSince: !!sy, stOwner: has(/\b\d{1,3}(?:\.\d+)?\s*%|\bownership\b|\bowners? of\b/i), stEst: has(/\b(?:established|formed|organized|incorporated|in business since|self[- ]employed since|operat(?:ed|ing)\b[^.]{0,80}\b(?:from|since))/i), stPrior: false,
        stStanding: has(/good standing/i), stTaxes: has(/current (?:with|on) (?:all )?(?:of )?(?:its |their |his |her )?(?:federal (?:and|&) state )?(?:tax|filings)|no (?:tax )?balance (?:is )?due/i),
        stAck: cut > 0 || has(/acceptance letters?|acknowledg(?:e)?ments?|Form 9325|accepted by the IRS|IRS e-?file/i), stSubst: has(/substantiated|primary source documents?/i),
        stFunds: has(/business funds|withdraw(?:al|ing)? (?:of )?(?:the )?funds|(?:negative|adverse) (?:impact|effect)/i), stAccess: has(/full access/i), stOngoing: has(/stable and ongoing|(?:plans?|intention) to (?:close|sell)|going concern/i),
        stDebts: false, stExt: has(/extension (?:has been |was )?(?:filed|requested)|filed an extension/i), stWage: has(/\bwages?\b[^.]{0,80}\b(?:reported|line \d)/i), stExplain: false, stDisclaim: has(/(?:mortgage|lending|loan) purposes only|not been audited|without (?:verification or )?audit/i)};
    }
    var so = Lt.match(/\n\s*(Sincerely(?: yours)?|Very truly yours|Yours (?:truly|sincerely)|Respectfully(?: yours| submitted)?|Best regards|Kind regards|Regards|Thank you)\s*,?\s*\n([\s\S]{0,240})/i);
    if (so) {
      o.signoff = so[1].charAt(0).toUpperCase() + so[1].slice(1) + ','; var af = so[2].split('\n').map(function (l) { return l.trim(); }).filter(Boolean).slice(0, 4);
      for (i = 0; i < af.length; i++) { var pm = af[i].match(/^([A-Z][A-Za-z'.-]+(?:\s+[A-Z][A-Za-z'.-]*){1,3})(?:,?\s+(CPA|EA|C\.P\.A\.|Enrolled Agent))?$/); if (pm && !/^(Department|Form|Acknowledg|Taxpayer|Internal)/.test(pm[1])) { if (!o.prepName) { o.prepName = tc(pm[1]); if (pm[2]) o.cred = /C\.?P\.?A/.test(pm[2]) ? 'CPA' : 'EA (Enrolled Agent)'; } break; } }
    }
    /* the tax years on the IRS acknowledgements behind the letter */
    var ys = [], ym, YR = /income tax return for\s+((?:19|20)\d{2})\b/gi; while ((ym = YR.exec(T))) if (ys.indexOf(ym[1]) < 0) ys.push(ym[1]);
    if (ys.length) { ys.sort(); o.years = joinNames(ys); (o.st = o.st || {}).stAck = true; }
    return o;
  }

  /* ================================================================ VOE REQUEST (57.45)
     A request for verification of employment in the Form 1005 layout. The lender fills in Part I - items 1 to 7 - and sends
     the form straight to the employer. Parts II to IV (present or previous employment, pay, earnings, remarks and the
     employer's signature) are the employer's to complete and return to the lender, so they always print blank: the builder
     has no inputs for them, no signature can go on the applicant's line (item 8) or the employer's (item 26), a signature
     cannot be dragged off the lender's line, and the page cannot be typed on. One form per employer; a cover letter from
     the lender can go in front of each. */
  var VOE_STYLES = [['form', 'Form 1005 layout - Part I filled in, Parts II to IV blank for the employer'], ['cover', 'Cover letter to the employer, with the form behind it'],
    ['worksheet', 'Lender income worksheet - the income check below on its own page, for your loan file (not sent to the employer)']];
  var VOE_REQ = {appName: '', appAddr: '', appAddr2: '', appId: '', empName: '', empAttn: '', empAddr1: '', empAddr2: '', empPhone: '', empFax: '', empEmail: '', incUsed: '', sentOn: '', followUp: '', gotOn: ''};
  /* 57.46: a verification report's heading read on the name's line is not part of the name - "VERIFICATION SERVICES JANE SAMPLE" is Jane Sample */
  var VOE_NAME_HEAD = /^(the|verification|verifications|verified|service|services|employment|income|report|work|number|equifax|workforce|solutions|truework|experian|confidential|statement|summary|employee|consumer|borrower|applicant|name|information|data|written|wvoe|voe|voi|of|and|for)$/i;
  function voeName(s) { var w = String(s || '').replace(/\s+/g, ' ').trim().split(' '); while (w.length && VOE_NAME_HEAD.test(w[0].replace(/[^A-Za-z]/g, ''))) w.shift(); return w.join(' '); }
  function voeReq(o) { var r = {}; for (var k in VOE_REQ) r[k] = o && o[k] != null ? String(o[k]) : VOE_REQ[k]; if (o && o.chk && typeof o.chk === 'object') r.chk = o.chk;
    r.appName = voeName(r.appName);
    var m = !r.appAddr2.trim() && r.appAddr.match(/^(.+?),\s*([^,]+,?\s+[A-Z]{2}\.?,?\s+\d{5}(?:-\d{4})?)$/); if (m) { r.appAddr = m[1].trim(); r.appAddr2 = m[2].trim(); }
    return r; }
  var VOE_AUTH = 'See attached borrower\'s authorization';
  var VOE_PRIVACY = 'Privacy Act Notice: This information is to be used by the agency collecting it or its assignees in determining whether you qualify as a prospective mortgagor under its program. It will not be disclosed outside the agency except as required and permitted by law. You do not have to provide this information, but if you do not your application for approval as a prospective mortgagor or borrower may be delayed or rejected. The information requested in this form is authorized by Title 38, USC, Chapter 37 (if VA); by 12 USC, Section 1701 et. seq. (if HUD/FHA); by 42 USC, Section 1452b (if HUD/CPD); and Title 42 USC, 1471 et. seq., or 7 USC, 1921 et. seq. (if USDA/FmHA).';
  var VOE_PENALTY = 'Federal statutes provide severe penalties for any fraud, intentional misrepresentation, or criminal connivance or conspiracy purposed to influence the issuance of any guaranty or insurance by the VA Secretary, the U.S.D.A., FmHA/FHA Commissioner, or the HUD/CPD Assistant Secretary.';
  /* ---------------------------------------------------------------- 57.45: VOE request - reading what you drop on it
     A VOE or an earlier request (Form 1005, as a PDF or a screenshot): Part I is read by where each word sits, because items 1
     and 2 (and 7 and 8) share their lines. A completed VOE also gives its pay and earnings, worked out the way the Income
     Calculator does it, only to check the income - they are never printed on the request. An Income Calculator worksheet (its
     saved .json file, its Excel export, a PDF or a screenshot of it) gives one form per job and the same check, with the DTI. */
  var VOE_ASSET_V = '57.51', voeAssetP = {}, voeLenderWait = null;
  function voeAsset(name, ok) {
    if (ok()) return Promise.resolve(true);
    if (!voeAssetP[name]) voeAssetP[name] = new Promise(function (res) {
      var base = (Array.from(document.scripts).map(function (x) { return x.src; }).filter(function (x) { return /\/assets\/[^/]+\.js/.test(x); })[0] || '').replace(/[^/]+\.js.*$/, '') || 'assets/';
      var sc = document.createElement('script'); sc.src = base + name + '?v=' + VOE_ASSET_V; sc.onload = function () { res(!!ok()); }; sc.onerror = function () { voeAssetP[name] = null; res(false); }; document.head.appendChild(sc);
    });
    return voeAssetP[name];
  }
  function voeIncome() {
    return Promise.all([voeAsset('income-calc.js', function () { return window.MTIncomeCalc && MTIncomeCalc.file; }), voeAsset('income-reader.js', function () { return window.MTIncomeReader && MTIncomeReader.extractFields; })])
      .then(function (r) { if (!r[0] || !r[1]) throw new Error('The income tools could not be loaded - check the connection and reload the page.'); return {IC: window.MTIncomeCalc, IR: window.MTIncomeReader}; });
  }
  /* an Excel workbook's cells as text: one line per row, tabs between the cells (stored or deflated entries) */
  function xlsxText(fl) {
    return fl.arrayBuffer().then(function (buf) {
      var u = new Uint8Array(buf), dv = new DataView(buf), dec = new TextDecoder(), eocd = -1, i, list = [];
      for (i = u.length - 22; i >= Math.max(0, u.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
      if (eocd < 0) throw new Error('This is not an Excel workbook (.xlsx).');
      for (var n = dv.getUint16(eocd + 10, true), off = dv.getUint32(eocd + 16, true), k = 0; k < n && dv.getUint32(off, true) === 0x02014b50; k++) {
        var nl = dv.getUint16(off + 28, true); list.push({name: dec.decode(u.subarray(off + 46, off + 46 + nl)), meth: dv.getUint16(off + 10, true), size: dv.getUint32(off + 20, true), at: dv.getUint32(off + 42, true)});
        off += 46 + nl + dv.getUint16(off + 30, true) + dv.getUint16(off + 32, true);
      }
      var get = function (e) { var s0 = e.at + 30 + dv.getUint16(e.at + 26, true) + dv.getUint16(e.at + 28, true), data = u.subarray(s0, s0 + e.size);
        if (e.meth === 0) return Promise.resolve(dec.decode(data));
        if (e.meth === 8 && typeof DecompressionStream === 'function') return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
        return Promise.reject(new Error('This workbook cannot be opened in the browser - drop a PDF or a screenshot of it instead.')); };
      var want = list.filter(function (e) { return /^xl\/(sharedStrings\.xml|workbook\.xml|worksheets\/sheet\d+\.xml)$/.test(e.name); }), files = {};
      return Promise.all(want.map(get)).then(function (tx) { want.forEach(function (e, j) { files[e.name] = tx[j]; }); return files; });
    }).then(function (files) {
      var unx = function (s) { return String(s).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (m, c) { return String.fromCharCode(+c); }).replace(/&amp;/g, '&'); };
      var shared = (files['xl/sharedStrings.xml'] || '').split(/<si>/).slice(1).map(function (x) { return unx((x.match(/<t[^>]*>[\s\S]*?<\/t>/g) || []).join('')); });
      var names = ((files['xl/workbook.xml'] || '').match(/<sheet [^>]*?name="[^"]*"/g) || []).map(function (x) { return unx(x.match(/name="([^"]*)"/)[1]); }), out = [];
      Object.keys(files).filter(function (k) { return /worksheets\/sheet\d+\.xml$/.test(k); }).sort(function (a, b) { return +a.match(/(\d+)\.xml$/)[1] - +b.match(/(\d+)\.xml$/)[1]; }).forEach(function (k, si) {
        out.push('=== ' + (names[si] || 'Sheet ' + (si + 1)) + ' ===');
        (files[k].match(/<row[\s\S]*?<\/row>/g) || []).forEach(function (row) {
          var cells = (row.match(/<c [^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []).map(function (c) {
            var t = (c.match(/ t="(\w+)"/) || [])[1], v = (c.match(/<v>([\s\S]*?)<\/v>/) || [])[1], is = c.match(/<is>([\s\S]*?)<\/is>/);
            return t === 's' ? shared[+v] || '' : t === 'inlineStr' && is ? unx(is[1]) : v == null ? '' : unx(v);
          }).filter(function (x) { return String(x).trim() !== ''; });
          if (cells.length) out.push(cells.join('\t'));
        });
      });
      return out.join('\n');
    });
  }
  /* a page's words as lines - a PDF's text pieces are split into words, each placed by its share of the piece's width */
  function voeWords(pg) {
    var out = [];
    (pg.words || []).forEach(function (w) { var s = String(w.s), at = 0, n = s.length || 1; s.split(/(\s+)/).forEach(function (q) { if (q.trim()) out.push({s: q, x: w.x + w.w * at / n, y: w.y, w: w.w * q.length / n, h: w.h}); at += q.length; }); });
    return out;
  }
  function voeLines(words) {
    var ws = words.slice().sort(function (a, b) { return (a.y + a.h / 2) - (b.y + b.h / 2); }), hs = ws.map(function (w) { return w.h; }).sort(function (a, b) { return a - b; }), mh = hs[hs.length >> 1] || 10, L = [];
    ws.forEach(function (w) { var c = w.y + w.h / 2, l = L[L.length - 1]; if (!l || c - l.c > mh * 0.55) { l = {c: c, y: w.y, h: w.h, words: []}; L.push(l); } l.words.push(w); l.y = Math.min(l.y, w.y); l.h = Math.max(l.h, w.h); });
    L.forEach(function (l) { l.words.sort(function (a, b) { return a.x - b.x; }); l.text = l.words.map(function (w) { return w.s; }).join(' '); });
    L.mh = mh; return L;
  }
  /* where a label starts: its words run together (OCR splits and joins words), matched letter for letter */
  function voeAnchor(L, p) {
    /* "rn" and "m" are OCR's most common swap ("Eamings"), so both sides read them alike */
    var nz = function (s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '').replace(/rn/g, 'm'); }; p = nz(p);
    for (var i = 0; i < L.length; i++) {
      var ws = L[i].words, str = '', own = [];
      ws.forEach(function (w, j) { var z = nz(w.s); for (var c = 0; c < z.length; c++) own.push(j); str += z; });
      var k = str.indexOf(p); if (k >= 0) return {x: ws[own[k]].x, y: L[i].y, h: L[i].h, li: i};
    }
    return null;
  }
  function voeBox(L, x0, x1, y0, y1) {
    var ws = []; L.forEach(function (l) { var c = l.y + l.h / 2; if (c < y0 || c >= y1) return; l.words.forEach(function (w) { if (w.x >= x0 && w.x < x1) ws.push(w); }); });
    return voeLines(ws).map(function (l) { return l.text.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
  }
  /* Form 1005 Part I by position: item 1 | item 2, items 4 to 6 on the signature row, item 7 | item 8 */
  function voePart1(pages) {
    var o = null;
    (pages || []).some(function (pg) {
      var L = voeLines(voeWords(pg)); if (!L.length) return false;
      var A = function (p) { return voeAnchor(L, p); }, a1 = A('nameandaddressofemployer'), a2 = A('2from') || A('fromnameandaddressoflender');
      if (!a1 || !a2) return false;
      var mh = L.mh, gap = mh * 0.6, a3 = A('signatureoflender'), a4 = A('4title'), a5 = A('5date'), a6 = A('lendersnumber'), a7 = A('nameandaddressofapplicant'), a8 = A('signatureofapplicant');
      var cert = A('icertifythat'), appl = A('ihaveapplied'), p2 = A('verificationofpresentemployment') || A('partii'), top = A('requestforverificationofemployment');
      var under = function (a) { return a.y + a.h * 0.75; }, first = function () { for (var i = 0; i < arguments.length; i++) if (arguments[i]) return arguments[i].y - 1; return Infinity; };
      var y12 = first(cert, a3, a7), y36 = first(appl, a7), y78 = first(p2);
      o = {emp: voeBox(L, -1e9, a2.x - gap, under(a1), Math.min(y12, under(a1) + mh * 12)), lender: voeBox(L, a2.x - gap, 1e9, under(a2), Math.min(y12, under(a2) + mh * 12))};
      if (a3 && a4) o.title = voeBox(L, a4.x - gap, a5 ? a5.x - gap : a6 ? a6.x - gap : 1e9, under(a3), Math.min(y36, under(a3) + mh * 4));
      if (a3 && a6) o.loan = voeBox(L, a6.x - gap, 1e9, under(a3), Math.min(y36, under(a3) + mh * 4));
      if (a7) { var x8 = a8 ? a8.x - gap : 1e9; o.app = voeBox(L, -1e9, x8, under(a7), Math.min(y78, under(a7) + mh * 8)); if (a8) o.auth = voeBox(L, x8, 1e9, under(a8), Math.min(y78, under(a8) + mh * 8)); }
      if (top) { var tw = L[top.li].words.filter(function (w) { return w.x > top.x && /\d/.test(w.s) && /^[A-Z0-9][A-Z0-9-]{4,}$/i.test(w.s); }); if (tw.length) o.loanTop = tw[tw.length - 1].s; }
      return true;
    });
    return o;
  }
  /* Form 1005 Part II by position, for the income check only: item 9 (date of employment), 12A (the pay and the box ticked
     for its period), 12B (the earnings table and its Thru date) and 15 (average hours a week) - what the text alone cannot
     tell apart. 57.47: when 12A's X is drawn on the page rather than typed, the boxes' places are kept for MTDocs.inkAt */
  function voePart2(pages) {
    var o = null;
    (pages || []).some(function (pg, pi) {
      var L = voeLines(voeWords(pg)); if (!L.length) return false;
      var A = function (p) { return voeAnchor(L, p); }, a9 = A('applicantsdateofemployment'), a12 = A('currentgrossbasepay');
      if (!a9 && !a12) return false;
      var mh = L.mh, gap = mh * 0.6, under = function (a) { return a.y + a.h * 0.75; }, a10 = A('presentposition'), a13 = A('formilitarypersonnel'), a12b = A('grossearnings') || A('12bgross'), a15 = A('ifpaidhourly') || A('paidhourly') || A('averagehoursperweek'), a16 = A('nextpayincrease'), a20 = A('remarks');
      var words = function (x0, x1, y0, y1) { var ws = []; L.forEach(function (l) { var c = l.y + l.h / 2; if (c < y0 || c >= y1) return; l.words.forEach(function (w) { if (w.x >= x0 && w.x < x1) ws.push(w); }); }); return ws; };
      o = {form: !!a12, page: pi};
      if (a9) { var d9 = voeBox(L, -1e9, a10 ? a10.x - gap : a9.x + mh * 20, under(a9), a12 ? a12.y - 1 : under(a9) + mh * 3).join(' ').match(/\b\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\b/); if (d9) o.hireDate = voeIso(d9[0].replace(/[\-.]/g, '/')); }
      if (a12) {
        var x1 = a13 ? a13.x - gap : 1e9, y1 = a12b ? a12b.y - 1 : under(a12) + mh * 6, ws = words(-1e9, x1, under(a12), y1), PER = /^(annual(?:ly)?|hourly|monthly|weekly|other)$/i, boxes = [];
        var amt = ws.map(function (w) { return w.s; }).join(' ').replace(/\$\s+/g, '$').match(/\$?\d{1,3}(?:,\d{3})*\.\d{2}\b|\$\d[\d,]*/);
        if (amt) o.rate = N(amt[0]);
        ws.forEach(function (w) {
          var m = String(w.s).match(PER); if (!m) return;
          var fq = /^annual/i.test(m[1]) ? 'Annually' : /^other/i.test(m[1]) ? '' : m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
          var pre = ws.filter(function (q) { return Math.abs((q.y + q.h / 2) - (w.y + w.h / 2)) < mh * 0.6 && q.x < w.x && w.x - (q.x + q.w) < mh * 2.2; }).sort(function (a, b) { return b.x - a.x; })[0];
          if (pre && /[xX✓✔☒✗]/.test(pre.s) && pre.s.length <= 3) { if (fq) o.freq = fq; else o.other = true; }
          boxes.push({freq: fq, x: w.x - w.h * 1.9, y: w.y - w.h * 0.3, w: w.h * 1.6, h: w.h * 1.4});
        });
        if (!o.freq && !o.other && boxes.length >= 2) o.boxes = boxes;
      }
      var aY = A('yeartodate');
      if (aY && a12) {
        var aR = A('flightorhazard') || A('rations'), xR = aR ? aR.x - gap : a13 ? a13.x - mh * 2 : 1e9, yE = a20 ? a20.y - 1 : aY.y + mh * 14;
        var cols = [aY.x].concat(L[aY.li].words.filter(function (w) { return /^past$/i.test(w.s) && w.x > aY.x + mh && w.x < xR; }).map(function (w) { return w.x; })).slice(0, 3), rows = [];
        L.forEach(function (l) { var c = l.y + l.h / 2; if (c <= aY.y + aY.h || c >= yE) return; var lab = l.words.filter(function (w) { return w.x < aY.x - gap; }).map(function (w) { return w.s; }).join(' ');
          var k = /^base/i.test(lab) ? 'base' : /^over\s*time/i.test(lab) ? 'ot' : /^commission/i.test(lab) ? 'comm' : /^bonus/i.test(lab) ? 'bonus' : /^total/i.test(lab) ? 'total' : ''; if (k) rows.push({k: k, c: c}); });
        var MONEY = /^\$?\d{1,3}(?:,\d{3})*\.\d{2}$|^\$?\d{1,3}(?:,\d{3})+$/, earn = {}, n = 0, tot = {}, amb = [];
        if (rows.length) words(aY.x - mh * 2.5, xR, aY.y + aY.h, yE).forEach(function (w0) {
          /* 57.50: as OCR reads a scan - a dot for a thousands comma ("56.900.00"), and a first digit read as a sign ("§1,200.00"
             for 61,200.00): the sign is kept apart, and the column's 12B total decides below which digit, if any, it was */
          var sv = String(w0.s).replace(/\.(?=\d{3}[.,])/g, ',');
          if (/^[§S]\d/.test(sv)) sv = sv.slice(1);
          var w = {s: sv, x: w0.x, y: w0.y, w: w0.w, h: w0.h};
          if (!MONEY.test(w.s)) return; var c = w.y + w.h / 2, best = null;
          rows.forEach(function (r) { if (!best || Math.abs(r.c - c) < Math.abs(best.c - c)) best = r; });
          if (!best || Math.abs(best.c - c) > mh * 1.6) return;
          var ci = 0; cols.forEach(function (x, q) { if (w.x + mh * 1.5 >= x) ci = q; });
          var col = ['y1', 'y2', 'y3'][ci]; if (best.k === 'total') { if (!tot[col]) tot[col] = N(w.s); return; }
          earn[col] = earn[col] || {}; if (!earn[col][best.k]) { earn[col][best.k] = N(w.s); n++; if (/^[§$S]\d/.test(String(w0.s))) amb.push({col: col, k: best.k, s: String(w.s).replace(/^\$/, '')}); }
        });
        amb.forEach(function (a) {
          var t = tot[a.col], E = earn[a.col]; if (!t || !E) return;
          var sum = Object.keys(E).reduce(function (q, k) { return q + (E[k] || 0); }, 0); if (Math.abs(sum - t) < 0.005) return;
          [6, 5, 8, 9, 3, 1].some(function (d) { var v = N(d + a.s); if (Math.abs(sum - E[a.k] + v - t) < 0.005) { E[a.k] = v; return true; } return false; });
        });
        if (n) o.earn = earn; if (Object.keys(tot).length) o.tot = tot;
        /* 57.50: "Thru" as OCR reads it ("Thry", "Thm"), and its date small enough that a slash reads as a 1 ("11/2012026") */
        var th = null; L.forEach(function (l) { l.words.forEach(function (w) { if (!th && /^th(?:r[uvy]|m)$/i.test(w.s) && w.y > aY.y && w.y < yE) th = w; }); });
        if (th) { var dd = words(th.x, xR, th.y - mh * 1.2, th.y + mh * 2).map(function (w) { return voeDateFix(w.s); }).filter(function (v) { return /^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}$/.test(v); })[0]; if (dd) o.thru = voeIso(dd.replace(/[\-.]/g, '/')); }
      }
      if (a15) { var h = voeBox(L, a15.x - mh * 2.5, 1e9, under(a15), a16 ? a16.y - 1 : under(a15) + mh * 3).join(' ').match(/(?:^|\s)(\d{1,2}(?:\.\d{1,2})?)(?=\s|$)/); if (h && +h[1] > 0 && +h[1] <= 80) o.hours = +h[1]; }
      /* 57.48: the rest of the VOE, for the job's notes and the checks (none of it is printed on the request): items 10 and 11,
         13 (military pay), 14 (whether overtime and bonus will continue), 16 to 19 (pay increases), 20 (remarks), Part III (a
         previous job) and Part IV (who completed it, the date, and whether the signature box has anything in it) */
      var tx = function (x0, x1, y0, y1) { return voeBox(L, x0, x1, y0, y1).join(' ').replace(/(^|\s)[|\u00a6]+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim(); };   /* 57.50: a box's rule read as "|" is not part of its value */
      var dt = function (s) { var m = String(s).match(/\b\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\b/); return m ? voeIso(m[0].replace(/[\-.]/g, '/')) : ''; };
      var Aafter = function (p, y) { var M = L.filter(function (l) { return l.y > y; }); M.mh = L.mh; return voeAnchor(M, p); };
      var val = function (s) { return String(s || '').replace(/^(?:pay\s+)?increase\b[:\s]*/i, '').trim().slice(0, 140); };
      /* 57.50: OCR reads item 14's "If" as "1f" - the label's next words find it, moved back to where "If" starts */
      var a14o = A('overtimeorbonus'), a14 = A('ifovertimeorbonus') || (a14o ? {x: a14o.x - mh * 1.4, y: a14o.y, h: a14o.h, li: a14o.li} : null);
      var a11 = A('probabilityofcontinued'), a17 = A('projectedamountofnext'), a18 = A('dateofapplicantslastpay'), a19 = A('amountoflastpay');
      var aIII = A('verificationofpreviousemployment'), aIV = A('authorizedsignature'), y12 = a12 ? a12.y : a13 ? a13.y : a14 ? a14.y : null;
      if (a10 && y12 != null) { o.position = tx(a10.x - mh * 0.5, a11 ? a11.x - gap : a10.x + mh * 16, under(a10), y12 - 1);
        if (a11) o.probability = tx(a11.x - mh * 0.5, 1e9, under(a11), y12 - 1).replace(/^employment\b\s*/i, ''); }
      if (a13) {
        var x13 = (A('flightorhazard') || a13).x - mh * 1.5, x13e = a14 ? a14.x - gap : 1e9, y13e = a20 ? a20.y - 1 : a13.y + mh * 20, mil = [];
        L.forEach(function (l) { var c = l.y + l.h / 2; if (c <= a13.y + a13.h || c >= y13e) return; var ws = l.words.filter(function (w) { return w.x >= x13 && w.x < x13e && !/^\d{1,2}[A-Z]?\.$/.test(w.s); }); if (!ws.length) return;
          var lab = ws.filter(function (w) { return !/\d/.test(w.s) && w.s !== '$'; }).map(function (w) { return w.s; }).join(' '), m = ws.map(function (w) { return w.s; }).join(' ').replace(/\$\s+/g, '$').match(/\$?\d{1,3}(?:,\d{3})*(?:\.\d{2})?(?![\d,])/);
          if (m && N(m[0]) > 0 && /\$|\.\d{2}|,\d{3}/.test(m[0]) && !/pay\s*grade/i.test(lab)) mil.push({label: lab || 'Military pay', amt: N(m[0])}); });
        if (mil.length) o.mil = mil;
      }
      if (a14) {
        /* 57.50: its rows start under the item's number ("14."), which is left of the label's first word */
        var n14 = (L[a14.li] ? L[a14.li].words : []).filter(function (w) { return /^14\.?$/.test(w.s) && w.x < a14.x && a14.x - w.x < mh * 4; })[0];
        var y14e = a15 ? a15.y - 1 : a14.y + mh * 6, x14 = n14 ? n14.x - mh * 0.5 : a14.x - mh * 2.2; o.cont = {}; o.cb = {};
        L.forEach(function (l) { var c = l.y + l.h / 2; if (c <= a14.y + a14.h * 0.5 || c >= y14e) return; var ws = l.words.filter(function (w) { return w.x >= x14; }); if (!ws.length) return;
          /* 57.50: the row's words as OCR reads a photo - "ovetime", "[Jves" (an empty box run into "Yes"), "[Ono" - each Yes and No
             kept at where its own letters start */
          var k = /^ove?r?time$/i.test(ws[0].s) ? 'ot' : /^b[o0]nus$/i.test(ws[0].s) ? 'bonus' : ''; if (!k) return;
          var at = function (re) { var w = ws.filter(function (q) { return q.s.length <= 6 && re.test(q.s); })[0]; if (!w) return null; var i = w.s.search(re), n = w.s.length || 1; return i > 0 ? {s: w.s.slice(i), x: w.x + w.w * i / n, y: w.y, w: w.w * (n - i) / n, h: w.h} : w; };
          var yes = at(/[yv]es$/i), no = at(/no$/i); if (!yes || !no || no.x <= yes.x) return;
          var mark = function (lo, hi) { return ws.some(function (w) { return w.x > lo && w.x < hi && /^[\[(|lIKBE8]?[xX\u2713\u2714\u2612\u2611\u2717][xX\])|lI]?$/.test(w.s); }); };   /* "[X]", "xX", "KX", "BX" too */
          if (mark(ws[0].x + ws[0].w * 0.5, yes.x)) o.cont[k] = 'yes'; else if (mark(yes.x + yes.w * 0.5, no.x)) o.cont[k] = 'no';
          else o.cb[k] = [yes, no].map(function (w, q) { return {val: q ? 'no' : 'yes', x: w.x - w.h * 1.9, y: w.y - w.h * 0.3, w: w.h * 1.6, h: w.h * 1.4}; }); });
      }
      if (a16) o.nextDate = dt(tx(a16.x - mh * 0.5, 1e9, under(a16), a17 ? a17.y - 1 : a16.y + mh * 3));
      if (a17) o.nextAmt = val(tx(a17.x - mh * 0.5, 1e9, under(a17), a18 ? a18.y - 1 : a17.y + mh * 3));
      if (a18) o.lastDate = dt(tx(a18.x - mh * 0.5, 1e9, under(a18), a19 ? a19.y - 1 : a18.y + mh * 3));
      if (a19) o.lastAmt = val(tx(a19.x - mh * 0.5, 1e9, under(a19), Math.min(a20 ? a20.y - 1 : 1e9, aIII ? aIII.y - 1 : 1e9, a19.y + mh * 4)));
      if (a20) { var rm = tx(-1e9, 1e9, under(a20), aIII ? aIII.y - 1 : a20.y + mh * 5), cut = rm.slice(0, 110).search(/\breason\)\s*/i);
        if (cut >= 0) rm = rm.slice(cut).replace(/^reason\)\s*/i, ''); o.remarks = rm.replace(/^\(?\s*if (?:the )?employee was off work[^)]*\)?\s*/i, '').trim(); }
      if (aIII) {
        var b21 = Aafter('datehired', aIII.y), b22 = Aafter('dateterminated', aIII.y), b23 = Aafter('salarywageattermination', aIII.y) || Aafter('salarywage', aIII.y), b24 = Aafter('reasonforleaving', aIII.y), b25 = Aafter('positionheld', aIII.y);
        var yIVt = aIV && aIV.y > aIII.y ? aIV.y - 1 : aIII.y + mh * 12, x23 = b23 ? b23.x - gap : 1e9, pv = {};
        if (b21) pv.hired = dt(tx(-1e9, x23, under(b21), b22 ? b22.y - 1 : under(b21) + mh * 2.5));
        if (b22) pv.left = dt(tx(-1e9, x23, under(b22), b24 ? b24.y - 1 : under(b22) + mh * 2.5));
        if (b23) { var subs = [], y23e = b24 ? b24.y - 1 : b23.y + mh * 5, pay = {};
          L.forEach(function (l) { var c = l.y + l.h / 2; if (c <= b23.y + b23.h || c >= y23e) return; l.words.forEach(function (w) { if (w.x < x23) return; var k = /^base$/i.test(w.s) ? 'base' : /^overtime$/i.test(w.s) ? 'ot' : /^commissions?$/i.test(w.s) ? 'comm' : /^bonus$/i.test(w.s) ? 'bonus' : ''; if (k) subs.push({k: k, x: w.x}); }); });
          if (subs.length) L.forEach(function (l) { var c = l.y + l.h / 2; if (c <= b23.y + b23.h || c >= y23e) return; l.words.forEach(function (w) { if (w.x < x23 || !/^\$?\d{1,3}(?:,\d{3})*(?:\.\d{2})?$/.test(w.s) || !(N(w.s) > 0) || !/\$|\.\d{2}|,\d{3}/.test(w.s)) return;
            var s0 = subs.filter(function (q) { return q.x <= w.x + mh * 0.5; }).sort(function (a, b) { return b.x - a.x; })[0]; if (s0 && !pay[s0.k]) pay[s0.k] = N(w.s); }); });
          if (Object.keys(pay).length) pv.pay = pay; }
        if (b24) pv.reason = tx(-1e9, b25 ? b25.x - gap : 1e9, under(b24), yIVt);
        if (b25) pv.position = tx(b25.x - mh * 0.5, 1e9, under(b25), yIVt);
        if (pv.hired || pv.left || pv.pay || pv.reason || pv.position) o.prev = pv;
      }
      /* 57.50: a signature written across item 26's label hides its end ("Signature of Emp"): its number and first words do */
      var a26 = A('signatureofemployer') || A('26signatureof') || (aIV ? Aafter('signatureof', aIV.y) : null);
      if (a26) for (var li26 = 0; li26 < L.length; li26++) if (L[li26].y === a26.y) { a26.li = li26; break; }
      if (a26) {
        var a27 = Aafter('titlepleaseprintortype', a26.y - 2) || Aafter('title', a26.y - 2), d28 = L[a26.li].words.filter(function (w) { return /^date$/i.test(w.s) && w.x > (a27 ? a27.x : a26.x + mh * 10); })[0];
        var a29 = Aafter('printortypenamesigned', a26.y + 1) || Aafter('namesigned', a26.y + 1), a30 = Aafter('phoneno', a26.y + 1), foot = Aafter('fanniemaeform1005', a26.y + 1);
        var y26e = a29 ? a29.y - 1 : under(a26) + mh * 3, iv = {};
        if (a27) iv.title = tx(a27.x - mh * 0.5, d28 ? d28.x - gap : 1e9, under(a27), y26e);
        if (d28) { iv.dateText = tx(d28.x - mh * 0.5, 1e9, under({y: a26.y, h: a26.h}), y26e); iv.date = dt(iv.dateText); }
        if (a29) { var y29e = Math.min(foot ? foot.y - 1 : 1e9, under(a29) + mh * 2.6); iv.name = tx(-1e9, a30 ? a30.x - gap : 1e9, under(a29), y29e); if (a30) { var ph = tx(a30.x - mh * 0.5, 1e9, under(a30), y29e); iv.phone = ph ? voePhone(ph) : ''; } }
        /* the signature box under item 26's label, as a grid of small boxes, for MTDocs.inkAt: a rule straight across is the form's
           own line; anything else written there is taken as a signature */
        /* it ends before item 27's number: the box's own right-hand rule is not ink */
        var n27 = null; if (a27) L.forEach(function (l) { l.words.forEach(function (w) { if (/^27\.?$/.test(w.s) && w.x < a27.x && a27.x - w.x < mh * 4 && Math.abs(w.y - a27.y) < mh) n27 = w; }); });
        var sx0 = a26.x + mh * 0.2, sx1 = n27 ? n27.x - mh : (a27 ? a27.x : a26.x + mh * 30) - mh * 1.5, sy0 = a26.y + a26.h + mh * 0.25, sy1 = (a29 ? a29.y : sy0 + mh * 3) - mh * 0.7;
        if (sx1 - sx0 > mh * 4 && sy1 - sy0 > mh * 1.2) { var gr = []; for (var ry = 0; ry < 3; ry++) for (var cx = 0; cx < 8; cx++) gr.push({x: sx0 + (sx1 - sx0) * cx / 8, y: sy0 + (sy1 - sy0) * ry / 3, w: (sx1 - sx0) / 8, h: (sy1 - sy0) / 3}); o.sigGrid = gr; o.sigCols = 8; }
        o.iv = iv;
      }
      return true;
    });
    return o;
  }
  /* 57.47: 12A's period from the box with ink in it, when the form draws its X instead of typing one (a PDF with a text layer) */
  function voeTick(f, rd, p2) {
    if (!p2 || (rd.how !== 'pdf' && rd.how !== 'ocr') || !window.MTDocs || !MTDocs.inkAt) return Promise.resolve();
    /* 57.50: read with OCR, the boxes are in the page's own pixels (inkAt looks at the very picture the words came from) */
    var fw = rd.how === 'ocr' ? ((rd.pages || [])[p2.page] || {}).w : undefined; if (rd.how === 'ocr' && !fw) return Promise.resolve();
    var GR = [];
    if (!p2.freq && !p2.other && p2.boxes) GR.push({k: 'freq', r: p2.boxes});
    ['ot', 'bonus'].forEach(function (k) { if (p2.cb && p2.cb[k] && p2.cont && !p2.cont[k]) GR.push({k: k, r: p2.cb[k]}); });
    if (p2.sigGrid && p2.iv) GR.push({k: 'sig', r: p2.sigGrid});
    if (!GR.length) return Promise.resolve();
    var all = []; GR.forEach(function (g) { g.at = all.length; all = all.concat(g.r); });
    return MTDocs.inkAt(f, p2.page + 1, all, fw).then(function (ink) {
      if (!ink || ink.length < all.length) return;
      GR.forEach(function (g) {
        var v = ink.slice(g.at, g.at + g.r.length);
        if (g.k === 'sig') { var rows = []; for (var i = 0; i < v.length; i += p2.sigCols) rows.push(v.slice(i, i + p2.sigCols));
          p2.iv.signed = rows.some(function (r) { return Math.min.apply(null, r) < 0.02 && Math.max.apply(null, r) >= 0.03; }); return; }
        var ord = v.map(function (x, i) { return {v: x, i: i}; }).sort(function (a, b) { return b.v - a.v; });
        if (ord.length >= 2 && ord[0].v >= 0.05 && ord[0].v - ord[1].v >= 0.04 && ord[0].v >= ord[1].v * 1.2) { var b = g.r[ord[0].i];
          if (g.k === 'freq') { if (b.freq) { p2.freq = b.freq; p2.ticked = true; } else p2.other = true; } else p2.cont[g.k] = b.val; }
      });
    }, function () {});
  }
  /* 57.48: what else the VOE says, as the job's notes - they go to the Income Calculator with the job */
  function voeNotes(p) {
    var L = [], yn = function (v) { return v === 'yes' ? 'Yes' : v === 'no' ? 'No' : ''; }, dd = function (s) { return s ? dateFromPicker(s) : ''; };
    if (p.position) L.push('Present position (item 10): ' + p.position);
    if (p.probability) L.push('Probability of continued employment (item 11): ' + p.probability);
    if (p.cont && (p.cont.ot || p.cont.bonus)) L.push('Likely to continue (item 14): ' + [p.cont.ot ? 'overtime ' + yn(p.cont.ot) : '', p.cont.bonus ? 'bonus ' + yn(p.cont.bonus) : ''].filter(Boolean).join(', '));
    if (p.nextDate || p.nextAmt) L.push('Next pay increase (items 16 and 17): ' + [dd(p.nextDate), p.nextAmt].filter(Boolean).join(', '));
    if (p.lastDate || p.lastAmt) L.push('Last pay increase (items 18 and 19): ' + [dd(p.lastDate), p.lastAmt].filter(Boolean).join(', '));
    if (p.mil) L.push('Military pay (item 13): ' + p.mil.map(function (m) { return m.label + ' ' + usd(m.amt); }).join(', '));
    if (p.remarks) L.push('Remarks (item 20): ' + p.remarks);
    if (p.prev) { var v = p.prev; L.push('Previous employment (Part III): ' + [v.position, v.hired ? 'hired ' + dd(v.hired) : '', v.left ? 'left ' + dd(v.left) : '', v.pay ? Object.keys(v.pay).map(function (k) { return VOE_PART[k] + ' ' + usd(v.pay[k]); }).join(', ') : '', v.reason ? 'reason: ' + v.reason : ''].filter(Boolean).join('; ')); }
    if (p.iv) { var w = p.iv, who = [w.name, w.title, w.phone].filter(Boolean).join(', ');
      L.push('Part IV: ' + (who ? 'completed by ' + who : 'no name or title') + (w.date ? ', dated ' + dd(w.date) : ', not dated') + (w.signed === false ? ', signature box blank' : w.signed ? ', signed' : '')); }
    return L.join('\n');
  }
  /* and what to look at */
  function voeWarn2(p, j, warn) {
    var add = function (w) { if (warn.indexOf(w) < 0) warn.push(w); };
    if (p.cont) ['ot', 'bonus'].forEach(function (k) { if (p.cont[k] === 'no' && (j.y1[k] || j.y2[k] || j.y3[k])) add('item 14 says ' + VOE_PART[k] + ' is not likely to continue - it is left out (the method is set to Choose for each)'); });
    var th = parseDate(j.ytdThru);
    if (p.lastDate && th && parseDate(p.lastDate) > th) add('the last pay increase (item 18, ' + dateFromPicker(p.lastDate) + ') is after the year-to-date date (' + dateFromPicker(j.ytdThru) + ') - the rate may be the new one while the year to date is at the old one; check which the employer meant');
    if (p.tot) { var bad = ['y1', 'y2', 'y3'].filter(function (c) { if (!p.tot[c]) return false; var s = VOE_KEYS.reduce(function (t, k) { return t + N(j[c] && j[c][k]); }, 0); return s > 0 && Math.abs(s - p.tot[c]) > 1; });
      if (bad.length) add('the 12B total does not match its lines (' + bad.map(function (c) { return {y1: 'year to date', y2: 'past year', y3: 'the year before'}[c]; }).join(', ') + ') - check the figures against the VOE'); }
    if (p.mil) add('item 13 shows military pay (' + usd(p.mil.reduce(function (t, m) { return t + m.amt; }, 0)) + ' a month) - it is in the notes, not the figures; add it in the Income Calculator if it counts');
    if (p.prev) add('Part III (previous employment) is filled in - make sure this VOE is for the present job');
    if (p.iv) { var w = p.iv;
      if (!w.name && !w.title && !w.date && !w.signed) add('Part IV is blank - no signature, name, title or date from the employer');
      else { if (w.signed === false) add('the employer\'s signature box (item 26) looks blank'); if (!w.date) add('the employer did not date the VOE (item 28)'); } }
  }
  function voePhone(s) { var d = String(s).replace(/\D/g, ''); if (d.length === 11 && d[0] === '1') d = d.slice(1); return d.length === 10 ? '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) : String(s).trim(); }
  /* an address block: names, street, "City, ST 12345", phone, fax, email, attention */
  function voeAddr(lines) {
    var o = {names: []}, rest = [], PH = /\(?\d{3}\)?[\s.\-]*\d{3}[\s.\-]*\d{4}/;
    (lines || []).forEach(function (l) {
      var used = false, fx = l.match(new RegExp('\\bFax\\b\\.?:?\\s*(' + PH.source + ')', 'i')), em = l.match(/[\w.+\-]+@[\w\-]+\.[\w.\-]+/), l2 = l.replace(fx ? fx[0] : '', '').replace(em ? em[0] : '', ''), ph = l2.match(new RegExp('(?:\\b(?:Phone|Tel|Ph)\\b\\.?:?\\s*)?(' + PH.source + ')', 'i'));
      if (fx) { o.fax = voePhone(fx[1]); used = true; }
      if (em) { o.email = em[0]; used = true; }
      if (ph && (/\b(Phone|Tel|Ph)\b/i.test(l2) || l2.replace(ph[0], '').replace(/[^A-Za-z]/g, '').length < 3)) { o.phone = voePhone(ph[1]); used = true; }
      if (used) return;
      var at = l.match(/^(?:Attn|Attention)\b\.?:?\s*(.*)$/i); if (at) { o.attn = at[1].trim(); return; }
      rest.push(l);
    });
    for (var ci = rest.length - 1; ci >= 0 && !/\b[A-Z]{2}\.?,?\s+\d{5}(?:-\d{4})?\s*$/.test(rest[ci]); ci--);
    if (ci >= 0) {
      var one = rest[ci].match(/^(\d[^,]{2,60}),\s*(.+?,?\s+[A-Z]{2}\.?,?\s+\d{5}(?:-\d{4})?)$/), si = ci - 1;
      if (one && !(si >= 0 && /^\d/.test(rest[si]))) { o.street = one[1].trim(); o.city = one[2].trim(); o.names = rest.slice(0, ci); }
      else { o.city = rest[ci]; if (si >= 0 && /^(\d|P\.?\s?O\.?\s+Box\b)/i.test(rest[si])) { o.street = rest[si]; o.names = rest.slice(0, si); } else o.names = rest.slice(0, ci); }
    } else o.names = rest;
    return o;
  }
  function voeFromPart1(p) {
    var e = voeAddr(p.emp), l = voeAddr(p.lender), r = {}, L = {}, en = [], DEPT = /^(c\/o\s+)?(human resources|hr\b|payroll|personnel|employment verification|benefits)/i, join = function (a) { return (a || []).join(' ').replace(/\s+/g, ' ').trim(); };
    e.names.forEach(function (x) { if (DEPT.test(x) && !e.attn) e.attn = x; else en.push(x); });
    r.empName = en.join(' '); r.empAttn = e.attn || ''; r.empAddr1 = e.street || ''; r.empAddr2 = e.city || ''; r.empPhone = e.phone || ''; r.empFax = e.fax || ''; r.empEmail = e.email || '';
    var ln = l.names.slice(); if (l.attn) ln.unshift(l.attn);
    L.sender = ln.length > 1 ? ln[0] : ''; L.company = ln.length > 1 ? ln.slice(1).join(' ') : ln[0] || ''; L.companyAddr1 = l.street || ''; L.companyAddr2 = l.city || '';
    L.senderPhone = l.phone || ''; L.senderFax = l.fax || ''; L.senderEmail = l.email || ''; L.senderTitle = String((p.title || [])[0] || '').split(/\s+\|\s*|\s{3,}/)[0].trim();
    var id = '', app = (p.app || []).filter(function (x) { var m = x.match(/\b(?:employee|emp\.?|badge)\s*(?:no\.?|number|#|id)?\s*:?\s*([A-Z0-9][A-Z0-9-]{1,})\s*$/i); if (m) { id = m[1]; return false; } return true; }), aa = voeAddr(app);
    var an = aa.names.slice(); while (an.length > 1 && !voeName(an[0])) an.shift(); r.appName = voeName(an[0] || ''); r.appAddr = aa.street || an.slice(1).join(', '); r.appAddr2 = aa.city || ''; r.appId = id;
    return {req: r, lender: L, loan: (join(p.loan).match(/[A-Z0-9][A-Z0-9-]{3,}/i) || [])[0] || p.loanTop || '', auth: join(p.auth)};
  }
  /* a completed VOE's employment and earnings, read by the Income Calculator's own reader, as a calculator job */
  function voeJob(text, T, pos) {
    var F = [], j = T.IC.newW2(), emp = '', got = 0, freq = false;
    try { F = T.IR.extractFields('wvoe', text) || []; } catch (e) {}
    /* the calculator's reader is generous (there you confirm each figure); a check takes an amount only when it is written as
       money - a $, cents or thousands commas - so a blank form's item numbers ("14.") are never read as pay */
    var money = function (src, v) { return v >= 1 && (String(src || '').match(/\$\s?\d[\d,]*(?:\.\d{2})?|\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d+\.\d{2}/g) || []).some(function (tk) { return Math.abs(N(tk) - v) < 0.01; }); };
    j.mode = 'auto'; j.hireDate = ''; j.ytdThru = ''; j.freq = 'Annually'; j.rate = 0; j.hours = 0; delete j.id;
    F.forEach(function (f) {
      if (!f.apply || !f.slot || f.slot.charAt(0) === '_') return;
      var v = +f.value || 0;
      if (/^(base|ot|comm|bonus|other)$/.test(f.slot)) { var col = f.col || 'y1'; if (!j[col][f.slot] && money(f.src, v)) { j[col][f.slot] = v; got++; } return; }
      if (f.slot === 'employer') emp = emp || String(f.value);
      else if ((f.slot === 'hireDate' || f.slot === 'ytdThru') && !j[f.slot] && f.value) j[f.slot] = String(f.value);
      else if (f.slot === 'rate' && !j.rate && money(f.src, v)) { j.rate = v; got++; }
      else if (f.slot === 'freq' && f.value && !(pos && pos.form)) { j.freq = String(f.value); freq = true; }
      else if (f.slot === 'hours' && v > 0 && v <= 80 && (String(text).match(/per\s*(?:week|pay\s*period)\s*[:\-|]*\s*(\d+(?:\.\d+)?)(?![\w.])/i) || [])[1] == String(v)) j.hours = v;
    });
    if (pos) {
      if (pos.hireDate) j.hireDate = pos.hireDate;
      if (pos.rate) { if (!j.rate) got++; j.rate = pos.rate; }
      if (pos.freq) { j.freq = pos.freq; freq = true; }
      if (pos.hours) j.hours = pos.hours;
      if (pos.thru) j.ytdThru = pos.thru;
      if (pos.earn) Object.keys(pos.earn).forEach(function (col) { Object.keys(pos.earn[col]).forEach(function (k) { if (!j[col][k]) got++; j[col][k] = pos.earn[col][k]; }); });
      if (pos.position) j.jobTitle = pos.position;
      var nt = voeNotes(pos); if (nt) j.notes = nt;
      if (pos.cont && ['ot', 'bonus'].some(function (k) { return pos.cont[k] === 'no' && (j.y1[k] || j.y2[k] || j.y3[k]); })) { voeManual(T.IC, j); ['ot', 'bonus'].forEach(function (k) { if (pos.cont[k] === 'no') j.m[k] = 'none'; }); }
    }
    if (!got) return null;
    if (j.rate && !freq) j.freq = j.rate < 300 ? 'Hourly' : 'Annually';
    return {job: j, emp: emp, freqRead: freq};
  }
  /* an Income Calculator worksheet read as text (a PDF, a screenshot or its Excel export): each Employment Record, and the totals */
  var VOE_MNAME = [[/YTD\s*\+\s*12\s*Mos\.?/i, 'ytd12'], [/YTD\s*\+\s*24\s*Mos\.?/i, 'ytd24'], [/Base\s*Pay/i, 'current'], [/Custom\s*Override/i, 'custom'], [/N\s*\/\s*A/i, 'none'], [/YTD/i, 'ytd']];
  /* 57.50: a date as OCR reads a small one - a slash read as 1 or 7 ("11/2012026", "1172012026"), a 1 read as l or | - put
     back when what is left is a real month, day and year; anything else is left as it was */
  function voeDateFix(s) {
    var t = String(s || '').replace(/[|lI]/g, '1'), m, ok = function (mo, d, y) { return +mo >= 1 && +mo <= 12 && +d >= 1 && +d <= 31 && +y >= 1950 && +y <= 2100; };
    if (/^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}$/.test(t)) return t;
    if ((m = t.match(/^(\d{1,2})[\/\-.](\d{1,2})[17](\d{4})$/)) && ok(m[1], m[2], m[3])) return m[1] + '/' + m[2] + '/' + m[3];
    if ((m = t.match(/^(\d{1,2})[17](\d{1,2})[\/\-.](\d{4})$/)) && ok(m[1], m[2], m[3])) return m[1] + '/' + m[2] + '/' + m[3];
    if ((m = t.match(/^(\d{2})[17](\d{2})[17](\d{4})$/)) && ok(m[1], m[2], m[3])) return m[1] + '/' + m[2] + '/' + m[3];
    return String(s || '');
  }
  function voeIso(s) {
    s = String(s || '').trim(); var m;
    if (/^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{3}$/.test(s)) return '';   /* 57.50: a three-figure year is a date cut off or misread */
    if (/^\d{5}(\.\d+)?$/.test(s)) { var d = new Date(Date.UTC(1899, 11, 30) + Math.round(+s) * 86400000); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
    if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return m[0];
    var p = parseDate(s); return p ? iso(p) : '';
  }
  function voeSheet(text, T, pages) {
    var X = String(text || '').replace(/\r/g, '').replace(/[ \t]*\|[ \t]*/g, '\t');
    /* figures on a line: an Excel row's cells (plain numbers), else amounts written as money in a PDF or a picture */
    var money = function (s) { s = String(s || '');
      if (/\t/.test(s)) return s.split('\t').map(function (c) { return c.trim(); }).filter(function (c) { return /^\(?-?\$?\s?\d[\d,]*(?:\.\d+)?\)?$/.test(c); }).map(N);
      return (s.match(/\(?-?\$?\s?\d[\d,]*\.\d{2}\)?|\(?-?\$?\s?\d{1,3}(?:,\d{3})+\)?|\$\s?\d+/g) || []).map(N); };
    var parts = X.split(/(?=Borrower\s*Name\s*:)/i), jobs = [], KEYS = ['base', 'ot', 'comm', 'bonus', 'other'];
    parts.slice(1).forEach(function (P) {
      var g = function (re) { var m = P.match(re); return m ? m[1].trim() : ''; }, j = T.IC.newW2(); delete j.id;
      var who = g(/Borrower\s*Name\s*:?[ \t]*([^:\t\n][^\t\n]*?)(?=[ \t]{2,}|\t|\s+Employer\s*Name|\n|$)/i), emp = g(/Employer\s*Name\s*:?[ \t]*([^:\t\n][^\t\n]*?)(?=[ \t]{2,}|\t|\s+Type\s*of\s*Income|\n|$)/i);
      if (!emp) return;
      j.employer = emp; j.incomeType = /Irregular/i.test(g(/Type\s*of\s*Income\s*:?\s*(\w+)/i)) ? 'irregular' : 'consistent';
      var fq = g(/Frequency\s*:?\s*(Hourly|Bi-?\s?Weekly|Semi-?\s?Monthly|Weekly|Monthly|Annually|Annual)/i).replace(/\s/g, '');
      j.freq = /^bi/i.test(fq) ? 'Bi-Weekly' : /^semi/i.test(fq) ? 'Semi-Monthly' : /^annual/i.test(fq) ? 'Annually' : fq ? fq.charAt(0).toUpperCase() + fq.slice(1).toLowerCase() : 'Annually';
      j.rate = N(g(/(?<![A-Za-z][ \t]?)Amount\s*:[ \t]*\$?\s*([\d,]+(?:\.\d+)?)/)); j.hours = N(g(/Weekly\s*Hours\s*:?[ \t]*([\d.]+)/i));
      var ann = N(g(/Annual\s*Amount\s*:?[ \t]*\$?\s*([\d,]+(?:\.\d+)?)/i));
      if (ann > 0 && Math.abs(T.IC.monthlyFromFreq(j.freq, j.rate, j.hours) * 12 - ann) > 1) { var per = {Hourly: j.hours ? j.hours * 52 : 0, Weekly: 52, 'Bi-Weekly': 26, 'Semi-Monthly': 24, Monthly: 12, Annually: 1}[j.freq]; if (per) j.rate = Math.round(ann / per * 100) / 100; }
      j.hireDate = voeIso(g(/Hire\s*Date\s*:?[ \t]*(\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{2}-\d{2}|\d{5}(?:\.\d+)?)/i));
      j.ytdThru = voeIso(g(/Pay\s*Period\s*End\s*Date\s*:?[ \t]*(\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{2}-\d{2}|\d{5}(?:\.\d+)?)/i));
      var rows = [];
      P.split('\n').forEach(function (l) { var m = l.match(/^\W{0,2}(20\d{2})(\s*YTD)?\b(.*)$/); if (!m) return; var v = money(m[3]); if (v.length >= 5) rows.push({yr: +m[1], ytd: !!m[2], v: v}); });
      rows.slice(0, 3).forEach(function (r, i) { var y = j[['y1', 'y2', 'y3'][i]]; KEYS.forEach(function (k, n) { y[k] = r.v[n] || 0; }); if (i) y.yr = r.yr; });
      var usedRow = money(g(/Amount\s*Used\b[ \t:]*([^\n]*)/i)), bi = money(g(/Borrower['’]?s\s*Income\s*:?([^\n]*)/i)), mt = g(/\bMethod\b[ \t:]*([^\n]*)/i), ms = [];
      for (var guard = 0; mt && guard < 8; guard++) { var hit = null; VOE_MNAME.forEach(function (q) { var k = mt.search(q[0]); if (k >= 0 && (!hit || k < hit.k)) hit = {k: k, v: q[1], len: mt.match(q[0])[0].length}; }); if (!hit) break; ms.push(hit.v); mt = mt.slice(hit.k + hit.len); }
      var used = bi.length ? bi[0] : usedRow.length >= 6 ? usedRow[5] : usedRow.length ? usedRow[usedRow.length - 1] : null;
      /* the worksheet's Method row shows the methods picked by hand; the calculator's own choice (Auto) shows there as the
         defaults, so whichever of the two gives the worksheet's Amount Used is the one it ran */
      j.mode = 'auto';
      if (ms.length >= 5 && ms.indexOf('custom') < 0) {
        var man = JSON.parse(JSON.stringify(j)); man.mode = 'manual'; KEYS.forEach(function (k, i) { man.m[k] = ms[i]; });
        var ta = T.IC.calcW2(Object.assign(T.IC.newW2(), j)).total, tm = T.IC.calcW2(Object.assign(T.IC.newW2(), man)).total;
        if (used != null && Math.abs(tm - used) < 0.51 && Math.abs(ta - used) >= 0.51) j = man;
      }
      jobs.push({who: who, job: j, used: used});
    });
    var pos = function (p) { var v = 0; (pages || []).some(function (pg) { var L = voeLines(voeWords(pg)), a = voeAnchor(L, p); if (!a) return false;
        var m = L[a.li].words.filter(function (w) { return w.x > a.x; }).map(function (w) { return w.s; }).join(' ').match(/\$\s?\d[\d,]*(?:\.\d{2})?|\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d+\.\d{2}/); if (m) { v = N(m[0]); return true; } return false; }); return v; };
    var gv = function (re, p) { var m = X.match(re); return m ? N(m[1]) : pos(p); }, bm = (X.match(/Agency\s*Benchmark\b[^\n]*/i) || [''])[0], mx = null, DM = T.IC.DTI_MAX || {};
    if (bm) { bm = bm.split('\t').pop().replace(/^Agency\s*Benchmark\s*:?\s*/i, '').replace(/^[\s\-–—]+/, '').trim(); var two = bm.match(/(\d+(?:\.\d+)?)%\s*\/\s*(\d+(?:\.\d+)?)%/), one = bm.match(/(\d+(?:\.\d+)?)%/); mx = two ? {f: +two[1] / 100, b: +two[2] / 100, label: bm} : one ? {f: 0, b: +one[1] / 100, label: bm} : null; }
    if (!mx) { var nzx = X.toLowerCase().replace(/[^a-z0-9]+/g, ''), ag = Object.keys(DM).filter(function (k) { return nzx.indexOf(DM[k].label.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 16)) >= 0; })[0];
      if (!ag) { var an = (X.match(/Agency\s*:?[ \t]*(Fannie\s*Mae|Freddie\s*Mac|FHA|VA)\b/i) || [])[1] || ''; ag = /fannie/i.test(an) ? 'FNMA' : /freddie/i.test(an) ? 'FHLMC' : /^fha$/i.test(an) ? 'FHA' : /^va$/i.test(an) ? 'VA' : ''; }
      if (ag && DM[ag]) mx = {f: DM[ag].f, b: DM[ag].b, label: DM[ag].label}; }
    var ws = {income: gv(/TOTAL\s*QUALIFYING\s*MONTHLY\s*INCOME[ \t:]*\$?\s?([\d,]+(?:\.\d+)?)/i, 'totalqualifyingmonthlyincome'), pitia: gv(/Total\s*Subject\s*PITIA[ \t:]*\$?\s?([\d,]+(?:\.\d+)?)/i, 'totalsubjectpitia'), debts: gv(/Total\s*Monthly\s*Liabilities[ \t:]*\$?\s?([\d,]+(?:\.\d+)?)/i, 'totalmonthlyliabilities')};
    if (mx) { ws.maxF = mx.f; ws.maxB = mx.b; ws.label = mx.label; }
    return {jobs: jobs, ws: ws.income || ws.pitia ? ws : null};
  }
  /* 57.46: a paystub. The Income Calculator's own reader reads its earnings; here its top block gives the employer for item 1, the
     employee's name, number and mailing address give item 7, and the rate, pay frequency, hours and year to date give a job for
     the income check (shown on screen only, never printed). The frequency is the stub's own label, else the pay period's length. */
  var VOE_FREQ = [[/\bbi-?\s?weekly\b|\bevery\s*(?:two|2)\s*weeks\b|\b26\s*pay/i, 'Bi-Weekly'], [/\bsemi-?\s?monthly\b|\btwice\s*a\s*month\b|\b24\s*pay/i, 'Semi-Monthly'], [/\bweekly\b|\b52\s*pay/i, 'Weekly'], [/\bmonthly\b|\b12\s*pay/i, 'Monthly']];
  var VOE_WEEKS = {'Weekly': 1, 'Bi-Weekly': 2, 'Semi-Monthly': 52 / 24, 'Monthly': 52 / 12};
  var VOE_CITY = /\b[A-Z]{2}\.?,?\s+\d{5}(?:-\d{4})?\s*$/, VOE_PERSON = /^[A-Z][A-Za-z.'\-]+(?:\s+[A-Z][A-Za-z.'\-]*){1,3}$/;
  function voeDay(s) { var m = String(s).match(/(\d{1,2})\s?[\/\-.]\s?(\d{1,2})\s?[\/\-.]\s?(\d{2,4})/); if (!m) return null; var y = +m[3]; if (y < 100) y += 2000; var d = new Date(y, +m[1] - 1, +m[2]); return isNaN(d) ? null : d; }
  /* a page as rows read left to right, from where each word sits (OCR can read a column of labels apart from its amounts): a
     row with amounts, or a column-heading row, stays one line; any other row is split where a wide gap parts its pieces, so
     blocks printed side by side (the employer and the statement title, the employee's name and number) are lines of their own */
  /* 57.56: xs (optional) gets where each line starts across the page, keyed by its text, so a reader can tell the left block's lines
     from those of a block printed beside it */
  function voeRows(pages, xs) {
    var HEAD = /\b(rate|hours?|hrs|current|ytd|year[\s-]*to[\s-]*date|this\s*period|amount)\b/i, MONEY = /\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d+\.\d{2}/;
    return pages.map(function (pg) {
      var L = voeLines(voeWords(pg)), out = [];
      L.forEach(function (l) { var cells = [], cur = null;
        l.words.forEach(function (w) { if (cur && w.x - cur.r > L.mh * 1.2) { cells.push(cur.s); cur = null; } cur = cur ? {s: cur.s + ' ' + w.s, r: w.x + w.w} : {s: w.s, r: w.x + w.w}; });
        if (cur) cells.push(cur.s);
        if (xs) { var at = [], c0 = null; l.words.forEach(function (w) { if (!c0 || w.x - c0 > L.mh * 1.2) at.push(w.x); c0 = w.x + w.w; }); (MONEY.test(l.text) || HEAD.test(l.text) ? [cells.join(' ')] : cells).forEach(function (c, ci) { var key = String(c).trim(); if (!(key in xs)) xs[key] = {x: ci && at[ci] != null ? at[ci] : at[0], mh: L.mh}; }); }
        if (MONEY.test(l.text) || HEAD.test(l.text)) out.push(cells.join(' ')); else out.push.apply(out, cells); });
      return out.join('\n');
    }).join('\n');
  }
  /* 57.51: a line that is a person's name, not a label or an amount printed near it */
  function voeIsName(s) { s = String(s || ''); return !/[:\d$@]/.test(s) && !/\b(?:pay|net|gross|usd|amount|total|estimated|deposit|employee|department|dept|title|date|period|earnings|statement|check|rate|status|tax|withholding|hours|description)\b/i.test(s) && VOE_PERSON.test(voeName(s)); }
  function voeDate2(s) { var d = voeDay(s); if (d) return d; var x = Date.parse(String(s || '').replace(/\./g, '')); return isNaN(x) ? null : new Date(x); }
  function voePaystub(text, T, xs) {
    var F = [], L = [];
    try { F = T.IR.extractFields('paystub', text) || []; L = T.IR.lines(T.IR.ocrFix(text)).map(function (l) { return String(l).trim(); }); } catch (e) { return null; }
    var val = function (slot) { var f = F.filter(function (x) { return x.slot === slot; })[0]; return f ? f.value : ''; }, src = function (slot) { var f = F.filter(function (x) { return x.slot === slot; })[0]; return f ? String(f.src || '') : ''; }, lab = function (slot) { var f = F.filter(function (x) { return x.slot === slot; })[0]; return f ? String(f.label || '') : ''; };
    var warn = [], req = {}, used = {};
    /* the employer's block: its name at the top, then its street and city lines */
    var emp = String(val('employer') || '').trim(), ei = -1;
    for (var q0 = 0; emp && q0 < L.length; q0++) if (L[q0] === emp || L[q0].indexOf(emp + ' ') === 0) { ei = q0; break; }
    /* 57.51: label lines between the employer and its address (a check date, "DBA: ...", a pay period) are passed over, and a pay
       rate or a date printed beside the address on its line is cut off */
    var CUT = /\s+(?=(?:pay\s*rate|rate\s*of\s*pay|(?:projected\s+|estimated\s+)?(?:check|pay|deposit|advice)\s*(?:date|period)|employee\s*(?:id|no\.?|number)|department)\b)/i;
    if (emp) req.empName = emp;
    /* 57.56: with the lines' places known, the employer's lines start under its name - a line printed beside it (the employee's
       address beside a DBA line) is passed over */
    var xOf = function (l) { return xs && xs[String(l || '').trim()] || null; }, ex = emp && ei >= 0 ? xOf(L[ei]) : null;
    if (emp && ei >= 0) { used[ei] = 1; var blk = [], ci = -1;
      for (var k = ei + 1; k < Math.min(L.length, ei + 7) && blk.length < 4; k++) { var bl = L[k].split(CUT)[0].trim(), xk = ex && xOf(L[k]); if (xk && Math.abs(xk.x - ex.x) > ex.mh * 6) continue; if (!bl || /^(?!(?:phone|tel|ph|fax)\b)[A-Za-z][A-Za-z .\/#]{1,30}:/i.test(bl) || voeIsName(bl)) continue;   /* 57.55: a person's name beside the employer's (the employee's block printed beside it) is not part of its address */ blk.push({s: bl, li: k}); if (VOE_CITY.test(bl)) { ci = blk.length - 1; break; } }
      if (ci >= 0) { var ea = voeAddr(blk.slice(0, ci + 1).map(function (b) { return b.s; })); req.empAddr1 = ea.street || ''; req.empAddr2 = ea.city || ''; if (ea.phone) req.empPhone = ea.phone; blk.slice(0, ci + 1).forEach(function (b) { used[b.li] = 1; }); } }
    /* the employee: the "Employee name" label, or a name over a street and city line that is not the employer's */
    var who = voeName(val('_borrower')), wk = voeKey(who), ek = voeKey(emp), addr = null;
    for (var i = 2; i < L.length; i++) {
      if (used[i] || !VOE_CITY.test(L[i])) continue;
      var st = !used[i - 1] && /^(\d|P\.?\s?O\.?\s+Box\b)/i.test(L[i - 1]) ? L[i - 1] : '', nmL = st ? L[i - 2] : L[i - 1], nm2 = voeName(String(nmL || '').replace(/^(?:employee(?:\s*name)?|name|pay\s*to(?:\s*the\s*order\s*of)?)\s*[:\-]?\s*/i, ''));
      var one = !st && L[i].match(/^(\d[^,]{2,60}),\s*(.+)$/);
      /* 57.51: the name may sit a line or two above the address, under the words printed beside it ("Employee ID: ...", "Estimated Net Pay") */
      if (one) { st = one[1]; nm2 = voeName(L[i - 1]); for (var b = 1; b <= 3 && i - b >= 0; b++) if (!used[i - b] && voeIsName(L[i - b])) { nm2 = voeName(L[i - b]); break; } }
      if (!st || (ek && voeKey(nm2) === ek)) continue;
      if (wk ? (one ? [L[i - 1], L[i - 2]] : [L[i - 2], L[i - 3], L[i - 4]]).some(function (x) { return voeKey(x).indexOf(wk) >= 0; }) : VOE_PERSON.test(nm2)) { addr = {name: wk ? who : nm2, street: st, city: one ? one[2] : L[i]}; break; }
    }
    req.appName = who || (addr && addr.name) || '';
    if (addr) { req.appAddr = addr.street.trim(); req.appAddr2 = addr.city.trim(); }
    var idm = text.match(/\b(?:employee|emp\.?|associate|file)\s*(?:id|no\.?|number|#)\s*[:#]?\s*([A-Z0-9-]*\d[A-Z0-9-]*)\b/i); if (idm && !/^x{3}/i.test(idm[1])) req.appId = idm[1];
    /* the job for the income check */
    var j = T.IC.newW2(); delete j.id; j.mode = 'auto'; j.employer = emp; j.hireDate = String(val('hireDate') || ''); j.ytdThru = String(val('ytdThru') || ''); j.rate = 0; j.hours = 0;
    ['base', 'ot', 'comm', 'bonus'].forEach(function (k) { var v = +val(k) || 0; if (v > 0) j.y1[k] = v; });
    var freq = '', fl = text.match(/pay\s*(?:frequency|freq\.?|cycle|schedule|period\s*type)\s*[:\-]?\s*([A-Za-z0-9\- ]{4,24})/i);
    if (fl) VOE_FREQ.some(function (q) { if (q[0].test(fl[1])) { freq = q[1]; return true; } return false; });
    if (!freq) { var pl = L.filter(function (l) { return /p[ec][rt][il1|][o0]d/i.test(l) || /\b(?:from|begin|start)\b.*\b(?:to|thru|through|end)\b/i.test(l); });
      pl.some(function (l) { l = l.split(/\b(?:pay|check|deposit|advice)\s*date\b/i)[0]; var ds = (l.match(/\d{1,2}\s?[\/\-.]\s?\d{1,2}\s?[\/\-.]\s?\d{2,4}/g) || []).map(voeDay).filter(Boolean); if (ds.length < 2) return false;
        var n = Math.round((ds[1] - ds[0]) / 86400000) + 1; freq = n >= 6 && n <= 8 ? 'Weekly' : n >= 13 && n <= 14 ? 'Bi-Weekly' : n >= 15 && n <= 16 ? 'Semi-Monthly' : n >= 28 && n <= 31 ? 'Monthly' : ''; return !!freq; }); }
    var rate = +val('rate') || 0, hrs = +val('hours') || 0, rf = String(val('freq') || ''), ytab = /\(YTD table\)/.test(lab('base'));
    if (rf && rf !== 'Hourly' && rate > 0) { j.freq = rf; j.rate = rate; }   /* 57.51: a rate printed with its period ("Pay Rate: $80,000.00 Annual") */
    else if (rate > 0 && (rate < 300 || rf === 'Hourly')) { j.freq = 'Hourly'; j.rate = rate; if (hrs > 0 && freq) j.hours = Math.round(hrs / VOE_WEEKS[freq] * 100) / 100; else warn.push('the hours a week were not read from the paystub - type them in the Income Calculator to compare the pay rate'); }
    else if (freq && !ytab) { var nums = (src('base').match(/\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d+\.\d{2}/g) || []).map(N); var per = rate || (nums.length >= 2 ? nums[nums.length - 2] : 0); if (per > 0) { j.freq = freq; j.rate = per; } }
    if (j.hours > 80) j.hours = 0;
    if (!j.y1.base && !j.rate) return {req: req, job: null, warn: warn};
    if (!j.ytdThru) warn.push('no pay period end date was read from the paystub - type it in the Income Calculator to average the year to date');
    if (!j.hireDate) warn.push('the paystub shows no hire date - the check treats the job as 2 years or more');
    if (!freq && j.freq !== 'Hourly' && !rf) warn.push('the pay frequency was not read from the paystub - the year to date is used without a pay rate');
    /* 57.51: the job title, and a check date still to come */
    var bt = text.match(/\b(?:business\s*title|job\s*title|position)\s*[:\-]\s*([A-Za-z][A-Za-z &\/\-]{1,40}?)[ \t]*(?=\n|$|\s(?:employee|department|dept|pay|check|id)\b)/i); if (bt) j.jobTitle = bt[1].trim();
    var cdm = text.match(/\b(?:check|pay|deposit|advice)\s*date\s*[:\-]?\s*(\d{1,2}\s?\/\s?\d{1,2}\s?\/\s?\d{2,4})/i), cdd = cdm && voeDay(cdm[1]), t0 = new Date(); t0.setHours(0, 0, 0, 0);
    if (cdd && cdd > t0) warn.push('the check date on the paystub (' + cdm[1].replace(/\s/g, '') + ') is after today - it has not been paid yet');
    return {req: req, job: j, warn: warn, freq: freq};
  }
  /* 57.47: names and addresses printed in capitals, as people write them (state codes and numbers kept) */
  var VOE_ST = /^(A[KLRZ]|C[AOT]|D[CE]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEINOST]|N[CDEHJMVY]|O[HKR]|PA|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY])$/;
  function voeTitle(s) {
    s = String(s || '').replace(/\s+/g, ' ').trim(); if (/[a-z]/.test(s)) return s;
    return s.split(' ').map(function (w, i, A) {
      if (/\d/.test(w)) return w; var core = w.replace(/[^A-Z]/g, '');
      if (VOE_ST.test(core) && (i === A.length - 2 || /^\d{5}/.test(A[i + 1] || ''))) return w;
      if (i && /^(OF|AND|THE|FOR|AT|IN|ON)$/.test(w)) return w.toLowerCase();
      return w.charAt(0) + w.slice(1).toLowerCase();
    }).join(' ');
  }
  /* 57.47: an employer's own earnings verification printed as a table of years (as a city or state payroll system prints it,
     one job a page): the employee, the start date, the rate and its period, and each year's earnings by type */
  function voeEarnTab(pages) {
    var out = [], FQ = [[/year|annum|annual/i, 'Annually'], [/bi-?\s*week|two\s*weeks/i, 'Bi-Weekly'], [/semi-?\s*month/i, 'Semi-Monthly'], [/hour/i, 'Hourly'], [/week/i, 'Weekly'], [/month/i, 'Monthly']];
    (pages || []).forEach(function (pg, pi) {
      var L = voeLines(voeWords(pg)); if (!L.length) return;
      var all = L.map(function (l) { return l.text; }).join('\n');
      if (!/Earnings\s*(?:Information|Verification)|Employment\s*and\s*Earnings/i.test(all) || !/Rate\s*of\s*Pay/i.test(all)) return;
      var YR = /^(?:19|20)\d{2}$/, hi = -1;
      L.forEach(function (l, i) { if (hi < 0 && l.words.filter(function (w) { return YR.test(w.s); }).length >= 2) hi = i; });
      if (hi < 0) return;
      var yw = L[hi].words.filter(function (w) { return YR.test(w.s); }).slice(0, 3), cx = yw.map(function (w) { return w.x + w.w / 2; }), left = Math.min.apply(null, cx) - L.mh * 3;
      var earn = {y1: {}, y2: {}, y3: {}}, seen = {}, n = 0, MONEY = /^-?\$?-?\d{1,3}(?:,\d{3})*\.\d{2}$/;
      for (var i = hi + 1; i < L.length; i++) {
        var l = L[i], money = l.words.filter(function (w) { return MONEY.test(w.s) && w.x >= left; });
        var lab = l.words.filter(function (w) { return w.x < left; }).map(function (w) { return w.s; }).join(' ').replace(/^\d+\s*/, '').trim();
        if (/^totals?\b/i.test(lab)) break;
        if (!money.length || !lab) continue;
        var slot = /over\s*time/i.test(lab) ? 'ot' : /commission/i.test(lab) ? 'comm' : /bonus/i.test(lab) ? 'bonus' : !seen.base && /regular|base|salary|wages|gross/i.test(lab) ? 'base' : 'other';
        if (slot === 'base') seen.base = 1;
        money.forEach(function (w) { var c = w.x + w.w / 2, k = 0; cx.forEach(function (x, q) { if (Math.abs(x - c) < Math.abs(cx[k] - c)) k = q; }); var col = ['y1', 'y2', 'y3'][k]; earn[col][slot] = Math.round(((earn[col][slot] || 0) + N(w.s)) * 100) / 100; n++; });
      }
      if (!n) return;
      var rt = all.match(/Rate\s*of\s*Pay\s*:?\s*\$?\s*([\d,]+(?:\.\d{1,2})?)\s*(?:per|an?|\/)\s*([A-Za-z\-]{3,12}(?:\s+weeks)?)/i), fq = '', rate = 0, w = [];
      if (rt) { FQ.some(function (q) { if (q[0].test(rt[2])) { fq = q[1]; return true; } return false; }); if (fq) rate = N(rt[1]); else w.push('the rate on page ' + (pi + 1) + ' is ' + usd(N(rt[1])) + ' per ' + rt[2].trim().toLowerCase() + ' - the check uses the year-to-date earnings'); }
      var hire = (all.match(/(?:Start|Hire)\s*Date\s*:?\s*(\d{1,2}\/\d{1,2}\/\d{2,4})/i) || [])[1] || '';
      var thru = (all.match(/completed\s*on\s*(\d{1,2}\/\d{1,2}\/\d{4})/i) || all.match(/\bas\s*of\s*(\d{1,2}\/\d{1,2}\/\d{4})/i) || [])[1] || '';
      var occ = (all.match(/Occupation\s*:\s*(.+?)\.?\s*(?:Agency\s*:|\n|$)/i) || [])[1] || '', agency = (all.match(/Agency\s*:\s*([^\n]+)/i) || [])[1] || '';
      var ti = -1; L.forEach(function (l, i) { if (ti < 0 && /Employment\s*and\s*Earnings|Earnings\s*Verification|Verification\s*of\s*(?:Employment|Earnings)/i.test(l.text)) ti = i; });
      var emp = ti > 0 && /[A-Za-z]{3}/.test(L[ti - 1].text) && L[ti - 1].words.length <= 8 ? voeTitle(L[ti - 1].text) : '';
      var a = voeAnchor(L, 'nameandaddressofemployee'), ss = voeAnchor(L, 'socialsecuritynumber'), app = {appName: '', appAddr: '', appAddr2: ''};
      if (a) { var nx = voeBox(L, -1e9, ss && ss.x > a.x ? ss.x - L.mh : 1e9, a.y + a.h * 0.75, a.y + L.mh * 6).slice(0, 3);
        app.appName = voeName(voeTitle(String(nx[0] || '').replace(/^([^,]+),\s*(.+)$/, '$2 $1'))); app.appAddr = voeTitle(nx[1] || ''); app.appAddr2 = voeTitle(nx[2] || ''); }
      if (thru) w.push('the year to date runs to ' + thru + ', the day the verification was completed');
      var sum = function (c) { return Object.keys(earn[c]).reduce(function (a, k) { return a + (earn[c][k] || 0); }, 0); };
      if (sum('y1') > 0 && !sum('y2') && !sum('y3')) w.push('the job on page ' + (pi + 1) + (occ ? ' (' + voeTitle(occ).replace(/[.\s]+$/, '') + ')' : '') + ' shows no earnings in either past year - it has no 2-year history; remove it below if it should not count');
      ['y1', 'y2', 'y3'].forEach(function (c, q) { if (earn[c].other < 0) w.push('the other earnings for ' + ((yw[q] || {}).s || 'a year') + ' are negative (' + usd(earn[c].other) + ') - check what they are, and change them below if they should not count'); });
      out.push({emp: emp, agency: voeTitle(agency).trim(), title: voeTitle(occ).replace(/[.\s]+$/, ''), freq: fq, rate: rate, hire: voeIso(hire), thru: voeIso(thru), earn: earn, app: app, warn: w});
    });
    return out;
  }
  /* 57.47: an employer's letter (no form): the employer from "employed by ...", its street, city and phone from the
     letterhead, and the employee from "Employee name:" or the RE: line */
  function voeLetter(text) {
    var t = String(text || ''), flat = t.replace(/\s+/g, ' '), lines = t.split(/\n/).map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean), o = {};
    var NM = /^([A-Z][A-Za-z.'\-]+(?:\s+[A-Z][A-Za-z.'\-]*){1,4})/;
    lines.some(function (l) { var m = l.match(/Employee(?:['’]s)?\s*Name\s*[:\-]\s*(.+)$/i) || l.match(/^RE\s*:.*\b(?:for|of)\s+([A-Z].+)$/i); if (!m) return false;
      var q = String(m[1]).replace(/[^A-Za-z.'\- ].*$/, '').trim().match(NM); if (q) { o.appName = voeName(q[1]); return true; } return false; });
    var em = flat.match(/\bemployed\s+(?:by|with|at)\s+([A-Z][A-Za-z0-9&.'\- ]{2,80}?)(?=\s*[.,;]|\s+(?:in|as|since|from|on|for|and|who)\b)/), e = em ? em[1].trim() : '', k = voeKey(e), li = -1;
    lines.slice(0, 18).some(function (l, i) { if (k && voeKey(l) === k) { li = i; return true; } return false; });
    if (li < 0) lines.slice(0, 12).some(function (l, i) { if (/^[A-Z0-9&.,'\- ]{6,}$/.test(l) && l.split(' ').length >= 2 && /\b(SCHOOL|ACADEMY|LLC|INC|CORP|CORPORATION|COMPANY|HOSPITAL|UNIVERSITY|COLLEGE|DISTRICT|CENTER|GROUP|SERVICES|DEPARTMENT|CITY|COUNTY|STATE|BANK|AUTHORITY)\b/.test(l)) { li = i; return true; } return false; });
    if (li >= 0) {
      if (!e) e = voeTitle(lines[li]);
      lines.slice(li + 1, li + 7).forEach(function (l) {
        if (!o.empAddr1 && /^\d[\d\-]*[A-Z]?\s+\S+.*\b(?:St|Street|Ave|Avenue|Blvd|Boulevard|Rd|Road|Dr|Drive|Ln|Lane|Way|Pl|Place|Pkwy|Parkway|Hwy|Highway|Ct|Court|Ter|Terrace|Sq|Square|Plaza|Tpke|Turnpike|Broadway)\b\.?/i.test(l)) o.empAddr1 = l;
        else if (o.empAddr1 && !o.empAddr2 && /^[A-Za-z.' ]+,?\s+[A-Z]{2}\.?,?\s+\d{5}(?:-\d{4})?$/.test(l)) o.empAddr2 = l;
        var ph = !o.empPhone && l.match(/^(?:Phone|Tel(?:ephone)?|Ph)\.?\s*:?\s*(\(?\d{3}\)?[\s.\-]*\d{3}[\s.\-]*\d{4})/i); if (ph) o.empPhone = voePhone(ph[1]);
      });
    }
    if (e) o.empName = e;
    lines.some(function (l) { var m = l.match(/^[\W_]*(?:Position(?:\s*\/\s*Title)?|Job\s*Title|Title)\s*[:\-]\s*([A-Za-z].{1,60})$/i); if (m) { o.title = m[1].replace(/\s+(?:Salary|Annual|Hire|Start|Status)\b.*$/i, '').trim(); return true; } return false; });
    if (!o.title) { var tm = flat.match(/\bemployed\b[^.]{0,120}?\bas\s+(?:an?\s+)?([A-Z][A-Za-z&\/\- ]{2,40}?)(?=\s+(?:since|from|beginning|starting|on|at|with)\b|[.,;])/); if (tm) o.title = tm[1].trim(); }
    /* 57.51: what else the letter says - the employment status, the salary before a raise and when the raise took effect - for the
       job's notes, and the letter's own date */
    var DT = '([A-Z][a-z]{2,8}\\.?\\s+\\d{1,2},?\\s+\\d{4}|\\d{1,2}\\/\\d{1,2}\\/\\d{2,4})', nt = [];
    lines.some(function (l) { var m = l.match(/Employment\s*Status\s*[:\-]\s*([A-Za-z][^:]{2,40})$/i); if (m) { nt.push('Employment status: ' + m[1].trim()); return true; } return false; });
    var pv = flat.match(/Previous\s*(?:Annual\s*)?(?:Salary|Pay|Rate|Wage)s?\s*[:\-]\s*(\$\s?[\d,]+(?:\.\d{2})?)/i); if (pv) nt.push('Previous salary: ' + pv[1].replace(/\s/g, ''));
    var ic = flat.match(new RegExp('(?:Salary|Pay|Rate|Wage)\\s*(?:Increase|Change|Raise)\\s*(?:Effective\\s*)?Date\\s*[:\\-]\\s*' + DT, 'i')) || flat.match(new RegExp('\\bEffective\\s+' + DT + '[^.]{0,120}?\\b(?:increased|raised|rose)\\b', 'i')) || flat.match(new RegExp('\\b(?:increased|raised|rose)\\b[^.]{0,120}?\\beffective\\s+' + DT, 'i'));
    if (ic) { o.incDate = ic[1]; nt.push('Salary increase effective: ' + ic[1]); }
    lines.some(function (l) { var m = l.match(new RegExp('^\\W*Date\\s*:\\s*' + DT, 'i')); if (m) { o.date = m[1]; return true; } return false; });
    if (nt.length) o.notes = nt.join('\n');
    return o;
  }
  function voeKey(s) { return String(s || '').toLowerCase().replace(/\b(the|llc|l\.l\.c|inc|incorporated|corp|corporation|co|company|ltd|lp|llp|pc|pllc)\b/g, '').replace(/[^a-z0-9]+/g, ''); }
  function voeMatch(jobs, name) { var k = voeKey(name); if (k.length < 3) return null; return (jobs || []).filter(function (x) { var q = voeKey(x.job.employer); return q.length >= 3 && (q === k || q.indexOf(k) >= 0 || k.indexOf(q) >= 0); })[0] || null; }
  /* the row a document's employer goes to: the one naming it, else the first empty one, else a new one (up to 6) */
  function voeRow(s, emp, app) {
    var k = voeKey(emp), i;
    for (i = 0; i < s.reqs.length; i++) { var q = voeKey(s.reqs[i].empName); if (k && q && (q === k || q.indexOf(k) >= 0 || k.indexOf(q) >= 0) && (!app || !s.reqs[i].appName || voeKey(s.reqs[i].appName) === voeKey(app))) return s.reqs[i]; }
    for (i = 0; i < s.reqs.length; i++) if (!String(s.reqs[i].empName || '').trim()) return s.reqs[i];
    if (s.reqs.length >= 6) return null;
    var r = voeReq(); s.reqs.push(r); return r;
  }
  function voeCopyJob(j) { var o = JSON.parse(JSON.stringify(j)); delete o.id; return o; }
  /* reading the dropped file(s) */
  function voeRead(fl, sid) {
    var list = fl && fl.__many ? fl.__many : [fl], s = drafts.voe, got = [], warn = [], name = list.length > 1 ? list.length + ' files' : (list[0] && list[0].name) || 'the file';
    var fill = function (r, o) { var n = 0; Object.keys(o).forEach(function (k) { if (String(o[k] || '').trim()) { r[k] = o[k]; n++; } }); return n; };
    var one = function (f, T) {
      var nm = f.name || 'the file';
      if (/\.json$/i.test(nm) || f.type === 'application/json') return f.text().then(function (tx) {
        var d; try { d = JSON.parse(tx); } catch (e) { throw new Error(nm + ' is not a saved Income Calculator file.'); }
        if (!d || !Array.isArray(d.w2)) throw new Error(nm + ' is not a saved Income Calculator file (it has no employment records).');
        var F = T.IC.file(d), n = 0;
        F.jobs.forEach(function (x) { if (x.job.use === false || !String(x.job.employer || '').trim()) return; var who = voeName((+x.job.b === 2 ? F.file.b2 : F.file.b1) || F.file.borrower || ''), r = voeRow(s, x.job.employer, who); if (!r) return;
          r.empName = x.job.employer; if (who) r.appName = who; r.chk = {src: 'worksheet', file: nm, job: voeCopyJob(x.job), used: x.r.total, emp: x.job.employer}; r.cmp = {src: 'worksheet', file: nm, job: voeCopyJob(x.job), used: x.r.total}; n++; });
        if (d.file && !String(s.loanNumber || '').trim()) s.loanNumber = String(d.file);
        if (F.totals.pitia + F.totals.debts > 0) s.ws = {income: F.totals.income, pitia: F.totals.pitia, debts: F.totals.debts, maxF: F.max.f, maxB: F.max.b, label: F.max.label, file: nm};
        got.push(n + ' job' + (n === 1 ? '' : 's') + ' from the saved Income Calculator file ' + nm);
      });
      var isX = /\.xlsx$/i.test(nm) || /spreadsheetml/.test(f.type || '');
      var reader = isX ? xlsxText(f).then(function (t) { return {pages: [], text: t, how: 'xlsx'}; }) : needDocCenter().then(function (M) { return M && M.readWords ? M.readWords(f) : readText(f).then(function (t) { return {pages: [], text: t, how: 'text'}; }); });
      return reader.then(function (rd) {
        var text = String(rd.text || '');
        /* 57.51: a document marked as not the employer's own (a draft for the employer to sign, a projected paystub) is read, but it
           verifies nothing - said in the status, on the income check, and in the job's notes */
        var dmk = T.IR && T.IR.docMark ? T.IR.docMark(text) : '';
        if (dmk) warn.push(esc(nm) + ' is marked "' + esc(dmk) + '" - the employer did not issue it, so it verifies nothing; the income check shows only what it says');
        var stamp = function (c) { if (!dmk || !c) return; c.mark = dmk; if (c.job) c.job.notes = ['Marked "' + dmk + '" - not issued by the employer', c.job.notes].filter(Boolean).join('\n'); };
        if (/Employment\s*Record\s*#?\s*\d|Wage\s*Earner\s*Income\s*Calculator|Income\s*Calculation\s*Summary/i.test(text) || (/Borrower\s*Name\s*:/i.test(text) && /Amount\s*Used|Borrower['’]?s\s*Income\s*:/i.test(text))) {
          var W = voeSheet(text, T, rd.pages), n = 0;
          W.jobs.forEach(function (x) { x.who = voeName(x.who); var r = voeRow(s, x.job.employer, x.who); if (!r) return; r.empName = x.job.employer; if (x.who) r.appName = x.who; r.chk = {src: 'worksheet', file: nm, job: voeCopyJob(x.job), used: x.used, emp: x.job.employer}; r.cmp = {src: 'worksheet', file: nm, job: voeCopyJob(x.job), used: x.used}; n++; });
          if (W.ws) s.ws = Object.assign({file: nm}, W.ws);
          if (!n) warn.push('no employment record could be read from the worksheet ' + esc(nm)); else got.push(n + ' job' + (n === 1 ? '' : 's') + ' from the worksheet ' + nm);
          return;
        }
        if (T.IR.classify(text) === 'paystub') {
          var xs3 = {}, PS = voePaystub(rd.pages && rd.pages.some(function (pg) { return pg.words && pg.words.length; }) ? voeRows(rd.pages, xs3) : text, T, xs3); if (!PS || !(PS.req.empName || PS.job)) { warn.push('nothing on the paystub ' + esc(nm) + ' could be read - try a clearer copy'); return; }
          var pr = voeRow(s, PS.req.empName || '', PS.req.appName); if (!pr) { warn.push('all 6 forms are in use - remove one first'); return; }
          var pb = [], pn = fill(pr, PS.req); if (pn) pb.push('employer and applicant (Part I)');
          if (PS.job) { var pw = pr.chk && pr.chk.used != null ? {used: pr.chk.used, wsFile: pr.chk.wsFile || pr.chk.file} : {}; pr.chk = Object.assign({src: 'paystub', file: nm, job: voeCopyJob(PS.job), emp: PS.req.empName || pr.empName}, pw); stamp(pr.chk); pb.push('the pay and year to date (for the income check below, not printed)'); }
          PS.warn.forEach(function (w) { warn.push(w); }); got.push(nm + ': ' + (pb.join(', ') || 'nothing new')); return;
        }
        var ET = rd.pages && rd.pages.length ? voeEarnTab(rd.pages) : [];
        if (ET.length) {
          var e0 = ET[0], er = voeRow(s, e0.emp, e0.app.appName); if (!er) { warn.push('all 6 forms are in use - remove one first'); return; }
          var eb = [], mk = function (x) { var jj = T.IC.newW2(); delete jj.id; jj.mode = 'auto'; jj.employer = x.emp; jj.freq = x.freq || 'Annually'; jj.rate = x.rate || 0; jj.hours = 0; jj.hireDate = x.hire || ''; jj.ytdThru = x.thru || ''; jj.jobTitle = x.title || '';
            ['y1', 'y2', 'y3'].forEach(function (c) { Object.keys(x.earn[c]).forEach(function (q) { jj[c][q] = x.earn[c][q]; }); }); return jj; };
          var ttl = function (x) { return [x.title, x.agency].filter(Boolean).join(' - '); };
          if (fill(er, {empName: e0.emp, appName: e0.app.appName, appAddr: e0.app.appAddr, appAddr2: e0.app.appAddr2})) eb.push('employer and applicant (Part I)');
          var ew = er.chk && er.chk.used != null ? {used: er.chk.used, wsFile: er.chk.wsFile || er.chk.file} : {};
          er.chk = Object.assign({src: 'voe', file: nm, job: mk(e0), title: ttl(e0), emp: e0.emp, more: ET.slice(1).map(function (x) { return {job: mk(x), title: ttl(x)}; })}, ew); stamp(er.chk);
          eb.push(ET.length + ' job' + (ET.length === 1 ? '' : 's') + ' with each year\'s earnings (for the income check below, not printed)');
          ET.forEach(function (x) { x.warn.forEach(function (w) { if (warn.indexOf(w) < 0) warn.push(w); }); });
          got.push(nm + ': ' + eb.join(', ')); return;
        }
        var p1 = rd.pages && rd.pages.length ? voePart1(rd.pages) : null, P = p1 ? voeFromPart1(p1) : null, p2 = rd.pages && rd.pages.length ? voePart2(rd.pages) : null;
        return voeTick(f, rd, p2).then(function () {
          var J = voeJob(text, T, p2), LT = !P ? voeLetter(text) : null;
          var LTt = LT && LT.title; if (LT) delete LT.title; if (J && LTt && !J.job.jobTitle) J.job.jobTitle = LTt;
          if (LT && !LT.empName && !LT.appName) LT = null;
          var LTx = LT ? {notes: LT.notes, inc: LT.incDate, date: LT.date} : null; if (LT) { delete LT.notes; delete LT.incDate; delete LT.date; }
          if (J && LTx && LTx.notes) J.job.notes = [J.job.notes, LTx.notes].filter(Boolean).join('\n');
          if (!P && !J) { warn.push('nothing on ' + esc(nm) + ' looks like a VOE, a request or an income worksheet'); return; }
          var emp = (P && P.req.empName) || (LT && LT.empName) || (J && J.emp) || '', r = voeRow(s, emp, (P && P.req.appName) || (LT && LT.appName)); if (!r) { warn.push('all 6 forms are in use - remove one first'); return; }
          var bits = [];
          if (P) {
            var n1 = fill(r, P.req); if (n1) bits.push('employer and applicant (Part I)');
            if (P.loan && !String(s.loanNumber || '').trim()) { s.loanNumber = P.loan; bits.push('loan number ' + P.loan); }
            if (/attach|authoriz/i.test(P.auth)) { s.auth = 'attached'; s.authText = P.auth; bits.push('item 8 (' + P.auth + ')'); }
            var Lr = P.lender, diff = [], put = [];
            Object.keys(Lr).forEach(function (k) { var v = String(Lr[k] || '').trim(); if (!v) return; if (!String(s[k] || '').trim()) { s[k] = v; put.push(k); } else if (s[k] !== v) diff.push(k); });
            if (put.length) bits.push('lender details');
            if (diff.length) { voeLenderWait = Lr; warn.push('the document names a different lender (' + esc(Lr.company || Lr.sender) + ') - your saved details are kept. <button type="button" class="btn" data-a="voeLender">Use the lender from the document</button>'); }
          } else if (LT) { if (fill(r, LT)) bits.push('employer and employee (from the letter)'); }
          else if (J && J.emp && !String(r.empName || '').trim()) r.empName = J.emp;
          if (J) { var wsUsed = r.chk && r.chk.used != null ? {used: r.chk.used, wsFile: r.chk.wsFile || r.chk.file} : {};
            r.chk = Object.assign({src: 'voe', file: nm, job: voeCopyJob(J.job), emp: emp}, wsUsed); stamp(r.chk); if (LT && !P) r.chk.kind = 'letter'; bits.push('the employment and earnings (for the income check below, not printed)');
            if (!J.job.ytdThru && (J.job.y1.base || J.job.y1.ot)) warn.push('no year-to-date date was read - type it below to average the year to date');
            if (!J.job.hireDate) warn.push('no hire date was read - the check treats the job as 2 years or more');
            if (p2 && p2.other) warn.push('item 12A has Other (Specify) ticked - choose the pay period below');
            else if (J.job.rate && !J.freqRead) warn.push('the pay period box (item 12A) was not read - the rate is taken as ' + (J.job.freq === 'Hourly' ? 'hourly' : 'annual') + '; change it below if it is not'); }
          if (J && p2) { voeWarn2(p2, J.job, warn); if (J.job.notes) bits.push('what else it says - position, raises, remarks, Part IV - in the job\'s notes'); }
          /* 57.51: a raise the letter says took effect only days before it was written, or after */
          if (LTx && LTx.notes && J) bits.push('what else it says - status, previous salary, raise - in the job\'s notes');
          if (LTx && LTx.inc) { var di = voeDate2(LTx.inc), dl = (LTx.date && voeDate2(LTx.date)) || new Date(); if (di && dl) { var dn = Math.round((dl - di) / 864e5);
            if (dn < 0) warn.push('the salary in the letter takes effect on ' + esc(LTx.inc) + ', after the letter is dated - it is not being paid yet');
            else if (dn <= 60) warn.push('the salary in the letter took effect on ' + esc(LTx.inc) + ', ' + dn + ' day' + (dn === 1 ? '' : 's') + ' before the letter is dated - a paystub at the new rate shows it is being paid'); } }
          got.push(nm + ': ' + (bits.join(', ') || 'nothing new'));
        });
      });
    };
    return voeIncome().then(function (T) { return list.reduce(function (pr, f) { return pr.then(function () { return one(f, T); }); }, Promise.resolve()); }).then(function () {
      persist(); renderForm(); refresh(true);
      status(sid, (got.length ? 'Read ' + esc(got.join('; ')) + '. Check each against the document.' : 'Nothing was read from ' + esc(name) + '.') + (warn.length ? ' <b>Note:</b> ' + warn.join('; ') + '.' : ''), got.length ? (warn.length ? 'warn' : 'ok') : 'warn');
    });
  }
  /* 57.51: a Form 1005 read by its boxes for the Income Calculator's document reader - the reading the VOE request makes, as the
     calculator's fields, and what to look at (plain text); nothing is put on a request. null when no Part II is read. */
  function readVoe(f) {
    return Promise.all([voeIncome(), needDocCenter()]).then(function (a) {
      var T = a[0], M = a[1]; if (!M || !M.readWords) return null;
      return M.readWords(f).then(function (rd) {
        var pages = rd.pages || [], p2 = pages.length ? voePart2(pages) : null; if (!p2) return null;
        var p1 = voePart1(pages), P = p1 ? voeFromPart1(p1) : null;
        return voeTick(f, rd, p2).then(function () {
          var J = voeJob(String(rd.text || ''), T, p2); if (!J) return null;
          var j = J.job, warn = [], F = [], src = 'Form 1005, read by its boxes', NM = {base: 'base pay', ot: 'overtime', comm: 'commissions', bonus: 'bonus', other: 'other'};
          voeWarn2(p2, j, warn);
          var emp = (P && P.req.empName) || J.emp || '', who = P && P.req.appName;
          if (emp) F.push({slot: 'employer', label: 'Employer name (item 1)', value: emp, src: src, yearScoped: false, isText: true, apply: true});
          if (who) F.push({slot: '_borrower', label: 'Borrower name (item 7)', value: who, src: src, yearScoped: false, isText: true, apply: true});
          if (j.rate) { F.push({slot: 'rate', label: 'Current gross base pay (item 12A)', value: j.rate, src: src, yearScoped: false, apply: true});
            F.push({slot: 'freq', label: J.freqRead ? 'Pay period (item 12A)' : 'Pay period - item 12A\'s box was not read; taken from the amount', value: j.freq, src: src, yearScoped: false, isText: true, apply: true}); }
          if (j.hours) F.push({slot: 'hours', label: 'Average hours per week (item 15)', value: j.hours, src: src, yearScoped: false, apply: true});
          if (j.hireDate) F.push({slot: 'hireDate', label: 'Date of employment (item 9)', value: j.hireDate, src: src, yearScoped: false, isDate: true, apply: true});
          if (j.ytdThru) F.push({slot: 'ytdThru', label: 'Year to date thru (item 12B)', value: j.ytdThru, src: src, yearScoped: false, isDate: true, apply: true});
          ['y1', 'y2', 'y3'].forEach(function (c, ci) { Object.keys(NM).forEach(function (k) { var v = +((j[c] || {})[k]) || 0;
            if (v) F.push({slot: k, label: (ci ? 'Past year ' + ci : 'Year to date') + ' ' + NM[k] + ' (item 12B) \u2192 ' + c.toUpperCase(), value: v, src: src, yearScoped: true, col: c, apply: true}); }); });
          return {fields: F, job: j, warn: warn.map(function (w) { return String(w).replace(/<[^>]+>/g, '').replace(' - it is left out (the method is set to Choose for each)', ' - leave it out of the income'); })};
        });
      });
    });
  }
  /* the income check: each job worked out with the Income Calculator's math, against the income the loan uses, and the DTI;
     57.48: a job with "Use this job" unticked is left out, and the calculator's own figures for the job are kept beside it */
  function voeChecks(s) {
    var IC = window.MTIncomeCalc; if (!IC) return null;
    var live = null; try { var S = G('S'); if (S && Array.isArray(S.w2) && S.w2.length) live = IC.file(S); } catch (e) {}
    var rows = (s.reqs || []).map(function (r, i) {
      if (!r.chk || !r.chk.job) return null;
      var list = voeJobs(r).map(function (y) { return {title: y.title || y.job.jobTitle || '', c: voeCalc(IC, y.job), off: y.job.use === false}; }), c = list[0].c, used = null, from = '';
      var allOff = list.every(function (y) { return y.off; });
      if (list.length > 1 || list[0].off) { c = {total: 0, parts: {base: 0, ot: 0, comm: 0, bonus: 0, other: 0, unre: 0}, wsNote: ''}; list.forEach(function (y) { if (y.off) return; c.total += y.c.total; Object.keys(c.parts).forEach(function (k) { c.parts[k] += y.c.parts[k] || 0; }); }); }
      if (String(r.incUsed || '').trim()) { used = N(r.incUsed); from = 'typed here'; }
      else if (r.chk.used != null && r.chk.used !== '' && isFinite(+r.chk.used)) { used = +r.chk.used; from = 'from the worksheet ' + (r.chk.wsFile || r.chk.file || ''); }
      var m = live ? voeMatch(live.jobs, r.empName || r.chk.emp) : null;
      if (used == null && m && m.job.use !== false) { used = m.r.total; from = 'from the Income Calculator'; }
      if (used == null && r.cmp && r.cmp.used != null && r.cmp.used !== '' && isFinite(+r.cmp.used)) { used = +r.cmp.used; from = r.cmp.src === 'worksheet' ? 'from the worksheet ' + (r.cmp.file || '') : 'from the Income Calculator'; }
      var cj = null;
      if (r.chk.src !== 'worksheet' && r.chk.src !== 'calc') {
        if (m) cj = {job: m.job, from: 'the Income Calculator'};
        else if (r.cmp && r.cmp.job) cj = {job: r.cmp.job, from: r.cmp.src === 'worksheet' ? 'the worksheet ' + (r.cmp.file || '') : 'the Income Calculator'};
      }
      return {i: i, r: r, c: c, list: list, used: used, from: from, diff: used == null ? null : c.total - used, allOff: allOff, cmp: cj ? {job: cj.job, c: voeCalc(IC, cj.job), from: cj.from} : null};
    }).filter(Boolean);
    var base = null;
    if (s.ws && N(s.ws.pitia) + N(s.ws.debts) > 0) base = {income: N(s.ws.income), pitia: N(s.ws.pitia), debts: N(s.ws.debts), max: {f: N(s.ws.maxF), b: N(s.ws.maxB) || 0.5, label: s.ws.label || ''}, from: 'the worksheet ' + (s.ws.file || '')};
    else if (live && live.totals.pitia + live.totals.debts > 0) base = {income: live.totals.income, pitia: live.totals.pitia, debts: live.totals.debts, max: live.max, from: 'the Income Calculator'};
    var dti = null;
    if (base) {
      var cut = rows.reduce(function (t, x) { return t + (x.diff != null && x.diff < -0.005 ? x.diff : 0); }, 0), inc = base.income + cut;
      dti = {income: inc, cut: cut, front: inc > 0 ? base.pitia / inc : Infinity, back: inc > 0 ? (base.pitia + base.debts) / inc : Infinity, max: base.max, from: base.from};
      dti.pass = dti.back <= (base.max.b || 0.5) + 1e-9 && (!base.max.f || dti.front <= base.max.f + 1e-9);
    }
    return {rows: rows, dti: dti};
  }
  var VOE_PART = {base: 'base', ot: 'overtime', comm: 'commission', bonus: 'bonus', other: 'other'};
  var VOE_PERIODS = ['Hourly', 'Weekly', 'Bi-Weekly', 'Semi-Monthly', 'Monthly', 'Annually'], VOE_ROWS = [['base', 'Base earnings'], ['ot', 'Overtime'], ['comm', 'Commissions'], ['bonus', 'Bonuses'], ['other', 'Other income']];
  /* a form's jobs: the first (r.chk.job) and any more at the same employer (r.chk.more) */
  function voeJobs(r) { return r && r.chk && r.chk.job ? [{job: r.chk.job, title: r.chk.title || ''}].concat(r.chk.more || []) : []; }
  function voeCalc(IC, job) { var j = Object.assign(IC.newW2(), JSON.parse(JSON.stringify(job))); if (!j.ytdThru) j.ytdThru = iso(new Date()); return IC.calcW2(j); }
  function voeParts(c) { return Object.keys(VOE_PART).filter(function (k) { return Math.abs(c.parts[k]) > 0.004; }).map(function (k) { return VOE_PART[k] + ' ' + usd(c.parts[k]); }).join(' + '); }
  function voeNote(c) { return c && c.baseRule === 'current' && c.comp && c.comp.base && !c.comp.base.y1 && /^Consistent hours - base pay \(YTD is below/.test(c.wsNote || '') ? 'Base pay from the rate (no year-to-date earnings entered)' : (c && c.wsNote) || ''; }
  function voeYear(j) { var d = parseDate(j && j.ytdThru); return (d || new Date()).getFullYear(); }
  function voeBlank(IC, r) { var j = IC.newW2(); delete j.id; j.mode = 'auto'; j.employer = r.empName || ''; j.freq = 'Annually'; j.rate = 0; j.hours = 0; j.hireDate = ''; j.ytdThru = ''; return j; }
  var VOE_KEYS = ['base', 'ot', 'comm', 'bonus', 'other'], VOE_SUB = [['diff', 'Shift / night / weekend differentials'], ['swing', 'Swing / report / travel time']];
  var VOE_PENDING = 'mt.voe.pending';
  function voeCap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  /* 57.48: whether an income type counts - Auto follows the worksheet's choice, Choose for each the method picked */
  function voeOn(j, c, k) { var m = j.mode === 'manual' ? (j.m || {})[k] : c.comp[k].rec; return !!m && m !== 'none'; }
  /* the method a tick turns on: base pay from the rate (or the YTD average without one); for the rest the worksheet's choice,
     else the lowest average there is - the conservative figure */
  function voePick(c, k, j) {
    var C = c.comp[k]; if (k === 'base') return c.monthlyBase > 0 ? 'current' : 'ytd';
    if (k === 'bonus' && j && j.bonusAnnual && C.annual) return 'annual';
    if (C.rec && C.rec !== 'none') return C.rec;
    var o = [['ytd', C.ytd], ['ytd12', C.a12], ['ytd24', C.a24]].filter(function (q) { return q[1] > 0; }).sort(function (a, b) { return a[1] - b[1]; });
    return o.length ? o[0][0] : 'ytd';
  }
  /* Choose for each starts from what Auto chose */
  function voeManual(IC, j) { if (j.mode === 'manual' && j.m) return; j.mode = 'auto'; var c = voeCalc(IC, j); j.m = j.m || {}; VOE_KEYS.concat(['unre']).forEach(function (k) { j.m[k] = c.comp[k] ? c.comp[k].rec : 'none'; }); j.c = j.c || {}; j.mode = 'manual'; }
  function voeMethods(k, j) {
    return [[k === 'base' ? 'current' : 'none', k === 'base' ? 'Current base pay' : 'Not used'], ['ytd', 'YTD average'], ['ytd12', 'YTD + prior year'], ['ytd24', 'YTD + 2 prior years']]
      .concat(k === 'bonus' && j.bonusAnnual ? [['annual', 'Once a year - prior 2 yrs / 24']] : []).concat(k === 'base' ? [['none', 'Not used']] : []).concat([['custom', 'Override amount']]);
  }
  function voeMethAmt(c, k, m) { if (!c) return null; var C = c.comp[k]; return m === 'current' ? c.monthlyBase : m === 'ytd' ? C.ytd : m === 'ytd12' ? C.a12 : m === 'ytd24' ? C.a24 : m === 'annual' ? (C.annual || 0) : null; }
  function voeMethLabel(c, k, o) { var v = voeMethAmt(c, k, o[0]); return o[1] + (v != null ? ' - ' + usd(v) : '') + (c && c.comp[k].rec === o[0] ? ' (recommended)' : ''); }
  /* 57.47 / 57.48: the mini Income Calculator - each job with every part of the calculator's Employment Record: the borrower, title,
     pay, longevity, a once-a-year bonus, the dates, each year's earnings with differentials, swing time and retro pay, and the
     method - Auto (the worksheet's rules) or chosen for each income type. Ticks say whether a job, and each income type, counts. */
  function voeCalcHtml(r, i) {
    var who = esc(r.empName || (r.chk && r.chk.emp) || 'employer');
    if (!r.chk || !r.chk.job) return '<button type="button" class="btn" data-a="voeCalc" data-i="' + i + '" style="margin-top:6px">Work out the income for form ' + (i + 1) + ' - ' + who + '</button>';
    var IC = window.MTIncomeCalc, FQ = (IC && IC.FREQ) || VOE_PERIODS, J = voeJobs(r), S0 = G('S');
    var bn = function (n) { return voeName((S0 && (n === 2 ? S0.b2 : S0.b1)) || '') || (n === 1 && r.appName ? r.appName : 'Borrower ' + n); };
    var fmt = function (v) { return v ? Number(v).toLocaleString('en-US', {maximumFractionDigits: 2}) : ''; };
    return J.map(function (x, k) {
      var j = x.job, yr = voeYear(j), c = IC ? voeCalc(IC, j) : null, man = j.mode === 'manual', off = j.use === false;
      var a = function (f) { return ' data-vj="' + i + ':' + k + '" data-jf="' + f + '"'; };
      var num = function (f, v, lab, ph) { return '<input type="text" inputmode="decimal"' + a(f) + ' value="' + esc(fmt(v)) + '" placeholder="' + esc(ph || '0') + '" autocomplete="off"' + (lab ? ' aria-label="' + esc(lab) + '"' : '') + '>'; };
      var txt = function (f, v, ph) { return '<input type="text"' + a(f) + ' value="' + esc(v || '') + '" placeholder="' + esc(ph || '') + '" autocomplete="off">'; };
      var sel = function (f, opts, v, lab) { return '<select' + a(f) + (lab ? ' aria-label="' + esc(lab) + '"' : '') + '>' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[2] ? ' data-l="' + esc(o[2]) + '"' : '') + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
      var box = function (f, on, lab) { return '<input type="checkbox"' + a(f) + (on ? ' checked' : '') + ' aria-label="' + esc(lab) + '">'; };
      var cells = function (key, lab, only1) { return ['y1', 'y2', 'y3'].map(function (cc, ci) { return '<td>' + (only1 && ci ? '' : num(cc + '.' + key, j[cc] && j[cc][key], lab + ', ' + (ci ? yr - ci : 'year to date ' + yr))) + '</td>'; }).join(''); };
      return '<div class="vcalc' + (off ? ' off' : '') + '"><div class="hd"><label class="vu">' + box('use', !off, 'Use this job in the income') + 'Use this job</label><b style="flex:1">Form ' + (i + 1) + ' - ' + who + (J.length > 1 ? ', job ' + (k + 1) : '') + (x.title ? ' <span class="note">' + esc(x.title) + '</span>' : '') + '</b>' +
        (k > 0 ? '<button type="button" class="x" data-a="voeCalcRm" data-i="' + i + ':' + k + '" aria-label="Remove job ' + (k + 1) + ' on form ' + (i + 1) + '">Remove</button>' : '') + '</div>' +
        '<div class="g3"><label class="f">Borrower' + sel('b', [['1', bn(1)], ['2', bn(2)]], +j.b === 2 ? '2' : '1') + '</label>' +
        '<label class="f">Job title' + txt('jobTitle', j.jobTitle, 'Position') + '</label>' +
        '<label class="f">Type of income' + sel('incomeType', [['consistent', 'Consistent'], ['irregular', 'Irregular hours'], ['variable', 'Variable pay']], j.incomeType || 'consistent') + '</label>' +
        '<label class="f">Pay frequency' + sel('freq', FQ.map(function (q) { return [q, q]; }), j.freq || 'Annually') + '</label>' +
        '<label class="f">Rate / salary ($)' + num('rate', j.rate) + '</label><label class="f">Hours / week' + num('hours', j.hours) + '</label>' +
        '<label class="f">Longevity ($ a year)' + num('longevity', j.longevity) + '</label>' +
        '<label class="f">Bonus paid once a year?' + sel('bonusAnnual', [['', 'No'], ['1', 'Yes - prior 2 yrs / 24']], j.bonusAnnual ? '1' : '') + '</label>' +
        '<label class="f">YTD below the base?' + sel('baseChoice', [['', 'Use the base pay'], ['ytd', 'Use the YTD average']], j.baseChoice === 'ytd' ? 'ytd' : '') + '</label>' +
        '<label class="f">Hire date<input type="text"' + a('hireDate') + ' value="' + esc(dateFromPicker(j.hireDate)) + '" placeholder="mm/dd/yyyy" autocomplete="off"></label>' +
        '<label class="f">Paystub end (YTD thru)<input type="text"' + a('ytdThru') + ' value="' + esc(dateFromPicker(j.ytdThru)) + '" placeholder="Blank = today" autocomplete="off"></label>' +
        '<label class="f">Method' + sel('mode', [['auto', 'Auto - worksheet rules'], ['manual', 'Choose for each']], man ? 'manual' : 'auto') + '</label></div>' +
        '<table><thead><tr><th scope="col">Count - income</th>' + [0, 1, 2].map(function (q) { return '<th scope="col" data-vyr="' + i + ':' + k + ':' + q + '">' + (q ? yr - q : 'YTD ' + yr) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        VOE_ROWS.map(function (q) { return '<tr><th scope="row"><label class="vu">' + box('use.' + q[0], c ? voeOn(j, c, q[0]) : q[0] === 'base', 'Count ' + q[1].toLowerCase()) + q[1] + '</label></th>' + cells(q[0], q[1]) + '</tr>'; }).join('') +
        VOE_SUB.map(function (q) { return '<tr class="sub"><th scope="row">' + q[1] + '</th>' + cells(q[0], q[1]) + '</tr>'; }).join('') +
        '<tr class="sub"><th scope="row">Less: retro / back pay in YTD</th>' + cells('retro', 'Retro or back pay', true) + '</tr>' +
        '</tbody></table><p class="note" style="margin:3px 0 0">Differentials and swing time count with Other income; retro pay comes off the year-to-date base.</p>' +
        (man ? '<div class="vmeth">' + VOE_ROWS.map(function (q) { var mv = (j.m || {})[q[0]] || (q[0] === 'base' ? 'current' : 'none');
          return '<div class="f"><span>' + q[1] + '</span><div class="vm2">' + sel('m.' + q[0], voeMethods(q[0], j).map(function (o) { return [o[0], voeMethLabel(c, q[0], o), o[1]]; }), mv, q[1] + ' - method') + num('c.' + q[0], j.c && j.c[q[0]], q[1] + ' - override amount a month', 'Override') + '</div></div>'; }).join('') +
          '<div class="vbar"><button type="button" class="btn" data-a="voeRec" data-i="' + i + ':' + k + '">Use the recommended methods</button></div></div>' : '') +
        '<div class="vres" id="mtBvoeR' + i + '_' + k + '" aria-live="polite"></div>' +
        '<label class="f" style="margin-top:8px">Notes / written explanation - goes to the Income Calculator with the job<textarea' + a('notes') + ' rows="2" placeholder="A raise, overtime that will continue, a gap...">' + esc(j.notes || '') + '</textarea></label></div>';
    }).join('') + '<div class="g" style="margin-top:6px"><label class="f">Income the loan uses - form ' + (i + 1) + ' (monthly, optional)<input type="text" inputmode="decimal" data-b="voe" data-list="reqs" data-i="' + i + '" data-f="incUsed" value="' + esc(r.incUsed || '') + '" placeholder="Blank: from the file" autocomplete="off"></label>' +
      '<div style="align-self:end"><button type="button" class="btn" data-a="voeCalcAdd" data-i="' + i + '">+ Another job at this employer</button></div></div>';
  }
  /* each job's figure under its boxes, why an income type is left out, the ticks and the method amounts, and the year headings */
  function voeCalcRes(s) {
    var IC = window.MTIncomeCalc; if (!IC) return;
    (s.reqs || []).forEach(function (r, i) { voeJobs(r).forEach(function (x, k) {
      var j = x.job, c = voeCalc(IC, j), q = '#mtB [data-vj="' + i + ':' + k + '"]', el = $('mtBvoeR' + i + '_' + k);
      if (el) {
        var p = voeParts(c), why = VOE_KEYS.filter(function (k2) { var C = c.comp[k2]; return !voeOn(j, c, k2) && (C.y1 || C.y2 || C.y3); })
          .map(function (k2) { return voeCap(VOE_PART[k2]) + ' is not counted - ' + (j.mode === 'manual' ? 'unticked or set to Not used' : c.comp[k2].why); });
        el.innerHTML = (j.use === false ? '<b>Not used</b> - this job is left out of the income. ' : '') + 'Qualifying income: <b>' + usd(c.total) + '</b> a month' + (p ? ' (' + p + ')' : '') + '<div class="note">' + esc(voeNote(c)) + '</div>' +
          why.map(function (w) { return '<div class="note">' + esc(w) + '</div>'; }).join('');
      }
      VOE_KEYS.forEach(function (k2) {
        var b = document.querySelector(q + '[data-jf="use.' + k2 + '"]'); if (b) b.checked = voeOn(j, c, k2);
        var m = document.querySelector(q + '[data-jf="m.' + k2 + '"]'); if (m) Array.prototype.forEach.call(m.options, function (o) { o.textContent = voeMethLabel(c, k2, [o.value, o.getAttribute('data-l') || o.textContent]); });
      });
      var yr = voeYear(j); [0, 1, 2].forEach(function (n) { var h = document.querySelector('#mtB [data-vyr="' + i + ':' + k + ':' + n + '"]'); if (h) h.textContent = n ? String(yr - n) : 'YTD ' + yr; });
    }); });
  }
  /* a figure, tick or choice in the mini calculator: into the job, then worked out again (the page itself is not touched - nothing prints) */
  function voeSet(t) {
    var s = drafts.voe, ik = String(t.getAttribute('data-vj')).split(':'), r = s && s.reqs && s.reqs[+ik[0]], x = voeJobs(r)[+ik[1]]; if (!x) return;
    var f = t.getAttribute('data-jf'), v = t.type === 'checkbox' ? t.checked : t.value, p = f.split('.'), j = x.job, IC = window.MTIncomeCalc, again = false;
    if (f === 'use') { j.use = !!v; var bx = t.closest('.vcalc'); if (bx) bx.classList.toggle('off', !v); }
    else if (p[0] === 'use') { if (!IC) return; voeManual(IC, j); j.m[p[1]] = v ? voePick(voeCalc(IC, j), p[1], j) : 'none'; again = true; }
    else if (p[0] === 'm') { if (!IC) return; voeManual(IC, j); j.m[p[1]] = v; }
    else if (p[0] === 'c') { j.c = j.c || {}; j.c[p[1]] = N(v);
      if (IC && String(v).trim()) { voeManual(IC, j); if (j.m[p[1]] !== 'custom') { j.m[p[1]] = 'custom'; var ms = document.querySelector('#mtB [data-vj="' + ik.join(':') + '"][data-jf="m.' + p[1] + '"]'); if (ms) ms.value = 'custom'; } } }
    else if (p.length === 2) { j[p[0]] = j[p[0]] || {}; j[p[0]][p[1]] = N(v); }
    else if (f === 'rate' || f === 'hours' || f === 'longevity') j[f] = N(v);
    else if (f === 'b') j.b = +v === 2 ? 2 : 1;
    else if (f === 'bonusAnnual') { j.bonusAnnual = v === '1'; again = j.mode === 'manual'; }
    else if (f === 'mode') { if (v === 'manual' && IC) { j.mode = 'auto'; voeManual(IC, j); } else j.mode = 'auto'; again = true; }
    else if (f === 'hireDate' || f === 'ytdThru') { var d = parseDate(v); if (!String(v).trim()) j[f] = ''; else if (d && d.getFullYear() > 1900) j[f] = iso(d); else return; }
    else j[f] = v;
    r.chk.edited = true; persist();
    if (again) { renderForm(); refresh(true); } else { if (B.voe.side) B.voe.side(); if (s.style === 'worksheet') refresh(); }   /* 57.57: the worksheet prints these figures */
  }
  /* 57.48: the Income Calculator's job beside the document's - shown here only; the calculator's figures never go onto the request */
  function voeCmpHtml(x) {
    var A = x.cmp.job, Bj = voeJobs(x.r)[0].job, ca = x.cmp.c, cb = x.c, cb1 = x.list[0].c, n = 0, rows = [];
    var dl = x.r.chk.kind === 'letter' ? 'The letter' : {voe: 'The VOE', paystub: 'The paystub', typed: 'Typed here'}[x.r.chk.src] || 'The document';
    var sum = function (y) { return VOE_KEYS.reduce(function (t, k) { return t + N(y && y[k]) + (k === 'other' ? N(y && y.diff) + N(y && y.swing) : 0); }, 0); };
    var row = function (lab, va, vb, money) {
      if (money ? !(N(va) || N(vb)) : !(va || vb)) return;
      var d = money ? Math.abs(N(va) - N(vb)) > 1 : String(va || '') !== String(vb || ''); if (d) n++;
      var dv = N(vb) - N(va);
      rows.push('<tr' + (d ? ' class="dif"' : '') + '><th scope="row">' + esc(lab) + '</th><td>' + esc(money ? usd(va) : va || '-') + '</td><td>' + esc(money ? usd(vb) : vb || '-') + '</td><td>' + (d ? esc(money ? (dv > 0 ? '+' : '') + usd(dv) : 'differs') : 'same') + '</td></tr>');
    };
    row('Base pay a month (from the rate)', ca.monthlyBase, cb1.monthlyBase, true);
    row('Hire date', dateFromPicker(A.hireDate), dateFromPicker(Bj.hireDate));
    row('Year to date through', dateFromPicker(A.ytdThru), dateFromPicker(Bj.ytdThru));
    VOE_ROWS.forEach(function (q) { row('YTD ' + q[1].toLowerCase(), A.y1 && A.y1[q[0]], Bj.y1 && Bj.y1[q[0]], true); });
    row('Prior year earnings', sum(A.y2), sum(Bj.y2), true); row('Earnings two years back', sum(A.y3), sum(Bj.y3), true);
    VOE_KEYS.forEach(function (k) { row(voeCap(VOE_PART[k]) + ' counted a month', ca.parts[k], cb.parts[k], true); });
    row('Qualifying income a month', ca.total, cb.total, true);
    return '<details class="vcmpw"' + (n ? ' open' : '') + '><summary>' + esc(voeCap(x.cmp.from)) + ' compared with ' + esc(dl.toLowerCase()) + ': ' + (n ? n + ' difference' + (n === 1 ? '' : 's') : 'they match') + '</summary>' +
      '<table class="vcmp"><thead><tr><th scope="col">Item</th><th scope="col">' + esc(voeCap(x.cmp.from.replace(/^the /, ''))) + '</th><th scope="col">' + esc(dl) + '</th><th scope="col">Difference</th></tr></thead><tbody>' + rows.join('') + '</tbody></table>' +
      '<p class="note" style="margin:4px 0 0">Shown here only. The calculator\'s figures are not put on the request - it prints Part I, and the employer fills in the rest.</p></details>';
  }
  function voeCheckHtml(s) {
    var C = voeChecks(s); if (!C || !C.rows.length) return '';
    var pc = function (v) { return isFinite(v) ? (v * 100).toFixed(2) + '%' : '-'; };
    return C.rows.map(function (x) {
      var parts = voeParts(x.c), many = x.list.length > 1;
      var verdict = x.allOff ? '<b>Not counted</b> - "Use this job" is unticked' + (x.used != null ? '; the loan uses ' + usd(x.used) + ' (' + esc(x.from) + ')' : '')
        : x.used == null ? '<span class="note">Type the monthly income the loan uses for this job to compare.</span>'
        : x.r.chk.mark ? '<b class="bad">Not a verification</b> - it says ' + usd(x.c.total) + ' a month against the ' + usd(x.used) + ' the loan uses (' + esc(x.from) + '), but the employer did not issue it'
        : x.diff >= -0.5 ? '<b style="color:#3ecf8e">Supported</b> - the loan uses ' + usd(x.used) + ' (' + esc(x.from) + ')' + (x.diff > 0.5 ? ', ' + usd(x.diff) + ' a month to spare' : '')
        : '<b style="color:#ff6b6b">Short by ' + usd(-x.diff) + ' a month</b> - the loan uses ' + usd(x.used) + ' (' + esc(x.from) + ')';
      return '<div class="it" style="margin-top:6px"><b>Form ' + (x.i + 1) + ' - ' + esc(x.r.empName || x.r.chk.emp || 'employer') + '</b> <span class="note">(' + (x.r.chk.kind === 'letter' ? 'from the letter ' : {voe: 'from the VOE ', paystub: 'from the paystub ', typed: 'typed here', calc: 'from the Income Calculator'}[x.r.chk.src] || 'from the worksheet ') + esc(x.r.chk.file || '') + (x.r.chk.edited && x.r.chk.src !== 'typed' ? ', changed here' : '') + ')</span>' +
        (x.r.chk.mark ? '<div class="bad" style="margin:2px 0">Marked "' + esc(x.r.chk.mark) + '" - not issued by the employer: this is what it says, not a verification</div>' : '') +
        '<div>Qualifying income: <b>' + usd(x.c.total) + '</b> a month' + (parts ? ' (' + parts + ')' : '') + (many ? ' from ' + x.list.length + ' jobs' : '') + '</div>' +
        (many ? x.list.map(function (y, k) { var q = voeParts(y.c); return '<div class="note" style="margin:2px 0">' + esc(y.title || 'Job ' + (k + 1)) + ': ' + (y.off ? 'not used ("Use this job" is unticked)' : usd(y.c.total) + (q ? ' (' + q + ')' : '') + ' - ' + esc(voeNote(y.c))) + '</div>'; }).join('')
          : '<div class="note" style="margin:2px 0">' + esc(x.list[0].off ? 'Not used - "Use this job" is unticked' : voeNote(x.c)) + '</div>') +
        '<div>' + verdict + '</div>' + (x.cmp ? voeCmpHtml(x) : '') + '</div>';
    }).join('') + (C.dti ? '<p class="note ' + (C.dti.pass ? 'ok' : 'bad') + '" style="margin-top:8px">DTI with this income: housing ' + pc(C.dti.front) + ', total <b>' + pc(C.dti.back) + '</b> against ' + (C.dti.max.f ? pc(C.dti.max.f) + ' / ' : '') + pc(C.dti.max.b) + ' (' + esc(C.dti.max.label || 'agency limit') + ') - <b>' + (C.dti.pass ? 'passes' : 'over the limit') + '</b>.' + (C.dti.cut < 0 ? ' The income is ' + usd(-C.dti.cut) + ' a month lower than the loan uses.' : '') + ' Housing and debts from ' + esc(C.dti.from) + '.</p>'
      : '<p class="note" style="margin-top:8px">DTI: the housing payment and debts are not known here - enter them in the Income Calculator, or drop a worksheet that shows them, to see whether it passes.</p>');
  }
  /* 57.48: where each request stands - sent, follow up, received; on screen only, never printed */
  function voeAddBiz(d, n) { var x = new Date(d.getTime()); while (n > 0) { x.setDate(x.getDate() + 1); if (x.getDay() % 6) n--; } return x; }
  function voeTrack(r) {
    var sent = parseDate(r.sentOn), fu = parseDate(r.followUp), got = parseDate(r.gotOn), t0 = new Date(); t0.setHours(0, 0, 0, 0);
    if (got) return {k: 'got', t: 'Received ' + dateFromPicker(iso(got))};
    if (!sent) return {k: 'new', t: 'Not sent yet'};
    var due = fu || voeAddBiz(sent, 3), late = due < t0, now = !late && due.getTime() === t0.getTime();
    return {k: late ? 'late' : now ? 'today' : 'sent', t: 'Sent ' + dateFromPicker(iso(sent)) + ' - follow up ' + (late ? 'was due ' : '') + dateFromPicker(iso(due)) + (late ? ' (overdue)' : now ? ' (today)' : '')};
  }
  function voeTrackHtml(p, i) {
    var a = function (k) { return ' data-b="voe" data-list="reqs" data-i="' + i + '" data-f="' + k + '"'; };
    var d = function (k, lab) { return '<label class="f">' + lab + '<input type="text"' + a(k) + ' value="' + esc(p[k] || '') + '" placeholder="mm/dd/yyyy" autocomplete="off"></label>'; };
    var tk = voeTrack(p);
    return '<div class="vgp"><b>Tracking</b><span>shown here only, not printed</span></div><div class="vtrk">' + d('sentOn', 'Sent on') + d('followUp', 'Follow up on') + d('gotOn', 'Received on') + '</div>' +
      '<div class="vbar"><span class="note' + (tk.k === 'late' ? ' bad' : tk.k === 'today' ? ' warn' : tk.k === 'got' ? ' ok' : '') + '" id="mtBvoeT' + i + '">' + esc(tk.t) + '</span>' +
      '<button type="button" class="btn" data-a="voeSent" data-i="' + i + '">Mark sent today</button><button type="button" class="btn" data-a="voeMail" data-i="' + i + '" aria-label="Email form ' + (i + 1) + ' to the employer">Email the employer</button></div>';
  }
  /* 57.48: the ticked jobs, ready for the Income Calculator's Employment Records */
  function voeCalcJobs(s) {
    var out = [];
    (s.reqs || []).forEach(function (r) { voeJobs(r).forEach(function (x) {
      if (x.job.use === false) return;
      var j = JSON.parse(JSON.stringify(x.job)); delete j.id; j.use = true; j.employer = String(r.empName || j.employer || (r.chk && r.chk.emp) || '').trim();
      if (!j.jobTitle && x.title) j.jobTitle = x.title;
      out.push({job: j, app: voeName(r.appName || '')});
    }); });
    return out;
  }
  /* on the Income Calculator: each job onto the W-2 tab - the record for the same employer, title and borrower is replaced, else
     an empty one is used, else one is added; a blank borrower name is taken from the form */
  function applyVoeJobs(list) {
    if (window.mortgageSuite && mortgageSuite.store) return false;
    var S = G('S'), newW2 = G('newW2'); if (!S || !Array.isArray(S.w2) || typeof newW2 !== 'function') return false;
    var out = {n: 0, up: 0};
    (list || []).forEach(function (o) {
      var j = o.job || {}, k = voeKey(j.employer), t = voeKey(j.jobTitle || ''), b = +j.b === 2 ? 2 : 1;
      var hit = S.w2.filter(function (w) { var q = voeKey(w.employer); return k && q && (q === k || q.indexOf(k) >= 0 || k.indexOf(q) >= 0) && (!t || !w.jobTitle || voeKey(w.jobTitle) === t) && (+w.b === 2 ? 2 : 1) === b; })[0]
        || S.w2.filter(function (w) { return !String(w.employer || '').trim() && !N(w.rate) && !N(w.y1 && w.y1.base); })[0];
      var d0 = newW2(), rec = Object.assign({}, d0, JSON.parse(JSON.stringify(j)));
      ['y1', 'y2', 'y3', 'm', 'c'].forEach(function (y) { rec[y] = Object.assign({}, d0[y], j[y] || {}); });
      rec.id = hit ? hit.id : d0.id; rec.b = b;
      if (hit) { S.w2[S.w2.indexOf(hit)] = rec; out.up++; } else { S.w2.push(rec); out.n++; }
      if (o.app && !String(S['b' + b] || '').trim()) { S['b' + b] = o.app; if (b === 1) S.borrower = o.app; var el = document.getElementById('b' + b + 'Name'); if (el) el.value = o.app; }
    });
    try { G('renderW2')(); G('RECALC')(); } catch (e) {}
    return out;
  }
  /* 57.48: the Income Calculator's jobs onto the request - Part I (employer and applicant) on one form per employer and borrower,
     and the calculator's figures into the income check, kept so a VOE dropped later is compared with them; none of them print */
  function voeFromCalc() {
    if (window.mortgageSuite && mortgageSuite.store) return -1;
    var S = G('S'), s = drafts.voe; if (!S || !Array.isArray(S.w2) || !s) return -1;
    var f = file(), calc = G('calcW2'), n = 0, seen = [];
    var who = function (b) { return voeName((b === 2 ? S.b2 : S.b1) || f.borrowers[b - 1] || ''); };
    S.w2.forEach(function (j) {
      var e = j && String(j.employer || '').trim(); if (!e || j.use === false) return;
      var a = who(+j.b === 2 ? 2 : 1), r = voeRow(s, e, a); if (!r) return;
      if (!String(r.empName || '').trim()) r.empName = e; if (a && !String(r.appName || '').trim()) r.appName = a;
      var used = null; try { if (typeof calc === 'function') used = calc(j).total; } catch (x) {}
      if (seen.indexOf(r) >= 0) { if (r.chk && r.chk.src === 'calc') r.chk.more = (r.chk.more || []).concat([{job: voeCopyJob(j), title: j.jobTitle || ''}]); if (r.cmp && used != null) r.cmp.used = N(r.cmp.used) + used; }
      else { seen.push(r); r.cmp = {src: 'calc', job: voeCopyJob(j), used: used};
        if (!r.chk || !r.chk.job || r.chk.src === 'calc') r.chk = {src: 'calc', file: '', job: voeCopyJob(j), emp: e, title: j.jobTitle || ''}; }
      n++;
    });
    voePsFill(s.reqs); persist(); return n;
  }
  function voeCalcSaid(n) {
    status('mtBvoefile', n > 0 ? 'Filled in from the Income Calculator: ' + n + ' job' + (n === 1 ? '' : 's') + ' - the employer and applicant on each form (Part I), and the calculator\'s figures in the income check below. Drop the VOE when it comes back to compare the two; the figures are not printed on the request.'
      : n === 0 ? 'The Income Calculator has no jobs with an employer name yet - add them on its W-2 tab first.' : 'Open the Income Calculator to fill the request from its jobs - its W-2 tab has a Fill out VOE request button.', n > 0 ? 'ok' : 'warn');
  }
  function voePsFill(reqs) {
    var PS = G('PS'); if (!(PS && PS.emp && PS.ee)) return;
    reqs.forEach(function (r) {
        var sp = function (a) { var m = String(a || '').replace(/\s*\n\s*/g, ', ').match(/^(.+?),\s*([^,]+,?\s+[A-Z]{2}\.?,?\s+\d{5}(?:-\d{4})?)$/); return m ? [m[1].trim(), m[2].trim()] : [String(a || '').trim(), '']; };
        if (PS.emp.name && voeKey(PS.emp.name) === voeKey(r.empName) && !r.empAddr1 && PS.emp.addr) { var e2 = sp(PS.emp.addr); r.empAddr1 = e2[0]; r.empAddr2 = e2[1]; }
        if (PS.ee.name && voeKey(PS.ee.name) === voeKey(r.appName)) { if (!r.appAddr && PS.ee.addr) { var a2 = sp(PS.ee.addr); r.appAddr = a2[0]; r.appAddr2 = a2[1]; } if (!r.appId && PS.ee.id) r.appId = String(PS.ee.id); } });
  }
  function voeAct(a, i) {
    var s = drafts.voe;
    if (a === 'voeToCalc') { var L = voeCalcJobs(s); if (!L.length) { status('mtBvoeToCalc', 'Tick "Use this job" on at least one job first.', 'warn'); return; }
      var done = applyVoeJobs(L);
      if (done) { status('mtBvoeToCalc', 'Sent to the Income Calculator\'s W-2 tab: ' + [done.n ? done.n + ' new employment record' + (done.n === 1 ? '' : 's') : '', done.up ? done.up + ' updated' : ''].filter(Boolean).join(', ') + '. Close the builder to see them.', 'ok'); say('Jobs sent to the Income Calculator.'); }
      else { try { localStorage.setItem(VOE_PENDING, JSON.stringify({at: Date.now(), jobs: L})); } catch (e) {}
        status('mtBvoeToCalc', L.length + ' job' + (L.length === 1 ? ' is' : 's are') + ' ready for the Income Calculator - <a href="income-calculator.html" target="_blank" rel="noopener">open the Income Calculator</a> and ' + (L.length === 1 ? 'it goes' : 'they go') + ' onto its W-2 tab.', 'ok'); }
      return; }
    if (a === 'voeFromCalc') { var nf = voeFromCalc(); renderForm(); refresh(true); voeCalcSaid(nf); return; }
    if (a === 'voeRec') { var rk = String(i).split(':'), rq = (s.reqs || [])[+rk[0]], xr = voeJobs(rq)[+rk[1]]; if (!xr || !window.MTIncomeCalc) return;
      var cr = voeCalc(MTIncomeCalc, xr.job); xr.job.m = xr.job.m || {}; VOE_KEYS.concat(['unre']).forEach(function (k) { if (cr.comp[k]) xr.job.m[k] = cr.comp[k].rec; }); xr.job.mode = 'manual'; rq.chk.edited = true; }
    if (a === 'voeSent') { var rs = (s.reqs || [])[+i]; if (!rs) return; rs.sentOn = dateFromPicker(iso()); if (!String(rs.followUp || '').trim()) rs.followUp = dateFromPicker(iso(voeAddBiz(new Date(), 3))); }
    if (a === 'voeMail') { var rm = (s.reqs || [])[+i]; if (!rm) return;
      if (s.style === 'worksheet') { say('The layout is the lender income worksheet, which stays in your loan file - set the layout to the Form 1005 layout or the cover letter, then email the employer.'); status('mtBvoefile', 'The lender income worksheet is not sent to the employer: set the layout to the Form 1005 layout or the cover letter first, then email the request.', 'warn'); return; }
      var sub = 'Verification of employment' + (rm.appName ? ' - ' + rm.appName : '') + (s.loanNumber ? ' - loan ' + s.loanNumber : '');
      var txt = String(s.coverText || '').trim() ? s.coverText.replace(/\{applicant\}/g, rm.appName || 'the applicant').replace(/\{employer\}/g, rm.empName || 'your company').replace(/\{lender\}/g, s.company || 'our company') : B.voe.body(s, rm, true);
      var sig = [s.sender, s.senderTitle, s.company, s.senderPhone ? 'Phone ' + s.senderPhone : '', s.senderFax ? 'Fax ' + s.senderFax : '', s.senderEmail].filter(function (v) { return String(v || '').trim(); }).join('\n');
      var bodyTxt = (String(rm.empAttn || '').trim() ? rm.empAttn.trim() + ',' : 'Hello,') + '\n\n' + txt + '\n\nThe Request for Verification of Employment is attached.\n\nThank you,\n' + sig;
      var ln = document.createElement('a'); ln.href = 'mailto:' + encodeURIComponent(String(rm.empEmail || '').trim()) + '?subject=' + encodeURIComponent(sub) + '&body=' + encodeURIComponent(bodyTxt); ln.style.display = 'none'; document.body.appendChild(ln); ln.click(); ln.remove();
      say('Your email app opens with the letter - save the request as a PDF and attach it.' + (String(rm.empEmail || '').trim() ? '' : ' Add the employer\'s email on form ' + (+i + 1) + ' to fill in the To line.'));
      return; }
    if (a === 'voeCalc' || a === 'voeCalcAdd') { var ri = (s.reqs || [])[+i]; if (!ri) return;
      voeIncome().then(function (T) { if (a === 'voeCalc' || !ri.chk || !ri.chk.job) ri.chk = {src: 'typed', file: '', job: voeBlank(T.IC, ri), emp: ri.empName || ''}; else ri.chk.more = (ri.chk.more || []).concat([{job: voeBlank(T.IC, ri), title: ''}]); persist(); renderForm(); refresh(true); },
        function (e) { status('mtBvoefile', esc(e.message), 'warn'); }); return; }
    if (a === 'voeCalcRm') { var ik = String(i).split(':'), rr = (s.reqs || [])[+ik[0]]; if (rr && rr.chk && rr.chk.more) rr.chk.more.splice(+ik[1] - 1, 1); }
    if (a === 'voeLender' && voeLenderWait) { Object.keys(voeLenderWait).forEach(function (k) { if (String(voeLenderWait[k] || '').trim()) s[k] = voeLenderWait[k]; }); voeLenderWait = null; status('mtBvoefile', 'The lender, your name, title and contact details are now the ones on the document.', 'ok'); }
    if (a === 'voeAppClear') { var q = (s.reqs || [])[+i]; if (q) { q.appName = q.appId = q.appAddr = q.appAddr2 = ''; status('mtBvoefile', 'The applicant on form ' + (+i + 1) + ' was cleared.', 'ok'); } }
    if (a === 'voeChkClear') { (s.reqs || []).forEach(function (r) { delete r.chk; r.incUsed = ''; }); delete s.ws; status('mtBvoefile', 'The income check was cleared.', 'ok'); }
    persist(); renderForm(); refresh(true);
  }
  B.voe = {
    label: 'VOE request', sub: 'Form 1005 Part I, sent to the employer',
    /* one form per job in the Income Calculator (employer and borrower), else one per borrower; the lender block from your details */
    init: function () {
      var f = file(), P = profile(), S = G('S'), reqs = [], seen = {};
      var who = function (n) { return voeName((S && (n === 2 ? S.b2 : S.b1)) || f.borrowers[n - 1] || ''); };
      try { (S && S.w2 || []).forEach(function (j) { var e = j && String(j.employer || '').trim(), a = e ? who(+j.b === 2 ? 2 : 1) : '', key = (a + '|' + e).toLowerCase();
        if (e && j.use !== false && !seen[key] && reqs.length < 6) { seen[key] = 1; reqs.push(voeReq({appName: a, empName: e})); } }); } catch (e) {}
      if (!reqs.length) reqs = (f.borrowers.length ? f.borrowers.slice(0, 4) : ['']).map(function (n) { return voeReq({appName: n}); });
      /* the Income Calculator's pay stub (its own tab): the employer's and employee's address and number, on the form that names them */
      voePsFill(reqs);
      var proc = !!P.processor;
      return {style: 'form', date: '', loanNumber: String((S && S.file) || ''), auth: 'sign', authText: '',
        company: P.company || '', companyAddr1: P.companyAddr1 || '', companyAddr2: P.companyAddr2 || '', sender: P.processor || P.lo || '', senderTitle: proc ? 'Loan Processor' : P.lo ? 'Loan Officer' : '',
        senderPhone: (proc ? P.procPhone : P.loPhone) || P.phone || '', senderFax: P.lenderFax || '', senderEmail: (proc ? P.procEmail : P.loEmail) || '',
        reqs: reqs, oPrivacy: true, oInstr: true, oCertify: true, oFill: true, dueBy: '', returnVia: 'fax or email', coverText: '', footerLeft: '', footerRight: ''};
    },
    fix: function (s) { s.reqs = (s.reqs && s.reqs.length ? s.reqs : [{}]).map(voeReq); if (s.oCertify == null) s.oCertify = true; if (s.oFill == null) s.oFill = true; },
    form: function () {
      var b = 'voe', s = drafts[b], arr = s.reqs = s.reqs && s.reqs.length ? s.reqs : [voeReq()];
      var EMP = [['empName', 'Employer name', {wide: 1}], ['empAttn', 'Attention', {list: 1}], ['empPhone', 'Phone (optional)'],
        ['empAddr1', 'Street address - start typing for suggestions', {wide: 1, pair: 'empAddr2'}], ['empAddr2', 'City, state ZIP'], ['empFax', 'Fax (optional)'], ['empEmail', 'Email (optional)', {wide: 1}]];
      var APP = [['appName', 'Applicant name', {wide: 1, list: 1, ph: 'First and last name'}], ['appAddr', 'Street address - start typing for suggestions', {wide: 1, pair: 'appAddr2'}],
        ['appAddr2', 'City, state ZIP'], ['appId', 'Employee or badge number (optional)']];
      var S0 = G('S'), f0 = file(), names = [S0 && S0.b1, S0 && S0.b2].concat(f0.borrowers || []).map(voeName).filter(function (x, i, A) { return x && A.indexOf(x) === i; });
      var reqs = '<fieldset><legend>Forms - one per employer (up to 6)</legend><div class="list">' + arr.map(function (p, i) {
        var a = function (k) { return ' data-b="voe" data-list="reqs" data-i="' + i + '" data-f="' + k + '"'; };
        var head = '<div class="it"><div class="hd"><b style="flex:1">Form ' + (i + 1) + (p.empName ? ' - ' + esc(p.empName) : '') + '</b>' + (arr.length > 1 ? '<button type="button" class="x" data-a="rm" data-b="voe" data-list="reqs" data-i="' + i + '" aria-label="Remove form ' + (i + 1) + '">Remove</button>' : '') + '</div>' +
          '';
        var grp = function (cols) { return '<div class="g">' + cols.map(function (c) { var o = c[2] || {}; return '<label class="f' + (o.wide ? ' w' : '') + '">' + c[1] + '<input type="text"' + a(c[0]) + (o.list ? ' list="mtBvl-' + c[0] + '"' : '') + (o.pair ? ' data-addr-pair="' + o.pair + '"' : '') + ' value="' + esc(p[c[0]] || '') + '" placeholder="' + esc(o.ph || (o.list ? 'Pick or type' : '')) + '" autocomplete="off"></label>'; }).join('') + '</div>'; };
        var hasApp = ['appName', 'appId', 'appAddr', 'appAddr2'].some(function (k) { return String(p[k] || '').trim(); });
        return head + '<div class="vgp"><b>Employer - item 1</b><span>who the form goes to</span></div>' + grp(EMP) +
          '<div class="vgp"><b>Applicant - item 7</b><span>the borrower who works there</span>' + (hasApp ? '<button type="button" class="btn" data-a="voeAppClear" data-i="' + i + '" aria-label="Clear the applicant on form ' + (i + 1) + '">Clear applicant</button>' : '') + '</div>' + grp(APP) + voeTrackHtml(p, i) + '</div>';
      }).join('') + '</div>' + '<div class="vbar">' + (arr.length < 6 ? '<button type="button" class="btn" data-a="add" data-b="voe" data-list="reqs">+ Add an employer</button>' : '') + '<button type="button" class="btn" data-a="voeFromCalc">Fill from the Income Calculator</button></div>' +
        '<datalist id="mtBvl-appName">' + names.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist><datalist id="mtBvl-empAttn">' + ['Human Resources / Payroll', 'Human Resources', 'Payroll', 'Employment verification'].map(function (x) { return '<option value="' + x + '">'; }).join('') + '</datalist></fieldset>';
      return '<div class="note" style="margin:0 0 12px;padding:9px 11px;border:1px solid #1c3a66;border-radius:9px;background:#081d40">You fill in <b>Part I</b>. <b>Parts II to IV</b> - the employment details, pay, earnings, remarks and the employer\'s signature - print blank, for the employer to complete and send straight back to you.</div>' +
        dropZone('voefile', 'Drop a VOE, an earlier request, a paystub or an income worksheet', 'A request, VOE (Form 1005) or paystub fills in Part I. A completed VOE, a paystub or an Income Calculator worksheet (PDF, screenshot, .json or Excel) also checks the income and the DTI - shown here, never printed.', '.pdf,image/*,.txt,.json,.xlsx') +
        '<fieldset><legend>Income check - worked out like the Income Calculator (shown here only, never printed)</legend>' +
          (arr.some(function (r) { return r.chk; }) ? '<div id="mtBvoeChk" aria-live="polite"></div>' : '<p class="note" style="margin:0 0 4px">Drop a VOE, a paystub, an employer\'s letter or a worksheet above and its figures go in here - or type them in yourself.</p>') +
          arr.map(function (r, i) { return voeCalcHtml(r, i); }).join('') +
          (arr.some(function (r) { return r.chk; }) ? '<div class="vbar"><button type="button" class="btn pri" data-a="voeToCalc">Send the ticked jobs to the Income Calculator</button><button type="button" class="btn" data-a="voeChkClear">Clear the income check</button></div><div id="mtBvoeToCalc" class="note" aria-live="polite"></div>' : '') + '</fieldset>' +
        '<fieldset><legend>Request</legend><div class="g">' + field(b, 'style', 'Layout', {type: 'select', options: VOE_STYLES, wide: 1}) + field(b, 'date', 'Date (item 5, optional)', {type: 'date', ph: 'Blank - dated when signed'}) + field(b, 'loanNumber', 'Lender\'s number (item 6, optional)', {ph: 'Loan number'}) +
        field(b, 'auth', 'Applicant\'s authorization (item 8)', {type: 'select', wide: 1, options: [['sign', 'The applicant signs item 8 on the form'], ['attached', 'Item 8 refers to a signed authorization sent with it']]}) +
        (s.auth === 'attached' ? field(b, 'authText', 'Item 8 wording', {wide: 1, ph: VOE_AUTH}) : '') + '</div>' +
        (s.style === 'worksheet' ? '<p class="note warn" style="margin:6px 0 0">The page shows the lender income worksheet: the income check above, on a page for your loan file. It is not the request - set the layout back to the Form 1005 layout to print or email the request to the employer.</p>' : '') + '<div id="mtBvoe"></div></fieldset>' +
        '<fieldset><legend>From - the lender (items 2, 3 and 4)</legend><div class="g">' + field(b, 'company', 'Lender', {wide: 1}) + field(b, 'companyAddr1', 'Street address', {addrPair: 'companyAddr2'}) + field(b, 'companyAddr2', 'City, state ZIP') +
        field(b, 'sender', 'Your name (you sign item 3)') + field(b, 'senderTitle', 'Your title (item 4)', {list: ['Loan Processor', 'Loan Officer', 'Loan Officer Assistant', 'Underwriter', 'Closer']}) + field(b, 'senderPhone', 'Phone') + field(b, 'senderFax', 'Fax') + field(b, 'senderEmail', 'Email', {wide: 1}) + '</div></fieldset>' + reqs +
        (s.style === 'cover' ? '<fieldset><legend>Cover letter</legend><div class="g">' + field(b, 'dueBy', 'Please return it by (optional)', {type: 'date', ph: 'Blank leaves the date out'}) + field(b, 'returnVia', 'Return it by', {list: ['fax or email', 'email', 'fax', 'mail', 'fax, email or mail']}) +
          field(b, 'coverText', 'Letter wording - blank keeps the standard text; {applicant}, {employer} and {lender} fill in the names', {type: 'textarea', wide: 1, rows: 6, ph: B.voe.body(s, arr[0], true)}) + '</div></fieldset>' : '') +
        '<fieldset><legend>Form</legend>' + field(b, 'oPrivacy', 'Privacy Act notice at the top', {type: 'check', wide: 1}) + field(b, 'oInstr', 'Instructions - who completes which part, and that the form goes straight back to the lender', {type: 'check', wide: 1}) + field(b, 'oCertify', 'Your certification that the form was sent straight to the employer (under items 1 and 2)', {type: 'check', wide: 1}) +
          field(b, 'oFill', 'Fillable PDF - the employer types Parts II to IV into Download PDF and signs item 26 themselves', {type: 'check', wide: 1}) +
        '<div class="g" style="margin-top:8px">' + field(b, 'footerLeft', 'Footer, left', {type: 'textarea', rows: 2, ph: 'Request for Verification of Employment'}) + field(b, 'footerRight', 'Footer, right - blank prints the form number; a second line goes under it', {type: 'textarea', rows: 2, ph: VOE_FOOT}) + '</div></fieldset>';
    },
    side: function () {
      var s = drafts.voe, el = $('mtBvoe'); if (!el) return; var L = s.reqs || [], miss = [], blank = function (v) { return !String(v || '').trim(); };
      if (blank(s.company)) miss.push('the lender (item 2)');
      L.forEach(function (r, i) { var m = []; if (blank(r.empName)) m.push('employer'); if (blank(r.empAddr1) && blank(r.empAddr2)) m.push('employer address'); if (blank(r.appName)) m.push('applicant'); else if (blank(r.appAddr) && blank(r.appAddr2)) m.push('applicant address'); if (m.length) miss.push('form ' + (i + 1) + ' - ' + m.join(', ')); });
      var ck = $('mtBvoeChk'); if (ck) { if (window.MTIncomeCalc) { ck.innerHTML = voeCheckHtml(s); voeCalcRes(s); } else { ck.innerHTML = '<p class="note">Loading the income math...</p>'; voeIncome().then(function () { refresh(true); }, function (e) { ck.innerHTML = '<p class="note bad">' + esc(e.message) + '</p>'; }); } }
      var TK = L.map(voeTrack), late = [];
      L.forEach(function (r, i) { var te = $('mtBvoeT' + i), tk = TK[i]; if (te) { te.textContent = tk.t; te.className = 'note' + (tk.k === 'late' ? ' bad' : tk.k === 'today' ? ' warn' : tk.k === 'got' ? ' ok' : ''); } if (tk.k === 'late' || tk.k === 'today') late.push('form ' + (i + 1) + (r.empName ? ' (' + r.empName + ')' : '')); });
      el.innerHTML = '<div class="kv"><span>Forms (one per employer)</span><b>' + L.length + '</b><span>Pages</span><b>' + (s.style === 'worksheet' ? Math.max(1, L.filter(function (r) { return r.chk && r.chk.job; }).length) : L.length * (s.style === 'cover' ? 2 : 1)) + '</b>' +
        (TK.some(function (k) { return k.k !== 'new'; }) ? '<span>Sent</span><b>' + TK.filter(function (k) { return k.k !== 'new'; }).length + '</b><span>Received</span><b>' + TK.filter(function (k) { return k.k === 'got'; }).length + '</b>' : '') + '</div>' +
        (late.length ? '<p class="note warn">Follow up now: ' + esc(late.join('; ')) + '.</p>' : '') +
        (miss.length ? '<p class="note warn">Still blank: ' + esc(miss.join('; ')) + '.</p>' : '<p class="note ok">Every form names the lender, the employer and the applicant.</p>');
    },
    /* the cover letter's paragraphs; plain = the standard text for the wording box's placeholder */
    body: function (s, r, plain) {
      r = r || voeReq(); var lender = s.company || 'our company', app = r.appName || 'The applicant', emp = r.empName || 'your company';
      var due = s.dueBy ? ' by ' + when(s.dueBy) : '', via = s.returnVia ? ' by ' + s.returnVia : '';
      var contact = [s.senderPhone ? 'by phone at ' + s.senderPhone : '', s.senderEmail ? 'by email at ' + s.senderEmail : ''].filter(Boolean).join(' or ');
      var P = [app + ' has applied for a mortgage loan with ' + lender + ' and has authorized us to verify employment with ' + emp + '. The applicant\'s signed authorization is ' + (s.auth === 'attached' ? 'enclosed.' : 'item 8 of the enclosed form.'),
        'Please complete Part II (present employment) or Part III (previous employment), whichever applies, and Part IV of the enclosed Request for Verification of Employment, and return it directly to me' + due + via + '.' + (s.oFill !== false ? ' You can type your answers into the PDF before you sign it.' : '') + ' Please do not send it through the applicant or any other party.',
        'If you have any questions, please contact me' + (contact ? ' ' + contact : '') + '. Thank you for your help.'];
      if (!plain && String(s.coverText || '').trim()) P = String(s.coverText).replace(/\{applicant\}/gi, r.appName || '________').replace(/\{employer\}/gi, r.empName || '________').replace(/\{lender\}/gi, s.company || '________').split(/\n\s*\n/);
      return plain ? P.join('\n\n') : P;
    },
    cover: function (s, r, n, many) {
      var line = function (a, sep) { return a.filter(function (x) { return x && String(x).trim(); }).map(esc).join(sep); };
      var who = String(r.empAttn || '').split('/')[0].trim() || 'Human Resources';
      return '<div class="vlh"><b>' + esc(s.company || '') + '</b><div>' + line([s.companyAddr1, s.companyAddr2], ', ') + '</div><div>' + line([s.senderPhone ? 'Phone ' + s.senderPhone : '', s.senderFax ? 'Fax ' + s.senderFax : '', s.senderEmail], ' &nbsp;|&nbsp; ') + '</div></div>' +
        '<p class="vdt">' + esc(when(s.date || iso())) + '</p><p class="vto">' + line([r.empName, r.empAttn ? 'Attn: ' + r.empAttn : '', r.empAddr1, r.empAddr2], '<br>') + '</p>' +
        '<p class="vre"><b>RE: Verification of employment - ' + esc(r.appName || '________') + (r.appId ? ', employee no. ' + esc(r.appId) : '') + '</b>' + (s.loanNumber ? '<br>Loan number: ' + esc(s.loanNumber) : '') + '</p>' +
        '<p>Dear ' + esc(who) + ':</p>' + B.voe.body(s, r).map(function (p) { return '<p>' + esc(p.trim()).replace(/\n/g, '<br>') + '</p>'; }).join('') +
        '<p class="vso">Sincerely,</p><div class="sl" data-lab="' + esc('Cover letter' + (many ? ' ' + n : '') + ' - your signature') + '"></div><p class="vsn">' + line([s.sender, s.senderTitle, s.company], '<br>') + '</p><p class="venc">Enclosure: Request for Verification of Employment</p>';
    },
    /* the Form 1005 layout: Part I from the draft, Parts II to IV empty boxes for the employer (in the PDF, empty fields they type into) */
    sheet: function (s, r, n, many) {
      var line = function (a) { return a.filter(function (x) { return x && String(x).trim(); }).map(esc).join('<br>'); }, v = function (h) { return h ? '<div class="vv">' + h + '</div>' : ''; };
      var lab = function (no, t) { return '<i>' + (no ? no + '.<s> </s>' : '') + t + '</i>'; };
      var cell = function (no, t, cs, body, cls, rs, x) { return '<td' + (cs > 1 ? ' colspan="' + cs + '"' : '') + (rs > 1 ? ' rowspan="' + rs + '"' : '') + (cls ? ' class="' + cls + '"' : '') + (x || '') + '>' + lab(no, t) + (body || '') + '</td>'; };
      /* 57.49: a blank box in Parts II to IV becomes a field in the downloaded PDF that the employer types into - nothing is put in it here */
      var ff = function (k, m) { return s.oFill === false ? '' : ' data-ff="voe' + n + '.' + k + '"' + (m ? ' data-fm="' + m + '"' : ''); };
      var bx = function (no, t, body, cls) { return '<div class="bx' + (cls ? ' ' + cls : '') + '">' + lab(no, t) + (body || '') + '</div>'; };
      var cb = function (t, k) { return '<span class="cbx"><span class="cb"' + (k ? ff(k, 'box') : '') + '></span>' + t + '</span>'; };
      /* each table carries the form's own column lines, as percentages of the 7.5in between the margins */
      var tbl = function (w, rows) { return '<table class="vg"><colgroup>' + w.map(function (x) { return '<col style="width:' + x + '%">'; }).join('') + '</colgroup>' + rows + '</table>'; };
      var td = function (cs, body, cls, rs, x) { return '<td' + (cs > 1 ? ' colspan="' + cs + '"' : '') + (rs > 1 ? ' rowspan="' + rs + '"' : '') + (cls ? ' class="' + cls + '"' : '') + (x || '') + '>' + (body || '') + '</td>'; };
      var pf = function (p, f) { return [p ? 'Phone ' + p : '', f ? 'Fax ' + f : ''].filter(Boolean).join('  '); };
      var attached = s.auth === 'attached';
      var head = '<div class="vt"><b>Request for Verification of Employment</b><span>' + esc(s.loanNumber || '') + '</span></div>' +
        (s.oPrivacy ? '<p class="vn"><b>Privacy Act Notice:</b>' + VOE_PRIVACY.replace(/^Privacy Act Notice:/, '') + '</p>' : '') +
        (s.oInstr ? '<div class="vin"><b>Instructions:</b><div><b>Lender</b> – Complete items 1 through 7. Have applicant complete item 8. Forward directly to employer named in item 1.<br><b>Employer</b> – Please complete either Part II or Part III as applicable. Complete Part IV and return directly to lender named in item 2.<br><b>The form is to be transmitted directly to the lender and is not to be transmitted through the applicant or any other party.</b></div></div>' : '');
      /* Part I - column lines at 24.1%, 48.2%, 54.4% and 75.4% */
      var I = '<div class="vp">Part I - Request</div>' + tbl([24.1, 24.1, 6.1, 21.1, 24.6],
        '<tr class="r1">' + cell(1, 'To (Name and address of employer)', 2, v(line([r.empName, r.empAttn ? 'Attn: ' + r.empAttn : '', r.empAddr1, r.empAddr2, pf(r.empPhone, r.empFax), r.empEmail])), 'L') +
        cell(2, 'From (Name and address of lender)', 3, v(line([s.sender, s.company, s.companyAddr1, s.companyAddr2, pf(s.senderPhone, s.senderFax), s.senderEmail]))) + '</tr>' +
        (s.oCertify ? '<tr class="rs"><td colspan="5" class="st L">I certify that this verification has been sent directly to the employer and has not passed through the hands of the applicant or any other interested party.</td></tr>' : '') +
        '<tr class="r2">' + cell(3, 'Signature of Lender', 1, '<div class="sgl"><div class="sl" data-lab="' + esc('3. Signature of Lender' + (many ? ' - form ' + n : '')) + '"></div></div>', 'L') + cell(4, 'Title', 2, v(esc(s.senderTitle || ''))) +
        cell(5, 'Date', 1, v(esc(s.date ? when(s.date, slashDate) : ''))) + cell(6, 'Lender\'s Number (Optional)', 1, v(esc(s.loanNumber || ''))) + '</tr>' +
        '<tr class="rs2"><td colspan="5" class="st L sq">I have applied for a mortgage loan and stated that I am now or was formerly employed by you. My signature below authorizes verification of this information.</td></tr>' +
        '<tr class="r3">' + cell(7, 'Name and Address of Applicant (include employee or badge number)', 3, v(line([[r.appName, r.appId ? 'Employee no. ' + r.appId : ''].filter(function (x) { return String(x || '').trim(); }).join(' - '), r.appAddr, r.appAddr2])), 'L') + cell(8, 'Signature of Applicant', 2, attached ? v(esc(s.authText || VOE_AUTH)) : '') + '</tr>');
      /* Part II - one grid: the 12B earnings rows, item 13's rows and items 14 to 19 share their lines, as on the form */
      var dol = function (t, k) { return td(1, t, 'm') + td(2, '$', 'm', 0, ff('i13_' + k, 'after')); }, row = function (t, k, thru) { return td(1, t, 'L m') + td(1, thru ? '<span class="thru">Thru <u' + ff('i12b_thru', 'line') + '></u></span>' : '', thru ? 'tt' : '', 0, ff('i12b_' + k + '_ytd')) + td(2, '', '', 0, ff('i12b_' + k + '_py1')) + td(1, '', '', 0, ff('i12b_' + k + '_py2')); };
      var pay = '<div class="pay"><span class="c1"></span>' + cb('Annual', 'i12a_annual') + cb('Hourly', 'i12a_hourly') + '<span class="c1"></span>' + cb('Monthly', 'i12a_monthly') + cb('Other (Specify)', 'i12a_other') + '<span class="amt">$ <u' + ff('i12a', 'line') + '></u></span>' + cb('Weekly', 'i12a_weekly') + '<span></span></div>';
      var II = '<div class="vp">Part II – Verification of Present Employment</div>' + tbl([12.1, 12, 8.3, 3.8, 12, 12.2, 3.7, 8.3, 27.6],
        '<tr class="r9">' + cell(9, 'Applicant\'s Date of Employment', 3, '', 'L', 0, ff('i9')) + cell(10, 'Present Position', 4, '', '', 0, ff('i10')) + cell(11, 'Probability of Continued Employment', 2, '', '', 0, ff('i11')) + '</tr>' +
        '<tr class="ra">' + td(5, lab('12A', 'Current <b>Gross</b> Base Pay (Enter Amount and Check Period)') + pay, 'L b12a', 4) + td(3, lab(13, 'For Military Personnel Only')) +
          cell(14, 'If Overtime or Bonus is Applicable, Is Its Continuance Likely?', 1, '<div class="ob"><span>Overtime</span>' + cb('Yes', 'i14_ot_yes') + cb('No', 'i14_ot_no') + '<span>Bonus</span>' + cb('Yes', 'i14_bonus_yes') + cb('No', 'i14_bonus_no') + '</div>', 'hi w', 3) + '</tr>' +
        '<tr class="rb">' + td(3, 'Pay Grade', 'm', 0, ff('i13_grade', 'after')) + '</tr><tr class="rc">' + td(1, 'Type', 'm') + td(2, 'Monthly Amount', 'm') + '</tr>' +
        '<tr class="rd">' + dol('Base Pay', 'base') + cell(15, 'If paid hourly - average hours per week', 1, '', 'w w5', 2, ff('i15')) + '</tr>' +
        '<tr class="re">' + td(5, '<i>12B.<s> </s><b>Gross</b> Earnings</i>', 'L m c') + dol('Rations', 'rations') + '</tr>' +
        '<tr class="rf">' + td(1, 'Type', 'L m') + td(1, 'Year To Date', 'm') + td(2, 'Past Year', 'm', 0, ff('i12b_py1_year', 'after')) + td(1, 'Past Year', 'm', 0, ff('i12b_py2_year', 'after')) + dol('Flight or Hazard', 'flight') + cell(16, 'Date of applicant\'s next pay increase', 1, '', 'w', 2, ff('i16')) + '</tr>' +
        '<tr class="rg">' + row('Base Pay', 'base', 1) + dol('Clothing', 'clothing') + '</tr>' +
        '<tr class="rh">' + row('Overtime', 'ot') + dol('Quarters', 'quarters') + cell(17, 'Projected amount of next pay increase', 1, '', 'w', 2, ff('i17')) + '</tr><tr class="ri">' + row('Commissions', 'comm') + dol('Pro Pay', 'pro') + '</tr>' +
        '<tr class="rj">' + row('Bonus', 'bonus') + dol('Overseas or Combat', 'overseas') + cell(18, 'Date of applicant\'s last pay increase', 1, '', 'w', 0, ff('i18')) + '</tr>' +
        '<tr class="rk">' + row('Total', 'total') + dol('Variable Housing Allowance', 'vha') + cell(19, 'Amount of last pay increase', 1, '', 'w', 0, ff('i19')) + '</tr>' +
        '<tr class="rr">' + cell(20, 'Remarks (If employee was off work for any length of time, please indicate time period and reason)', 9, '', 'L', 0, ff('i20')) + '</tr>');
      var III = '<div class="vp">Part III – Verification of Previous Employment</div>' + tbl([25.1, 23.1, 51.8],
        '<tr class="r21">' + cell(21, 'Date Hired', 1, '', 'L', 0, ff('i21')) + cell(23, 'Salary/Wage at Termination Per (Year) (Month) (Week)', 2, '<div class="sw">' + [['Base', 9.6, 23.4, 'base'], ['Overtime', 34.8, 48.6, 'ot'], ['Commissions', 63.8, 77.7, 'comm'], ['Bonus', 86.6, 99.5, 'bonus']].map(function (x) { return '<span style="right:calc(' + (100 - x[1]) + '% + 4pt)">' + x[0] + '</span><u style="left:' + x[1] + '%;width:' + (x[2] - x[1]) + '%"' + ff('i23_' + x[3], 'line') + '></u>'; }).join('') + '</div>', 'c23', 2) + '</tr>' +
        '<tr class="r22">' + cell(22, 'Date Terminated', 1, '', 'L', 0, ff('i22')) + '</tr><tr class="r24">' + cell(24, 'Reason for Leaving', 2, '', 'L', 0, ff('i24')) + cell(25, 'Position Held', 1, '', '', 0, ff('i25')) + '</tr>');
      var IV = '<div class="vp v4"><b>Part IV – Authorized Signature -</b> ' + VOE_PENALTY + '</div>' + tbl([46.7, 31.2, 22.1],
        '<tr class="r26">' + cell(26, 'Signature of Employer', 1, '', 'L') + cell(27, 'Title (Please print or type)', 1, '', '', 0, ff('i27')) + cell(28, 'Date', 1, '', '', 2, ff('i28')) + '</tr>' +
        '<tr class="r29">' + cell(29, 'Please print or type name signed in Item 26.', 1, '', 'L', 0, ff('i29')) + cell(30, 'Phone No.', 1, '', '', 0, ff('i30')) + '</tr>');
      var ft = function (x) { return esc(String(x || '')).replace(/\r?\n/g, '<br>'); };
      return head + I + II + III + IV + '<div class="vf"><span>' + ft(s.footerLeft || 'Request for Verification of Employment') + '</span><span>' + ft(s.footerRight == null || s.footerRight === '' ? VOE_FOOT : s.footerRight) + '</span></div>';
    },
    /* 57.57: the lender income worksheet - the income check's figures on a page of their own, for the loan file. It is the lender's
       working, made from what the lender typed or read; it never goes on the request, whose Parts II to IV the employer fills in. */
    wsPages: function (s) {
      var IC = window.MTIncomeCalc, C = IC ? voeChecks(s) : null, rows = C ? C.rows : [], out = [];
      var who = [s.sender, s.senderTitle, s.company].filter(function (x) { return String(x || '').trim(); }).map(esc).join(', ');
      var head = function (r) {
        var kv = [['Borrower', r ? r.appName : ''], ['Employer', r ? r.empName || (r.chk && r.chk.emp) : ''], ['Loan number', s.loanNumber], ['Prepared', dateFromPicker(iso())]];
        return '<div class="wt"><b>Lender Income Worksheet</b><span>Wage and salary income</span></div>' +
          '<p class="wn">Prepared by the lender from the documents named below, with the Income Calculator\'s method. It is not a verification of employment and is not part of Form 1005: keep it in the loan file and do not send it with the request.</p>' +
          '<div class="wk">' + kv.map(function (x) { return '<span>' + x[0] + '</span><b>' + esc(x[1] || '-') + '</b>'; }).join('') + '</div>';
      };
      var foot = function () { return '<div class="ws9"><div><div class="sl" data-lab="Lender income worksheet - prepared by"></div><span>Prepared by' + (who ? ' - ' + who : '') + '</span></div><div><div class="sl" data-lab="Lender income worksheet - date"></div><span>Date</span></div></div>' +
        '<div class="wf"><span>Lender income worksheet - for the loan file, not sent to the employer</span><span>' + esc(s.loanNumber || '') + '</span></div>'; };
      if (!IC) { voeIncome().then(function () { refresh(true); }, function () {}); return [['v5ws', head(null) + '<p class="w0">Loading the income math...</p>' + foot()]]; }
      if (!rows.length) return [['v5ws', head(null) + '<p class="w0">No income has been worked out yet. Drop a VOE, a paystub or a worksheet on the form, or use "Work out the income" under each form, and the figures come onto this page.</p>' + foot()]];
      var src = function (r) { var c = r.chk; return c.src === 'typed' && c.kind !== 'letter' ? 'typed by the lender' : 'from ' + (c.kind === 'letter' ? 'the employer\'s letter ' : {voe: 'the VOE ', paystub: 'the paystub ', calc: 'the Income Calculator'}[c.src] || 'the worksheet ') + (c.file || '') + (c.edited ? ', changed by the lender' : ''); };
      var METH = {current: 'Current base pay', ytd: 'YTD average', ytd12: 'YTD + prior year', ytd24: 'YTD + 2 prior years', annual: 'Prior 2 years / 24', custom: 'Lender\'s override', none: 'Not used'};
      var m$ = function (v) { return Math.abs(N(v)) > 0.004 ? usd(v) : '-'; };
      rows.forEach(function (x, n) {
        var r = x.r, body = '<div class="wsrc">Figures ' + esc(src(r)) + '.</div>' + (r.chk.mark ? '<div class="wbad">Marked "' + esc(r.chk.mark) + '" - not issued by the employer.</div>' : '');
        voeJobs(r).forEach(function (y, k) {
          var j = y.job, c = voeCalc(IC, j), yr = voeYear(j), off = j.use === false, mode = j.mode === 'manual';
          var cols = [0, 1, 2].map(function (q) { return q ? String(yr - q) : 'YTD ' + yr; });
          var amt = function (cc, key) { return N(j[cc] && j[cc][key]); };
          var ern = VOE_ROWS.map(function (q) { var v = ['y1', 'y2', 'y3'].map(function (cc) { return amt(cc, q[0]) + (q[0] === 'other' ? amt(cc, 'diff') + amt(cc, 'swing') : 0); }); return {l: q[1] + (q[0] === 'other' && ['y1', 'y2', 'y3'].some(function (cc) { return amt(cc, 'diff') || amt(cc, 'swing'); }) ? ' (with differentials and swing time)' : ''), v: v}; });
          if (amt('y1', 'retro')) ern.push({l: 'Less: retro / back pay in YTD', v: [-amt('y1', 'retro'), 0, 0]});
          var tot = [0, 1, 2].map(function (q) { return ern.reduce(function (t, e) { return t + e.v[q]; }, 0); });
          var pay = N(j.rate) ? usd(j.rate) + ' ' + String(j.freq || '').toLowerCase() + (/hour/i.test(j.freq || '') && N(j.hours) ? ', ' + N(j.hours) + ' hours a week' : '') : '-';
          var kv = [['Position', j.jobTitle || y.title], ['Pay', pay], ['Base pay a month', m$(c.monthlyBase)], ['Hire date', dateFromPicker(j.hireDate)], ['Year to date through', dateFromPicker(j.ytdThru) || dateFromPicker(iso()) + ' (today)'],
            ['Months in the year to date', c.mo ? (Math.round(c.mo * 100) / 100).toString() : '-'], ['Type of income', {consistent: 'Consistent', irregular: 'Irregular hours', variable: 'Variable pay'}[j.incomeType || 'consistent']], ['Method', mode ? 'Chosen for each income type' : 'Auto - worksheet rules']];
          var used = VOE_KEYS.concat(N(c.parts.unre) ? ['unre'] : []).map(function (key) {
            var C2 = c.comp[key], m = mode ? (j.m || {})[key] || 'none' : C2.rec, lab = key === 'unre' ? 'Less: unreimbursed expenses' : voeCap(VOE_PART[key]);
            if (!C2.y1 && !C2.y2 && !C2.y3 && !(key === 'base' && c.monthlyBase) && m !== 'custom') return '';
            return '<tr><th scope="row">' + esc(lab) + '</th><td>' + m$(C2.ytd) + '</td><td>' + m$(C2.a12) + '</td><td>' + m$(C2.a24) + '</td><td class="wm">' + esc(METH[m] || m) + '</td><td>' + (key === 'unre' ? m$(-c.parts.unre) : m$(c.parts[key])) + '</td></tr>';
          }).join('');
          var why = VOE_KEYS.filter(function (k2) { var C3 = c.comp[k2]; return !voeOn(j, c, k2) && (C3.y1 || C3.y2 || C3.y3); }).map(function (k2) { return voeCap(VOE_PART[k2]) + ' is not counted - ' + (mode ? 'set to Not used' : c.comp[k2].why); });
          body += '<div class="wj' + (off ? ' off' : '') + '"><div class="wjh"><b>' + (voeJobs(r).length > 1 ? 'Job ' + (k + 1) + ' - ' : '') + esc(j.jobTitle || y.title || 'Employment') + '</b>' + (off ? '<span>Not used in the income</span>' : '') + '</div>' +
            '<div class="wk wk4">' + kv.map(function (q) { return '<span>' + q[0] + '</span><b>' + esc(q[1] || '-') + '</b>'; }).join('') + '</div>' +
            '<table class="wt1"><caption>Gross earnings</caption><thead><tr><th scope="col">Income</th>' + cols.map(function (h) { return '<th scope="col">' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
            ern.map(function (e) { return '<tr><th scope="row">' + esc(e.l) + '</th>' + e.v.map(function (v) { return '<td>' + m$(v) + '</td>'; }).join('') + '</tr>'; }).join('') +
            '<tr class="wtt"><th scope="row">Total</th>' + tot.map(function (v) { return '<td>' + m$(v) + '</td>'; }).join('') + '</tr></tbody></table>' +
            '<table class="wt1 wt2"><caption>Monthly income</caption><thead><tr><th scope="col">Income</th><th scope="col">YTD average</th><th scope="col">YTD + prior year</th><th scope="col">YTD + 2 prior years</th><th scope="col">Used</th><th scope="col">A month</th></tr></thead><tbody>' + used +
            '<tr class="wtt"><th scope="row" colspan="5">Qualifying income' + (off ? ' (not used)' : '') + '</th><td>' + usd(c.total) + '</td></tr></tbody></table>' +
            (voeNote(c) ? '<p class="wnote">' + esc(voeNote(c)) + '</p>' : '') + why.map(function (w) { return '<p class="wnote">' + esc(w) + '</p>'; }).join('') +
            (String(j.notes || '').trim() ? '<p class="wnote"><b>Notes:</b> ' + esc(j.notes).replace(/\n/g, '<br>') + '</p>' : '') + '</div>';
        });
        var verdict = x.allOff ? 'Not counted - no job on this form is used.' : x.used == null ? 'The income the loan uses was not entered.'
          : x.r.chk.mark ? 'Not a verification - the document was not issued by the employer.' : x.diff >= -0.5 ? 'Supported' + (x.diff > 0.5 ? ' - ' + usd(x.diff) + ' a month to spare' : '') : 'Short by ' + usd(-x.diff) + ' a month';
        body += '<div class="wsum"><span>Qualifying income' + (x.list.length > 1 ? ' - ' + x.list.length + ' jobs' : '') + '</span><b>' + usd(x.c.total) + ' a month</b>' +
          (x.used != null ? '<span>Income the loan uses</span><b>' + usd(x.used) + ' a month</b>' : '') + '<span>Result</span><b class="' + (x.used != null && x.diff < -0.5 ? 'wbad' : '') + '">' + esc(verdict) + '</b></div>';
        if (n === rows.length - 1 && C.dti) { var pc = function (v) { return isFinite(v) ? (v * 100).toFixed(2) + '%' : '-'; };
          body += '<div class="wsum wdti"><span>Debt-to-income with this income</span><b>Housing ' + pc(C.dti.front) + ', total ' + pc(C.dti.back) + ' against ' + (C.dti.max.f ? pc(C.dti.max.f) + ' / ' : '') + pc(C.dti.max.b) + (C.dti.max.label ? ' (' + esc(C.dti.max.label) + ')' : '') + ' - ' + (C.dti.pass ? 'passes' : 'over the limit') + '</b></div>'; }
        out.push(['v5ws', head(r) + body + foot()]);
      });
      return out;
    },
    doc: function (s) {
      var L = (s.reqs && s.reqs.length ? s.reqs : [{}]).map(voeReq), many = L.length > 1, list = [];
      if (s.style === 'worksheet') list = B.voe.wsPages(s);
      else L.forEach(function (r, i) { if (s.style === 'cover') list.push(['v5cv', B.voe.cover(s, r, i + 1, many)]); list.push(['v5pg', B.voe.sheet(s, r, i + 1, many)]); });
      return '<!doctype html><html><head><meta charset="utf-8"><title>Document</title><style>' + CSS_PAGE + CSS_VOE + '</style></head><body>' + list.map(function (p) { return '<div class="pg ari ' + p[0] + '"><div class="fitw">' + p[1] + '</div></div>'; }).join('') + '</body></html>';
    }
  };
  var VOE_FOOT = 'Fannie Mae Form 1005  July 96';
  var CSS_VOE = '.pg.v5pg{padding:.4in .5in .45in}.v5pg .vt{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;height:.304in;padding-top:.045in;box-sizing:border-box;border-bottom:1px solid #000}.v5pg .vt b{font-size:14pt;line-height:1.1;letter-spacing:-.01em}.v5pg .vt span{font:700 10pt/1.1 Helvetica,Arial,sans-serif;padding-top:2pt}' +
    '.v5pg p.vn{font-size:7pt;line-height:8pt;letter-spacing:-.008em;margin:0;padding:1pt 0 0;min-height:.488in;box-sizing:border-box;text-align:justify}.v5pg p.vn b{font-size:7pt}' +
    '.v5pg .vin{display:grid;grid-template-columns:.79in 1fr;font-size:8pt;line-height:9pt;padding:1pt 0 0;min-height:.414in;box-sizing:border-box}.v5pg p.vn+.vin{border-top:1px solid #000}' +
    '.v5pg .vp{font-weight:700;font-size:10pt;line-height:11pt;border-top:1pt solid #000;border-bottom:1pt solid #000;padding:0;height:.181in;box-sizing:border-box;white-space:nowrap}' +
    '.v5pg .vp.v4{font-weight:400;font-size:8pt;line-height:9.4pt;height:.43in;padding:1pt 0 0;text-align:justify;white-space:normal}.v5pg .vp.v4 b{font-size:10pt}' +
    '.v5pg table.vg{width:100%;border-collapse:collapse;table-layout:fixed}.v5pg table.vg>tbody>tr>td{border:0;border-bottom:1px solid #000;border-left:1px solid #000;vertical-align:top;padding:1px 1px 0 3.8pt;font-size:8pt;line-height:9pt;letter-spacing:0;box-sizing:border-box}' +
    '.v5pg table.vg>tbody>tr>td.L{border-left:0;padding-left:0}.v5pg table.vg>tbody>tr:last-child>td{border-bottom:0}.v5pg table.vg>tbody>tr>td.m{vertical-align:middle}.v5pg table.vg>tbody>tr>td.c{text-align:center}' +
    '.v5pg table.vg i{display:block;font-style:normal;font-size:8pt;line-height:9pt}.v5pg table.vg i b{font-weight:700}.v5pg td.hi i{padding-left:13pt;text-indent:-13pt}.v5pg table.vg s{display:inline-block;width:3.9pt;text-decoration:none}.v5pg table.vg>tbody>tr>td.w{letter-spacing:-.015em;padding:1px 0 0 2.2pt}.v5pg td.w s{width:4.25pt}.v5pg td.w.hi s{width:2.25pt}.v5pg td.w.w5 s{width:3.75pt}.v5pg td.w:not(.hi) i{white-space:nowrap}' +
    '.v5pg tr.r1>td{height:0.945in}.v5pg tr.rs>td{height:0.166in}.v5pg tr.r2>td{height:0.375in}.v5pg tr.rs2>td{height:0.192in}.v5pg tr.r3>td{height:0.733in}.v5pg tr.r9>td{height:0.312in}.v5pg tr.ra>td{height:0.196in}.v5pg tr.rb>td{height:0.196in}.v5pg tr.rc>td{height:0.192in}.v5pg tr.rd>td{height:0.166in}.v5pg tr.re>td{height:0.167in}.v5pg tr.rf>td{height:0.167in}.v5pg tr.rg>td{height:0.333in}.v5pg tr.rh>td{height:0.167in}.v5pg tr.ri>td{height:0.166in}.v5pg tr.rj>td{height:0.334in}.v5pg tr.rk>td{height:0.333in}.v5pg tr.rr>td{height:0.504in}.v5pg tr.r21>td{height:0.333in}.v5pg tr.r22>td{height:0.333in}.v5pg tr.r24>td{height:0.334in}.v5pg tr.r26>td{height:0.375in}.v5pg tr.r29>td{height:0.375in}' +
    '.v5pg table.vg>tbody>tr>td.st{padding:0;vertical-align:middle}.v5pg table.vg>tbody>tr>td.sq{letter-spacing:-.004em;white-space:nowrap}.v5pg .vv{font:700 10pt/11pt Helvetica,Arial,sans-serif;letter-spacing:0;margin:1pt 0 0 11pt;overflow-wrap:anywhere}.v5pg .sgl .sl{height:.2in}' +
    '.v5pg .pay{display:grid;grid-template-columns:1.628in .75in auto;grid-auto-rows:.186in;align-items:center;margin-top:.03in}' +
    '.v5pg .amt{display:flex;gap:2pt;align-items:flex-end;font-size:8pt;padding-right:.12in}.v5pg .amt u{flex:1;border-bottom:.5pt solid #000;height:8pt}' +
    '.v5pg .cbx{display:inline-flex;align-items:center;gap:4pt;font-size:8pt}.v5pg .cb{display:inline-block;width:8.8pt;height:8.8pt;border:.75pt solid #000;box-sizing:border-box;flex:none}' +
    '.v5pg td.tt{vertical-align:top}.v5pg .thru{display:flex;gap:3pt;align-items:flex-end;padding-right:.05in}.v5pg .thru u{flex:1;border-bottom:.5pt solid #000;height:8pt}' +
    '.v5pg .ob{display:grid;grid-template-columns:.615in .5175in auto;grid-auto-rows:.146in;align-items:center;font-size:8pt;margin:1pt 0 0 .157in}' +
    '.v5pg td.c23{position:relative}.v5pg .sw{position:absolute;left:0;right:0;top:.33in;height:.135in;font-size:8pt}.v5pg .sw span{position:absolute;bottom:0;white-space:nowrap}.v5pg .sw u{position:absolute;bottom:0;border-bottom:.5pt solid #000}' +
    '.v5pg .vf{display:flex;justify-content:space-between;align-items:center;font-size:8pt;line-height:10pt;border-top:1px solid #000;padding-top:0}.v5pg .vf span+span{text-align:right}' +
    '.v5cv{font-size:11pt}.v5cv .vlh{text-align:center;border-bottom:1.5px solid #1f3a5f;padding-bottom:8px;margin-bottom:.35in;font-size:9.5pt;color:#333;line-height:1.4}.v5cv .vlh b{display:block;font-size:14pt;color:#1f3a5f;letter-spacing:.02em}' +
    '.v5cv p{line-height:1.45;margin:0 0 .14in}.v5cv p.vto{margin:.2in 0 .22in}.v5cv p.vre{margin-bottom:.22in}.v5cv p.vso{margin:.25in 0 0}.v5cv .sl{width:2.8in;height:.5in;border-bottom:1px solid #000}.v5cv p.vsn{margin-top:4px}.v5cv p.venc{margin-top:.3in;font-size:9.5pt;color:#333}' +
    /* 57.57: the lender income worksheet */
    '.pg.v5ws{padding:.5in .6in .5in;font-size:9pt;line-height:1.3}.v5ws .wt{display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid #1f3a5f;padding-bottom:4pt}.v5ws .wt b{font-size:15pt;color:#1f3a5f}.v5ws .wt span{font-size:9pt;color:#444}' +
    '.v5ws p.wn{font-size:8pt;color:#222;margin:5pt 0 8pt;padding:4pt 6pt;border:1px solid #9aa3b2;background:#f3f5f8}.v5ws .wk{display:grid;grid-template-columns:auto 1fr auto 1fr;gap:2pt 10pt;margin:0 0 6pt}.v5ws .wk span{color:#444}.v5ws .wk b{font-weight:600;overflow-wrap:anywhere}' +
    '.v5ws .wsrc{font-size:8.5pt;margin:0 0 4pt}.v5ws .wbad{color:#a0001c;font-weight:700}.v5ws .wj{border-top:1px solid #1f3a5f;padding-top:5pt;margin-top:6pt;break-inside:avoid}.v5ws .wj.off{color:#555}.v5ws .wjh{display:flex;justify-content:space-between;gap:10pt;margin-bottom:4pt}.v5ws .wjh b{font-size:10.5pt}.v5ws .wjh span{color:#a0001c;font-weight:700}' +
    '.v5ws table.wt1{width:100%;border-collapse:collapse;margin:6pt 0 2pt}.v5ws table.wt1 caption{text-align:left;font-weight:700;font-size:8.5pt;padding-bottom:2pt}.v5ws table.wt1 th,.v5ws table.wt1 td{border:1px solid #9aa3b2;padding:2pt 4pt;font-size:8.5pt}' +
    '.v5ws table.wt1 thead th{background:#e9edf2;font-weight:700;text-align:right}.v5ws table.wt1 thead th:first-child,.v5ws table.wt1 tbody th{text-align:left;font-weight:400}.v5ws table.wt1 td{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.v5ws table.wt1 td.wm{text-align:left;white-space:normal}' +
    '.v5ws tr.wtt th,.v5ws tr.wtt td{font-weight:700;background:#f3f5f8}.v5ws p.wnote{font-size:8pt;color:#222;margin:2pt 0}.v5ws .wsum{display:grid;grid-template-columns:auto 1fr;gap:2pt 10pt;margin-top:8pt;padding:5pt 6pt;border:1.5px solid #1f3a5f;break-inside:avoid}.v5ws .wsum.wdti{border-width:1px}' +
    '.v5ws p.w0{margin:16pt 0;color:#222}.v5ws .ws9{display:grid;grid-template-columns:2fr 1fr;gap:24pt;margin-top:.35in;break-inside:avoid}.v5ws .ws9 .sl{height:.3in;border-bottom:1px solid #000;margin-bottom:2pt}.v5ws .ws9 span{font-size:8pt;color:#222}' +
    '.v5ws .wf{display:flex;justify-content:space-between;gap:10pt;font-size:7.5pt;color:#444;border-top:1px solid #9aa3b2;margin-top:10pt;padding-top:3pt}';

  var ORDER = ['addendum', 'lease', 'estimate', 'pl', 'schc', 'pay', 'gift', 'le', 'commit', 'lox', 'cpa', 'voe', 'mi'];
  /* ---------------------------------------------------- 57.10: signatures
     Every document's signature lines (and the CPA letter's sign-off space) are found after it is drawn and numbered in page
     order; each can carry a signature made in the signature maker (mt-sign.js). The draft keeps only which signature goes
     on which line - the pictures stay in the signature store, so one signature serves every document. */
  var SIGSPOT = /<(div|span) class="(sl|sl3|ln|lnv|cps|lsig|sbs|sxl|l|bl)"([^>]*)>/g;
  function sigSpots(html) {
    var all = [], m, out = []; SIGSPOT.lastIndex = 0; while ((m = SIGSPOT.exec(html))) all.push([m.index, m.index + m[0].length, (/ data-lab="([^"]*)"/.exec(m[0]) || [])[1]]);
    var txt = function (h) { return h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#?\w+;/g, ' ').replace(/\*/g, ' ').replace(/\bDated?:?(?=\s|$)/gi, ' ').replace(/_{2,}/g, ' ').replace(/\s+/g, ' ').trim(); };
    all.forEach(function (p, i) {
      if (p[2]) { out.push(p[2].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')); return; }   /* 57.45: a line named by its layout (data-lab) */
      var after = txt(html.slice(p[1], i + 1 < all.length ? Math.min(all[i + 1][0], p[1] + 500) : p[1] + 500)), before = txt(html.slice(Math.max(i ? all[i - 1][1] : 0, p[0] - 160), p[0]));
      var bm = before.match(/([A-Za-z'’ ()-]{0,40}signature)\s*:?$/i), t = bm ? bm[1].trim() : after;
      t = t.replace(/^[,\s]+/, ''); out.push((t.length > 46 ? t.slice(0, 46).replace(/\s\S*$/, '') + '…' : t) || 'Signature line ' + (i + 1));
    });
    return out;
  }
  /* two looks: the signature alone, or an e-signature frame - a bracket with "Signed by:" above the signature and a signature
     ID under it, the way e-signature services mark a signed line (it says "Signed by", not any service's name) */
  var SIGCSS = '.esg{position:relative;overflow:visible}span.esg{display:inline-block;min-height:1em}.esg>img.esig{position:absolute;left:4px;bottom:-4px;max-width:96%;object-fit:contain;object-position:left bottom}' +
    '.esg>.esd{position:absolute;right:2px;bottom:3px;font:9.5pt/1 Arial,Helvetica,sans-serif;color:#111}.esg>.esfr{position:absolute;left:2px;bottom:3px;display:flex;flex-direction:column;align-items:flex-start;padding:2px 10px 2px 9px;border:1.3px solid #2a4fb5;border-right:0;border-radius:10px 0 0 10px;font:6.8pt/1.2 Arial,Helvetica,sans-serif;color:#2a4fb5;background:transparent;white-space:nowrap}' +
    '.esfr>img{display:block;max-width:3in;object-fit:contain;object-position:left center;margin:1px 0}.esfr>b{font-weight:400}.esfr>i{font-style:normal;letter-spacing:.02em}[data-esi]{cursor:move}@media print{[data-esi]{cursor:auto}}';
  /* 57.39: the signing block - a frame with your label ("Signed by"), the signature, the printed name and a footer line
     carrying the signing code: the start of the SHA-256 fingerprint of the document's text as written before any
     signature was put on it, so the code says which version of the document was signed. Every part can be changed or
     left out. */
  var SBCSS = '.esb{position:absolute;left:2px;bottom:3px;display:flex;flex-direction:column;align-items:flex-start;padding:3px 12px 3px 9px;border:1.3px solid #5b3df5;border-radius:8px;font:600 6.8pt/1.25 Arial,Helvetica,sans-serif;color:#5b3df5;background:transparent;white-space:nowrap}' +
    '.esb.nofr{border-color:transparent}.esb>img{display:block;max-width:3in;object-fit:contain;object-position:left center;margin:1px 0}.esb>.nm{font:400 8.5pt/1.2 Arial,Helvetica,sans-serif;color:#111}.esb>i{font:6pt/1.3 "Courier New",Courier,monospace;font-style:normal;color:#6b6b76}';
  function sha256(str) {
    var K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    var b = unescape(encodeURIComponent(str)), n = b.length, words = [], i;
    for (i = 0; i < n; i++) words[i >> 2] |= b.charCodeAt(i) << (24 - (i % 4) * 8);
    words[n >> 2] |= 0x80 << (24 - (n % 4) * 8); var L = ((n + 8) >> 6) * 16 + 15; for (i = words.length; i <= L; i++) words[i] = words[i] | 0; words[L] = n * 8;
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], W = new Array(64), r = function (x, c) { return (x >>> c) | (x << (32 - c)); };
    for (var j = 0; j < words.length; j += 16) {
      var a = H[0], bb = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        if (i < 16) W[i] = words[j + i] | 0; else W[i] = (r(W[i - 2], 17) ^ r(W[i - 2], 19) ^ (W[i - 2] >>> 10)) + W[i - 7] + (r(W[i - 15], 7) ^ r(W[i - 15], 18) ^ (W[i - 15] >>> 3)) + W[i - 16] | 0;
        var t1 = h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i] | 0, t2 = (r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c)) | 0;
        h = g; g = f; f = e; e = d + t1 | 0; d = c; c = bb; bb = a; a = t1 + t2 | 0;
      }
      H[0] = H[0] + a | 0; H[1] = H[1] + bb | 0; H[2] = H[2] + c | 0; H[3] = H[3] + d | 0; H[4] = H[4] + e | 0; H[5] = H[5] + f | 0; H[6] = H[6] + g | 0; H[7] = H[7] + h | 0;
    }
    return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('').toUpperCase();
  }
  /* the document's text, as written before signatures: what the code fingerprints */
  function docText(html) { return String(html || '').replace(/<style[^]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim(); }
  /* one signing time for every dated line: the date (and, if chosen, the time and zone) set under Signatures, else the
     date the first line was dated */
  var TZS = ['PST', 'PDT', 'MST', 'MDT', 'CST', 'CDT', 'EST', 'EDT', 'AKST', 'HST', 'GMT', 'UTC'];
  function localTz() { try { var m = new Date().toLocaleTimeString('en-US', {timeZoneName: 'short'}).match(/[A-Z]{2,5}$/); return (m && m[0]) || 'UTC'; } catch (e) { return 'UTC'; } }
  function signDate(s) {
    var L = s.esigs || [], first = ''; for (var i = 0; i < L.length; i++) if (L[i] && L[i].date) { first = L[i].date; break; }
    var day = s.esigDay || first; if (!day) return '';
    var d = parseDate(day); if (!d) return esc(day);
    var mdY = ('0' + (d.getMonth() + 1)).slice(-2) + '/' + ('0' + d.getDate()).slice(-2) + '/' + d.getFullYear();
    if (s.esigFmt !== 'stamp') return s.esigFmt === 'short' ? (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear() : mdY;
    var tm = String(s.esigTime || '').trim().match(/^(\d{1,2})(?::(\d{2}))?\s*([ap])?/i), hh = tm ? +tm[1] : 9, mm = tm && tm[2] ? +tm[2] : 0;
    if (tm && tm[3]) { var pm = /p/i.test(tm[3]); if (pm && hh < 12) hh += 12; if (!pm && hh === 12) hh = 0; }
    var ap = hh >= 12 ? 'PM' : 'AM', h12 = hh % 12 || 12;
    return mdY + ' | ' + h12 + ':' + ('0' + mm).slice(-2) + ' ' + ap + ' ' + (s.esigTz || localTz());
  }
  function sigId(a) { var h1 = 0x811c9dc5, h2 = 0x1b873593, t = String(a); for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 ^ c, 2246822519) >>> 0; } return (('00000000' + h1.toString(16)).slice(-8) + ('00000000' + h2.toString(16)).slice(-8)).toUpperCase(); }
  function applySigs(html, s, k) {
    var L = s && s.esigs; if (!L || !L.length || !window.MTSign || typeof html !== 'string') return html;
    var i = -1, any = false, anyB = false, base = N(s.esigSize) || 44, when = signDate(s), code = null;
    var codeOf = function () { return code || (code = sha256(docText(html))); };
    html = html.replace(SIGSPOT, function (m0, tag, cls, rest) { var gi = / data-sgi="(\d+)"/.exec(rest); i = gi ? +gi[1] : i + 1; var e = L[i], g = e && e.id && MTSign.get(e.id); if (!g) return m0; any = true;
      var h = N(e.size) || base, op = N(e.op) ? 'opacity:' + Math.min(1, N(e.op) / 100) + ';' : '', mv = e.dx || e.dy ? 'transform:translate(' + (+e.dx || 0) + 'px,' + (+e.dy || 0) + 'px);' : '';
      if (e.style === 'frame' || e.style === 'block') { var gap = 'margin-top:' + Math.round(h * 0.85 + (e.style === 'block' ? 34 : 6)) + 'px;'; rest = /style="/.test(rest) ? rest.replace('style="', 'style="' + gap) : rest + ' style="' + gap + '"'; }
      var out = '<' + tag + ' class="' + cls + ' esg"' + rest + '>', dt = e.date ? when || esc(e.date) : '';
      if (e.style === 'block') { anyB = true;
        var lab = e.label == null ? 'Signed by' : e.label, nm = e.name == null ? (g.label || '').replace(/\s*\((black|blue|navy|initials)\)\s*$/i, '') : e.name, ft = e.footer == null ? 'Ghost Calligrapher · ' + codeOf().slice(0, 16) + '…' : e.footer;
        out += '<span class="esb' + (e.frame === 'off' ? ' nofr' : '') + '" data-esi="' + i + '" style="' + op + mv + '">' + (lab ? '<b>' + esc(lab) + '</b>' : '') + '<img alt="Signature" style="height:' + Math.round(h * 0.85) + 'px" src="' + g.png + '">' +
          (e.pname === 'off' || !nm ? '' : '<span class="nm">' + esc(nm) + '</span>') + (ft ? '<i>' + esc(ft) + '</i>' : '') + '</span>' + (dt ? '<span class="esd">' + dt + '</span>' : '');
        return out; }
      if (e.style === 'frame') out += '<span class="esfr" data-esi="' + i + '" style="' + op + mv + '"><b>Signed by:</b><img alt="Signature" style="height:' + Math.round(h * 0.85) + 'px" src="' + g.png + '"><i>' + sigId(g.id + '|' + (k || '') + '|' + i).slice(0, 15) + '…' + (dt ? ' &nbsp; ' + dt : '') + '</i></span>';
      else out += '<img class="esig" data-esi="' + i + '" alt="Signature" style="height:' + h + 'px;' + op + mv + '" src="' + g.png + '">' + (dt ? '<span class="esd">' + dt + '</span>' : '');
      return out; });
    return any ? html.replace('</style>', SIGCSS + (anyB ? SBCSS : '') + '</style>') : html;
  }
  /* ---------------------------------------------------- 57.41: any signature line can be left off
     Signatures lists every line of the document; its x takes that line off the page (the preview, Print and the PDF).
     A line goes with what belongs to it: its row (the name under it and the row's own Date line), a table cell's
     contents, or - for a line standing alone in a letter - the line, the words right after it and a "... Signature"
     caption under it. A line that shares its row with another signature line leaves its space, so the other one stays
     where it was. Lines keep their numbers, so a signature put on line 3 stays on line 3. */
  var SIGROW = '.sig,.r,.r2,.sb,.sgl,.sx,.sg,.sgr,.cpsl,.sigs,.sg3,td', INLINE = /^(SPAN|B|I|U|EM|STRONG|SMALL|BR|SUP|SUB)$/;
  function sigCut(html, off) {
    if (!off || !off.length || typeof html !== 'string' || typeof DOMParser !== 'function') return html;
    var want = {}, i = -1, hit = false; off.forEach(function (n) { want[n] = 1; });
    var marked = html.replace(SIGSPOT, function (m0, tag, cls, rest) { i++; if (want[i]) hit = true; return '<' + tag + ' class="' + cls + '" data-sgi="' + i + '"' + (want[i] ? ' data-sgoff="1"' : '') + rest + '>'; });
    if (!hit) return html;
    var d = new DOMParser().parseFromString(marked, 'text/html');
    [].forEach.call(d.querySelectorAll('[data-sgoff]'), function (e) { if (d.documentElement.contains(e)) cutSpot(e); });
    return (/^\s*<!doctype[^>]*>/i.exec(html) || [''])[0] + d.documentElement.outerHTML;
  }
  function sgText(n) { return (n.textContent || '').replace(/\s+/g, ' ').trim(); }
  function cellOf(u, n) { while (n.parentElement && n.parentElement !== u) n = n.parentElement; return n; }
  function cutSpot(e) {
    var u = e.closest(SIGROW), body = e.ownerDocument.body;
    if (!u || u === body || sgText(u).length > 300) return cutRun(e);
    var others = [].filter.call(u.querySelectorAll('[data-sgi]'), function (o) { return o !== e && !o.hasAttribute('data-sgoff'); });
    if (u.tagName === 'TD') {
      if (others.length) return cutRun(e);
      u.innerHTML = ''; var tr = u.parentElement;
      if (tr && !sgText(tr) && !tr.querySelector('img,[data-sgi]')) { var tb = tr.closest('table'); tr.parentNode.removeChild(tr); if (tb && !tb.querySelector('tr')) tb.parentNode.removeChild(tb); }
      return;
    }
    /* another signature line in the same row: leave this one's space; only Date lines: the whole row goes */
    var real = others.filter(function (o) { var c = cellOf(u, o), t = sgText(c); return !(c !== o && /^Dated?\b/i.test(t) && t.length < 40); });
    if (real.length) { var c = cellOf(u, e); if (c === e) return cutRun(e); c.style.visibility = 'hidden'; return; }
    var p = u.parentElement; u.parentNode.removeChild(u);
    while (p && p !== body && !sgText(p) && !p.querySelector('img,[data-sgi]')) { var q = p.parentElement; p.parentNode.removeChild(p); p = q; }
  }
  function cutRun(e) {
    var n = e.nextSibling; e.parentNode.removeChild(e);
    while (n && (n.nodeType === 3 || (n.nodeType === 1 && INLINE.test(n.tagName) && !n.hasAttribute('data-sgi') && !n.querySelector('[data-sgi]')))) { var nx = n.nextSibling; n.parentNode.removeChild(n); n = nx; }
    while (n && n.nodeType !== 1) n = n.nextSibling;
    if (n && /signature/i.test(sgText(n)) && sgText(n).length < 80 && !n.querySelector('[data-sgi]') && !n.hasAttribute('data-sgi')) n.parentNode.removeChild(n);
  }
  /* the lines a draft leaves off the page: the ones taken off, and the ones that went with them */
  function sigGone(b) {
    var s = drafts[b], off = s.sigOff || [], all = sigSpots(B[b].rawDoc(s)).length, gone = {};
    if (!off.length) return gone;
    var h = sigCut(B[b].rawDoc(s), off), left = {}, m, re = / data-sgi="(\d+)"/g; while ((m = re.exec(h))) left[m[1]] = 1;
    for (var k = 0; k < all; k++) if (off.indexOf(k) >= 0) gone[k] = 'off'; else if (!left[k]) gone[k] = 'with';
    return gone;
  }
  ORDER.forEach(function (k) { var raw = B[k].doc; if (!raw || raw.__sig) return; B[k].rawDoc = raw; B[k].doc = function (st) { return applySigs(sigCut(raw.apply(this, arguments), st && st.sigOff), st, k); }; B[k].doc.__sig = true; });
  /* a placed signature can be dragged on the preview; the move is kept with the draft and used in Print and the PDF */
  function sigDrag(fr) {
    var d = fr.contentDocument; if (!d || !d.body) return;
    /* 57.45: on a VOE request the lender's signature stays on the lender's line - it cannot be moved into the employer's part */
    if (cur === 'voe') { [].forEach.call(d.querySelectorAll('[data-esi]'), function (el) { el.style.cursor = 'auto'; el.removeAttribute('title'); }); return; }
    [].forEach.call(d.querySelectorAll('[data-esi]'), function (el) {
      el.title = 'Drag to move this signature';
      el.addEventListener('pointerdown', function (e) {
        if (editing) return; e.preventDefault(); var i = +el.getAttribute('data-esi'), dr = drafts[cur], E = (dr.esigs || [])[i]; if (!E) return;
        var z = parseFloat(d.body.style.zoom) || 1, x0 = e.clientX, y0 = e.clientY, dx0 = +E.dx || 0, dy0 = +E.dy || 0, moved = false; try { el.setPointerCapture(e.pointerId); } catch (er) {}
        var mv = function (ev) { moved = true; E.dx = Math.round(dx0 + (ev.clientX - x0) / z); E.dy = Math.round(dy0 + (ev.clientY - y0) / z); el.style.transform = 'translate(' + E.dx + 'px,' + E.dy + 'px)'; };
        var up = function () { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); if (moved) { persist(); scheduleVersion(cur); renderForm(); } };
        el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      });
    });
  }
  var signP = null;
  function needSign() {
    if (window.MTSign) return Promise.resolve(true);
    if (!signP) signP = new Promise(function (res) { var src = SELF ? SELF.replace(/doc-builder\.js[^]*$/, 'mt-sign.js') + (SELF.match(/\?v=[^&#]*/) || [''])[0] : 'assets/mt-sign.js';
      var sc = document.createElement('script'); sc.src = src; sc.onload = function () { res(!!window.MTSign); }; sc.onerror = function () { signP = null; res(false); }; document.head.appendChild(sc); });
    return signP;
  }
  function today() { var d = new Date(); return (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear(); }
  function sigForm(b) {
    var s = drafts[b], spots = [], L = s.esigs || []; try { spots = sigSpots(B[b].rawDoc ? B[b].rawDoc(s) : ''); } catch (e) {}
    var saved = window.MTSign ? MTSign.list() : [], gone = {}; try { gone = sigGone(b); } catch (e) {}
    var rows = !spots.length ? '<div class="note">This layout has no signature lines.</div>' :
      '<div class="esl" style="display:grid;gap:6px">' + spots.map(function (lab, i) { var e = L[i] || {};
        if (gone[i]) return '<div class="off" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center"><span style="font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + esc(lab) + '">' + (i + 1) + '. ' + esc(lab) + '</span>' +
          (gone[i] === 'off' ? '<button type="button" class="x" data-a="sigOn" data-i="' + i + '" aria-label="Put line ' + (i + 1) + ', ' + esc(lab) + ', back on the document">Put back</button>' : '<span class="note" style="margin:0">Left off with its row</span>') + '</div>';
        return '<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(130px,190px) auto auto;gap:8px;align-items:center"><span style="font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + esc(lab) + '">' + (i + 1) + '. ' + esc(lab) + '</span>' +
          '<select data-a="esig" data-i="' + i + '" aria-label="Signature on line ' + (i + 1) + ', ' + esc(lab) + '"><option value="">Unsigned</option>' + opts(saved, e.id) + '</select>' +
          '<label class="ck" title="Print today\'s date on this line"><input type="checkbox" data-a="esigDate" data-i="' + i + '"' + (e.date ? ' checked' : '') + '><span>Date</span></label>' +
          '<button type="button" class="x" data-a="sigOff" data-i="' + i + '" title="Leave this line off the document" aria-label="Leave line ' + (i + 1) + ', ' + esc(lab) + ', off the document">×</button></div>' +
          (e.id ? '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:-2px 0 4px 18px;font-size:12px">' + sel(i, 'style', 'Look', [['', 'Signature only'], ['block', 'Signing block (Signed by, name, code)'], ['frame', 'E-signature frame']], e.style) + sel(i, 'size', 'Size', [['', 'Size: as set below'], ['30', 'Small'], ['44', 'Normal'], ['56', 'Large'], ['70', 'Extra large']], e.size) +
            sel(i, 'op', 'Opacity', [['', 'Opacity 100%'], ['85', '85%'], ['70', '70%'], ['55', '55%']], e.op) +
            (e.style === 'block' ? txt(i, 'label', 'Label', e.label == null ? 'Signed by' : e.label, '(no label)') + txt(i, 'name', 'Printed name', e.name == null ? (((window.MTSign && MTSign.get(e.id)) || {}).label || '').replace(/\s*\((black|blue|navy|initials)\)\s*$/i, '') : e.name, '(no name)') + txt(i, 'footer', 'Footer', e.footer == null ? '' : e.footer, 'Signing code (default) - or type your own, or a space for none') +
              sel(i, 'pname', 'Printed name', [['', 'Printed name on'], ['off', 'Printed name off']], e.pname) + sel(i, 'frame', 'Frame', [['', 'Frame on'], ['off', 'Frame off']], e.frame) : '') + (e.dx || e.dy ? '<button type="button" class="x" data-a="esigHome" data-i="' + i + '">Put back on the line</button>' : '<span class="note" style="margin:0">Drag it on the page to move it.</span>') + '</div>' : ''); }).join('') + '</div>';
    return '<fieldset id="mtBsigs" data-key="' + esc(spots.join('')) + '"><legend>Signatures</legend>' + rows + '<div class="g" style="margin-top:8px">' + field(b, 'esigSize', 'Signature size', {type: 'select', options: [['', 'Normal'], ['34', 'Small'], ['56', 'Large'], ['68', 'Extra large']]}) +
      field(b, 'esigDay', 'Signing date (every dated line)', {type: 'date', ph: 'The date the first line was dated'}) + field(b, 'esigFmt', 'Date shown as', {type: 'select', options: [['', '11/27/2026'], ['short', '11/27/2026 without leading zeros'], ['stamp', '11/27/2026 | 8:33 AM PST']]}) +
      (s.esigFmt === 'stamp' ? field(b, 'esigTime', 'Signing time', {ph: '8:33 AM'}) + field(b, 'esigTz', 'Time zone', {type: 'select', options: [['', 'This computer (' + localTz() + ')']].concat(TZS.map(function (z) { return [z, z]; }))}) : '') + '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn" data-a="esigMake">Signature maker…</button><button type="button" class="btn" data-a="esigUpload" title="Turn a PNG, SVG or photo into a signature with no background">Add a PNG / SVG signature…</button>' + (L.some(function (x) { return x && x.id; }) ? '<button type="button" class="btn" data-a="esigClear">Remove all signatures</button>' : '') + '</div>' +
      '<div class="note">Make a signature or initials once - typed in a handwriting style, drawn, or from a PNG, SVG or photo - and pick it for any line. ' + (saved.length ? saved.length + ' saved in this browser.' : 'None saved yet.') + ' Lines are numbered as they appear on the page; × leaves a line off the document.</div></fieldset>';
  }
  function opts(saved, id) {
    var grp = function (t, l) { return l.length ? '<optgroup label="' + t + '">' + l.map(function (g) { return '<option value="' + esc(g.id) + '"' + (id === g.id ? ' selected' : '') + '>' + esc(g.label) + '</option>'; }).join('') + '</optgroup>' : ''; };
    return grp('Signatures', saved.filter(function (g) { return g.type !== 'initials'; })) + grp('Initials', saved.filter(function (g) { return g.type === 'initials'; })) + (id && !saved.some(function (g) { return g.id === id; }) ? '<option value="' + esc(id) + '" selected>(deleted signature)</option>' : '');
  }
  function txt(i, o, lab, v, ph) { return '<input type="text" data-a="esigTxt" data-o="' + o + '" data-i="' + i + '" aria-label="' + lab + ' of the signing block on line ' + (i + 1) + '" title="' + lab + '" value="' + esc(v) + '" placeholder="' + esc(ph || lab) + '" style="padding:3px 6px;font-size:12px;width:150px">'; }
  function sel(i, o, lab, list, v) { return '<select data-a="esigOpt" data-o="' + o + '" data-i="' + i + '" aria-label="' + lab + ' of the signature on line ' + (i + 1) + '" style="padding:3px 6px;font-size:12px">' + list.map(function (x) { return '<option value="' + x[0] + '"' + (String(v || '') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>'; }
  function esigSet(t) {
    var s = drafts[cur], i = +t.getAttribute('data-i'); s.esigs = (s.esigs || []).slice(); var e = Object.assign({}, s.esigs[i] || {});
    var a = t.getAttribute('data-a'); if (a === 'esig') e.id = t.value; else if (a === 'esigOpt') e[t.getAttribute('data-o')] = t.value;
    else if (a === 'esigTxt') { var o = t.getAttribute('data-o'); if (o === 'footer' && t.value === '') delete e.footer; else e[o] = t.value === ' ' ? '' : t.value; } else if (a === 'esigHome') { e.dx = 0; e.dy = 0; } else e.date = t.checked ? today() : '';
    s.esigs[i] = e; for (var k = 0; k < s.esigs.length; k++) if (!s.esigs[k]) s.esigs[k] = {};
    persist(); scheduleVersion(cur); if (a !== 'esigDate' && a !== 'esigTxt') renderForm(); refresh(true);
  }
  function esigMake() {
    var s = drafts[cur], who = ''; try { var n = s.borrowers || s.buyers || s.clients || []; who = (typeof n[0] === 'object' ? n[0] && n[0].name : n[0]) || s.signer || s.lo || ''; } catch (e) {}
    needSign().then(function (ok) { if (!ok) { say('The signature maker could not load - check the connection and try again.'); return; } MTSign.open({name: who}); });
  }
  var RERENDER = {esigFmt: 1, sigLines: 1, fFont: 0, fWeight: 0, fItal: 0, listSet: 1, listFmt: 1, listGroup: 1, listDone: 1, showPay: 1, drawCustom: 1, style: 1, leaseType: 1, program: 1, concOnTop: 1, ttOn: 1, renoOn: 0, payType: 1, state: 1, locality: 1, ytdMode: 1, taxMode: 1, logoSize: 0, type: 1, oSource: 0, oPrice: 1, auth: 1};
  function mount() {
    if ($('mtB')) return;
    if (!$('mtBcss')) { var st = document.createElement('style'); st.id = 'mtBcss'; st.textContent = CSS; document.head.appendChild(st); }
    var w = document.createElement('div'); w.id = 'mtB'; w.className = 'no-print'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'Document builder');
    w.innerHTML = '<div class="mb"><div class="mb-top"><h2>Document builder<span class="sub" id="mtBsub"></span></h2><label class="btn fillfrom" title="Refill this document from the loan file or a recent scenario">Fill from <select data-a="fillFrom" aria-label="Fill this document from"></select></label><button type="button" class="btn" data-a="versions" aria-haspopup="true" aria-expanded="false">Versions</button><div class="vmenu" id="mtBvmenu" hidden role="menu"></div><button type="button" class="btn" data-a="reset">Start over from the loan file</button><button type="button" class="btn" data-a="pageEdit" aria-pressed="false" title="Type straight onto the document before printing">Edit on page</button><button type="button" class="btn" data-a="print">Print</button><button type="button" class="btn" data-a="ghost" title="Open this document in Ghost Calligrapher to sign or edit it - it stays in this browser">Open in Ghost Calligrapher</button><button type="button" class="btn pri" data-a="pdf">Download PDF</button><button type="button" class="btn" data-a="close" aria-label="Close the document builder">Close</button></div>' +
      '<nav class="mb-nav" aria-label="Documents"></nav><div class="mb-form"></div><div class="mb-prev"><div class="fitbar" id="mtBfit"></div><div class="pe" id="mtBpe" hidden>Editing on the page - click into the document and type. Print and Download PDF use your edits. Changing the form afterwards rebuilds the page.</div><iframe title="Document preview" id="mtBframe"></iframe></div></div>';
    document.body.appendChild(w);
    wire(w);
    /* 57.10: the signature maker loads with the builder; a signature made, renamed or deleted updates the form and the page */
    needSign().then(function (ok) { if (ok && $('mtB')) { try { renderForm(); refresh(true); } catch (e) {} } });
    document.addEventListener('mtsign:change', function () { if ($('mtB') && !$('mtB').hidden) { renderForm(); refresh(true); } });
  }
  function renderNav() { var n = document.querySelector('#mtB .mb-nav'); n.innerHTML = ORDER.map(function (k) { return '<button type="button" data-a="nav" data-k="' + k + '" aria-current="' + (k === cur) + '">' + B[k].label + '<small>' + B[k].sub + '</small></button>'; }).join('') + 
      (window.V14 && V14.__mtbOrig && (cur === 'addendum' || cur === 'lease') ? '<button type="button" data-a="classic">Classic ' + (cur === 'addendum' ? 'addendum' : 'lease') + ' form<small>The earlier Loan Suite form</small></button>' : ''); $('mtBsub').textContent = ' · ' + B[cur].label; fillFromMenu();
    var pe = document.querySelector('#mtB [data-a="pageEdit"]'); if (pe) { pe.disabled = cur === 'voe'; pe.title = cur === 'voe' ? 'A VOE request is filled in from the form - Parts II to IV stay blank for the employer' : 'Type straight onto the document before printing'; } }
  function renderForm() {
    var f = document.querySelector('#mtB .mb-form'), ae = document.activeElement, key = ae && f.contains(ae) ? ['b', 'k', 'list', 'i', 'f', 'cond', 'vj', 'jf'].map(function (a) { return ae.getAttribute('data-' + a) || ''; }).join('|') : '', st = f.scrollTop;
    f.innerHTML = B[cur].form() + sigForm(cur);
    f.scrollTop = st;
    if (key) { var el = Array.prototype.filter.call(f.querySelectorAll('input,select,textarea'), function (x) { return ['b', 'k', 'list', 'i', 'f', 'cond', 'vj', 'jf'].map(function (a) { return x.getAttribute('data-' + a) || ''; }).join('|') === key; })[0]; if (el) { el.focus(); try { if (el.setSelectionRange && el.type === 'text') el.setSelectionRange(el.value.length, el.value.length); } catch (e) {} } }
    if (B[cur].side) B[cur].side();
    if (cur === 'commit') condInd();
    restoreStatus();
    if (window.MTAddr) [].forEach.call(f.querySelectorAll('[data-addr],[data-addr-line],[data-addr-pair],[data-addr-item]'), function (el) { MTAddr.attach(el, {onPick: function (a) { addrPick(el, a); }}); });
  }
  /* an address suggestion picked in a builder fills that builder's fields */
  function addrPick(el, a) {
    var b = el.getAttribute('data-b'), s = drafts[b]; if (!s) return;
    if (el.hasAttribute('data-addr-item')) { var it = s[el.getAttribute('data-list')][+el.getAttribute('data-i')]; it.addr = a.street; it.city = a.city; it.state = a.stateAbbr; it.zip = a.zip; }
    else if (el.hasAttribute('data-addr')) { var p = el.getAttribute('data-addr') || ''; s[p + 'address'] = a.street; s[p + 'city'] = a.city; s[p + 'state'] = a.state; s[p + 'zip'] = a.zip; s[p + 'county'] = a.county; if (b === 'addendum') B.addendum.sync(s); }
    else { var v = el.hasAttribute('data-addr-pair') ? a.street : a.line, row = null;
      if (el.hasAttribute('data-list')) { var arr = s[el.getAttribute('data-list')], i = +el.getAttribute('data-i'), f = el.getAttribute('data-f'); if (typeof arr[i] !== 'object') arr[i] = {name: arr[i] || ''}; row = arr[i]; row[f] = v; } else s[el.getAttribute('data-k')] = v;
      if (el.hasAttribute('data-addr-pair')) (row || s)[el.getAttribute('data-addr-pair')] = a.cityLine; }
    persist(); renderForm(); refresh(true);
  }
  /* ---------------------------------------------------- preview rendering
     A change rebuilds the preview after a short pause; Print and Download PDF first flush any pending rebuild and wait for
     the new page, so an edit made just before exporting is always in the output (56.6). */
  var rT = 0, rendering = false, waiters = [];
  function settle() { if (rT || rendering) return; var w = waiters; waiters = []; w.forEach(function (f) { f(); }); }
  function render() {
    rT = 0; var fr = $('mtBframe'); if (!fr) return settle();
    if (editing) { editDirty = true; if (B[cur].side) B[cur].side(); return settle(); }
    var y = 0; try { y = fr.contentWindow.scrollY; } catch (e) {}
    /* 57.8: a layout that throws, or a preview that never finishes loading, no longer leaves Print / PDF waiting forever */
    /* 57.42: the Signatures list follows the page - a name typed in that adds or changes a signature line is listed (with its x) at once */
    try { var sf = $('mtBsigs'); if (sf && !sf.contains(document.activeElement) && sigSpots(B[cur].rawDoc(drafts[cur])).join('') !== sf.getAttribute('data-key')) { var tmp = document.createElement('div'); tmp.innerHTML = sigForm(cur); if (tmp.firstChild) sf.parentNode.replaceChild(tmp.firstChild, sf); } } catch (e) {}
    var html; try { html = B[cur].doc(drafts[cur]); } catch (e) { html = '<!doctype html><body style="font:14px system-ui;padding:30px;color:#a00">This document could not be drawn (' + esc(e && e.message || e) + '). Check the last field you changed.</body>'; try { console.error(e); } catch (e2) {} }
    rendering = true; clearTimeout(render.guard);
    render.guard = setTimeout(function () { if (rendering) { rendering = false; settle(); } }, 8000);
    fr.onload = function () { clearTimeout(render.guard); try { fit(true); fr.contentWindow.scrollTo(0, y); } catch (e) {} try { sigDrag(fr); } catch (e) {} rendering = false; settle(); };
    fr.srcdoc = html;
    try { if (B[cur].side) B[cur].side(); } catch (e) { try { console.error(e); } catch (e2) {} }
  }
  function refresh(now) { clearTimeout(rT); rT = setTimeout(render, now ? 0 : 180); }
  function ready() { return new Promise(function (res) { waiters.push(res); if (rT) { clearTimeout(rT); render(); } else settle(); }); }
  /* the preview is zoomed to fit the pane; printing and the PDF use the full page size */
  function fit(layout) { var fr = $('mtBframe'); if (!fr || !fr.contentDocument || !fr.contentDocument.body) return; var b = fr.contentDocument.body; b.style.zoom = ''; if (layout) layoutPages(fr.contentDocument); var z = Math.min(1, (fr.clientWidth - 28) / 816); b.style.zoom = z > 0 ? z : 1; }

  /* ---------------------------------------------------- page layout
     Layout:  "fit"   - fit on one page: narrower margins, then the text is scaled evenly down to a readable minimum; a
                         document that still does not fit is set out on proper pages instead of being cut.
              "pages" - proper spacing: the document flows onto as many pages as it needs. Pages break between blocks
                         (paragraphs, table rows with the header repeated, list items with numbering continued, signature
                         lines), headings stay with what follows, and every page keeps its margins.
     Margins: the document's own, or narrow / normal / wide on every side. */
  var LAYOUT_KEY = 'mt.builder.layout', MARGIN_KEY = 'mt.builder.margin', MIN_SCALE = .66, PAGE_H = 1056;
  var MARGINS = {doc: null, narrow: .5, normal: .75, wide: 1};
  function pref(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }
  function layoutMode() { var v = pref(LAYOUT_KEY, ''); if (!v) { try { if (localStorage.getItem('mt.builder.fit') === '0') v = 'pages'; } catch (e) {} } return v === 'pages' ? 'pages' : 'fit'; }
  function marginKey() { var v = pref(MARGIN_KEY, 'doc'); return MARGINS.hasOwnProperty(v) ? v : 'doc'; }
  function savePref(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { say('This browser would not save the page-layout choice; it applies until the page is reloaded.'); return false; } }
  function padOf(doc, pg) { var cs = doc.defaultView.getComputedStyle(pg); return {t: parseFloat(cs.paddingTop), b: parseFloat(cs.paddingBottom), r: parseFloat(cs.paddingRight)}; }
  function applyMargin(pg, inch) {
    if (inch == null) return; pg.style.setProperty('padding', inch + 'in', 'important');
    /* full-bleed colour headers sit in the margin: move them with it */
    [].forEach.call(pg.querySelectorAll('.hd.m, .ph.m'), function (h) { h.style.setProperty('margin', '-' + inch + 'in -' + inch + 'in 14px', 'important'); });
  }
  var SPLIT_GRID = /\b(sigs|sgs|sig2|sgg|sg2|rs|list|wd)\b/;
  function hasOwnText(n) { return [].some.call(n.childNodes, function (c) { return c.nodeType === 3 && c.textContent.trim(); }); }
  /* break the page's content into placeable blocks, remembering the containers each block sits in */
  function units(node, chain, out, view) {
    if (node.nodeType === 3) { if (node.textContent.trim()) out.push({node: node, chain: chain}); return; }
    if (node.nodeType !== 1) return;
    var tag = node.tagName, kids = node.children;
    if (tag === 'TABLE' && node.rows.length > 2) {
      [].forEach.call(kids, function (sec) { if (sec.tagName === 'TBODY' || sec.tagName === 'TFOOT') [].forEach.call(sec.children, function (tr) { out.push({node: tr, chain: chain.concat([node, sec])}); }); });
      return;
    }
    if ((tag === 'OL' || tag === 'UL') && kids.length > 1) { [].forEach.call(kids, function (li, i) { li.__idx = i; out.push({node: li, chain: chain.concat([node])}); }); return; }
    if ((tag === 'DIV' || tag === 'SECTION') && kids.length > 1 && !hasOwnText(node)) {
      var disp = view.getComputedStyle(node).display;
      if (disp === 'block' || (disp === 'grid' && SPLIT_GRID.test(node.className))) { [].forEach.call(node.childNodes, function (c) { units(c, chain.concat([node]), out, view); }); return; }
    }
    out.push({node: node, chain: chain});
  }
  function isHeading(n) {
    if (n.nodeType !== 1) return false; var t = n.tagName, txt = (n.textContent || '').trim();
    if (/^H[1-6]$/.test(t)) return true;
    if (t === 'TR') return /\b(s|gh|hh)\b/.test(n.className);
    if (t === 'P') return /\b(sh|dh|lead)\b/.test(n.className) || (n.children.length === 1 && /^(B|STRONG)$/.test(n.children[0].tagName) && n.children[0].textContent.trim() === txt && txt.length < 90);
    return false;
  }
  function emptyHolder(k) { if (k.tagName === 'TABLE') return !k.querySelector('tbody tr, tfoot tr'); if (k.tagName === 'TBODY' || k.tagName === 'TFOOT') return !k.children.length; return !k.children.length && !(k.textContent || '').trim(); }
  function paginate(doc, pg, inch) {
    var w = pg.querySelector(':scope > .fitw'); if (!w) return [pg];
    var list = []; [].slice.call(w.childNodes).forEach(function (c) { units(c, [], list, doc.defaultView); });
    var pages = [], page, pw, map, avail, placed;
    var newPage = function () {
      page = pg.cloneNode(false); page.classList.add('paged'); page.removeAttribute('style'); applyMargin(page, inch);
      pw = w.cloneNode(false); pw.removeAttribute('style'); page.appendChild(pw);
      pg.parentNode.insertBefore(page, pg); pages.push(page); map = new Map(); placed = [];
      var p = padOf(doc, page); avail = PAGE_H - p.t - p.b - 4;
    };
    var holder = function (chain) {
      var parent = pw;
      chain.forEach(function (c) {
        var k = map.get(c);
        if (!k) { k = c.cloneNode(false); if (c.tagName === 'TABLE') [].forEach.call(c.children, function (x) { if (/^(THEAD|CAPTION|COLGROUP)$/.test(x.tagName)) k.appendChild(x.cloneNode(true)); }); parent.appendChild(k); map.set(c, k); }
        parent = k;
      });
      return parent;
    };
    var put = function (u) {
      var h = holder(u.chain);
      if (u.node.tagName === 'LI' && h.tagName === 'OL' && !h.children.length) h.setAttribute('start', (+(u.chain[u.chain.length - 1].getAttribute('start')) || 1) + (u.node.__idx || 0));
      h.appendChild(u.node); placed.push(u);
    };
    var take = function (u) { var h = u.node.parentNode; u.node.remove(); placed.pop(); while (h && h !== pw && emptyHolder(h)) { var up = h.parentNode; map.forEach(function (v, k) { if (v === h) map.delete(k); }); h.remove(); h = up; } };
    newPage();
    list.forEach(function (u) {
      put(u);
      if (pw.scrollHeight > avail && placed.length > 1) {
        take(u);
        var carry = [];
        while (placed.length > 1 && isHeading(placed[placed.length - 1].node)) { var last = placed[placed.length - 1]; take(last); carry.unshift(last); }
        newPage(); carry.forEach(put); put(u);
      }
    });
    pg.remove();
    return pages;
  }
  function layoutPages(doc) {
    var mode = layoutMode(), mk = marginKey(), inch = MARGINS[mk], res = {mode: mode, pages: 0, scaled: 1, tooLong: false, oversize: false};
    [].forEach.call(doc.querySelectorAll('.pgno'), function (x) { x.remove(); });
    [].slice.call(doc.querySelectorAll('.pg')).forEach(function (pg) {
      var w = pg.querySelector(':scope > .fitw'); if (!w) { res.pages++; return; }
      if (pg.classList.contains('paged')) { res.pages++; return; }
      pg.classList.remove('fitted', 'fitc'); w.style.transform = ''; w.style.width = ''; applyMargin(pg, inch);
      var avail = function () { var p = padOf(doc, pg); return PAGE_H - p.t - p.b - 4; };
      if (w.scrollHeight <= avail()) { res.pages++; return; }
      if (mode === 'fit') {
        if (inch == null) pg.classList.add('fitc');
        var a = avail(), h = w.scrollHeight;
        if (h <= a) { pg.classList.add('fitted'); res.pages++; return; }
        var z = a / h;
        for (var k = 0; k < 8 && z >= MIN_SCALE - .05; k++) { w.style.width = (100 / z) + '%'; w.style.transform = 'scale(' + z + ')'; h = w.scrollHeight; if (h * z <= a) break; z = Math.min(z - .005, a / h); }
        if (z >= MIN_SCALE && w.scrollHeight * z <= a + 1) { pg.classList.add('fitted'); res.scaled = Math.min(res.scaled, z); res.pages++; return; }
        pg.classList.remove('fitc'); w.style.transform = ''; w.style.width = ''; applyMargin(pg, inch); res.tooLong = true;
      }
      var made = paginate(doc, pg, inch == null && mode === 'fit' ? null : inch);
      res.pages += made.length;
      made.forEach(function (p) { if (p.scrollHeight > PAGE_H + 2) res.oversize = true; });
    });
    /* page numbers once a document runs past one page */
    var all = doc.querySelectorAll('.pg'), num = [].filter.call(all, function (p) { return !p.matches('.v5pg,.v5cv'); });   /* 57.46: a VOE form carries no page number, as on the printed form */
    if (num.length > 1) num.forEach(function (p, i) { var d = doc.createElement('div'); d.className = 'pgno'; d.textContent = 'Page ' + (i + 1) + ' of ' + num.length; var pad = padOf(doc, p); d.style.bottom = Math.max(14, pad.b / 2 - 6) + 'px'; d.style.right = Math.max(24, pad.r) + 'px'; p.appendChild(d); });
    /* a line every page carries, such as tenant initials on a lease */
    [].forEach.call(doc.querySelectorAll('.pgini'), function (x) { x.remove(); });
    var ini = doc.querySelector('[data-ini]');
    if (ini) [].forEach.call(all, function (p) { var d = doc.createElement('div'); d.className = 'pgno pgini'; d.textContent = ini.getAttribute('data-ini'); var pad = padOf(doc, p); d.style.bottom = Math.max(14, pad.b / 2 - 6) + 'px'; d.style.left = Math.max(24, pad.l) + 'px'; d.style.right = 'auto'; p.appendChild(d); });
    res.pages = all.length;
    var bar = $('mtBfit');
    if (bar) {
      var opt = function (v, l, sel) { return '<option value="' + v + '"' + (v === sel ? ' selected' : '') + '>' + l + '</option>'; };
      var msg = mode === 'fit' ? (res.tooLong ? 'Too long for one page at a readable size - set out on ' + res.pages + ' pages with full margins instead of being cut.' : res.scaled < .999 ? 'Fits on one page (text at ' + Math.round(res.scaled * 100) + '%).' : res.pages > 1 ? res.pages + ' pages.' : 'Fits on one page.')
        : res.pages + (res.pages === 1 ? ' page' : ' pages') + ' - breaks fall between paragraphs, table rows and signature lines.';
      if (res.oversize) msg += ' One block is taller than a page and will continue on the next sheet - shorten it or choose Fit on one page.';
      bar.className = 'fitbar' + (res.tooLong || res.oversize ? ' warn' : '');
      bar.innerHTML = '<label>Layout <select data-a="layoutSel" aria-label="Page layout">' + opt('fit', 'Fit on one page', mode) + opt('pages', 'Proper spacing - as many pages as needed', mode) + '</select></label>' +
        '<label>Margins <select data-a="marginSel" aria-label="Page margins">' + opt('doc', 'Document default', mk) + opt('narrow', 'Narrow - 0.5 in', mk) + opt('normal', 'Normal - 0.75 in', mk) + opt('wide', 'Wide - 1 in', mk) + '</select></label><span>' + msg + '</span>';
    }
    return res;
  }
  function unfit(fn) { var fr = $('mtBframe'), b = fr && fr.contentDocument && fr.contentDocument.body, z = b ? b.style.zoom : ''; if (b) b.style.zoom = ''; var r = fn(); var done = function () { if (b) b.style.zoom = z; }; if (r && r.then) r.then(done, done); else setTimeout(done, 400); return r; }
  window.addEventListener('resize', function () { if ($('mtB') && $('mtB').classList.contains('open')) fit(false); });
  function setVal(t, ev) {
    if (t.hasAttribute('data-vj')) return voeSet(t);
    var b = t.getAttribute('data-b'), v = t.type === 'checkbox' ? t.checked : t.value;
    if (t.hasAttribute('data-cond')) { var c = drafts.commit.conditions.filter(function (x) { return x.id === t.getAttribute('data-cond'); })[0]; if (c) { c[t.getAttribute('data-f')] = v; if (t.getAttribute('data-f') === 'stage') c.group = stageGroup(v); var cf = t.getAttribute('data-f'); if (cf === 'group' || cf === 'stage') { persist(); renderForm(); } else if (cf === 'on' || cf === 'done' || cf === 'internal') condLive(); } persist(); refresh(); return; }
    if (!b || !drafts[b]) return;
    /* lease sections: included or not, a new heading, new wording */
    if (t.hasAttribute('data-sec')) {
      var cf = leaseCfg(drafts[b]), sk = t.getAttribute('data-sec'), sf = t.getAttribute('data-sf');
      if (sf === 'on') { cf.off[sk] = !v; var row = t.closest('.secr'); if (row) row.classList.toggle('off', !v); }
      else if (sf === 'h') { if (String(v).trim()) cf.h[sk] = v; else delete cf.h[sk]; }
      else cf.tx[sk] = v;
      persist(); scheduleVersion(b); refresh(); return;
    }
    if (t.hasAttribute('data-over')) { var s0 = drafts[b]; s0.over = s0.over || {}; s0.over[t.getAttribute('data-over')] = v; persist(); refresh(); return; }
    if (t.hasAttribute('data-list') && !t.hasAttribute('data-i')) { var obj = t.getAttribute('data-list').split('.').reduce(function (o, k) { return o && o[k]; }, drafts[b]); if (obj) { obj[t.getAttribute('data-f')] = v; persist(); scheduleVersion(b); refresh(); if (B[b].side) B[b].side(); } return; }
    if (t.hasAttribute('data-list')) { var arr = t.getAttribute('data-list').split('.').reduce(function (o, k) { return o && o[k]; }, drafts[b]), i = +t.getAttribute('data-i'), f = t.getAttribute('data-f');
      if (f) { if (typeof arr[i] !== 'object') arr[i] = {name: arr[i] || ''}; arr[i][f] = v; if (t.type === 'checkbox' && v) { if (f === 'subj') arr[i].noAddr = false; if (f === 'noAddr') arr[i].subj = false; } } else arr[i] = v; persist(); refresh(); if (t.type === 'checkbox') renderForm(); else if (B[b].side) B[b].side(); return; }
    var k = t.getAttribute('data-k'), s = drafts[b]; s[k] = v;
    if (b === 'commit' || b === 'cpa' || b === 'lox' || b === 'voe') profileSave(k, v);
    if (b === 'addendum') {
      if (k === 'concPct') s.concDrv = 'pct'; else if (k === 'concAmt') s.concDrv = 'amt';
      if (k === 'toPrice') s.priceManual = String(v).trim() !== '';
      B.addendum.sync(s);
    }
    if (b === 'estimate' && k === 'drawCustom' && v && !(s.drawList || []).length) { var nd = Math.min(50, Math.max(1, Math.round(N(s.draws) || 1))); s.drawList = []; for (var di = 1; di <= nd; di++) s.drawList.push({label: 'Draw ' + di + (di === nd ? ' (final, on completion and inspection)' : ''), pct: ''}); }
    if (b === 'mi' && k === 'renoProgram') drafts.mi.feePerDraw = v === '203k' ? 375 : 150;
    /* a fixed lease term runs from the start date to the day before the same date N months later (1 year from 3/1/2026 ends 2/28/2027) */
    if (b === 'lease') {
      if (k === 'end' && t.getAttribute('data-fdate') && s.termLen !== 'custom' && document.activeElement === t) { s.termLen = 'custom'; var tl = document.querySelector('#mtB select[data-k="termLen"]'); if (tl) tl.value = 'custom'; }
      if ((k === 'termLen' || k === 'start' || k === 'leaseType') && s.leaseType === 'fixed' && /^\d+$/.test(String(s.termLen || '12'))) {
        var sd = parseDate(s.start); if (sd) { var ed = shiftDate(shiftDate(sd, +(s.termLen || 12), 'm'), -1, 'd'); s.end = dateFromPicker(iso(ed)); var ee = document.querySelector('#mtB [data-b="lease"][data-k="end"]'); if (ee && ee !== document.activeElement) ee.value = s.end; }
      }
    }
    /* 57.56: switching the statement to typed taxes starts from the worked-out ones, so they are edited rather than typed from nothing */
    if (b === 'pay' && k === 'taxMode' && v === 'manual' && !(s.taxLines || []).length) { s.taxMode = 'auto'; s.taxLines = B.pay.calc(s).taxes.map(function (t) { return {label: t.lbl, amt: t.amt.toFixed(2), ytd: ''}; }); s.taxMode = 'manual'; }
    if (b === 'gift' && k === 'type') { var gd = giftDefaults(v); for (var gk in gd) s[gk] = gd[gk]; s.upTo = v === 'conv'; }
    persist(); scheduleVersion(b);
    if (RERENDER[k] && (t.tagName === 'SELECT' || t.type === 'checkbox')) renderForm(); else if (B[b].side) B[b].side();
    refresh();
  }
  /* v57: rows copied from Excel or Google Sheets and pasted into a line of a list become one line each. Text cells fill the
     label / trade and description, number cells fill the amounts; a header row (no numbers) is skipped. */
  var ROW_LISTS = {items: 1, income: 1, cogs: 1, expenses: 1, earn: 1, post: 1, drawList: 1};
  function isMoneyCell(c) { return /^\(?-?\$?\s?[\d,]*\.?\d+\)?%?$/.test(String(c).replace(/\s/g, '')) && /\d/.test(c); }
  function moneyOf(c) { var neg = /^\(.*\)$|^-/.test(String(c).trim()); var n = N(String(c).replace(/[()$,%\s-]/g, '')); return neg ? -n : n; }
  function pasteRows(e) {
    var t = e.target; if (!t || !t.hasAttribute || !t.hasAttribute('data-list') || !t.hasAttribute('data-i')) return;
    var L = t.getAttribute('data-list'), kind = /^lines\./.test(L) ? 'lines' : L; if (!ROW_LISTS[kind] && kind !== 'lines') return;
    var txt = e.clipboardData && e.clipboardData.getData('text/plain'); if (!txt) return;
    var rows = txt.replace(/\r/g, '').split('\n').map(function (r) { return r.split('\t').map(function (c) { return c.trim(); }); }).filter(function (r) { return r.some(Boolean); });
    if (!rows.length || (rows.length === 1 && rows[0].length < 2)) return;              /* one plain value: paste as usual */
    if (rows.length > 1 && !rows[0].some(isMoneyCell) && rows.slice(1).some(function (r) { return r.some(isMoneyCell); })) rows.shift();   /* header row */
    var b = t.getAttribute('data-b'), arr = L.split('.').reduce(function (o, k) { return o && o[k]; }, drafts[b]), i = +t.getAttribute('data-i'); if (!Array.isArray(arr)) return;
    e.preventDefault();
    var made = rows.map(function (r) {
      var text = r.filter(function (c) { return c && !isMoneyCell(c); }), nums = r.filter(isMoneyCell).map(moneyOf);
      if (kind === 'items') return {trade: text[0] || '', desc: text.slice(1).join(' - '), qty: '', unit: '', labor: nums.length ? String(nums[0]) : '', materials: nums.length > 1 ? String(nums[1]) : ''};
      if (kind === 'drawList') return {label: text.join(' - '), pct: nums.length ? String(nums[nums.length - 1]) : ''};
      return {label: text.join(' - '), amt: nums.length ? String(nums[nums.length - 1]) : ''};
    });
    var cur = arr[i], empty = !cur || Object.keys(cur).every(function (k) { return !String(cur[k] == null ? '' : cur[k]).trim(); });
    Array.prototype.splice.apply(arr, [empty ? i : i + 1, empty ? 1 : 0].concat(made));
    persist(); scheduleVersion(b); renderForm(); refresh(); if (B[b].side) B[b].side();
    say(made.length + ' line' + (made.length > 1 ? 's' : '') + ' pasted from the spreadsheet - check each one.');
  }
  function wire(w) {
    w.addEventListener('paste', pasteRows);
    w.addEventListener('input', function (e) { if (e.target.getAttribute('data-a') === 'esigTxt') return esigSet(e.target); if (e.target.matches('input:not([type=checkbox]):not([type=file]):not(.pk):not(#mtBpreset),textarea')) setVal(e.target, e); });
    w.addEventListener('change', function (e) {
      var t = e.target, a = t.getAttribute('data-a');
      if (t.type === 'file') { var fls = Array.prototype.slice.call(t.files || []), fl = fls[0]; t.value = ''; if (fl) { if (a === 'logo') loadLogo(t.getAttribute('data-b'), fl); else readInto(a, fls.length > 1 ? fls : fl); } return; }
      /* the calendar fills the typed date box next to it */
      if (t.classList.contains('pk')) { var box = t.parentNode.querySelector('input[data-fdate]'); if (box && t.value) { box.value = dateFromPicker(t.value); setVal(box); } return; }
      if (t.id === 'mtBpreset') return;
      if (a === 'condCat') return condAct(a, t);
      if (a === 'esig' || a === 'esigDate' || a === 'esigOpt') return esigSet(t);
      if (t.hasAttribute('data-fdate')) { var rd = relDate(t.value); if (rd) { t.value = dateFromPicker(iso(rd)); setVal(t); } return; }
      if (a === 'fillFrom') { var fv = t.value; t.value = ''; refillFrom(fv); fillFromMenu(); return; }
      if (a === 'layoutSel' || a === 'marginSel') { savePref(a === 'layoutSel' ? LAYOUT_KEY : MARGIN_KEY, t.value); if (a === 'layoutSel' && t.value === 'pages') savePref('mt.builder.fit', '0'); pageEdit(false); refresh(true); return; }
      if (t.matches('select,input[type=checkbox]')) setVal(t, e);
    });
    w.addEventListener('click', function (e) {
      var t = e.target.closest('[data-a]'); if (!t || t.tagName === 'INPUT' || t.tagName === 'SELECT') return; var a = t.getAttribute('data-a');
      if (a === 'close') return close();
      if (a === 'voeLender' || a === 'voeChkClear' || a === 'voeAppClear' || a === 'voeCalc' || a === 'voeCalcAdd' || a === 'voeCalcRm' || a === 'voeToCalc' || a === 'voeFromCalc' || a === 'voeRec' || a === 'voeSent' || a === 'voeMail') return voeAct(a, t.getAttribute('data-i'));
      if (a === 'pick') { var pk = t.parentNode.querySelector('input.pk'), tx = t.parentNode.querySelector('input[data-fdate]'), d0 = parseDate(tx && tx.value); pk.value = d0 ? iso(d0) : ''; try { pk.showPicker(); } catch (x) { pk.style.pointerEvents = 'auto'; pk.focus(); pk.click(); } return; }
      if (a === 'pageEdit') return pageEdit(!editing);
      if (a === 'addrToggle') { if (window.MTAddr) MTAddr.setOff(!MTAddr.isOff()); renderForm(); return; }
      if (a === 'nav') { pageEdit(false); saveVersion(cur, 'Switched documents'); cur = t.getAttribute('data-k'); ensure(cur); renderNav(); renderForm(); refresh(true); return; }
      if (a === 'classic') { close(); V14.__mtbOrig.call(V14, cur === 'addendum' ? 'v14AddModal' : 'v14LeaseModal'); return; }
      if (a === 'versions') { var vm = $('mtBvmenu'); if (vm.hidden) { versionMenu(); vm.hidden = false; t.setAttribute('aria-expanded', 'true'); var fb = vm.querySelector('button'); if (fb) fb.focus(); } else { vm.hidden = true; t.setAttribute('aria-expanded', 'false'); } return; }
      if (a === 'vrestore') { $('mtBvmenu').hidden = true; return restoreVersion(+t.getAttribute('data-i')); }
      if (a === 'vsave') { $('mtBvmenu').hidden = true; if (saveVersion(cur, 'Saved by you')) say('Version saved.'); else say('Nothing has changed since the last saved version.'); return; }
      if (a === 'reset') { if (!confirm('Start this ' + B[cur].label.toLowerCase() + ' over from the loan file? Your changes to it are cleared (the current version is kept under Versions).')) return; saveVersion(cur, 'Before starting over'); pageEdit(false); drafts[cur] = B[cur].init(); persist(); renderForm(); refresh(true); return; }
      if (a === 'print') { saveVersion(cur, 'Printed'); ready().then(function () { var fr = $('mtBframe'); unfit(function () { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (x) {} }); }); return; }
      if (a === 'pdf') { saveVersion(cur, 'Saved as PDF'); ready().then(function () { unfit(pdf); }); return; }
      if (a === 'ghost') {
        if (ghostReady && Date.now() - ghostReady.t < 120000) { window.open(ghostReady.url, '_blank', 'noopener'); ghostBtn(''); return; }
        /* the tab opens now, inside the click, so a popup blocker lets it through; it goes to Ghost once the PDF is built */
        var gw = null; try { gw = window.open('', '_blank'); if (gw) { gw.opener = null; gw.document.title = 'Opening Ghost Calligrapher'; gw.document.body.innerHTML = '<p style="font:16px system-ui,sans-serif;padding:24px;color:#333">Building the PDF for Ghost Calligrapher...</p>'; } } catch (x) {}
        saveVersion(cur, 'Opened in Ghost Calligrapher'); ready().then(function () { unfit(function () { return pdf(gw || true); }); }); return;
      }
      if (a === 'secEdit' || a === 'secAll' || a === 'secReset' || a === 'secResetOne') {
        var ls = drafts.lease, lc = leaseCfg(ls), lk = t.getAttribute('data-k'), lid = (ls.style || 'standard') + ':' + lk;
        if (a === 'secEdit') { secOpen[lid] = !secOpen[lid]; var ed = t.closest('.secr').querySelector('.sece'); ed.hidden = !secOpen[lid]; t.textContent = secOpen[lid] ? 'Done' : 'Edit'; t.setAttribute('aria-expanded', String(!!secOpen[lid]));
          /* the wording box shows the current text when it has not been reworded */
          var ta = ed.querySelector('textarea'); if (ta && lc.tx[lk] == null) { var x0 = B.lease.sections(ls).filter(function (x) { return x.k === lk; })[0]; if (x0) ta.value = plainOf((x0.lead ? '<p>' + x0.lead + '</p>' : '') + (x0.html || '')); } return; }
        if (a === 'secAll') { var on = t.getAttribute('data-v') === '1'; B.lease.sections(ls).forEach(function (x) { lc.off[x.k] = !on; }); }
        if (a === 'secReset') { if (!confirm('Put back the standard heading and wording of every section? Sections you left out stay out.')) return; lc.tx = {}; lc.h = {}; }
        if (a === 'secResetOne') { delete lc.tx[lk]; delete lc.h[lk]; }
        persist(); scheduleVersion('lease'); renderForm(); refresh(); return;
      }
      if (a === 'add') { var b = t.getAttribute('data-b'), L = t.getAttribute('data-list'), arr = drafts[b][L] = drafts[b][L] || []; arr.push(L === 'reqs' && b === 'voe' ? voeReq() : L === 'secAdd' ? {h: '', t: ''} : L === 'drawList' ? {label: '', pct: ''} : L === 'items' ? {trade: '', desc: '', qty: '', unit: '', labor: '', materials: ''} : (L === 'custom' || L === 'extra') ? '' : L === 'donors' ? {name: '', relationship: '', addr: '', city: '', state: '', zip: '', phone: '', email: ''} : LOX_COLS[L] ? LOX_COLS[L].reduce(function (o, c) { o[c[0]] = ''; return o; }, {}) : L === 'borrowers' && b === 'gift' ? {name: '', addr: '', phone: ''} : (L === 'earn' || L === 'post') ? {label: '', amt: ''} : (L === 'benefits' && b === 'pay') ? {label: '', amt: '', ytd: '', tax: false} : (L === 'timeOff' && b === 'pay') ? {label: '', start: '', earned: '', taken: '', adj: '', end: ''} : (L === 'deposits' && b === 'pay') ? {type: 'Checking', last4: '', amt: ''} : (L === 'taxLines' && b === 'pay') ? {label: '', amt: '', ytd: ''} : (L === 'income' || L === 'cogs' || L === 'expenses') ? {label: L === 'expenses' ? (PL_EXP.filter(function (x) { return !arr.some(function (r) { return r.label === x; }); })[0] || 'Other') : '', amt: ''} : {name: ''}); persist(); renderForm(); refresh(); return; }
      if (a === 'rm') { var b2 = t.getAttribute('data-b'), L2 = t.getAttribute('data-list'); drafts[b2][L2].splice(+t.getAttribute('data-i'), 1); persist(); renderForm(); refresh(); return; }
      if (a === 'psearch') return psearch(t.getAttribute('data-b'), t.getAttribute('data-p') || '');
      if (a === 'ppick') return ppick(t.getAttribute('data-b'), t.getAttribute('data-p') || '', +t.getAttribute('data-i'));
      if (a === 'pfile') return pfile(t.getAttribute('data-b'), t.getAttribute('data-p') || '');
      if (a === 'pgoogle') { var s = drafts[t.getAttribute('data-b')], p = t.getAttribute('data-p') || ''; window.open('https://www.google.com/search?q=' + encodeURIComponent(addrOf(s, p)), '_blank', 'noopener'); return; }
      if (a === 'priceCalc') { drafts.addendum.priceManual = false; B.addendum.sync(drafts.addendum); persist(); renderForm(); refresh(); return; }
      if (a === 'overReset') { var ad = drafts.addendum; if (ad.over) delete ad.over[t.getAttribute('data-key')]; persist(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); B.addendum.wording(); refresh(); return; }
      if (a === 'concUse') return B.addendum.concUse();
      if (a === 'concLoan') return B.addendum.concLoan();
      if (a === 'estPreset' || a === 'estPresetAdd') { var ps = $('mtBpreset'); if (!ps || !ps.value) { if (ps) ps.focus(); return; } return B.estimate.preset(ps.value, a === 'estPresetAdd'); }
      if (a === 'estSplit' || a === 'estSplitAdd') {
        var es = drafts.estimate, lpct = Math.max(0, Math.min(100, N(es.laborPct) || 65)) / 100, sp = function (tot) { var l = Math.round(tot * lpct * 100) / 100; return {labor: l.toFixed(2), materials: (Math.round((tot - l) * 100) / 100).toFixed(2)}; };
        if (a === 'estSplit') { var nsp = 0; (es.items || []).forEach(function (i) { var tot = N(i.labor) + N(i.materials); if (tot > 0) { var r = sp(tot); i.labor = r.labor; i.materials = r.materials; nsp++; } }); say(nsp + ' line' + (nsp === 1 ? '' : 's') + ' re-split: ' + Math.round(lpct * 100) + '% labor, ' + Math.round((1 - lpct) * 100) + '% materials.'); }
        else { var tt = N(es.splitTotal); if (!tt) { say('Enter the lump-sum total first.'); return; } var r2 = sp(tt), blank = (es.items || []).filter(function (i) { return !N(i.labor) && !N(i.materials) && !String(i.desc || '').trim(); })[0]; var it = blank || {trade: '', desc: '', qty: '', unit: '', labor: '', materials: ''}; it.trade = es.splitTrade || it.trade || 'General construction'; it.labor = r2.labor; it.materials = r2.materials; if (!blank) es.items.push(it); es.splitTotal = ''; say('Added ' + usd(tt) + ': labor ' + usd(r2.labor) + ', materials ' + usd(r2.materials) + '.'); }
        persist(); scheduleVersion('estimate'); renderForm(); refresh(); return;
      }
      if (a === 'estUse') { var c = B.estimate.calc(drafts.estimate); sendLoan([['reno.baseCost', c.sub + c.ohp + c.tax], ['reno.permits', c.permits]], 'Contractor estimate'); return; }
      if (a === 'leaseRent') { if (N(drafts.lease.rent)) sendLoan([['rental.mainUnit.gross', N(drafts.lease.rent)]], 'Lease'); return; }
      if (a === 'plUse') return plUse();
      if (a === 'payToCalc') return payToCalc();
      if (a === 'schcPull') return schcPull();
      if (a === 'leAdd') { drafts.le.lines[t.getAttribute('data-k')].push({label: '', amt: ''}); persist(); renderForm(); refresh(); return; }
      if (a === 'leRm') { drafts.le.lines[t.getAttribute('data-k')].splice(+t.getAttribute('data-i'), 1); persist(); renderForm(); refresh(); return; }
      if (a === 'logoRm') { var lb = t.getAttribute('data-b'); drafts[lb].logo = ''; persist(); renderForm(); refresh(true); return; }
      if (a === 'logoReuse') { var lb2 = t.getAttribute('data-b'); drafts[lb2].logo = savedLogo(); drafts[lb2].logoSize = drafts[lb2].logoSize || '52'; persist(); renderForm(); refresh(true); return; }
      if (/^cond/.test(a)) return condAct(a, t);
      if (a === 'esigMake') return esigMake();
      if (a === 'esigUpload') return needSign().then(function (ok) { if (ok) MTSign.open({tab: 'upload'}); else say('The signature maker could not load - check the connection and try again.'); });
      if (a === 'esigHome') return esigSet(t);
      if (a === 'sigOff' || a === 'sigOn') { var so = drafts[cur], si = +t.getAttribute('data-i'), sl0 = (so.sigOff || []).filter(function (x) { return x !== si; }); if (a === 'sigOff') sl0.push(si); so.sigOff = sl0.sort(function (x, y) { return x - y; }); if (!so.sigOff.length) delete so.sigOff; persist(); scheduleVersion(cur); renderForm(); refresh(true);
        var nb = document.querySelector('#mtB .mb-form [data-a="' + (a === 'sigOff' ? 'sigOn' : 'sigOff') + '"][data-i="' + si + '"]'); if (nb) nb.focus(); say(a === 'sigOff' ? 'Line ' + (si + 1) + ' left off the document.' : 'Line ' + (si + 1) + ' is back on the document.'); return; }
      if (a === 'esigClear') { if (!confirm('Remove every signature from this document? The saved signatures are kept.')) return; drafts[cur].esigs = []; persist(); scheduleVersion(cur); renderForm(); refresh(true); return; }
      if (a === 'pdetails') { var pb = drafts[t.getAttribute('data-b')], pp = t.getAttribute('data-p') || '', pl = String(pb[pp + 'addrFree'] || '').trim() || [pb[pp + 'address'], pb[pp + 'city'], [stateAbbr(pb[pp + 'state'] || ''), pb[pp + 'zip']].filter(Boolean).join(' ')].filter(Boolean).join(', '); if (!String(pl).trim()) { say('Enter the property address first.'); return; } if (window.MTAddr && MTAddr.lookup) MTAddr.lookup(pl); else say('The address tools are not loaded on this page.'); return; }
      if (a === 'loxUse' || a === 'loxFromCommit' || a === 'loxUseGen' || a === 'cpaUse' || a === 'cpaBiz') {
        if (a === 'loxUse') { var lx = drafts.lox, g0 = (lx.suggest || [])[+t.getAttribute('data-i')]; if (g0) { lx.type = g0.type; lx.cond = g0.text; lx.subject = ''; lx.body = ''; loxPrefill(lx, g0); } }
        else if (a === 'loxFromCommit') { drafts.lox.suggest = loxSuggest(drafts.commit.conditions); say(drafts.lox.suggest.length + ' explanation' + (drafts.lox.suggest.length === 1 ? '' : 's') + ' found in the conditions.'); }
        else if (a === 'loxUseGen') { drafts.lox.body = B.lox.gen(drafts.lox).filter(function (q) { return typeof q === 'string'; }).join('\n\n'); }
        else if (a === 'cpaUse') {
          var cp = drafts.cpa, tx = t.getAttribute('data-t') || '';
          if (/2\s*years?|two\s*years?|self.?employ/i.test(tx)) cp.stEst = cp.stSince = true;
          if (/business\s*(fund|asset|account)|use\s*of/i.test(tx)) cp.stFunds = true;
          if (/access/i.test(tx)) cp.stAccess = true;
          if (/owner/i.test(tx)) cp.stOwner = true;
          if (/good\s*standing|active/i.test(tx)) cp.stStanding = true;
          if (/explain|why|reason/i.test(tx)) { cp.stExplain = true; if (!cp.explain) cp.explain = 'In response to the lender\'s request ("' + tx.replace(/^[A-Za-z /]+ - /, '').replace(/\s*\*$/, '').replace(/\.$/, '') + '"): '; }
          say('The letter now answers: ' + tx.slice(0, 90));
        } else if (a === 'cpaBiz') {
          var S9 = G('S'), bz = S9 ? (S9.schc || []).concat(S9.corp || []).filter(function (x) { return x.name; })[+t.getAttribute('data-i')] : null;
          if (bz) { var cpd = drafts.cpa; cpd.biz = bz.name; cpd.ent = bz.form === '1065' ? CPA_ENT[3] : /1120S/i.test(bz.form) ? CPA_ENT[4] : bz.form === '1120' ? CPA_ENT[5] : CPA_ENT[0]; cpd.ownPct = String(N(bz.own) || 100); }
        }
        persist(); scheduleVersion(cur); renderForm(); refresh(); return;
      }
    });
    w.addEventListener('dragover', function (e) { var z = e.target.closest && e.target.closest('[data-drop]'); if (z) { e.preventDefault(); z.classList.add('over'); } });
    w.addEventListener('dragleave', function (e) { var z = e.target.closest && e.target.closest('[data-drop]'); if (z) z.classList.remove('over'); });
    w.addEventListener('drop', function (e) { var z = e.target.closest && e.target.closest('[data-drop]'); if (!z) return; e.preventDefault(); z.classList.remove('over'); var fs = Array.prototype.slice.call(e.dataTransfer.files || []); if (fs.length) readInto(z.getAttribute('data-drop'), fs.length > 1 ? fs : fs[0]); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('mtB') && $('mtB').classList.contains('open')) close(); });
  }
  /* type straight onto the page: the preview holds still until editing is turned off; Print and PDF use the page as edited */
  var editing = false, editDirty = false;
  function pageEdit(on) {
    /* 57.45: the VOE request's Parts II to IV are the employer's - the page is not typed on */
    if (on && cur === 'voe') { say('A VOE request is filled in from the form: Parts II to IV stay blank for the employer.'); on = false; }
    var was = editing; editing = !!on; var fr = $('mtBframe'), bt = document.querySelector('#mtB [data-a="pageEdit"]'), bar = $('mtBpe');
    try { fr.contentDocument.designMode = editing ? 'on' : 'off'; } catch (e) {}
    if (bt) { bt.setAttribute('aria-pressed', String(editing)); bt.textContent = editing ? 'Done editing page' : 'Edit on page'; }
    if (bar) bar.hidden = !editing;
    if (editing) { editDirty = false; try { fr.contentWindow.focus(); } catch (e) {} }
    else if (was && editDirty) { editDirty = false; refresh(true); }
  }
  /* ---- versions: the last 3 saved versions of each document, kept automatically (56.7) */
  var VKEY = 'mt.builder.versions', versionT = 0, lastVersionSig = {};
  function readVersions() { try { return JSON.parse(localStorage.getItem(VKEY) || '{}') || {}; } catch (e) { return {}; } }
  function draftSummary(k, d) { var who = names(d.buyers || d.borrowers || d.tenants || d.donors || []).slice(0, 2).join(' & ') || d.business || d.company || d.customer || d.empName || d.eeName || ''; var where = d.address || ''; return [who, where].filter(Boolean).join(' - ') || 'No names yet'; }
  function saveVersion(k, why) {
    var d = drafts[k]; if (!d) return false; var copy = JSON.parse(JSON.stringify(d)); delete copy.logo;     /* logos stay with the document, not in each version */
    var sig = JSON.stringify(copy); if (lastVersionSig[k] === sig) return false;
    var all = readVersions(), list = (all[k] || []).filter(function (v) { return JSON.stringify(v.draft) !== sig; });
    list.unshift({at: new Date().toISOString(), why: why || 'Auto-saved', summary: draftSummary(k, d), draft: copy}); all[k] = list.slice(0, 3);
    try { localStorage.setItem(VKEY, JSON.stringify(all)); lastVersionSig[k] = sig; return true; } catch (e) { say('Could not save a version of this document - browser storage is full. Download a PDF to keep a copy.'); return false; }
  }
  function scheduleVersion(k) { clearTimeout(versionT); versionT = setTimeout(function () { saveVersion(k, 'Auto-saved'); }, 20000); }
  function versionMenu() {
    var m = $('mtBvmenu'), list = readVersions()[cur] || [], when = function (iso) { var d = new Date(iso); return d.toLocaleDateString('en-US', {month: 'short', day: 'numeric'}) + ' ' + d.toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'}); };
    m.innerHTML = '<p>The last 3 versions of this ' + esc(B[cur].label.toLowerCase()) + ' are kept automatically. Restoring one keeps the current version too.</p>' +
      (list.length ? list.map(function (v, i) { return '<button type="button" role="menuitem" data-a="vrestore" data-i="' + i + '"><b>' + esc(when(v.at)) + '</b> - ' + esc(v.why) + '<small>' + esc(v.summary) + '</small></button>'; }).join('') : '<p><b>No saved versions yet.</b> One is kept after a pause in editing, when you switch documents, print, save a PDF, refill or start over.</p>') +
      '<button type="button" role="menuitem" data-a="vsave"><b>Save a version now</b></button>';
  }
  /* ---- fill from the loan file or a recent scenario (56.7) */
  var fileSource = null;
  function recentScenarios() {
    var st = store(), state = null;
    try { state = st && st.snapshot ? st.snapshot() : JSON.parse(localStorage.getItem('mortgage-suite-state-v2') || 'null'); } catch (e) {}
    var sc = state && state.scenarios ? Object.keys(state.scenarios).map(function (id) { return state.scenarios[id]; }) : [];
    return sc.filter(function (x) { return x && x.inputs; }).sort(function (a, b) { return String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')); }).slice(0, 6).map(function (x) {
      var i = x.inputs; return {id: i.id || x.id, label: (i.name || 'Scenario') + (i.borrowerName ? ' - ' + i.borrowerName : '') + (i.propertyAddress ? ' - ' + i.propertyAddress : '') + (x.updatedAt ? ' (' + new Date(x.updatedAt).toLocaleDateString('en-US', {month: 'short', day: 'numeric'}) + ')' : ''), inputs: i, active: state.activeScenarioId === (i.id || x.id)}; });
  }
  function fillFromMenu() {
    var sel = document.querySelector('#mtB select[data-a="fillFrom"]'); if (!sel) return; var rs = recentScenarios();
    sel.innerHTML = '<option value="">Choose…</option><option value="file">The loan file (current)</option>' + (rs.length ? '<optgroup label="Recent scenarios">' + rs.map(function (r) { return '<option value="sc:' + esc(r.id) + '">' + esc(r.label + (r.active ? ' - active' : '')) + '</option>'; }).join('') + '</optgroup>' : '') +
      ((readVersions()[cur] || []).length ? '<optgroup label="Saved versions of this document">' + readVersions()[cur].map(function (v, i) { return '<option value="v:' + i + '">' + esc(new Date(v.at).toLocaleString('en-US', {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'}) + ' - ' + v.summary) + '</option>'; }).join('') + '</optgroup>' : '');
  }
  function refillFrom(value) {
    if (!value) return;
    if (/^v:/.test(value)) return restoreVersion(+value.slice(2));
    var label = value === 'file' ? 'the loan file' : 'the chosen scenario';
    if (!confirm('Refill this ' + B[cur].label.toLowerCase() + ' from ' + label + '? The current version is kept under Versions.')) return;
    if (/^sc:/.test(value) && !window.__amdGet && !window.__mtbAmd) { say('Loading the calculation engine…'); return ensureEngine().then(function () { refillNow(value, label); }); }
    refillNow(value, label);
  }
  function refillNow(value, label) {
    saveVersion(cur, 'Before refilling');
    var logo = drafts[cur] && drafts[cur].logo;
    if (/^sc:/.test(value)) { var r = recentScenarios().filter(function (x) { return 'sc:' + x.id === value; })[0]; if (!r) return; var out = null; try { var get = window.__amdGet || window.__mtbAmd, eng = get && get('src/core/calc/engine'); if (eng) out = eng.runScenario(r.inputs); } catch (e) {} fileSource = {inputs: r.inputs, outputs: out}; }
    try { drafts[cur] = B[cur].init(); } finally { fileSource = null; }
    if (logo && !drafts[cur].logo) drafts[cur].logo = logo;
    persist(); renderForm(); refresh(true); say('Filled from ' + label + '.');
  }
  function restoreVersion(i) {
    var v = (readVersions()[cur] || [])[i]; if (!v) return;
    if (!confirm('Restore the version from ' + new Date(v.at).toLocaleString() + '? The current version is kept under Versions.')) return;
    var logo = drafts[cur] && drafts[cur].logo; saveVersion(cur, 'Before restoring'); drafts[cur] = JSON.parse(JSON.stringify(v.draft)); if (logo) drafts[cur].logo = logo;
    if (B[cur].fix) B[cur].fix(drafts[cur]); persist(); renderForm(); refresh(true); say('Version restored.');
  }
  function ensure(k) { if (!drafts[k]) { drafts[k] = B[k].init(); persist(); } else if (B[k].fix) B[k].fix(drafts[k]); }
  function condAct(a, t) {
    var s = drafts.commit, L = s.conditions;
    if (a === 'condAll') L.forEach(function (c) { c.on = true; });
    else if (a === 'condNone') L.forEach(function (c) { c.on = false; });
    else if (a === 'condBorrower') L.forEach(function (c) { c.on = !/^(Funder|Post\s*Closer|Approval|Disclosures|Escrow|Title|Closing\s*Agent)/i.test(c.cat) && !/^(Underwriter|Funder|UW\b|Reno\s*Funder|Processor)/i.test(c.text); });
    else if (a === 'condLib') COND_LIB.forEach(function (c) { if (!L.some(function (x) { return x.text === c[2]; })) L.push({id: uid(), group: c[0], cat: c[1], text: c[2], on: true, lib: true}); });
    else if (a === 'condList') { s.listOpen = true; }
    else if (a === 'condCat') { var ck = t.checked, kk = t.getAttribute('data-cat'); L.forEach(function (c) { if (inCat(c, kk)) c.on = ck; }); persist(); refresh(); condLive(); return; }
    else if (a === 'condPop') { condPopup(); return; }
    else if (a === 'condIntOff' || a === 'condExtOff' || a === 'condIntOn' || a === 'condExtOn') { var wantInt = /Int/.test(a), on = /On$/.test(a); L.forEach(function (c) { if (condInternal(c) === wantInt) c.on = on; }); }
    else if (a === 'condDoneAll') L.forEach(function (c) { if (c.on) c.done = true; });
    else if (a === 'condDoneNone') L.forEach(function (c) { c.done = false; });
    else if (a === 'condExpTxt' || a === 'condExpCsv' || a === 'condExpJson') return condExport(a.slice(7).toLowerCase());
    else if (a === 'condListClose') { s.listOpen = false; }
    else if (a === 'condListCopy') { var O = condListBuild(s); if (!O.count) { say('No conditions are kept - tick the ones to list first.'); return; } return copyRich(O.html, O.text).then(function () { say('Copied ' + O.count + ' conditions - paste into an email, Word or a spreadsheet.'); }, function () { var ta = document.getElementById('mtBcondList'), ok = false; if (ta) { ta.focus(); ta.select(); try { ok = document.execCommand('copy'); } catch (e) {} } say(ok ? 'Copied ' + O.count + ' conditions as text - paste into an email or a document.' : 'The browser did not allow copying - the list is selected, press Ctrl+C.'); }); }
    else if (a === 'condMail' || a === 'condCopy' || a === 'condTsv') return condMail(a === 'condMail' ? 'mail' : a === 'condCopy' ? 'copy' : 'tsv');
    else if (a === 'condPasteRep' || a === 'condPasteAdd') return condPaste(a === 'condPasteRep');
    else if (a === 'condAdd') L.push({id: uid(), group: t.getAttribute('data-g'), stage: t.getAttribute('data-g') === 'closing' ? 'AC' : 'PTD', cat: '', text: '', on: true});
    else if (a === 'condDel') { var i = L.findIndex(function (c) { return c.id === t.getAttribute('data-id'); }); if (i >= 0) L.splice(i, 1); }
    else if (a === 'condReplace') { if (!s.findText) return; var re = new RegExp(s.findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'); L.forEach(function (c) { c.text = c.text.replace(re, s.replaceText || ''); c.cat = c.cat.replace(re, s.replaceText || ''); }); }
    persist(); renderForm(); refresh();
  }
  function sendLoan(pairs, from) {
    var st = store();
    if (st && st.setField) { pairs.forEach(function (p) { try { st.setField(p[0], p[1], from); } catch (e) {} }); say(from + ': ' + pairs.length + ' value(s) placed in the Loan Suite.'); return; }
    var q = []; try { q = JSON.parse(localStorage.getItem('mt.docs.queue.v1') || '[]'); } catch (e) {}
    pairs.forEach(function (p) { q.push({dest: 'loan:' + p[0], value: p[1], label: p[0], doc: from, at: Date.now()}); });
    try { localStorage.setItem('mt.docs.queue.v1', JSON.stringify(q)); } catch (e) {}
    say(from + ': placed when the Loan Suite opens.');
  }
  function plUse() {
    var s = drafts.pl, c = B.pl.calc(s), S = G('S');
    if (S && window.NQM && S.nonqm) { var P = S.nonqm.pl; P.revenue = c.inc; P.cogs = c.cogs; P.expenses = c.exp; P.months = c.months > 18 ? 24 : 12; P.own = N(s.own) || 100; P.from = longDate(s.from); P.to = longDate(s.to); P.use = true; S.nonqm.shown = S.nonqm.shown || {}; S.nonqm.shown.pl = true; try { window.RECALC(); NQM.render(); } catch (e) {} say('Profit and loss sent to Other Income > Non-QM.'); return; }
    var q = []; try { q = JSON.parse(localStorage.getItem('mt.docs.queue.v1') || '[]'); } catch (e) {}
    [['calc:nqm.pl.revenue', c.inc], ['calc:nqm.pl.cogs', c.cogs], ['calc:nqm.pl.expenses', c.exp]].forEach(function (p) { q.push({dest: p[0], value: p[1], label: p[0], doc: 'Profit and loss', at: Date.now()}); });
    try { localStorage.setItem('mt.docs.queue.v1', JSON.stringify(q)); } catch (e) {}
    say('Placed in the Income Calculator\'s Non-QM P&L when it opens.');
  }

  /* -------------------------------------------------- reading dropped files */
  /* 57.6: PDFs, scans and pictures go through the shared reader (PDF text, then OCR); on a page that has not loaded it yet it is
     loaded first - a PDF is never read as plain text */
  var docCenterP = null;
  function needDocCenter() {
    if (window.MTDocs && MTDocs.readText) return Promise.resolve(MTDocs);
    if (!docCenterP) docCenterP = new Promise(function (res) { var sc = document.createElement('script'), base = (Array.from(document.scripts).map(function (x) { return x.src; }).filter(function (x) { return /\/assets\/[^/]+\.js/.test(x); })[0] || '').replace(/[^/]+\.js.*$/, '') || 'assets/'; sc.src = base + 'doc-center.js?v=' + Date.now().toString(36); sc.onload = function () { res(window.MTDocs || null); }; sc.onerror = function () { res(null); }; document.head.appendChild(sc); });
    return docCenterP;
  }
  function readText(fl) {
    var bin = /\.(pdf|png|jpe?g|webp|gif|bmp|tiff?|heic)$/i.test(fl.name || '') || /^(image\/|application\/pdf)/.test(fl.type || '');
    return needDocCenter().then(function (M) { if (M && M.readText) return M.readText(fl); if (bin) throw new Error('The document reader could not be loaded - check the connection and reload the page.'); return fl.text(); });
  }
  var lastStatus = {};
  function status(id, html, cls) { lastStatus[id] = {html: html, cls: cls}; var el = $(id); if (el) { el.className = 'note ' + (cls || ''); el.innerHTML = html; } }
  function restoreStatus() { Object.keys(lastStatus).forEach(function (id) { var el = $(id), s = lastStatus[id]; if (el && !el.innerHTML) { el.className = 'note ' + (s.cls || ''); el.innerHTML = s.html; } }); }
  function splitNames(s) { return String(s || '').replace(/\(.*?\)/g, '').split(/\s*(?:,|&|\band\b|;)\s*/i).map(function (x) { return x.replace(/["“”]/g, '').trim(); }).filter(function (x) { return x && x.length > 2 && !/^(the|seller|buyer|purchaser)s?$/i.test(x); }).slice(0, 4); }
  function splitAddr(a) { a = String(a || '').replace(/\s+/g, ' ').trim(); var m = a.match(/^(.*?),\s*([^,]+?),?\s+([A-Z]{2}|[A-Za-z .]+?)\.?\s+(\d{5})/); return m ? {address: m[1].trim(), city: m[2].trim(), state: stateName(m[3].replace(/\./g, '')), zip: m[4]} : {address: a}; }
  function parseContract(t) {
    var T = String(t || '').replace(/\r/g, ''), o = {}, g = function (re) { var m = T.match(re); return m ? m[1].trim() : ''; };
    o.buyers = splitNames(g(/(?:^|\n)\s*(?:BUYERS?|PURCHASERS?)\s*(?:\(S\))?\s*[:\-]\s*([^\n]+)/i) || g(/and\s+([A-Z][^()\n]{3,80}?)\s*\(\s*["“]?(?:Purchaser|Buyer)/i));
    o.sellers = splitNames(g(/(?:^|\n)\s*SELLERS?\s*(?:\(S\))?\s*[:\-]\s*([^\n]+)/i) || g(/between\s+([A-Z][^()\n]{3,80}?)\s*\(\s*["“]?Seller/i));
    var ad = g(/(?:PREMISES|PROPERTY(?:\s*ADDRESS)?|known as|located at)\s*[:\-]?\s*([^\n]{6,120}?\d{5})/i); if (ad) o.addr = splitAddr(ad);
    var pr = T.match(/(?:purchase|sales?|contract)\s*price[^$]{0,70}?\$\s?([\d,]+(?:\.\d{1,2})?)(\s*K\b)?(?:[^$]{0,12}?\bto\s*\$\s?([\d,]+(?:\.\d{1,2})?))?/i);
    if (pr) { o.price = N(pr[1]) * (pr[2] ? 1000 : 1); if (pr[3]) o.newPrice = N(pr[3]); }
    o.concession = N(g(/seller(?:'s)?\s*(?:concession|credit|contribution)[^$]{0,60}?\$\s?([\d,]+(?:\.\d{2})?)/i) || g(/credit\s*(?:the\s*)?(?:Buyer|Purchaser)[^$]{0,60}?\$\s?([\d,]+(?:\.\d{2})?)/i) || g(/\$\s?([\d,]+(?:\.\d{2})?)\s*seller(?:'s)?\s*concession/i));
    o.emd = N(g(/(?:earnest\s*money|down\s*payment|deposit)[^$\n]{0,40}\$\s?([\d,]+(?:\.\d{2})?)/i));
    var d = g(/(?:dated|date of (?:this )?(?:contract|agreement)|made (?:this|on))\s*[:\-]?\s*([A-Z][a-z]+\.?\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{2,4})/i); if (d) { var pd = parseDate(d.replace(/(\d)(st|nd|rd|th)/, '$1')); if (pd) o.date = iso(pd); }
    return o;
  }
  function parseLeaseDoc(t) {
    var T = String(t || ''), o = {}, g = function (re) { var m = T.match(re); return m ? m[1].trim() : ''; };
    o.landlord = g(/Landlord\s*(?:Name)?\s*[:\-]\s*([A-Z][A-Za-z .'-]{2,60}?)(?=\s+with|\s*\n|\s{2,})/); o.tenant = g(/Tenant\(?s?\)?\s*(?:Name\(?s?\)?)?\s*[:\-]\s*([A-Z][A-Za-z .'&,-]{2,80}?)(?=\s+with|\s*\n|\s{2,}|\s*\()/);
    var ad = g(/Property\s*Address\s*[:\-]?\s*([^\n]{6,120}?\d{5})/i); if (ad) o.addr = splitAddr(ad);
    var DT = '([A-Z][a-z]+\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{4}|\\d{1,2}\\/\\d{1,2}\\/\\d{2,4})', tm = T.match(new RegExp('(?:from|commenc\\w*|beginning|starting)\\s*(?:on)?\\s*' + DT + '[\\s\\S]{0,40}?(?:through|to|until|ending(?:\\s*on)?)\\s*' + DT, 'i'));
    if (tm) { o.start = tm[1].replace(/(\d)(st|nd|rd|th)/, '$1'); o.end = tm[2].replace(/(\d)(st|nd|rd|th)/, '$1'); }
    o.rent = N(g(/(?:Monthly\s*Rent|rent\s*of)[^$\n]{0,20}\$\s?([\d,]+(?:\.\d{2})?)/i)); o.deposit = N(g(/Security\s*Deposit[^$\n]{0,20}\$\s?([\d,]+(?:\.\d{2})?)/i));
    return o;
  }
  /* a line that ends in an amount: "Kitchen cabinets and install ..... $12,450.00" */
  var AMT_LINE = /^(.{2,140}?)[\s.:_-]*\(?-?(\$\s?\d+(?:,\d{3})*(?:\.\d{2})?|\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d+\.\d{2})\)?\s*$/;
  function amtLines(T) { return String(T || '').replace(/\r/g, '').split('\n').map(function (l) { var m = l.trim().match(AMT_LINE); return m ? {label: m[1].replace(/[\s.:_$-]+$/, '').trim(), amt: N(m[2]) * (/\(\s*\$?\s?[\d,.]+\s*\)\s*$|-\$?\s?[\d,.]+\s*$/.test(l.trim()) ? -1 : 1), raw: l.trim()} : null; }).filter(function (x) { return x && x.label && /[A-Za-z]/.test(x.label); }); }
  var TRADE_WORDS = [['Kitchen', /kitchen|cabinet|counter/i], ['Bathroom', /bath|vanity|shower|tub|tile/i], ['Roofing', /roof|shingle/i], ['Electrical', /electri|wiring|panel|amp\b|fixture|lighting/i], ['Plumbing', /plumb|water heater|pipe|drain|faucet|toilet/i], ['HVAC', /hvac|furnace|boiler|heat|a\/c|air cond|duct/i],
    ['Windows and doors', /window|door/i], ['Flooring', /floor|carpet|lvp|hardwood|laminate/i], ['Painting', /paint|stain/i], ['Siding / exterior', /siding|soffit|fascia|exterior/i], ['Gutters and downspouts', /gutter|downspout/i], ['Masonry', /mason|brick|stucco|chimney|concrete/i], ['Foundation / structural', /foundation|structur|beam|joist|footing/i],
    ['Drywall / plaster', /drywall|sheetrock|plaster/i], ['Insulation', /insulat/i], ['Decks / porches', /deck|porch/i], ['Walks and driveways', /walk|driveway|asphalt/i], ['Landscaping / site work', /landscap|grading|site work|tree/i], ['Demolition and debris', /demo|debris|dumpster|haul/i], ['Permits and plans', /permit|plan|architect|engineer/i], ['Appliances', /appliance|range|refrigerator|dishwasher/i]];
  function tradeOf(t) { for (var i = 0; i < TRADE_WORDS.length; i++) if (TRADE_WORDS[i][1].test(t)) return TRADE_WORDS[i][0]; return 'Other'; }
  function grab(T, re) { var m = String(T || '').match(re); return m ? String(m[1]).trim() : ''; }
  function parseEstimate(text) {
    var T = String(text || '').replace(/\r/g, ''), o = {items: []}, top = T.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    o.company = (top.filter(function (l) { return !/estimate|proposal|quote|invoice|bid|date|phone|tel|email|@|www\.|lic|^\d|page \d/i.test(l) && /[A-Za-z]{3}/.test(l) && l.length < 60; })[0] || '');
    o.phone = grab(T, /(?:Phone|Tel|Ph|Cell|Office)?\.?:?\s*(\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4})/i); o.email = grab(T, /([\w.+-]+@[\w-]+\.[\w.-]+)/);
    o.license = grab(T, /Lic(?:ense)?\.?\s*(?:#|No\.?|Number)?\s*:?\s*([A-Z0-9][A-Z0-9-]{3,})/i); o.number = grab(T, /(?:Estimate|Proposal|Quote|Bid|Invoice)\s*(?:#|No\.?|Number)\s*:?\s*([A-Z0-9][A-Z0-9-]{1,})/i);
    o.date = grab(T, /\bDate\s*:?\s*(\d{1,2}\/\d{1,2}\/\d{2,4}|[A-Z][a-z]+\.?\s+\d{1,2},?\s+\d{4})/); o.customer = grab(T, /(?:Customer|Client|Bill\s*To|Owner|Prepared\s*For|Homeowner)\s*:?\s*([A-Z][^\n]{2,60})/);
    var ad = grab(T, /(?:Job\s*(?:Site|Address|Location)|Project\s*Address|Property|Site\s*Address|Location)\s*:?\s*([^\n]{6,120}?\d{5})/i); if (ad) o.addr = splitAddr(ad);
    var SKIP = /(sub\s*-?\s*total|^total|grand total|balance|deposit|amount due|tax|payment|paid|due|draw|contingency|overhead|profit|o\s*&\s*p|valid|phone|date|estimate\s*#|license)/i;
    amtLines(T).forEach(function (l) {
      if (/total/i.test(l.label) && !o.total && /^(grand\s*)?total|total\s*(estimate|price|cost|bid|amount)/i.test(l.label)) o.total = l.amt;
      if (/permit/i.test(l.label) && !/[a-z]{3,}.*and.*permit/i.test(l.label)) { o.permits = (o.permits || 0) + l.amt; return; }
      if (SKIP.test(l.label) || l.amt <= 0) return;
      var mat = /material|supplies|fixture|appliance/i.test(l.label) && !/labor|install/i.test(l.label);
      o.items.push({trade: tradeOf(l.label), desc: l.label, qty: '', unit: '', labor: mat ? '' : l.amt.toFixed(2), materials: mat ? l.amt.toFixed(2) : ''});
    });
    return o;
  }
  function parsePL(text) {
    var T = String(text || '').replace(/\r/g, ''), o = {income: [], cogs: [], expenses: []}, sec = 'income';
    var top = T.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    o.business = top.filter(function (l) { return !/profit|loss|p\s*&\s*l|income statement|statement|period|through|for the|page|^\d/i.test(l) && /[A-Za-z]{3}/.test(l) && l.length < 70; })[0] || '';
    var per = T.match(/(?:from|period|for the (?:period|year)[^\n]*?)\s*:?\s*([A-Z][a-z]+\.?\s+\d{1,2},?\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{2,4})\s*(?:-|–|to|through|thru)\s*([A-Z][a-z]+\.?\s+\d{1,2},?\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{2,4})/i) || T.match(/([A-Z][a-z]+\.?\s+\d{1,2},?\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{2,4})\s*(?:-|–|to|through|thru)\s*([A-Z][a-z]+\.?\s+\d{1,2},?\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{2,4})/);
    if (per) { o.from = per[1]; o.to = per[2]; } else { var yr = grab(T, /(?:year|12 months)\s*(?:ended|ending)\s*(?:December\s*31,?\s*)?(\d{4})/i); if (yr) { o.from = '1/1/' + yr; o.to = '12/31/' + yr; } }
    o.basis = /accrual/i.test(T) ? 'Accrual' : /cash basis/i.test(T) ? 'Cash' : '';
    T.split('\n').forEach(function (raw) {
      var l = raw.trim(); if (!l) return;
      if (/^(cost of (goods|sales)|cogs)\b/i.test(l) && !AMT_LINE.test(l)) { sec = 'cogs'; return; }
      if (/^(operating\s*)?expenses?\b|^(general|operating) (and|&) admin/i.test(l) && !AMT_LINE.test(l)) { sec = 'expenses'; return; }
      if (/^(income|revenue|sales)\b/i.test(l) && !AMT_LINE.test(l)) { sec = 'income'; return; }
      var m = l.match(AMT_LINE); if (!m) return; var lab = m[1].replace(/[\s.:_$-]+$/, '').trim(), amt = Math.abs(N(m[2]));
      if (!/[A-Za-z]/.test(lab) || /total|net (profit|income|loss)|gross profit|ordinary (business )?income/i.test(lab)) { if (/total\s*(cost of|cogs)/i.test(lab)) sec = 'expenses'; if (/total\s*(income|revenue|sales)/i.test(lab) && !o.income.length) o.income.push({label: 'Gross receipts / sales', amt: amt.toFixed(2)}); return; }
      if (sec === 'income' && /cost of (goods|sales)|cogs|purchases/i.test(lab)) { o.cogs.push({label: lab, amt: amt.toFixed(2)}); return; }
      o[sec].push({label: lab, amt: amt.toFixed(2)});
    });
    return o;
  }
  function parseMIdoc(text) {
    var T = String(text || '').replace(/\r/g, ''), o = {}, m$ = '\\$?\\s?([\\d,]+(?:\\.\\d{2})?)', g = function (re) { return grab(T, re); };
    o.price = g(new RegExp('(?:Sales|Purchase)\\s*Price\\s*:?\\s*' + m$, 'i')); o.value = g(new RegExp('(?:Appraised|As[- ]Is|Estimated\\s*Property)\\s*Value\\s*:?\\s*' + m$, 'i'));
    o.base = g(new RegExp('(?:Base\\s*Loan(?:\\s*Amount)?|Loan\\s*Amount)\\s*:?\\s*' + m$, 'i')); o.term = g(/(?:Loan\s*)?Term\s*:?\s*(\d{2})\s*(?:years|yrs|yr)/i) || (g(/Term\s*:?\s*(\d{3})\s*(?:months|mos)/i) ? String(N(g(/Term\s*:?\s*(\d{3})\s*(?:months|mos)/i)) / 12) : '');
    o.miRate = g(/Annual\s*(?:MIP|PMI|MI|Mortgage\s*Insurance(?:\s*Premium)?)\s*(?:Rate|Factor)?\s*:?\s*([\d.]+)\s*%/i) || g(/(?<!UF|Up[- ]?front\s?)\b(?:MIP|PMI|MI|Mortgage\s*Insurance)\s*(?:Rate|Factor|Premium\s*Rate)?\s*:?\s*([\d.]+)\s*%/i); o.ufmip = g(/(?:UFMIP|Up[- ]?front\s*(?:MIP|Mortgage\s*Insurance\s*Premium))\s*(?:Rate)?\s*:?\s*([\d.]+)\s*%/i);
    o.down = g(/Down\s*Payment\s*(?:\(%\))?\s*:?\s*([\d.]+)\s*%/i); o.program = /\bFHA\b|203\s*\(?k/i.test(T) ? 'FHA' : /\bVA\b/.test(T) ? 'VA' : /conventional|fannie|freddie|homestyle|PMI/i.test(T) ? 'Conventional' : '';
    o.renoCost = g(new RegExp('(?:Total\\s*)?(?:Repair|Renovation|Rehab(?:ilitation)?|Construction|Contractor)\\s*(?:Costs?|Budget|Bid|Amount)\\s*:?\\s*' + m$, 'i')); o.contingency = g(/Contingency\s*(?:Reserve)?\s*(?:\(%\))?\s*:?\s*([\d.]+)\s*%/i);
    o.draws = g(/(?:Number\s*of\s*)?(?:Draws|Inspections)\s*:?\s*(\d{1,2})\b/i); o.feePerDraw = g(new RegExp('(?:Inspection|Draw)\\s*Fee\\s*(?:per\\s*(?:draw|inspection))?\\s*:?\\s*' + m$, 'i'));
    o.titlePerDraw = g(new RegExp('Title\\s*Update\\s*(?:Fee)?\\s*(?:per\\s*draw)?\\s*:?\\s*' + m$, 'i')); o.consultant = g(new RegExp('Consultant\\s*Fee\\s*:?\\s*' + m$, 'i')); o.permits = g(new RegExp('Permits?\\s*(?:and\\s*Fees)?\\s*:?\\s*' + m$, 'i'));
    o.architect = g(new RegExp('(?:Architect|Engineer)\\w*\\s*(?:Fees?)?\\s*:?\\s*' + m$, 'i')); o.payment = g(new RegExp('(?:Total\\s*)?Monthly\\s*Payment\\s*:?\\s*' + m$, 'i'));
    if (/203\s*\(?k/i.test(T)) o.renoProgram = '203k'; else if (/homestyle/i.test(T)) o.renoProgram = 'homestyle';
    return o;
  }
  var SID = {schcfile: 'mtBschcfile', lefile: 'mtBlefile', giftfile: 'mtBgiftfile', contract: 'mtBcontract', leasefile: 'mtBleasefile', approval: 'mtBapproval', estfile: 'mtBestfile', plfile: 'mtBplfile', mifile: 'mtBmifile', payfile: 'mtBpayfile'};
  function readInto(kind, fl) {
    /* 57.5: several pages (screenshots or scans of one document) are read in order and joined */
    if (Array.isArray(fl)) { var list = fl, fnames = list.map(function (x) { return x.name; }); fl = {name: list.length + ' files (' + fnames.slice(0, 3).join(', ') + (list.length > 3 ? '…' : '') + ')', __many: list}; }
    var sid = SID[kind] || 'mtB' + kind; saveVersion(cur, 'Before reading ' + (fl && fl.name || 'a document'));
    status(sid, 'Reading ' + esc(fl.name) + '… scanned pages use OCR and can take a minute.');
    if (kind === 'voefile') { voeRead(fl, sid).catch(function (e) { status(sid, 'Could not read the file: ' + esc(e && e.message || e), 'bad'); }); return; }
    if (kind === 'payfile') { payRead(fl, sid).catch(function (e) { status(sid, 'Could not read the file: ' + esc(e && e.message || e), 'bad'); }); return; }
    (fl.__many ? fl.__many.reduce(function (pr, x) { return pr.then(function (acc) { return readText(x).then(function (t) { return acc + (acc ? '\n\n' : '') + (t || ''); }, function () { return acc; }); }); }, Promise.resolve('')) : readText(fl)).then(function (text) {
      if (!String(text || '').trim()) { status(sid, 'No text could be read from ' + esc(fl.name) + ' - try a clearer scan or photo.', 'warn'); return; }
      var done = function (got, what) { persist(); pageEdit(false); renderForm(); refresh(true); status(sid, got.length ? 'Read from ' + esc(fl.name) + ': ' + esc(got.join(', ')) + '. Check each against the ' + what + '.' : 'Nothing recognisable was found in ' + esc(fl.name) + ' - fill the form by hand.', got.length ? 'ok' : 'warn'); };
      if (kind === 'contract') {
        var o = parseContract(text), s = drafts.addendum, got = [];
        if (o.buyers.length) { s.buyers = o.buyers.map(function (n) { return {name: n}; }); got.push(o.buyers.length + ' buyer(s)'); }
        if (o.sellers.length) { s.sellers = o.sellers.map(function (n) { return {name: n, by: ''}; }); got.push(o.sellers.length + ' seller(s)'); }
        if (o.addr) { s.address = o.addr.address; s.addrFree = ''; if (o.addr.city) { s.city = o.addr.city; s.state = o.addr.state; s.zip = o.addr.zip; } got.push('address'); }
        if (o.price) { s.fromPrice = o.price; if (o.newPrice) { s.toPrice = o.newPrice.toFixed(2); s.priceManual = true; s.doPrice = true; } else s.priceManual = false; got.push('price ' + usd(o.price) + (o.newPrice ? ' to ' + usd(o.newPrice) : '')); }
        if (o.concession) { s.concAmt = o.concession; s.concDrv = 'amt'; got.push('concession ' + usd(o.concession)); }
        if (o.emd) { s.emd = o.emd; got.push('deposit ' + usd(o.emd)); }
        if (o.date) { s.contractDate = dateFromPicker(o.date); got.push('contract date'); }
        B.addendum.sync(s); done(got, 'contract');
      } else if (kind === 'leasefile') {
        var L = parseLeaseDoc(text), s2 = drafts.lease, g2 = [];
        if (L.landlord) { s2.landlords = [{name: L.landlord, mail: ''}]; g2.push('landlord'); } if (L.tenant) { s2.tenants = splitNames(L.tenant).map(function (n) { return {name: n, mail: ''}; }); g2.push('tenant(s)'); }
        if (L.addr) { s2.address = L.addr.address; s2.addrFree = ''; if (L.addr.city) { s2.city = L.addr.city; s2.state = L.addr.state; s2.zip = L.addr.zip; } g2.push('address'); }
        if (L.start) { s2.start = L.start; g2.push('start date'); } if (L.end) { s2.end = L.end; s2.leaseType = 'fixed'; g2.push('end date'); }
        if (L.rent) { s2.rent = L.rent; g2.push('rent ' + usd(L.rent)); } if (L.deposit) { s2.deposit = L.deposit; s2.depOn = true; g2.push('deposit'); }
        done(g2, 'lease');
      } else if (kind === 'estfile') {
        var E = parseEstimate(text), s3 = drafts.estimate, g3 = [];
        ['company', 'phone', 'email', 'license', 'number', 'customer'].forEach(function (k) { if (E[k]) { s3[k] = E[k]; g3.push(k === 'number' ? 'estimate #' : k); } });
        if (E.date) { s3.date = E.date; g3.push('date'); }
        if (E.addr) { s3.address = E.addr.address; s3.addrFree = ''; if (E.addr.city) { s3.city = E.addr.city; s3.state = E.addr.state; s3.zip = E.addr.zip; } g3.push('job site'); }
        if (E.items.length) { s3.items = E.items; s3.ohp = '0'; s3.contingency = '0'; s3.tax = '0'; s3.permits = ''; g3.push(E.items.length + ' priced line(s)'); }
        if (E.permits) { s3.permits = E.permits.toFixed(2); g3.push('permits'); }
        var sum = B.estimate.calc(s3).total; if (E.total) g3.push('bid total ' + usd(E.total) + (Math.abs(E.total - sum) > 1 ? ' (lines add to ' + usd(sum) + ' - check for tax or fees)' : ' (matches the lines)'));
        done(g3, 'bid');
      } else if (kind === 'plfile') {
        var P = parsePL(text), s4 = drafts.pl, g4 = [];
        if (P.business) { s4.business = P.business; g4.push('business name'); } if (P.from) { s4.from = P.from; s4.to = P.to; g4.push('period'); } if (P.basis) s4.basis = P.basis;
        ['income', 'cogs', 'expenses'].forEach(function (k) { if (P[k].length) { s4[k] = P[k]; g4.push(P[k].length + ' ' + (k === 'cogs' ? 'cost' : k === 'income' ? 'income' : 'expense') + ' line(s)'); } });
        done(g4, 'statement');
      } else if (kind === 'schcfile') {
        var Sc = parseSchc(text), s8 = drafts.schc, g8 = [], yk = Sc.yr && s8.y2.yr === Sc.yr ? 'y2' : 'y1';
        if (Sc.yr) { s8[yk].yr = Sc.yr; g8.push('tax year ' + Sc.yr); } if (Sc.business) { s8.business = Sc.business.trim(); g8.push('business'); }
        SCHC_ROWS.concat([['miles', 'business miles']]).forEach(function (r) { if (Sc[r[0]]) { s8[yk][r[0]] = Sc[r[0]]; g8.push(String(r[1]).replace(/^Line \d+\w? - /, '').toLowerCase()); } });
        done(g8, 'Schedule C');
      } else if (kind === 'lefile') {
        var Fe = parseFees(text), s9 = drafts.le, g9 = 0; LE_SECTIONS.forEach(function (x) { if (Fe[x[0]].length) { s9.lines[x[0]] = Fe[x[0]]; g9 += Fe[x[0]].length; } });
        done(g9 ? [g9 + ' fee line(s) sorted into sections A-H'] : [], 'fee sheet');
      } else if (kind === 'loxfile') {
        var lx2 = drafts.lox, gl = [], ap = /Conditions:|PTD|Prior\s*to\s*(?:Docs|Closing)|Condition\s*Name/i.test(text) ? parseApproval(text) : null;
        if (ap && ap.conds.length) {
          lx2.suggest = loxSuggest(ap.conds); gl.push(lx2.suggest.length + ' explanation' + (lx2.suggest.length === 1 ? '' : 's') + ' the conditions ask for');
          if (ap.b1 && !names(lx2.borrowers).length) lx2.borrowers = [{name: ap.b1, mail: ''}].concat(ap.b2 ? [{name: ap.b2, mail: ''}] : []);
          if (ap.loanNumber && !lx2.loanNumber) { lx2.loanNumber = ap.loanNumber; gl.push('loan number'); }
          if (ap.street && !lx2.address) { lx2.address = ap.street; lx2.city = ap.city || ''; lx2.state = stateName(ap.state || ''); lx2.zip = ap.zip || ''; gl.push('property'); }
        } else if (/inquir/i.test(text) && /credit/i.test(text)) { var iq = loxInquiries(text); if (iq.length) { lx2.inquiries = iq; lx2.type = 'inquiries'; gl.push(iq.length + ' inquir' + (iq.length === 1 ? 'y' : 'ies')); } }
        else { var dp = loxDeposits(text); if (dp.length) { lx2.deposits = dp; lx2.type = 'deposits'; gl.push(dp.length + ' deposit' + (dp.length === 1 ? '' : 's') + ' of $1,000 or more - keep the ones the underwriter asked about'); } }
        done(gl, 'document');
      } else if (kind === 'cpafile') {
        var cp2 = drafts.cpa, gc = [], ap2 = /Conditions:|Condition\s*Name/i.test(text) ? parseApproval(text) : null;
        if (ap2 && ap2.conds.length) { cp2.condList = ap2.conds.filter(function (c) { return /CPA|tax\s*preparer|accountant/i.test(c.text || ''); }).map(function (c) { return (c.cat ? c.cat + ' - ' : '') + c.text; }); gc.push(cp2.condList.length + ' CPA condition' + (cp2.condList.length === 1 ? '' : 's')); if (ap2.b1) { cp2.clients = [{name: ap2.b1}].concat(ap2.b2 ? [{name: ap2.b2}] : []); gc.push('clients'); } }
        else {
          /* 57.43: a letter for another client gives only the preparer's details; one for this client (or with no client
             entered yet) also gives the client, how the business files, the tax years and the statements it makes */
          var po = parseCpaLetter(text), had = names(cp2.clients), lc = po.clients || [], lastN = function (n) { return String(n).trim().split(/\s+/).pop().toLowerCase(); };
          var same = !lc.length || !had.length || lc.some(function (n) { return had.some(function (m) { return lastN(m) === lastN(n); }); });
          var LBL = {prepName: 'preparer', cred: 'credential', firm: 'firm', firm2: 'firm legal name', firmAddr1: 'address', firmPhone: 'phone', firmFax: 'fax', firmEmail: 'email', firmWeb: 'website', ptin: 'PTIN', license: 'license', ent: 'how the business files', selfSince: 'self-employed since', since: 'preparing since', years: 'tax years', substDocs: 'source documents', closing: 'closing sentence', signoff: 'sign-off'};
          ['clients', 'prepName', 'cred', 'firm', 'firm2', 'firmAddr1', 'firmAddr2', 'firmPhone', 'firmFax', 'firmEmail', 'firmWeb', 'ptin', 'license', 'voice', 'ent', 'selfSince', 'since', 'years', 'substDocs', 'closing', 'signoff', 'st'].forEach(function (k) {
            var v = po[k]; if (!v || (/^(clients|st|ent|selfSince|since|years|substDocs)$/.test(k) && !same)) return;
            if (k === 'clients') { if (!had.length && v.length) { cp2.clients = v.map(function (n) { return {name: n}; }); gc.push(v.length > 1 ? 'clients' : 'client'); } }
            else if (k === 'st') { Object.keys(v).forEach(function (x) { cp2[x] = !!v[x]; }); gc.push('the statements it makes'); }
            else { cp2[k] = v; if (LBL[k]) gc.push(LBL[k]); }
          });
          if (!same) gc.push('the preparer only - this letter is about ' + lc.join(' and ') + ', not ' + had.join(' and '));
        }
        done(gc, 'letter');
      } else if (kind === 'giftfile') {
        var Gf = parseGift(text), s7 = drafts.gift, g7 = [];
        if (Gf.type) { s7.type = Gf.type; var gd2 = giftDefaults(Gf.type); for (var gk2 in gd2) s7[gk2] = gd2[gk2]; s7.upTo = Gf.upTo; g7.push(Gf.type === 'equity' ? 'gift of equity' : Gf.type === 'full' ? 'full letter with source of funds' : 'gift letter'); }
        if (Gf.amount) { s7.amount = Gf.amount; g7.push('amount ' + usd(Gf.amount)); }
        if (Gf.borrowers && Gf.borrowers.length) { s7.borrowers = Gf.borrowers.map(function (n) { return {name: n, addr: '', phone: ''}; }); g7.push(Gf.borrowers.length + ' borrower(s)'); }
        if (Gf.donor && (Gf.donor.name || Gf.donor.relationship)) { s7.donors = [Gf.donor]; g7.push('donor'); }
        if (Gf.addr) { s7.address = Gf.addr.address; s7.addrFree = ''; if (Gf.addr.city) { s7.city = Gf.addr.city; s7.state = Gf.addr.state; s7.zip = Gf.addr.zip; } g7.push('property'); }
        ['bankName', 'acctType', 'acctNo', 'bankAddr', 'transferDate'].forEach(function (k) { if (Gf[k]) { s7[k] = Gf[k]; if (k === 'bankName') { s7.oSource = true; g7.push('source of funds'); } } });
        done(g7, 'letter');
      } else if (kind === 'mifile') {
        var M = parseMIdoc(text), s5 = drafts.mi, g5 = [];
        [['program', 'program'], ['price', 'price'], ['value', 'value'], ['base', 'loan amount'], ['term', 'term', 'termYears'], ['miRate', 'MI rate'], ['ufmip', 'UFMIP'], ['down', 'down payment', 'downPct'], ['renoCost', 'renovation cost'], ['contingency', 'contingency'], ['draws', 'draws'], ['feePerDraw', 'inspection fee'], ['titlePerDraw', 'title update fee'], ['consultant', 'consultant fee'], ['permits', 'permits'], ['architect', 'architect'], ['payment', 'payment'], ['renoProgram', 'renovation program']].forEach(function (r) {
          if (M[r[0]]) { s5[r[2] || r[0]] = /^(program|renoProgram)$/.test(r[0]) ? M[r[0]] : String(M[r[0]]).replace(/,/g, ''); g5.push(r[1]); } });
        if (M.renoCost) s5.renoOn = true;
        done(g5, 'document');
      } else {
        var o2 = applyApproval(parseApproval(text)); persist(); pageEdit(false); renderForm(); refresh(true); if (o2.conds.length) setTimeout(condPopup, 300);
        var on = o2.conds.filter(function (c) { return c.on; }).length;
        status(sid, o2.conds.length || o2.amount ? 'Read from ' + esc(fl.name) + ': ' + (o2.amount ? 'loan ' + usd(o2.amount) + ', ' : '') + (o2.b1 ? esc(joinNames([o2.b1, o2.b2])) + ', ' : '') + o2.conds.length + ' conditions (' + on + ' kept; lender-internal items such as funder and disclosure tasks are unticked). Review each before printing.' : 'No approval terms were recognised in ' + esc(fl.name) + '.', o2.conds.length ? 'ok' : 'warn');
      }
    }).catch(function (e) { status(sid, 'Could not read the file: ' + esc(e && e.message || e), 'bad'); });
  }

  /* ---------------------------------------------------------- PDF and opening */
  /* the Loan Suite pages define an AMD loader; UMD libraries would register with it instead of as globals, so hide it while they load */
  function loadScript(src) { return new Promise(function (res) { var d = window.define; window.define = undefined; var s = document.createElement('script'); s.src = src; var done = function (ok) { window.define = d; res(ok); }; s.onload = function () { done(true); }; s.onerror = function () { done(false); }; document.head.appendChild(s); }); }
  /* 57.18: Download PDF writes the document as real text, lines and boxes (like printing to PDF), read from the laid-out
     pages: sharp at any zoom, selectable text, small files, no compression marks. Pictures (logos, drawn signatures) go
     in as pictures. If anything unexpected fails, the older picture-of-the-page method is used instead. */
  function rgbOf(c) { var m = String(c || '').match(/rgba?\(([^)]+)\)/); if (!m) return null; var v = m[1].split(',').map(function (x) { return parseFloat(x); }); return {r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1}; }
  function pdfFont(cs) {
    var fam = (cs.fontFamily || '').toLowerCase(), face = /courier|consolas|mono/.test(fam) ? 'courier' : /georgia|times|serif|garamond|cambria|book/.test(fam) && !/sans/.test(fam) ? 'times' : 'helvetica';
    var bold = (parseInt(cs.fontWeight, 10) || 400) >= 600, it = /italic|oblique/.test(cs.fontStyle);
    return {face: face, style: bold && it ? 'bolditalic' : bold ? 'bold' : it ? 'italic' : 'normal'};
  }
  var WINANSI = /^[\x20-\x7e\xa0-\xff–—‘’‚“”„†‡•…‰€™ŒœŠšŸŽžƒˆ˜]*$/;
  function underlined(el, stop) { for (var e = el; e && e !== stop; e = e.parentElement) { var d = (e.ownerDocument.defaultView.getComputedStyle(e).textDecorationLine || ''); if (/underline/.test(d)) return true; } return false; }
  /* the true width of a word in the PDF's standard font (jsPDF's own measure is off for bold), from the matching system font:
     Arial = Helvetica, Times New Roman = Times, Courier New = Courier */
  function pdfTextWidth(mc, s, f, size) {
    var fam = f.face === 'times' ? '"Times New Roman", Times, serif' : f.face === 'courier' ? '"Courier New", Courier, monospace' : 'Arial, Helvetica, sans-serif';
    mc.font = (/italic/.test(f.style) ? 'italic ' : '') + (/bold/.test(f.style) ? 'bold ' : '') + '100px ' + fam;
    mc.fontKerning = 'none';   /* PDF text has no kerning (the page does: "Te", "AY" sit tighter), so the word is measured as the PDF will draw it */
    return mc.measureText(s).width * size / 100;
  }
  /* 57.49: where a marked box's field sits, in points from the page's top left. data-fm: box = a check box over it; line = typed on
     the rule; after = right of the box's printed words; below (the default) = under the box's label, one line high unless it is
     item 20 (remarks) */
  function ffOp(el, r, k, X, Y) {
    var m = el.getAttribute('data-fm') || 'below', name = el.getAttribute('data-ff'), pt = 1 / k, x0, x1, y0, y1, kind = 'text', ml = false;
    if (m === 'box') { x0 = r.left; x1 = r.right; y0 = r.top; y1 = r.bottom; kind = 'box'; }
    else if (m === 'line') { x0 = r.left; x1 = r.right; y1 = r.bottom - 0.5 * pt; y0 = y1 - 10 * pt; }
    else if (m === 'after') {
      var rg = el.ownerDocument.createRange(), end = r.left; rg.selectNodeContents(el);
      Array.prototype.forEach.call(rg.getClientRects(), function (q) { if (q.width > 0.5) end = Math.max(end, q.right); });
      x0 = end + 3 * pt; x1 = r.right - 2 * pt; y0 = r.top + pt; y1 = r.bottom - pt;
    } else {
      /* typed under the label's words, not its item number - as on a typed form, and where the reader looks for it */
      var lab = el.querySelector('i, .thru'), sp = lab && lab.querySelector('s'), top = lab ? lab.getBoundingClientRect().bottom : r.top; ml = /\.i20$/.test(name);
      x0 = sp ? sp.getBoundingClientRect().right + pt : r.left + 3 * pt; x1 = r.right - 2 * pt; y0 = top + 0.5 * pt; y1 = r.bottom - pt; if (!ml) y1 = Math.min(y1, y0 + 13 * pt);
    }
    if (x1 - x0 < 6 * pt || y1 - y0 < 5 * pt) return null;
    var h = (y1 - y0) * k;
    /* 57.50: 7 point at the least (6 was hard to read once scanned), and no bigger than lets a date or a figure ("11/20/2026",
       "000,000.00") fit across the box - a program types at the field's own size and cuts off what does not fit */
    var wp = (x1 - x0) * k, fs = ml ? 9 : Math.max(7, Math.min(9, h * 0.8)); if (!ml && kind === 'text') fs = Math.max(5.5, Math.min(fs, (wp - 4) / 5.7));
    return {t: 'field', name: name, kind: kind, ml: ml, x: X(x0), y: Y(y0), w: wp, h: h, fs: Math.round(fs * 10) / 10};
  }
  function ffOps(pg) {
    var R = pg.getBoundingClientRect(), k = 612 / R.width, X = function (x) { return (x - R.left) * k; }, Y = function (y) { return (y - R.top) * k; };
    return Array.prototype.map.call(pg.querySelectorAll('[data-ff]'), function (el) { return ffOp(el, el.getBoundingClientRect(), k, X, Y); }).filter(Boolean);
  }
  /* an empty field, no border or fill, so the page prints as it shows; a check box marks with an X */
  function pdfField(out, o, top) {
    var A = window.jspdf || {}, F;
    try {
      if (o.kind === 'box') {
        if (!A.AcroFormCheckBox) return; F = new A.AcroFormCheckBox(); F.caption = '8'; F.appearanceState = 'Off';
        /* 57.50: unticked means Off - jsPDF saves every box as "On", and a program that fills or flattens the form (Acrobat, an
           e-signature service, pdf-lib) then ticks them all - and each state has its own look, drawn with lines, not a font
           glyph: On an X inside the box, Off nothing */
        F.value = 'Off';
        var AP = A.AcroFormAppearance && A.AcroFormAppearance.CheckBox;
        if (AP && AP.OffPushDown) {
          var look = function (on) { return function (fo) { var x = AP.OffPushDown(fo), w = o.w, h = o.h, m = Math.max(1, Math.min(w, h) * 0.18), f = function (v) { return (Math.round(v * 100) / 100).toFixed(2); };
            x.stream = on ? 'q 0 G 1 w 1 J ' + f(m) + ' ' + f(m) + ' m ' + f(w - m) + ' ' + f(h - m) + ' l S ' + f(m) + ' ' + f(h - m) + ' m ' + f(w - m) + ' ' + f(m) + ' l S Q' : 'q Q'; return x; }; };
          F.appearanceStreamContent = {N: {On: look(true), Off: look(false)}};
        }
      } else {
        if (!A.AcroFormTextField) return; F = new A.AcroFormTextField(); F.multiline = !!o.ml; F.fontSize = o.fs; F.value = '';
        /* 57.50: jsPDF leaves a text field's font and size (/DA) out, so each program picks its own - item 20 came out huge and
           12A tiny once typed into. Its field class is the only thing that hides /DA, so the field is written as a plain field
           (it keeps /FT /Tx and its own flags) */
        var base = Object.getPrototypeOf(A.AcroFormTextField.prototype); if (base) Object.setPrototypeOf(F, base);
      }
      F.fieldName = o.name; F.Rect = [o.x, o.y - top, o.w, o.h]; out.addField(F);
      /* the form's own font list and default text, for programs that look there for the fields' font */
      var root = out.internal && out.internal.acroformPlugin && out.internal.acroformPlugin.acroFormDictionaryRoot;
      if (root && !Object.prototype.hasOwnProperty.call(root, 'DR')) { Object.defineProperty(root, 'DR', {value: '2 0 R', enumerable: true, configurable: false}); root.DA = '/F1 9 Tf 0 g'; }
    } catch (e) {}
  }
  async function vectorPdf(J, pgs) {
    /* jsPDF 2.5.1 writes form fields as empty streams when it compresses, and PDF readers then drop them: a page with fields is not compressed */
    var out = new J({unit: 'pt', format: 'letter', compress: !pgs.some(function (p) { return p.querySelector('[data-ff]'); })}), W = 612, H = 792, first = true, mc = document.createElement('canvas').getContext('2d');
    for (var pi = 0; pi < pgs.length; pi++) {
      var pg = pgs[pi], win = pg.ownerDocument.defaultView, R = pg.getBoundingClientRect(), k = W / R.width, kf = W / pg.offsetWidth;   /* k: positions (the preview may be scaled), kf: font sizes */
      var slices = Math.max(1, Math.ceil(R.height * k / H - 0.01)), ops = [];
      var X = function (x) { return (x - R.left) * k; }, Y = function (y) { return (y - R.top) * k; };
      /* boxes: backgrounds and borders */
      Array.prototype.forEach.call([pg].concat(Array.prototype.slice.call(pg.querySelectorAll('*'))), function (el) {
        var cs = win.getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return;
        var r = el.getBoundingClientRect(); if (!r.width && !r.height) return;
        var bg = rgbOf(cs.backgroundColor); if (bg && bg.a > 0.05 && el !== pg) ops.push({t: 'rect', x: X(r.left), y: Y(r.top), w: r.width * k, h: r.height * k, c: bg});
        [['Top', r.left, r.top, r.right, r.top], ['Bottom', r.left, r.bottom, r.right, r.bottom], ['Left', r.left, r.top, r.left, r.bottom], ['Right', r.right, r.top, r.right, r.bottom]].forEach(function (s) {
          var w = parseFloat(cs['border' + s[0] + 'Width']) || 0, st = cs['border' + s[0] + 'Style'], c = rgbOf(cs['border' + s[0] + 'Color']);
          if (w <= 0 || st === 'none' || st === 'hidden' || !c || c.a < 0.05) return;
          var off = w * k / 2 * (s[0] === 'Top' || s[0] === 'Left' ? 1 : -1), hz = s[0] === 'Top' || s[0] === 'Bottom';
          ops.push({t: 'line', x1: X(s[1]), y1: Y(s[2]) + (hz ? off : 0), x2: X(s[3]), y2: Y(s[4]) + (hz ? off : 0), xo: hz ? 0 : off, w: w * kf, c: c, dash: st === 'dashed' ? [3, 2] : st === 'dotted' ? [1, 1.5] : null});
        });
        var tag = el.tagName.toLowerCase();
        if ((tag === 'img' || tag === 'canvas' || tag === 'svg') && r.width > 1) ops.push({t: 'img', el: el, x: X(r.left), y: Y(r.top), w: r.width * k, h: r.height * k, r: r});
        if (tag === 'li' && cs.listStyleType && cs.listStyleType !== 'none') {
          var idx = Array.prototype.indexOf.call(el.parentElement.children, el) + 1, mark = /decimal/.test(cs.listStyleType) ? idx + '.' : /circle/.test(cs.listStyleType) ? 'o' : '•';
          var lr = el.getClientRects()[0]; if (lr) ops.push({t: 'text', s: mark, x: X(lr.left) - (parseFloat(cs.fontSize) * kf) * (mark.length > 1 ? 1.4 : 0.9), base: Y(lr.top) + (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2) * k * 0.5 + parseFloat(cs.fontSize) * kf * 0.35, size: parseFloat(cs.fontSize) * kf, f: pdfFont(cs), c: rgbOf(cs.color)});
        }
      });
      ops = ops.concat(ffOps(pg));
      /* text: word by word at its laid-out position */
      var tw = pg.ownerDocument.createTreeWalker(pg, 4), node, rg = pg.ownerDocument.createRange();
      while ((node = tw.nextNode())) {
        var par = node.parentElement; if (!par || /^(script|style)$/i.test(par.tagName)) continue;
        var cs2 = win.getComputedStyle(par); if (cs2.visibility === 'hidden' || cs2.display === 'none') continue;
        var size = parseFloat(cs2.fontSize) * kf, f = pdfFont(cs2), col = rgbOf(cs2.color) || {r: 0, g: 0, b: 0}, ul = underlined(par, pg);
        mc.font = cs2.fontStyle + ' ' + cs2.fontWeight + ' ' + cs2.fontSize + ' ' + cs2.fontFamily;
        var mm = mc.measureText('Hg'), asc = mm.fontBoundingBoxAscent || parseFloat(cs2.fontSize) * 0.8, desc = mm.fontBoundingBoxDescent || parseFloat(cs2.fontSize) * 0.2;
        /* 57.19: text styled as capitals (text-transform) is written in capitals, as it shows */
        var tt = cs2.textTransform, cap = function (w) { return tt === 'uppercase' ? w.toUpperCase() : tt === 'lowercase' ? w.toLowerCase() : tt === 'capitalize' ? w.charAt(0).toUpperCase() + w.slice(1) : w; };
        var re = /\S+/g, m; while ((m = re.exec(node.data))) {
          rg.setStart(node, m.index); rg.setEnd(node, m.index + m[0].length);
          var rs = rg.getClientRects(); if (!rs.length) continue; var wr = rs[0]; if (wr.width < 0.1) continue;
          var base = Y(wr.top) + ((wr.height / k - (asc + desc)) / 2 + asc) * k;
          var sp = /\s/.test(node.data.charAt(m.index + m[0].length));   /* a space follows: written too, so copied text keeps its word breaks */
          ops.push({t: 'text', s: cap(m[0]), sp: sp, x: X(wr.left), base: base, w: wr.width * k, size: size, f: f, c: col, ul: ul, box: {x: X(wr.left), y: Y(wr.top), w: wr.width * k, h: wr.height * k}, css: mc.font});
        }
      }
      /* draw, one PDF page per letter-sized slice */
      for (var sl = 0; sl < slices; sl++) {
        if (!first) out.addPage(); first = false;
        var top = sl * H, inS = function (y) { return y >= top - 2 && y < top + H + 2; };
        for (var oi = 0; oi < ops.length; oi++) {
          var o = ops[oi];
          if (o.t === 'rect' && inS(o.y + o.h / 2)) { out.setFillColor(o.c.r, o.c.g, o.c.b); out.rect(o.x, o.y - top, o.w, o.h, 'F'); }
          else if (o.t === 'field') { if (inS(o.y + o.h / 2)) pdfField(out, o, top); }
          else if (o.t === 'line' && inS((o.y1 + o.y2) / 2)) { out.setDrawColor(o.c.r, o.c.g, o.c.b); out.setLineWidth(o.w); if (o.dash) out.setLineDashPattern(o.dash, 0); out.line(o.x1 + o.xo, o.y1 - top, o.x2 + o.xo, o.y2 - top); if (o.dash) out.setLineDashPattern([], 0); }
          else if (o.t === 'img' && inS(o.y + o.h / 2)) {
            try {
              var cv = document.createElement('canvas'), sc = 3; cv.width = Math.max(1, Math.round(o.r.width * sc)); cv.height = Math.max(1, Math.round(o.r.height * sc)); var g = cv.getContext('2d');
              if (o.el.tagName.toLowerCase() === 'svg') { var xml = new XMLSerializer().serializeToString(o.el), im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml); await im.decode(); g.drawImage(im, 0, 0, cv.width, cv.height); }
              else g.drawImage(o.el, 0, 0, cv.width, cv.height);
              out.addImage(cv.toDataURL('image/png'), 'PNG', o.x, o.y - top, o.w, o.h);
            } catch (e) {}
          } else if (o.t === 'text' && inS(o.base)) {
            out.setTextColor(o.c.r, o.c.g, o.c.b); out.setFont(o.f.face, o.f.style); out.setFontSize(o.size);
            var s = o.s;
            if (/[☐☑☒]/.test(s)) {   /* ballot boxes: drawn as boxes (not in the PDF's standard fonts) */
              var bx = o.x + o.size * 0.08, bs = o.size * 0.72, by = o.base - bs * 0.95;
              out.setDrawColor(o.c.r, o.c.g, o.c.b); out.setLineWidth(o.size * 0.06); out.rect(bx, by - top, bs, bs);
              if (/[☑☒]/.test(s)) { out.line(bx + bs * 0.18, by + bs * 0.18 - top, bx + bs * 0.82, by + bs * 0.82 - top); out.line(bx + bs * 0.82, by + bs * 0.18 - top, bx + bs * 0.18, by + bs * 0.82 - top); }
              s = s.replace(/[☐☑☒]/g, ''); if (!s) continue;
              out.text(s, o.x + o.size * 0.95, o.base - top, {charSpace: 0}); continue;
            }
            if (!WINANSI.test(s)) {   /* characters the standard fonts don't have: this word goes in as a sharp picture */
              var c2 = document.createElement('canvas'), z = 4; c2.width = Math.ceil(o.box.w / k * z); c2.height = Math.ceil(o.box.h / k * z); var g2 = c2.getContext('2d');
              g2.scale(z, z); g2.font = o.css; g2.fillStyle = 'rgb(' + o.c.r + ',' + o.c.g + ',' + o.c.b + ')'; g2.textBaseline = 'alphabetic'; g2.fillText(s, 0, (o.base - o.box.y) / k);
              out.addImage(c2.toDataURL('image/png'), 'PNG', o.box.x, o.box.y - top, o.box.w, o.box.h); continue;
            }
            var pw = pdfTextWidth(mc, s, o.f, o.size), cs = s.length ? (o.w - pw) / s.length : 0;   /* the PDF font is a close match: spacing between letters is nudged so each word keeps its exact width (and the spaces between words stay) */
            out.text(o.sp ? s + ' ' : s, o.x, o.base - top, {charSpace: Math.abs(cs) < o.size * 0.25 ? cs : 0});   /* always set: the PDF keeps the last letter spacing for the words after it */
            if (o.ul) { out.setDrawColor(o.c.r, o.c.g, o.c.b); out.setLineWidth(Math.max(0.5, o.size * 0.06)); out.line(o.x, o.base + o.size * 0.12 - top, o.x + o.w, o.base + o.size * 0.12 - top); }
          }
        }
      }
    }
    out.__vector = true;
    return out;
  }
  /* 57.46: Open in Ghost Calligrapher. The PDF is kept in this browser's recent-files store, which Ghost Calligrapher
     (jcodomo.github.io/calligrapher2 - same site, same storage) lists and opens with #/sign/<id>: the record ghost-bridge.js
     writes for a download. MT_GHOST_URL points the link elsewhere for a local test. */
  var ghostReady = null;
  function ghostUrl() { return window.MT_GHOST_URL || 'https://jcodomo.github.io/calligrapher2/'; }
  function ghostKeep(name, buf) {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('cal2recents', 1);
      r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains('docs')) r.result.createObjectStore('docs', {keyPath: 'id'}); };
      r.onerror = function () { rej(r.error || new Error('This browser would not keep the PDF for Ghost Calligrapher.')); };
      r.onsuccess = function () {
        var db = r.result, id = Date.now() + '-' + Math.random().toString(36).slice(2, 7), size = buf.byteLength, tr = db.transaction('docs', 'readwrite'), st = tr.objectStore('docs'), list = [];
        st.openCursor().onsuccess = function (e) { var c = e.target.result; if (c) { list.push({id: c.value.id, name: c.value.name, size: c.value.size, ts: c.value.ts}); c.continue(); return; }
          var keep = list.filter(function (x) { if (x.name === name && x.size === size) { st.delete(x.id); return false; } return true; });
          st.put({id: id, name: name, type: 'pdf', size: size, bytes: buf, thumb: '', ts: Date.now(), from: 'mtgcalc'});
          keep.sort(function (a, b) { return b.ts - a.ts; }).slice(9).forEach(function (x) { st.delete(x.id); }); };
        tr.oncomplete = function () { try { localStorage.setItem('ghost_last_pdf', JSON.stringify({id: id, name: name})); } catch (e) {} db.close(); res(id); };
        tr.onerror = tr.onabort = function () { db.close(); rej(tr.error || new Error('This browser would not keep the PDF for Ghost Calligrapher.')); };
      };
    });
  }
  function ghostBtn(label) { var b = document.querySelector('#mtB [data-a="ghost"]'); if (!b) return; b.textContent = label || 'Open in Ghost Calligrapher'; b.disabled = label === 'Building PDF…'; b.classList.toggle('pri', !!ghostReady && !!label); if (!label) ghostReady = null; }
  /* to = a tab opened by the click (or true when the browser blocked it): the PDF opens in Ghost Calligrapher instead of downloading */
  async function pdf(to) {
    var btn = document.querySelector('#mtB [data-a="' + (to ? 'ghost' : 'pdf') + '"]'); if (btn) { btn.textContent = 'Building PDF…'; btn.disabled = true; }
    try {
      if (!window.html2canvas) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
      if (!(window.jspdf && window.jspdf.jsPDF) && !window.jsPDF) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
      var J = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF; if (!window.html2canvas || !J) throw new Error('The PDF tools could not be loaded - use Print and choose Save as PDF.');
      var doc = $('mtBframe').contentDocument, pgs = Array.prototype.slice.call(doc.querySelectorAll('.pg')), out = null, W = 612, H = 792, first = true;
      try { if (doc.fonts && doc.fonts.ready) await doc.fonts.ready; out = await vectorPdf(J, pgs); } catch (ve) { out = null; }
      if (!out) out = new J({unit: 'pt', format: 'letter'});
      for (var i = 0; !out.__vector && i < pgs.length; i++) {
        var cv = await html2canvas(pgs[i], {scale: 2, backgroundColor: '#ffffff', logging: false, windowWidth: 816}), ph = Math.round(cv.width * H / W);
        for (var y = 0; y < cv.height - 4; y += ph) {
          var sl = document.createElement('canvas'); sl.width = cv.width; sl.height = Math.min(ph, cv.height - y); sl.getContext('2d').fillStyle = '#fff'; sl.getContext('2d').fillRect(0, 0, sl.width, sl.height); sl.getContext('2d').drawImage(cv, 0, y, cv.width, sl.height, 0, 0, cv.width, sl.height);
          if (!first) out.addPage(); first = false; out.addImage(sl.toDataURL('image/jpeg', .92), 'JPEG', 0, 0, W, sl.height * W / cv.width);
          var t0 = y * W / cv.width, t1 = t0 + sl.height * W / cv.width; ffOps(pgs[i]).forEach(function (o) { var c = o.y + o.h / 2; if (c >= t0 && c < t1) pdfField(out, o, t0); });
        }
      }
      var nm = ((cur === 'voe' && drafts.voe.style === 'worksheet' ? 'Lender income worksheet' : B[cur].label) + ' ' + (names((drafts[cur].buyers || drafts[cur].borrowers || drafts[cur].tenants || (drafts[cur].reqs || []).map(function (r) { return r && r.appName; })))[0] || '') + ' ' + iso()).replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim();
      if (!to) out.save(nm + '.pdf');
      else {
        var id = await ghostKeep(nm + '.pdf', out.output('arraybuffer')), url = ghostUrl() + '#/sign/' + encodeURIComponent(id);
        if (to !== true && !to.closed) { to.location.href = url; ghostBtn(''); return; }
        /* the tab was blocked: the next click opens it (a click is always let through) */
        ghostReady = {url: url, t: Date.now()}; ghostBtn('Ready - open in Ghost ↗'); return;
      }
    } catch (e) { if (to && to !== true) try { to.close(); } catch (x) {} alert(e && e.message || e); }
    if (to) ghostBtn(''); else if (btn) { btn.textContent = 'Download PDF'; btn.disabled = false; }
  }
  var lastFocus = null;
  /* opts.style picks a layout (or the gift letter's type) as the builder opens - used by search */
  function open(type, opts) {
    mount(); if (type && B[type]) cur = type; ensure(cur);
    var fc = opts && opts.fromCalc && cur === 'voe' ? voeFromCalc() : null;
    if (opts && opts.style && drafts[cur]) { var sk = cur === 'gift' ? 'type' : 'style'; drafts[cur][sk] = opts.style; if (cur === 'gift') { var gd = giftDefaults(opts.style); for (var gk in gd) drafts.gift[gk] = gd[gk]; drafts.gift.upTo = opts.style === 'conv'; } persist(); }
    lastFocus = document.activeElement; $('mtB').classList.add('open'); document.documentElement.style.overflow = 'hidden';
    renderNav(); renderForm(); refresh(true);
    if (fc != null) voeCalcSaid(fc);
    var c = document.querySelector('#mtB [data-a="close"]'); if (c) c.focus();
  }
  function close() { var w = $('mtB'); if (!w) return; saveVersion(cur, 'Closed'); var vm = $('mtBvmenu'); if (vm) vm.hidden = true; w.classList.remove('open'); document.documentElement.style.overflow = ''; if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {} }

  /* ------------------------------------------------------------ entry points */
  function hooks() {
    /* the Loan Suite's own Addendum and Lease buttons open the new builders; the older forms stay one click away there */
    if (window.V14 && V14.open && !V14.open.__mtb) {
      var o = V14.open, w = function (id) { if (id === 'v14AddModal' && !w.classic) return open('addendum'); if (id === 'v14LeaseModal' && !w.classic) return open('lease'); return o.apply(this, arguments); };
      w.__mtb = true; V14.__mtbOrig = o; V14.open = w;
    }
    if (window.V15 && V15.openPay && !V15.openPay.__mtb) { var op = function () { open('pay'); }; op.__mtb = true; V15.openPay = op; }
    /* a Build button on the Income Calculator's Documents tab and the Loan Suite's Documents pages */
    ['panel-docs', 'v50UnifiedDocuments'].forEach(function (id) {
      var host = $(id); if (!host || host.querySelector('.mt-build-entry')) return;
      var d = document.createElement('div'); d.className = 'mt-build-entry no-print';
      d.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin:0 0 14px;padding:12px 14px;border-radius:12px;border:1px solid rgba(90,162,255,.45);background:rgba(90,162,255,.08)';
      d.innerHTML = '<div><b style="font-size:14px">Document builder</b><div style="font-size:12.5px;opacity:.8">Addendum, lease, contractor estimate, profit and loss, Schedule C analysis, pay statement, gift letter, Loan Estimate draft, commitment letter, MI and renovation fees.</div></div><div style="display:flex;flex-wrap:wrap;gap:6px">' +
        ORDER.map(function (k) { return '<button type="button" class="btn btn-light btn-sm" data-mtb="' + k + '" style="cursor:pointer">' + B[k].label + '</button>'; }).join('') + '</div>';
      d.addEventListener('click', function (e) { var b = e.target.closest('[data-mtb]'); if (b) open(b.getAttribute('data-mtb')); });
      var head = host.querySelector(':scope > .section-head, :scope > header'); head && head.nextSibling ? host.insertBefore(d, head.nextSibling) : host.insertBefore(d, host.firstChild);
    });
  }
  /* v57 phase 4: no polling - hooks run when the page is ready and shortly after clicks, when the Documents panels appear */
  var hT = 0; setTimeout(hooks, 400); setTimeout(hooks, 1500); document.addEventListener('click', function () { clearTimeout(hT); hT = setTimeout(hooks, 300); }, true);
  /* what search can find without opening the builder: every document type, layout and sample scope */
  function catalog() {
    var lists = {commit: COMMIT_STYLES, addendum: ADD_STYLES, lease: LEASE_STYLES, estimate: EST_STYLES, pl: PL_STYLES, pay: PAY_STYLES, gift: GIFT_TYPES, lox: LOX_STYLES, cpa: CPA_STYLES, voe: VOE_STYLES, schc: [['analysis', 'Cash-flow analysis'], ['summary', 'One-page summary']]};
    return ORDER.map(function (k) { return {type: k, label: B[k].label, sub: B[k].sub, styles: lists[k] || []}; }).concat([{type: 'estimate', label: 'Contractor estimate sample scopes', sub: '', styles: [], presets: Object.keys(EST_PRESETS).map(function (k) { return [k, EST_PRESETS[k][0]]; })}]);
  }
  window.MTBuild = {open: open, close: close, catalog: catalog, builders: B, drafts: function () { return drafts; }, parseApproval: parseApproval, parseContract: parseContract, parseCpaLetter: parseCpaLetter, voePart2: voePart2, readVoe: readVoe, file: file, transferTax: transferTax};
})();
