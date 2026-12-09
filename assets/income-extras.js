/* Mortgage Suite 55.22 - Income Calculator extras, in the calculator's own card style.
   - Non-QM (56.0: inside Other Income, added with "Add Non-QM"): 12 / 24-month bank statement income, profit-and-loss income,
     DSCR (amortizing or interest-only, short-term-rental haircut) and the DSCR prepayment penalty schedules - the Comprehensive
     Agency Income Calculator's tabs 8 and 9. Bank statements and P&Ls can be uploaded; OCR fills the matching fields.
     57.52: the bank statement card is a bank statement income calculator - each period's NSF count, total deposits and excluded
     large, other and additional deposits, with errors, totals, the 1003 comparison and underwriter comments - and prints as a worksheet.
   - VA residual income: the 5% reduction for an active-duty or retired borrower near a military base.
   - Schedule E: the personal-use test (personal days above the greater of 14 days or 10% of fair rental days).
   - AUS Findings: the NMB guide's explanation of every income type, by agency. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function G(n) { try { return (0, eval)(n); } catch (e) { return undefined; } }
  function N(v) { var t = String(v == null ? '' : v).trim(), g = /^\(.*\)$/.test(t) || /-$/.test(t); t = t.replace(/[()$,\s%]/g, '').replace(/-$/, ''); var n = parseFloat(t); return isFinite(n) ? (g && n > 0 ? -n : n) : 0; }
  function usd(v, d) { d = d == null ? 2 : d; var n = N(v); return (n < 0 ? '−' : '') + '$' + Math.abs(n).toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d}); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }

  /* ------------------------------------------------------------------ state */
  function blankDeposits() { var a = []; for (var i = 0; i < 24; i++) a.push({label: '', nsf: 0, gross: 0, large: 0, inel: 0, add: ''}); return a; }
  function blankPL() { return {use: false, b: 1, months: 12, revenue: 0, cogs: 0, expenses: 0, own: 100, prep: 'cpa', from: '', to: ''}; }
  function state() {
    var S = G('S'); if (!S) return null;
    if (!S.nonqm) S.nonqm = {
      bank: {use: false, b: 1, months: 12, method: 'fixed', expense: 50, own: 100, name: '', bankName: '', acct: '', f1003: 0, comments: '', bizType: '', staff: '', selfEmp: '', prepBy: '', prepCo: '', prepContact: '', exception: '', docs: {}, deposits: blankDeposits()},
      dscr: {use: false, b: 1, loan: 0, rate: 0, term: 360, io: false, rent: 0, haircut: 0, taxes: 0, ins: 0, hoa: 0},
      prepay: {type: 'step54321', years: 5, flat: 3, free: 20, payoff: 0}
    };
    var q = S.nonqm; if (!q.bank.deposits || q.bank.deposits.length < 24) q.bank.deposits = blankDeposits();
    if (!q.pl) q.pl = blankPL();
    /* 56.0: Non-QM lives in Other Income; a section shows once it is added (files that already used one keep it) */
    if (!q.shown) q.shown = {bank: !!q.bank.use, dscr: !!q.dscr.use, pl: !!q.pl.use};
    return q;
  }

  /* ------------------------------------------------------------ calculations */
  var NQM = window.NQM = {};
  NQM.METHODS = {fixed: 'Business account - fixed expense factor', comingled: 'Co-mingled account (business and personal) - fixed expense factor', cpa: 'Business account - CPA / P&L expense ratio', personal: 'Personal account - 100% of business deposits'};
  /* 57.53: the fixed expense factor table - the business type by the number of full-time employees or contractors. Choosing both sets the
     expense ratio; left unchosen, the ratio is typed in as before. Real estate is a property investor, flipper or developer. */
  NQM.FACTORS = {service: [30, 50, 60], product: [40, 60, 70], realestate: [70, 75, 80]};
  NQM.BIZ = {service: 'Service business', product: 'Product business', realestate: 'Real estate investor, flipper or developer'};
  NQM.STAFF = ['0-1', '2-10', '10+'];
  NQM.SELF = {lt1: 'Less than 1 year', ge1: '1 year or more'};
  NQM.DOCS = [['tax', '2 years of tax returns'], ['cpa', 'CPA / tax preparer letter'], ['narrative', 'Business narrative'], ['assets', 'Asset statements'], ['credit', 'Credit report'], ['leases', 'Lease agreements (DSCR / no-ratio)']];
  function tableBiz(B) { return B.method === 'fixed' || B.method === 'comingled'; }
  NQM.factor = function (B) { var row = NQM.FACTORS[B.bizType], i = NQM.STAFF.indexOf(String(B.staff || '')); return tableBiz(B) && row && i >= 0 ? row[i] : null; };
  /* 57.52: the bank statement income calculator. Each period: the NSF count, the total deposits and three kinds of excluded deposits -
     large, other (transfers in, loan proceeds, refunds) and additional amounts, several to a cell ("1,200 + 350"). Total eligible
     deposits over all the statements are averaged, less the expense ratio, times ownership: the income from bank statements. With a
     figure from the initial 1003, qualifying income is the lower of the two. Each period is checked; the trend is information only. */
  function addList(v) { return String(v == null ? '' : v).split(/[+;\s]+/).map(N).filter(function (x) { return x; }).map(Math.abs); }
  function addSum(v) { return addList(v).reduce(function (s, x) { return s + x; }, 0); }
  /* "Oct 2026", "October-26", "10/2026", "2026-10" -> a month number (year * 12 + month), or null */
  function periodKey(s) {
    s = String(s || '').trim().toLowerCase(); if (!s) return null; var m, y = 0, k = null;
    if ((m = s.match(/^([a-z]{3,9})\.?[\s\-\/,']*(\d{2}|\d{4})$/))) { k = MON[m[1].slice(0, 4)]; if (k == null) k = MON[m[1].slice(0, 3)]; y = +m[2]; }
    else if ((m = s.match(/^(\d{1,2})[\/\-.](\d{2}|\d{4})$/))) { k = +m[1] - 1; y = +m[2]; }
    else if ((m = s.match(/^(\d{4})[\/\-.](\d{1,2})$/))) { k = +m[2] - 1; y = +m[1]; }
    if (k == null || k < 0 || k > 11 || !y) return null; if (y < 100) y += 2000; return y * 12 + k;
  }
  function periodName(key) { return new Date(Math.floor(key / 12), key % 12, 1).toLocaleString('en-US', {month: 'short', year: 'numeric'}); }
  NQM.bank = function () {
    var q = state(); if (!q) return null; var B = q.bank, m = N(B.months) === 24 ? 24 : 12;
    var rows = B.deposits.slice(0, m).map(function (d, i) {
      var gross = N(d.gross), large = Math.abs(N(d.large)), inel = Math.abs(N(d.inel)), add = addSum(d.add), excl = large + inel + add;
      return {i: i, label: String(d.label || '').trim(), key: periodKey(d.label), nsf: Math.max(0, Math.round(N(d.nsf))), gross: gross, large: large, inel: inel, add: add,
              excl: excl, net: Math.max(0, gross - excl), over: gross - excl < -0.005, errors: []};
    });
    var sum = function (k) { return rows.reduce(function (s, r) { return s + r[k]; }, 0); };
    var filled = rows.filter(function (r) { return r.gross > 0; }).length, seen = {};
    rows.forEach(function (r) {
      if (r.over) r.errors.push('Excluded deposits are more than the total deposits');
      if (r.gross <= 0 && filled) r.errors.push('No deposits entered - the average still divides by ' + m);
      if (r.key != null) { if (seen[r.key] != null) r.errors.push('Same period as row ' + (seen[r.key] + 1)); else seen[r.key] = r.i; }
    });
    var total = sum('net'), avg = total / m;
    var fac = NQM.factor(B), ratio = B.method === 'personal' ? 0 : (fac != null ? fac : Math.max(0, Math.min(100, N(B.expense)))) / 100;
    var afterExp = avg * (1 - ratio), own = Math.max(0, Math.min(100, N(B.own))) / 100, income = afterExp * own;
    var f1003 = Math.max(0, N(B.f1003)), monthly = f1003 > 0 ? Math.min(income, f1003) : income;
    var keys = rows.filter(function (r) { return r.key != null; }).map(function (r) { return r.key; }), gaps = [];
    if (keys.length > 1) { var lo = Math.min.apply(null, keys), hi = Math.max.apply(null, keys); if (hi - lo < 48) for (var k = lo; k <= hi; k++) if (seen[k] == null) gaps.push(k); }
    var trend = null, h = m / 2, dated = rows.filter(function (r) { return r.key != null && r.gross > 0; }).sort(function (a, b) { return a.key - b.key; });
    if (dated.length === m && !gaps.length) {
      var av = function (a) { return a.reduce(function (s, r) { return s + r.net; }, 0) / a.length; };
      trend = {half: h, recent: av(dated.slice(h)), prior: av(dated.slice(0, h))}; trend.pct = trend.prior ? (trend.recent - trend.prior) / trend.prior : 0;
    }
    return {months: m, rows: rows, filled: filled, nsf: sum('nsf'), gross: sum('gross'), large: sum('large'), inel: sum('inel'), add: sum('add'), excl: sum('excl'),
            total: total, avg: avg, avgGross: sum('gross') / m, ratio: ratio, expense: avg * ratio, own: own, income: income, f1003: f1003, monthly: monthly,
            capped: f1003 > 0 && income > f1003 + 0.005, errors: rows.reduce(function (s, r) { return s + r.errors.length; }, 0), gaps: gaps, trend: trend,
            dated: keys.length, used: B.use ? monthly : 0, afterExp: afterExp, method: B.method, factor: fac, bizType: B.bizType || '', staff: B.staff || '', selfEmp: B.selfEmp || ''};
  };
  /* what the calculator flags below the table, most serious first */
  NQM.bankChecks = function (b) {
    b = b || NQM.bank(); if (!b) return [];
    var prof = profileChecks(b);
    if (!b.filled) return [{t: 'info', h: 'Enter each statement\'s total deposits and exclusions, or upload the statements.'}].concat(prof);
    var out = [];
    if (b.errors) out.push({t: 'bad', h: b.errors + ' error' + (b.errors === 1 ? '' : 's') + ' in the periods - see the Errors column.'});
    if (b.gaps.length) out.push({t: 'bad', h: 'No statement for ' + b.gaps.slice(0, 4).map(periodName).join(', ') + (b.gaps.length > 4 ? ' and ' + (b.gaps.length - 4) + ' more' : '') + ' - the statements need to be consecutive.'});
    if (b.nsf) out.push({t: 'warn', h: b.nsf + ' NSF / overdraft item' + (b.nsf === 1 ? '' : 's') + ' in ' + b.months + ' months. Programs set a limit, and most ask for a letter of explanation.'});
    if (b.avgGross > 0) out.push({t: 'info', h: 'Large deposits: programs set the line - often any single deposit over 50% of the average monthly deposits, ' + usd(b.avgGross / 2) + ' here (average ' + usd(b.avgGross) + ' a month). Exclude it, or document that it is business income.'});
    if (b.trend) {
      var p = b.trend.pct, dir = Math.abs(p) < 0.005 ? 'level' : (p < 0 ? 'down ' : 'up ') + Math.abs(100 * p).toFixed(1) + '%';
      out.push({t: p <= -0.2 ? 'warn' : 'info', h: 'Trend, for information: the last ' + b.trend.half + ' months average ' + usd(b.trend.recent) + ' of eligible deposits against ' + usd(b.trend.prior) + ' for the ' + b.trend.half + ' before - ' + dir + '.' + (p <= -0.2 ? ' A falling trend may need an explanation.' : '')});
    } else if (b.filled === b.months && b.dated < b.months) out.push({t: 'info', h: 'Enter each statement\'s period (for example Oct 2026) to check that the months are consecutive and to see the trend.'});
    return out.concat(prof);
  };
  /* 57.53: the borrower and the business behind the statements */
  function profileChecks(b) {
    var out = [], pc = Math.round(b.own * 100);
    if (b.selfEmp === 'lt1') out.push({t: 'warn', h: 'Self-employed less than 1 year: most bank statement programs need at least 1 year, many 2. Check the program before submitting.'});
    if (b.own > 0 && b.own < 0.25) out.push({t: 'warn', h: pc + '% ownership: most bank statement programs need the borrower to own at least 25% of the business.'});
    if (b.method === 'comingled') out.push({t: 'info', h: 'Co-mingled account: count the business deposits; put personal deposits - payroll, transfers from personal accounts - in Excluded other deposits.'});
    if (b.factor != null) out.push({t: 'info', h: 'Expense factor ' + b.factor + '% from the table: ' + NQM.BIZ[b.bizType].toLowerCase() + ', ' + b.staff + ' full-time employees or contractors. The business type and head count need to match what underwriting will find - the table shows the income at every factor.'});
    else if (b.method === 'fixed' || b.method === 'comingled') out.push({t: 'info', h: 'Choose the business type and the number of full-time employees or contractors to take the expense factor from the table, or keep the ' + Math.round(b.ratio * 1000) / 10 + '% entered.'});
    return out;
  }
  function cmp1003(b) {
    if (!b.f1003) return {t: 'info', h: 'Enter the monthly income from the initial 1003 to compare. Qualifying income is the lower of the two; left at 0, the statements alone are used.'};
    if (b.capped) return {t: 'warn', h: 'The statements support ' + usd(b.income) + ' a month, more than the ' + usd(b.f1003) + ' on the 1003, so qualifying income is the 1003 figure: <b>' + usd(b.monthly) + '</b>.'};
    if (b.income < b.f1003 - 0.005) return {t: 'bad', h: 'The statements support ' + usd(b.income) + ' a month, ' + usd(b.f1003 - b.income) + ' less than the ' + usd(b.f1003) + ' on the 1003. Qualifying income is the lower: <b>' + usd(b.monthly) + '</b>.'};
    return {t: 'good', h: 'The statements support the ' + usd(b.f1003) + ' on the 1003.'};
  }
  NQM.dscr = function () {
    var q = state(); if (!q) return null; var D = q.dscr, L = N(D.loan), r = N(D.rate) / 100 / 12, n = Math.max(1, N(D.term) || 360);
    var pi = L ? (r ? L * r / (1 - Math.pow(1 + r, -n)) : L / n) : 0, io = L * N(D.rate) / 100 / 12;
    var rent = N(D.rent) * (1 - Math.max(0, Math.min(100, N(D.haircut))) / 100), pay = D.io ? io : pi;
    var pitia = pay + N(D.taxes) + N(D.ins) + N(D.hoa), ratio = pitia ? rent / pitia : 0;
    var tier = !pitia ? '' : ratio >= 1.2 ? 'Strong DSCR (1.20x or better)' : ratio >= 1 ? 'Standard DSCR (1.00x or better)' : ratio >= 0.75 ? 'Sub-1.00 DSCR (0.75x-0.99x) - limited programs' : 'Below 0.75x - not eligible';
    return {pi: pi, io: io, payment: pay, rent: rent, pitia: pitia, ratio: ratio, tier: tier, net: rent - pitia, used: D.use ? rent - pitia : 0};
  };
  NQM.PREPAY = {step54321: 'Gradual step-down 5/4/3/2/1', step321: 'Gradual step-down 3/2/1', flat: 'Fixed flat percentage', sixmo: '6 months interest on 80% of the balance'};
  NQM.prepay = function () {
    var q = state(); if (!q) return null; var P = q.prepay, D = q.dscr, years = Math.max(0, Math.min(5, Math.round(N(P.years))));
    var free = Math.max(0, N(P.free)) / 100, subject = Math.max(0, N(P.payoff) - N(D.loan) * free), rate = N(D.rate) / 100;
    var S5 = [.05, .04, .03, .02, .01], S3 = [.03, .02, .01, 0, 0], out = [];
    for (var y = 1; y <= 5; y++) {
      var on = y <= years, row = {year: y, s5: on ? subject * S5[y - 1] : 0, s3: on ? subject * S3[y - 1] : 0, flat: on ? subject * N(P.flat) / 100 : 0,
        sixmo: on ? N(P.payoff) * (1 - free) * rate / 2 : 0};
      row.used = P.type === 'step321' ? row.s3 : P.type === 'flat' ? row.flat : P.type === 'sixmo' ? row.sixmo : row.s5;
      row.pct = N(P.payoff) ? row.used / N(P.payoff) : 0; out.push(row);
    }
    return {subject: subject, rows: out};
  };
  /* 56.0: profit and loss statement only - net profit over the P&L period, times ownership */
  NQM.PREP = {cpa: 'Prepared or signed by a CPA / EA / tax preparer', borrower: 'Borrower-prepared (most programs also need 2-3 months of bank statements)'};
  NQM.pl = function () {
    var q = state(); if (!q) return null; var P = q.pl, m = N(P.months) === 24 ? 24 : 12;
    var gross = N(P.revenue) - N(P.cogs), net = gross - N(P.expenses), own = Math.max(0, Math.min(100, N(P.own))) / 100;
    var monthly = net / m * own, margin = N(P.revenue) ? net / N(P.revenue) : 0;
    return {months: m, gross: gross, net: net, own: own, avg: net / m, monthly: monthly, margin: margin, used: P.use ? monthly : 0};
  };
  NQM.total = function () { var b = NQM.bank(), d = NQM.dscr(), p = NQM.pl(); return {bank: b ? b.used : 0, dscr: d ? d.used : 0, pl: p ? p.used : 0}; };
  NQM.set = function (sec, key, val, num) {
    var q = state(); if (!q) return; q[sec][key] = num ? N(val) : val;
    if (sec === 'bank' && /^prep/.test(key)) { try { var pv = {}; ['prepBy', 'prepCo', 'prepContact'].forEach(function (k) { pv[k] = q.bank[k] || ''; }); localStorage.setItem('mt.nqm.prep', JSON.stringify(pv)); } catch (e) {} }
    window.RECALC && window.RECALC(); if (!/^(use|months|method|bizType|staff)$/.test(key)) paint(); else NQM.render();
  };
  NQM.add = function (sec) { var q = state(); if (!q || !q[sec]) return; q.shown[sec] = true; q[sec].use = true; closeMenu(); window.RECALC && window.RECALC(); NQM.render();
    setTimeout(function () { var c = $('nqmCard-' + sec); if (c && c.scrollIntoView) c.scrollIntoView({behavior: 'smooth', block: 'start'}); }, 60); };
  NQM.remove = function (sec) { var q = state(); if (!q || !q[sec]) return; q.shown[sec] = false; q[sec].use = false; window.RECALC && window.RECALC(); NQM.render(); };
  NQM.menu = function () { var m = $('nqmMenu'); if (!m) return; var open = m.hasAttribute('hidden'); if (open) m.removeAttribute('hidden'); else m.setAttribute('hidden', ''); var b = $('nqmAddBtn'); if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false'); };
  function closeMenu() { var m = $('nqmMenu'); if (m) m.setAttribute('hidden', ''); var b = $('nqmAddBtn'); if (b) b.setAttribute('aria-expanded', 'false'); }
  document.addEventListener('click', function (e) { if (!e.target.closest || e.target.closest('#nqmAdd')) return; closeMenu(); });
  NQM.dep = function (i, key, val) { var q = state(); if (!q) return; q.bank.deposits[i][key] = key === 'label' || key === 'add' ? String(val == null ? '' : val) : N(val); window.RECALC && window.RECALC(); paint(); };
  /* underwriter comments: kept as typed, saved with the file when the box is left */
  NQM.note = function (v, save) { var q = state(); if (!q) return; q.bank.comments = String(v == null ? '' : v); if (save && window.RECALC) window.RECALC(); };
  /* 57.53: a cell of the expense factor table, the documents in the file, the exception request */
  NQM.pick = function (biz, staff) {
    var q = state(); if (!q || !NQM.FACTORS[biz] || NQM.STAFF.indexOf(staff) < 0) return; q.bank.bizType = biz; q.bank.staff = staff;
    window.RECALC && window.RECALC(); NQM.render(); var on = document.querySelector('#nqmFt .nqm-fc.on'); if (on) on.focus();
  };
  NQM.doc = function (key, on) { var q = state(); if (!q) return; q.bank.docs = q.bank.docs || {}; q.bank.docs[key] = !!on; window.RECALC && window.RECALC(); };
  NQM.text = function (key, v, save) { var q = state(); if (!q || !/^(comments|exception)$/.test(key)) return; q.bank[key] = String(v == null ? '' : v); if (save && window.RECALC) window.RECALC(); };

  /* ------------------------------------------- 56.0: read uploaded statements (OCR) */
  var MONEY = /\(?-?\$?\s?\d{1,3}(?:,\d{3})+(?:\.\d{2})?\)?|\(?-?\$?\s?\d+\.\d{2}\)?/g;
  function moneys(line) { return (String(line).match(MONEY) || []).map(N); }
  var MON = {jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11};
  function pdate(s) {
    s = String(s || '').trim(); var m;
    if ((m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/))) { var y = +m[3]; if (y < 100) y += 2000; return new Date(y, +m[1] - 1, +m[2]); }
    if ((m = s.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})$/))) { var k = MON[m[1].slice(0, 4).toLowerCase()]; if (k == null) k = MON[m[1].slice(0, 3).toLowerCase()]; if (k != null) return new Date(+m[3], k, +m[2]); }
    if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/))) return new Date(+m[1], +m[2] - 1, +m[3]);
    return null;
  }
  var DT = '(\\d{1,2}[\\/\\-.]\\d{1,2}[\\/\\-.]\\d{2,4}|[A-Z][a-z]{2,8}\\.?\\s+\\d{1,2},?\\s+\\d{4})';
  var RANGE = new RegExp(DT + '\\s*(?:-|–|—|to|through|thru)\\s*' + DT, 'g');
  function monthsBetween(a, b) { if (!a || !b) return 0; return Math.max(1, Math.round(((b - a) / 86400000 + 1) / 30.4375)); }
  function lineValue(lines, labels, avoid) {
    for (var li = 0; li < labels.length; li++) {
      for (var i = 0; i < lines.length; i++) {
        var low = lines[i].toLowerCase(); if (low.indexOf(labels[li]) < 0) continue;
        if (avoid && avoid.test(low)) continue;
        var after = lines[i].slice(low.indexOf(labels[li]) + labels[li].length), v = moneys(after);
        if (!v.length && lines[i + 1]) v = moneys(lines[i + 1]);
        if (v.length) return {value: Math.abs(v[0]), label: labels[li], line: lines[i].trim()};
      }
    }
    return null;
  }
  var NSF = /\bnsf\b|non[- ]?sufficient|insufficient funds|returned item|overdraft (?:item|fee|charge)|paid item fee|returned check/i;
  var NSF_NOT = /\btotal|year[- ]to[- ]date|\bytd\b|this (?:period|statement)|protection|waiv|refund|revers|rebate|limit|policy|may (?:charge|be)/i;
  var BANKS = ['Wells Fargo', 'JPMorgan Chase', 'Chase', 'Bank of America', 'Citibank', 'Capital One', 'TD Bank', 'PNC Bank', 'U.S. Bank', 'US Bank', 'Truist', 'Regions Bank', 'Fifth Third',
    'KeyBank', 'Huntington', 'M&T Bank', 'Santander', 'Citizens Bank', 'BMO', 'HSBC', 'Navy Federal', 'USAA', 'Ally Bank', 'Bluevine', 'Mercury', 'Novo', 'Live Oak Bank', 'First Citizens',
    'Valley National', 'Webster Bank', 'Flagstar', 'Frost Bank', 'Comerica', 'Zions', 'Synovus', 'BankUnited', 'Axos', 'Chime'];
  /* the bank named first in the text (as printed, or in capitals) */
  function bankOf(t) {
    t = String(t || ''); var best = '', at = Infinity;
    BANKS.forEach(function (b) { var q = b.replace(/[.&]/g, '\\$&'), m = t.match(new RegExp('\\b(?:' + q + '|' + q.toUpperCase() + ')\\b')); if (m && m.index < at) { at = m.index; best = b; } });
    return best === 'JPMorgan Chase' ? 'Chase' : best;
  }
  /* the account's last 4 digits: "ending in 1234", "Account ending 1234", "Account number: XXXXXX1234", "Acct # 1234-5678" - not "Ending balance" */
  function last4(t) {
    t = String(t || '');
    var m = t.match(/\bending\s+in\s*:?\s*[x*•.\-\s]*(\d{4})\b/i) || t.match(/\b(?:account|acct\.?)\s+ending\s*:?\s*[x*•.\-\s]*(\d{4})\b/i) || t.match(/\b(?:account|acct)\.?\s*(?:number|no\.?|#)\s*:?\s*([x*•\d]+(?:[ \-][x*•\d]{3,})*)/i);
    if (!m) return ''; var d = m[1].replace(/\D/g, ''); return d.length >= 4 ? d.slice(-4) : '';
  }
  NQM.parseBank = function (text) {
    var t = String(text || ''), marks = [], m; RANGE.lastIndex = 0;
    while ((m = RANGE.exec(t))) { var a = pdate(m[1]), b = pdate(m[2]); if (a && b && b > a && (b - a) / 86400000 < 40) marks.push({i: m.index, a: a, b: b, key: +b}); }
    var seen = {}, chunks = [];
    marks.forEach(function (k, n) { if (seen[k.key]) return; seen[k.key] = 1; chunks.push(k); });
    chunks.forEach(function (c, n) { c.text = t.slice(c.i, n + 1 < chunks.length ? chunks[n + 1].i : t.length); });
    if (!chunks.length) chunks = [{a: null, b: null, text: t}];
    var DEP = ['total deposits and other credits', 'deposits and other credits', 'total deposits and additions', 'deposits and additions', 'total deposits', 'deposits & other credits', 'deposits/credits', 'deposits & credits', 'deposits and credits', 'total credits', 'deposits'];
    var bank0 = bankOf(t), acct0 = last4(t);
    return chunks.map(function (c) {
      var lines = c.text.split(/\r?\n/), dep = lineValue(lines, DEP, /\b(number|#|count|average|avg)\b/);
      var tr = 0; lines.forEach(function (l) { if (/\b(transfer|xfer|trnsfr)\s*(from|in)\b|\bfrom\s+(savings|checking|sav|chk)\b/i.test(l) && !/\btotal\b/i.test(l)) { var v = moneys(l); if (v.length) tr += Math.abs(v[0]); } });
      /* 57.52: an NSF, returned-item or overdraft fee line with an amount is one item; totals, year-to-date and fee-policy text are not */
      var nsf = 0; lines.forEach(function (l) { if (NSF.test(l) && !NSF_NOT.test(l) && moneys(l).length) nsf++; });
      var end = c.b, label = end ? end.toLocaleString('en-US', {month: 'short', year: 'numeric'}) : '';
      return {end: end, label: label, deposits: dep ? dep.value : 0, transfers: Math.round(tr * 100) / 100, nsf: nsf, bank: bankOf(c.text) || bank0, last4: last4(c.text) || acct0, found: dep ? dep.line : ''};
    }).filter(function (s) { return s.deposits > 0; });
  };
  NQM.parsePL = function (text) {
    var lines = String(text || '').split(/\r?\n/), out = {};
    var rev = lineValue(lines, ['total income', 'total revenue', 'total revenues', 'gross receipts', 'total sales', 'gross revenue', 'gross sales', 'net sales', 'sales revenue', 'revenue', 'sales'], /\bnet (income|profit)|other income|cost of/);
    var cogs = lineValue(lines, ['total cost of goods sold', 'cost of goods sold', 'total cost of sales', 'cost of sales', 'cogs']);
    var exp = lineValue(lines, ['total operating expenses', 'total expenses', 'operating expenses', 'total expense']);
    var net = lineValue(lines, ['net ordinary income', 'net income', 'net profit', 'net operating income', 'net earnings']);
    if (rev) out.revenue = rev.value; if (cogs) out.cogs = cogs.value; if (exp) out.expenses = exp.value;
    if (net) { var ln = net.line.toLowerCase(); out.net = /\(|-\$?\d|loss/.test(ln) ? -net.value : net.value; }
    if (out.revenue != null && out.expenses == null && out.net != null) out.expenses = Math.max(0, out.revenue - (out.cogs || 0) - out.net);
    var r; RANGE.lastIndex = 0; if ((r = RANGE.exec(text))) { var a = pdate(r[1]), b = pdate(r[2]); out.months = monthsBetween(a, b); out.from = r[1]; out.to = r[2]; }
    if (!out.months) { var mm = String(text).match(/\b(twelve|12|twenty[- ]four|24)\s+months?\s+(ended|ending)/i); if (mm) out.months = /twelve|12/i.test(mm[1]) ? 12 : 24; }
    return out;
  };
  async function readFile(file) {
    if (window.MTDocs && MTDocs.readText) return MTDocs.readText(file);
    var pdfText = G('pdfText'), ocr = G('ocrImages'), imgs = G('pdfPageImages'), lp = G('loadPdfJs');
    if (/\.pdf$/i.test(file.name)) { if (typeof lp === 'function') await lp(); var r = await pdfText(file), t = r.text || ''; if (t.replace(/\s/g, '').length < 40 && ocr && imgs) t = await ocr(await imgs(r.pdf, 6)); return t; }
    if (/^image\//.test(file.type)) return ocr([await new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = URL.createObjectURL(file); })]);
    return file.text();
  }
  function ocrNote(html, bad) { var o = $('nqmOcr'); if (!o) return; o.hidden = false; o.className = 'nqm-ocr' + (bad ? ' bad' : ''); o.innerHTML = html; }
  NQM.upload = async function (sec, files) {
    files = Array.prototype.slice.call(files || []); if (!files.length) return;
    var q = state(); if (!q) return;
    ocrNote('Reading ' + files.length + ' file(s)… scanned pages use OCR and can take a little while.');
    try {
      if (sec === 'bank') {
        var stmts = [], misses = [];
        for (var i = 0; i < files.length; i++) { var t = await readFile(files[i]), s = NQM.parseBank(t); if (!s.length) misses.push(files[i].name); s.forEach(function (x) { x.file = files[i].name; stmts.push(x); }); }
        stmts.sort(function (a, b) { return (a.end ? +a.end : 0) - (b.end ? +b.end : 0); });
        var dep = q.bank.deposits, filled = [];
        stmts.forEach(function (s) {
          var k = -1; for (var j = 0; j < 24; j++) { if (dep[j].label && dep[j].label === s.label && s.label) { k = j; break; } }
          if (k < 0) for (var j2 = 0; j2 < 24; j2++) { if (!N(dep[j2].gross)) { k = j2; break; } }
          if (k < 0) return;
          dep[k].gross = s.deposits; dep[k].inel = s.transfers; dep[k].nsf = s.nsf || 0; dep[k].label = s.label; filled.push({k: k, s: s});
        });
        if (filled.length > 12 && N(q.bank.months) !== 24) q.bank.months = 24;
        var B4 = q.bank, l4 = [], bk = ''; filled.forEach(function (f) { if (f.s.last4 && l4.indexOf(f.s.last4) < 0) l4.push(f.s.last4); if (!bk && f.s.bank) bk = f.s.bank; });
        if (!String(B4.bankName || '').trim() && bk) B4.bankName = bk; if (!String(B4.acct || '').trim() && l4.length) B4.acct = l4.join(', ');
        q.shown.bank = true; q.bank.use = true;
        window.RECALC && window.RECALC(); NQM.render();
        ocrNote(filled.length ? '<b>Filled ' + filled.length + ' month(s) from the statements.</b> Check each against the statement - transfers in were put in "Excluded other deposits", and large deposits are yours to exclude.<ul>' +
          filled.map(function (f) { return '<li>Row ' + (f.k + 1) + (f.s.label ? ' (' + esc(f.s.label) + ')' : '') + ': deposits ' + usd(f.s.deposits) + (f.s.transfers ? ', transfers ' + usd(f.s.transfers) : '') + (f.s.nsf ? ', ' + f.s.nsf + ' NSF / overdraft item' + (f.s.nsf === 1 ? '' : 's') : '') + ' <span class="muted small">' + esc(f.s.file) + '</span></li>'; }).join('') + '</ul>' +
          (misses.length ? '<div>No deposit total found in: ' + esc(misses.join(', ')) + '. Enter those months by hand.</div>' : '')
          : 'No deposit totals were found in ' + esc(files.map(function (f) { return f.name; }).join(', ')) + '. Enter the months by hand.', !filled.length);
      } else if (sec === 'pl') {
        var txt = await readFile(files[0]), p = NQM.parsePL(txt), L = q.pl, got = [];
        if (p.revenue != null) { L.revenue = p.revenue; got.push('revenue ' + usd(p.revenue)); }
        if (p.cogs != null) { L.cogs = p.cogs; got.push('cost of goods sold ' + usd(p.cogs)); }
        if (p.expenses != null) { L.expenses = p.expenses; got.push('expenses ' + usd(p.expenses)); }
        if (p.months) { L.months = p.months > 18 ? 24 : 12; got.push(p.months + '-month period' + (p.months !== 12 && p.months !== 24 ? ' (set to ' + L.months + ' - check the period)' : '')); }
        if (p.from) { L.from = p.from; L.to = p.to; }
        q.shown.pl = true; if (got.length) L.use = true;
        window.RECALC && window.RECALC(); NQM.render();
        var chk = NQM.pl(), diff = p.net != null && chk ? Math.abs(chk.net - p.net) : 0;
        ocrNote(got.length ? '<b>Filled from ' + esc(files[0].name) + ':</b> ' + esc(got.join(', ')) + '.' + (p.net != null ? ' The P&amp;L prints net income of ' + usd(p.net) + (diff > 1 ? ' - <b>it differs from the calculated ' + usd(chk.net) + ' by ' + usd(diff) + '</b>; check the figures.' : ', which matches.') : '') : 'No revenue, expense or net income lines were found in ' + esc(files[0].name) + '. Enter them by hand.', !got.length);
      }
    } catch (e) { ocrNote('Could not read the file: ' + esc(e && e.message || e), true); }
  };

  /* ------------------------------------------- 57.52: the calculator as a worksheet */
  var RULES = ['Excluded deposits can be counted again when they are documented as business income.',
    'A personal account used for the business (commingled) is reviewed as a business account.',
    'On a personal account, transfers in from any account other than the borrower\'s business account are not eligible; other deposits can be.',
    'The trend is for information - whether the income is stable is the underwriter\'s call.',
    'Every other guideline for the loan still applies.',
    'This worksheet estimates eligible income from the statements provided; it is not a credit decision.'];
  var SHEET_CSS = '@page{size:letter landscape;margin:8mm}body{font:10px/1.3 Inter,Segoe UI,Roboto,Arial,sans-serif;color:#101828;margin:16px}' +
    'h1{font-size:14px;margin:0;padding:6px 10px;background:#dbe7f5;border:1px solid #9fb6d3;text-align:center}.sub{color:#667085;margin:3px 0 7px;text-align:center}' +
    '.top{display:flex;gap:16px;align-items:flex-start;margin-bottom:7px}.kv{border-collapse:collapse;flex:1}.kv th{background:#e8f0fa;border:1px solid #b9c9de;padding:2px 7px;text-align:right;width:52%}' +
    '.kv td{background:#fdf1ea;border:1px solid #b9c9de;padding:2px 7px;text-align:center}.kv.r td{text-align:right;font-variant-numeric:tabular-nums}.kv tr.calc td{background:#f5f8fc}.kv tr.fin td{font-weight:800;background:#eef1f5}' +
    '.led{width:100%;border-collapse:collapse;margin-bottom:7px}.led th{background:#dbe7f5;border:1px solid #9fb6d3;padding:3px 5px;font-size:9px}' +
    '.led td{border:1px solid #d5dde8;padding:1px 5px;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.led td:first-child{text-align:left}' +
    '.led td.c{text-align:center}.led td.b{font-weight:700}.led td.e{color:#b42318;text-align:left;white-space:normal;font-size:9px}.led tr.err td{background:#fff4f2}' +
    '.led tfoot td{font-weight:700;border-top:2px solid #12263f;background:#f5f8fc}.led tr.avg td{background:#eef1f5}' +
    '.checks{margin:0 0 7px}.checks div{padding:2px 7px;border-left:3px solid #9fb6d3;margin:2px 0;background:#f7f9fc}.checks div.bad{border-color:#b42318}.checks div.warn{border-color:#d4a72c}' +
    '.foot{width:100%;border-collapse:collapse}.foot th{width:140px;background:#eef1f5;border:1px solid #c8d3e1;padding:5px 7px;text-align:left;vertical-align:top}' +
    '.foot td{border:1px solid #c8d3e1;padding:5px 7px;vertical-align:top}.foot td.com{background:#fdf1ea;height:28px}.foot ul{margin:0;padding-left:14px;columns:2;column-gap:24px}' +
    '.m24 .led td{padding:0 5px;font-size:9px;line-height:1.2}.m24 .kv th,.m24 .kv td{padding:1px 7px}.m24 .checks div{padding:1px 7px}' +
    '@media print{body{margin:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}';
  var PRINT_JS = '<script>setTimeout(function(){window.print()},350)<\/script>';
  NQM.bankSheet = function (print, part) {
    var q = state(), b = NQM.bank(); if (!q || !b) return '';
    var B = q.bank, S = G('S') || {}, biz = B.method !== 'personal', pct = function (v) { return Math.round(v * 10000) / 100 + '%'; };
    var title = 'Bank Statement Income Calculator - ' + (biz ? 'Business' : 'Personal') + ' Bank Statements';
    var who = String(B.name || '').trim() || [S.b1, S.b2].filter(Boolean).join(' & ');
    var L = [['Borrower name', who], ['Bank name', B.bankName || ''], ['Account number(s) (last 4 digits)', B.acct || ''], ['Review type', B.method === 'comingled' ? 'Co-mingled' : biz ? 'Business' : 'Personal'],
      ['Qualification method', biz ? (B.method === 'cpa' ? 'Expense ratio (CPA / P&L)' : b.factor != null ? 'Expense factor table: ' + NQM.BIZ[B.bizType] + ', ' + B.staff + ' employees' : 'Expense ratio') : '100% of eligible deposits'], ['Number of statements', String(b.months)]];
    var R = [['Initial monthly income from 1003', b.f1003 ? usd(b.f1003) : ''], ['Business ownership percentage', pct(b.own)], ['Expense ratio', pct(b.ratio)],
      ['Average monthly eligible deposits', usd(b.avg)], ['Income from bank statements', usd(b.income)], ['Qualifying monthly income', usd(b.monthly)]];
    var kv = function (a, side) { return '<table class="kv ' + side + '">' + a.map(function (r, i) { return '<tr' + (side === 'r' && i === a.length - 1 ? ' class="fin"' : side === 'r' && i > 2 ? ' class="calc"' : '') + '><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>'; };
    var rows = b.rows.map(function (r, i) { var al = addList(B.deposits[i].add);
      return '<tr' + (r.errors.length ? ' class="err"' : '') + '><td>' + esc(r.label || 'Month ' + (i + 1)) + '</td><td class="c">' + r.nsf + '</td><td>' + usd(r.gross) + '</td><td>' + usd(r.large) + '</td><td>' + usd(r.inel) + '</td><td>' +
        (al.length ? al.map(function (x) { return usd(x); }).join(' + ') : usd(0)) + '</td><td class="b">' + usd(r.net) + '</td><td class="e">' + esc(r.errors.join('; ')) + '</td></tr>'; }).join('');
    var checks = [cmp1003(b)].filter(function (c) { return b.f1003; }).concat(NQM.bankChecks(b));
    var body = '<h1>' + esc(title) + '</h1><div class="sub">' + [S.file ? 'Loan ' + esc(S.file) : '', 'Prepared ' + new Date().toLocaleDateString('en-US')].filter(Boolean).join(' · ') + '</div>' +
      '<div class="top">' + kv(L, 'l') + kv(R, 'r') + '</div>' +
      '<table class="led"><thead><tr><th>Period</th><th>NSF count</th><th>Total period deposits</th><th>Excluded large deposits</th><th>Excluded other deposits</th><th>Additional excluded deposits</th><th>Total eligible deposits</th><th>Errors</th></tr></thead><tbody>' + rows + '</tbody>' +
      '<tfoot><tr><td>Totals</td><td class="c">' + b.nsf + '</td><td>' + usd(b.gross) + '</td><td>' + usd(b.large) + '</td><td>' + usd(b.inel) + '</td><td>' + usd(b.add) + '</td><td class="b">' + usd(b.total) + '</td><td class="e">' + (b.errors ? b.errors + ' error' + (b.errors === 1 ? '' : 's') : '') + '</td></tr>' +
      '<tr class="avg"><td colspan="6">Average eligible deposits (' + usd(b.total) + ' ÷ ' + b.months + ')</td><td class="b">' + usd(b.avg) + '</td><td></td></tr></tfoot></table>' +
      (checks.length ? '<div class="checks">' + checks.map(function (c) { return '<div class="' + c.t + '">' + c.h + '</div>'; }).join('') + '</div>' : '') +
      '<table class="foot"><tr><th>Underwriter comments</th><td class="com">' + esc(B.comments || '').replace(/\n/g, '<br>') + '</td></tr><tr><th>Notes</th><td><ul>' + RULES.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></td></tr></table>' +
      '';
    if (part) return {title: title, who: who, body: body};
    return '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(title + (who ? ' - ' + who : '')) + '</title><style>' + SHEET_CSS + '</style></head><body' + (b.months === 24 ? ' class="m24"' : '') + '>' + body +
      (print ? PRINT_JS : '') + '</body></html>';
  };
  NQM.printBank = function () {
    var w = window.open('', '_blank'); if (!w) { alert('Allow pop-ups to print the calculator.'); return; }
    w.document.write(NQM.bankSheet(true)); w.document.close();
  };
  /* 57.53: the income worksheet - in the sections of a lender's request form (prepared by, applicant, income analysis with the
     expense factor table, documents, exception request, comments) on a portrait page, then the month-by-month calculator on a
     landscape page. Print it or save it as a PDF. */
  var WS_CSS = '@page{size:letter portrait;margin:9mm}@page land{size:letter landscape;margin:8mm}.land{page:land;break-before:page}' +
    '.ws{font-size:10px;line-height:1.35}.ws-head{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;padding-bottom:6px;border-bottom:3px solid #12263f}' +
    '.ws-head h2{font-size:18px;margin:0;color:#12263f}.ws-head p{margin:2px 0 0;color:#475467}.ws-meta{text-align:right;color:#475467}.ws-meta b{color:#101828}' +
    '.ws-sec{margin-top:8px}.ws-bar{background:#1f4f8a;color:#fff;font-weight:700;padding:3px 8px;font-size:10.5px}' +
    '.ws-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;padding:5px 2px 0}.ws-f{display:flex;gap:8px;align-items:baseline;border-bottom:1px solid #b9c9de;padding:2px 0;min-height:15px}' +
    '.ws-f span{color:#475467;white-space:nowrap}.ws-f b{font-weight:600;flex:1;text-align:right}.ws-f b span{color:#101828;margin-left:10px}' +
    '.ws-line{padding:4px 2px;display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;border-bottom:1px solid #e4e9f0}' +
    '.cb{display:inline-block;width:9px;height:9px;border:1.2px solid #12263f;vertical-align:-1px;margin-right:4px;position:relative;box-sizing:border-box}.cb.on{background:#12263f}' +
    '.cb.on:after{content:"";position:absolute;left:2.2px;top:0;width:2.4px;height:5px;border:solid #fff;border-width:0 1.4px 1.4px 0;transform:rotate(45deg)}' +
    '.ws-two{display:grid;grid-template-columns:1.05fr 1fr;gap:14px;margin-top:6px;align-items:start}' +
    '.ws-ft{width:100%;border-collapse:collapse}.ws-ft caption{text-align:left;font-weight:700;padding-bottom:3px}.ws-ft th,.ws-ft td{border:1px solid #b9c9de;padding:3px 5px;text-align:center}' +
    '.ws-ft thead th{background:#e8f0fa;font-weight:600}.ws-ft tbody th{text-align:left;background:#f5f8fc;font-weight:600}.ws-ft td b{display:block}.ws-ft td i{font-style:normal;color:#475467;font-size:9px}' +
    '.ws-ft td.on{background:#12263f;color:#fff}.ws-ft td.on i{color:#dbe7f5}' +
    '.ws-calc{width:100%;border-collapse:collapse}.ws-calc td{padding:2px 6px;border-bottom:1px solid #e4e9f0}.ws-calc td+td{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.ws-calc tr.st td{font-weight:700;background:#f5f8fc}.ws-calc tr.fin td{font-weight:800;font-size:11.5px;background:#12263f;color:#fff}' +
    '.ws-flags{margin:6px 0 0;padding:0;list-style:none}.ws-flags li{padding:2px 7px;border-left:3px solid #9fb6d3;margin:2px 0;background:#f7f9fc}.ws-flags li.bad{border-color:#b42318}.ws-flags li.warn{border-color:#d4a72c}' +
    '.ws-docs{display:grid;grid-template-columns:repeat(3,1fr);gap:3px 12px;padding:5px 2px}.ws-box{border:1px solid #b9c9de;min-height:30px;padding:5px 7px;margin-top:5px;white-space:pre-wrap}' +
    '.ws-note{margin-top:8px;color:#667085;font-size:9px}';
  function cb(on, label) { return '<span><i class="cb' + (on ? ' on' : '') + '"></i>' + esc(label) + '</span>'; }
  NQM.incomeSheet = function (print) {
    var q = state(), b = NQM.bank(); if (!q || !b) return '';
    var B = q.bank, S = G('S') || {}, cal = NQM.bankSheet(false, 1), pct = function (v) { return Math.round(v * 10000) / 100 + '%'; }, docs = B.docs || {};
    var fld = function (l, v) { return '<div class="ws-f"><span>' + esc(l) + '</span><b>' + esc(v == null ? '' : v) + '</b></div>'; };
    var sec = function (n, t, html) { return '<div class="ws-sec"><div class="ws-bar">' + n + '. ' + esc(t) + '</div>' + html + '</div>'; };
    var i0 = NQM.STAFF.indexOf(String(B.staff || '')), tb = tableBiz(B);
    var ft = '<table class="ws-ft"><caption>Fixed expense factor table' + (tb ? ' - income at each factor' : ' (not used: ' + (B.method === 'personal' ? 'personal account' : 'CPA / P&L ratio') + ')') + '</caption><thead><tr><th>Full-time employees / contractors</th>' +
      NQM.STAFF.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' +
      Object.keys(NQM.FACTORS).map(function (k) { return '<tr><th>' + esc(NQM.BIZ[k]) + '</th>' + NQM.FACTORS[k].map(function (v, i) { var on = tb && B.bizType === k && i === i0;
        return '<td' + (on ? ' class="on"' : '') + '><b>' + v + '%</b><i>' + usd(b.avg * (1 - v / 100) * b.own) + '/mo</i></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
    var src = B.method === 'personal' ? 'personal account' : b.factor != null ? 'from the table' : B.method === 'cpa' ? 'CPA / P&L' : 'entered';
    var calc = [['Total period deposits (' + b.months + ' statements)', usd(b.gross)], ['Less: excluded large deposits', '− ' + usd(b.large)], ['Less: excluded other deposits', '− ' + usd(b.inel)],
      ['Less: additional excluded deposits', '− ' + usd(b.add)], ['Total eligible deposits', usd(b.total), 'st'], ['Average monthly eligible deposits (÷ ' + b.months + ')', usd(b.avg), 'st'],
      ['Less: expense factor ' + pct(b.ratio) + ' (' + src + ')', '− ' + usd(b.expense)], ['After expenses', usd(b.afterExp)], ['Times ownership', pct(b.own)],
      ['Income from bank statements', usd(b.income), 'st']].concat(b.f1003 ? [['Initial monthly income from 1003', usd(b.f1003)]] : []).concat([['Qualifying monthly income', usd(b.monthly), 'fin']]);
    var flags = (b.f1003 ? [cmp1003(b)] : []).concat(NQM.bankChecks(b)).filter(function (c) { return c.t !== 'info' || /^Trend/.test(c.h); });
    var who = String(B.name || '').trim(), bor = N(B.b) === 2 ? 2 : 1;
    var page = '<div class="ws"><div class="ws-head"><div><h2>Bank Statement Income Worksheet</h2><p>Non-QM bank statement program - the income calculated from the statements below</p></div>' +
      '<div class="ws-meta">' + (S.file ? 'Loan <b>' + esc(S.file) + '</b><br>' : '') + 'Prepared <b>' + new Date().toLocaleDateString('en-US') + '</b></div></div>' +
      sec('I', 'Prepared by', '<div class="ws-grid">' + fld('Company', B.prepCo) + fld('Prepared by', B.prepBy) + fld('Email / phone', B.prepContact) + fld('Income counts for', 'Borrower ' + bor) + '</div>') +
      sec('II', 'Applicant information', '<div class="ws-grid">' + fld('Applicant', S.b1 || '') + fld('Co-applicant', S.b2 || '') + fld('Business name', who) + fld('Business type', NQM.BIZ[B.bizType] || '') +
        fld('Percent ownership', pct(b.own)) + '<div class="ws-f"><span>Self-employed at least 1 year</span><b>' + cb(B.selfEmp === 'ge1', 'Yes') + cb(B.selfEmp === 'lt1', 'No') + '</b></div></div>') +
      sec('III', 'Income analysis', '<div class="ws-line">' + cb(b.months === 12, '12 or') + cb(b.months === 24, '24 months of bank statements, which are') + cb(B.method === 'personal', 'Personal') +
        cb(B.method === 'fixed' || B.method === 'cpa', 'Business') + cb(B.method === 'comingled', 'Co-mingled') + '</div>' +
        '<div class="ws-line">' + cb(B.bizType === 'product', 'Product') + cb(B.bizType === 'service', 'Service') + cb(B.bizType === 'realestate', 'Real estate investor / flipper / developer') +
        '<span>Full-time employees / contractors: <b>' + esc(B.staff || '-') + '</b></span></div>' +
        '<div class="ws-line"><span>Bank: <b>' + esc(B.bankName || '-') + '</b></span><span>Account(s), last 4: <b>' + esc(B.acct || '-') + '</b></span><span>NSF / overdraft items: <b>' + b.nsf + '</b></span>' +
        (b.errors ? '<span style="color:#b42318">Errors in the periods: <b>' + b.errors + '</b></span>' : '') + '</div>' +
        '<div class="ws-two">' + ft + '<table class="ws-calc">' + calc.map(function (r) { return '<tr' + (r[2] ? ' class="' + r[2] + '"' : '') + '><td>' + esc(r[0]) + '</td><td>' + r[1] + '</td></tr>'; }).join('') + '</table></div>' +
        (flags.length ? '<ul class="ws-flags">' + flags.map(function (c) { return '<li class="' + c.t + '">' + c.h + '</li>'; }).join('') + '</ul>' : '')) +
      sec('IV', 'Documents in the file', '<div class="ws-docs">' + NQM.DOCS.map(function (d) { return cb(docs[d[0]], d[1]); }).join('') + '</div>') +
      sec('V', 'Exception request', '<div class="ws-box">' + esc(B.exception || '') + '</div>') +
      sec('VI', 'Comments', '<div class="ws-box">' + esc(B.comments || '') + '</div>') +
      '<div class="ws-note">An estimate of eligible income from the statements provided, not a credit decision. The month-by-month calculator is on the next page.</div></div>';
    var title = 'Bank Statement Income Worksheet' + (who ? ' - ' + who : S.b1 ? ' - ' + S.b1 : '');
    return '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' + SHEET_CSS.replace('@page{size:letter landscape;margin:8mm}', '') + WS_CSS + '</style></head><body>' + page +
      '<div class="land' + (b.months === 24 ? ' m24' : '') + '">' + cal.body + '</div>' + (print ? PRINT_JS : '') + '</body></html>';
  };
  NQM.exportBank = function () {
    var w = window.open('', '_blank'); if (!w) { alert('Allow pop-ups to export the worksheet.'); return; }
    w.document.write(NQM.incomeSheet(true)); w.document.close();
  };

  /* ------------------------------------------------------------------- render */
  function f(label, sec, key, val, opt) {
    opt = opt || {};
    if (opt.text) return '<div class="field"><label>' + label + '</label><input class="cell-input" type="text" value="' + esc(val) + '"' + (opt.ph ? ' placeholder="' + esc(opt.ph) + '"' : '') + ' oninput="NQM.set(\'' + sec + '\',\'' + key + '\',this.value)">' + (opt.hint ? '<div class="fhint">' + opt.hint + '</div>' : '') + '</div>';
    if (opt.options) return '<div class="field"><label>' + label + '</label><select class="cell-input" onchange="NQM.set(\'' + sec + '\',\'' + key + '\',' + (opt.bool ? 'this.value===\'1\'' : opt.num ? 'this.value,1' : 'this.value') + ')">' +
      opt.options.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' + (opt.hint ? '<div class="fhint">' + opt.hint + '</div>' : '') + '</div>';
    return '<div class="field"><label>' + label + '</label><input class="cell-input" type="text" inputmode="decimal" data-num="1" value="' + N(val) + '" oninput="NQM.set(\'' + sec + '\',\'' + key + '\',this.value,1)">' + (opt.hint ? '<div class="fhint">' + opt.hint + '</div>' : '') + '</div>';
  }
  function box(label, id, final) { return '<div class="calcbox' + (final ? ' final' : '') + '"><div class="muted small">' + label + '</div><div id="' + id + '" style="font-size:19px;font-weight:800;font-family:var(--font-num)">—</div></div>'; }
  function useSw(sec, on, text) { return '<label class="sw" style="gap:7px"><input type="checkbox" ' + (on ? 'checked' : '') + ' onchange="NQM.set(\'' + sec + '\',\'use\',this.checked)"><span class="muted small">' + text + '</span></label>'; }
  function rmBtn(sec, what) { return '<button type="button" class="btn btn-light btn-sm nqm-x" onclick="NQM.remove(\'' + sec + '\')" title="Remove ' + what + ' from this file" aria-label="Remove ' + what + '">Remove</button>'; }
  function upBtn(sec, label, multi) { return '<label class="btn btn-light btn-sm nqm-up" title="PDF, image or text - read with OCR, then the matching fields are filled"><input type="file" accept=".pdf,image/*,.txt,.csv" ' + (multi ? 'multiple ' : '') + 'onchange="NQM.upload(\'' + sec + '\',this.files);this.value=\'\'"><span>' + label + '</span></label>'; }
  /* 57.53: the expense ratio - from the fixed expense factor table once the business type and head count are chosen, otherwise typed */
  function expenseRow(B) {
    if (B.method === 'personal') return '';
    var tb = tableBiz(B), fac = NQM.factor(B);
    return '<div class="grid g4" style="margin-top:12px">' +
      (tb ? f('Business type', 'bank', 'bizType', B.bizType || '', {options: [['', 'Choose - or type the ratio']].concat(Object.keys(NQM.BIZ).map(function (k) { return [k, NQM.BIZ[k]]; }))}) +
        f('Full-time employees or contractors', 'bank', 'staff', B.staff || '', {options: [['', 'Choose']].concat(NQM.STAFF.map(function (x) { return [x, x]; }))}) : '') +
      (fac != null ? '<div class="field"><label>Expense ratio (% of deposits)</label><div class="nqm-fac" id="nqmFac">' + fac + '%<span class="muted small"> from the table</span></div></div>'
        : f('Expense ratio (% of deposits)', 'bank', 'expense', B.expense, {hint: tb ? 'Or choose the business type and employees to use the table' : 'From the CPA / EA letter or P&L'})) + '</div>' +
      (tb ? factorTable(B) : '');
  }
  function factorTable(B) {
    var i0 = NQM.STAFF.indexOf(String(B.staff || ''));
    return '<div class="nqm-ft" id="nqmFt"><div class="nqm-ftcap">Fixed expense factor table, with the income from bank statements at each factor. Choose a cell to use it.</div><div class="tbl-scroll"><table class="matrix">' +
      '<thead><tr><th rowspan="2">Business type</th><th colspan="3" class="nqm-ftg">Full-time employees / contractors</th></tr><tr>' + NQM.STAFF.map(function (x) { return '<th class="num">' + x + '</th>'; }).join('') + '</tr></thead><tbody>' +
      Object.keys(NQM.FACTORS).map(function (k) { return '<tr><th scope="row">' + NQM.BIZ[k] + '</th>' + NQM.FACTORS[k].map(function (v, i) { var on = B.bizType === k && i === i0;
        return '<td><button type="button" class="nqm-fc' + (on ? ' on' : '') + '" aria-pressed="' + on + '" aria-label="' + NQM.BIZ[k] + ', ' + NQM.STAFF[i] + ' employees: ' + v + '%" onclick="NQM.pick(\'' + k + '\',\'' + NQM.STAFF[i] + '\')"><b>' + v + '%</b><span id="nqmFi-' + k + '-' + i + '">—</span></button></td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div><p class="muted small">Service: expertise or labor - medical, accounting, legal, trades, cleaning, travel. Product: physical or digital goods - retail, manufacturing, online stores, restaurants. Real estate: property investors, flippers and developers. Underwriting checks the business type and head count, and a different cell can change the income by thousands a month.</p></div>';
  }
  function requestDetails(B) {
    var docs = B.docs || {};
    return '<details class="nqm-req"><summary>Worksheet details - prepared by, documents in the file, exception request</summary><div class="grid g3">' +
      f('Prepared by', 'bank', 'prepBy', B.prepBy || '', {text: 1}) + f('Company', 'bank', 'prepCo', B.prepCo || '', {text: 1}) + f('Email / phone', 'bank', 'prepContact', B.prepContact || '', {text: 1}) + '</div>' +
      '<fieldset class="nqm-docs"><legend>Documents in the file</legend>' + NQM.DOCS.map(function (d) { return '<label><input type="checkbox"' + (docs[d[0]] ? ' checked' : '') + ' onchange="NQM.doc(\'' + d[0] + '\',this.checked)">' + d[1] + '</label>'; }).join('') + '</fieldset>' +
      '<div class="field"><label for="nqmExc">Exception request</label><textarea id="nqmExc" class="cell-input nqm-com" rows="2" placeholder="Any guideline exception you are asking for, and why" oninput="NQM.text(\'exception\',this.value)" onchange="NQM.text(\'exception\',this.value,1)">' + esc(B.exception || '') + '</textarea></div></details>';
  }
  var ADD = [['bank', 'Bank statement', '12 or 24 months of deposits, less an expense factor'], ['dscr', 'DSCR', 'Investor property qualifies on its own rent'], ['pl', 'Profit and loss', 'Net profit from a P&L statement, times ownership']];
  NQM.render = function () {
    var body = $('nqmBody'), q = state(); if (!body || !q) return;
    var B = q.bank, D = q.dscr, P = q.prepay, L = q.pl, sh = q.shown, m = N(B.months) === 24 ? 24 : 12, bor = [[1, 'B1 — Borrower 1'], [2, 'B2 — Borrower 2']];
    if (sh.bank && !B.prepBy && !B.prepCo && !B.prepContact) { try { var pv = JSON.parse(localStorage.getItem('mt.nqm.prep') || 'null'); if (pv) { B.prepBy = pv.prepBy || ''; B.prepCo = pv.prepCo || ''; B.prepContact = pv.prepContact || ''; } } catch (e) {} }
    var cell = function (i, key, v, lab) { return '<td><input class="cell-input" type="text" inputmode="decimal" data-num="1" value="' + v + '" aria-label="' + lab + ', row ' + (i + 1) + '" oninput="NQM.dep(' + i + ',\'' + key + '\',this.value)"></td>'; };
    var ledger = function () { var h = ''; for (var i = 0; i < m; i++) { var d = B.deposits[i];
      h += '<tr><td class="nqm-per"><input class="cell-input" type="text" value="' + esc(d.label || '') + '" placeholder="Month ' + (i + 1) + '" aria-label="Period, row ' + (i + 1) + '" oninput="NQM.dep(' + i + ',\'label\',this.value)"></td>' +
        cell(i, 'nsf', N(d.nsf), 'NSF count') + cell(i, 'gross', N(d.gross), 'Total period deposits') + cell(i, 'large', N(d.large), 'Excluded large deposits') + cell(i, 'inel', N(d.inel), 'Excluded other deposits') +
        '<td><input class="cell-input" type="text" inputmode="decimal" value="' + esc(d.add || '') + '"' + (i ? '' : ' placeholder="e.g. 1,200 + 350"') + ' title="Several amounts: separate them with + or spaces" aria-label="Additional excluded deposits, row ' + (i + 1) + '" oninput="NQM.dep(' + i + ',\'add\',this.value)"></td>' +
        '<td class="num" id="nqmNet' + i + '">—</td><td class="nqm-err" id="nqmErr' + i + '"></td></tr>'; } return h; };
    var any = sh.bank || sh.dscr || sh.pl;
    var head = '<div class="nqm-head"><div><h3>Non-QM income</h3><p class="muted small">Bank statement, DSCR and profit-and-loss income. Each counts toward qualifying income only when Use is ticked.</p></div>' +
      '<div class="nqm-add" id="nqmAdd"><button type="button" class="btn btn-primary" id="nqmAddBtn" aria-haspopup="true" aria-expanded="false" onclick="NQM.menu()">+ Add Non-QM</button>' +
      '<div class="nqm-menu" id="nqmMenu" role="menu" hidden>' + ADD.map(function (a) { return '<button type="button" role="menuitem" onclick="NQM.add(\'' + a[0] + '\')"' + (sh[a[0]] ? ' disabled' : '') + '><b>' + a[1] + (sh[a[0]] ? ' <span class="muted small">added</span>' : '') + '</b><span>' + a[2] + '</span></button>'; }).join('') + '</div></div></div>' +
      (any ? '' : '<div class="nqm-empty muted small">No Non-QM income on this file. Choose <b>Add Non-QM</b> for bank statement, DSCR or profit-and-loss income.</div>') +
      '<output id="nqmOcr" class="nqm-ocr" hidden></output>';
    body.innerHTML = head + (!sh.bank ? '' :
      '<div class="card" id="nqmCard-bank"><div class="card-top"><span class="tag">Bank statements</span><span class="doc-name">Bank statement income calculator</span><div class="spacer"></div>' + upBtn('bank', 'Upload statements', 1) +
      '<button type="button" class="btn btn-light btn-sm nqm-print" onclick="NQM.exportBank()" title="The income worksheet in sections, with the month-by-month calculator - print it or save it as a PDF">Export worksheet</button>' +
      '<button type="button" class="btn btn-light btn-sm nqm-print" onclick="NQM.printBank()" title="The calculator as a worksheet, to print or save as a PDF">Print calculator</button>' + useSw('bank', B.use, 'Use in qualifying income') + rmBtn('bank', 'bank statement income') + '</div><div class="card-body">' +
      '<div class="grid g4">' + f('Business or borrower name', 'bank', 'name', B.name, {text: 1, ph: 'As on the statements'}) + f('Bank name', 'bank', 'bankName', B.bankName, {text: 1}) +
      f('Account number(s) - last 4 digits', 'bank', 'acct', B.acct, {text: 1, ph: 'e.g. 1234'}) + f('Income counts for', 'bank', 'b', B.b, {options: bor, num: 1}) + '</div>' +
      '<div class="grid g4" style="margin-top:12px">' + f('Number of statements', 'bank', 'months', m, {options: [[12, '12 months'], [24, '24 months']], num: 1}) +
      f('Review type and qualification method', 'bank', 'method', B.method, {options: Object.keys(NQM.METHODS).map(function (k) { return [k, NQM.METHODS[k]]; })}) +
      f('Business ownership (%)', 'bank', 'own', B.own, {hint: 'Most programs need at least 25%'}) +
      f('Self-employed', 'bank', 'selfEmp', B.selfEmp || '', {options: [['', 'Not entered']].concat(Object.keys(NQM.SELF).map(function (k) { return [k, NQM.SELF[k]]; }))}) + '</div>' +
      expenseRow(B) +
      '<div class="tbl-scroll" style="margin-top:12px"><table class="matrix nqm-led"><thead><tr><th>Period</th><th class="num">NSF count</th><th class="num">Total period deposits</th><th class="num">Excluded large deposits</th><th class="num">Excluded other deposits</th><th class="num">Additional excluded deposits</th><th class="num">Total eligible deposits</th><th>Errors</th></tr></thead><tbody>' + ledger() + '</tbody>' +
      '<tfoot><tr class="nqm-tot"><td>Totals</td><td class="num" id="nqmTNsf">0</td><td class="num" id="nqmTGross">—</td><td class="num" id="nqmTLarge">—</td><td class="num" id="nqmTInel">—</td><td class="num" id="nqmTAdd">—</td><td class="num" id="nqmTot">—</td><td class="nqm-err" id="nqmTErr"></td></tr></tfoot></table></div>' +
      (m === 24 ? '' : '<div class="muted small" style="margin-top:6px">Choose 24 months to add rows 13-24.</div>') +
      '<div class="grid g4" style="margin-top:12px">' + box('Average monthly eligible deposits', 'nqmAvg') + box('Less: expense ratio', 'nqmExp') + box('Income from bank statements', 'nqmIncBs') + box('Qualifying monthly income', 'nqmInc', 1) + '</div>' +
      '<div class="nqm-cmp">' + f('Initial monthly income from 1003 ($)', 'bank', 'f1003', B.f1003) + '<div class="notice info" id="nqm1003"><span></span></div></div>' +
      '<div class="nqm-checks" id="nqmChecks"></div>' +
      '<div class="field nqm-comf"><label for="nqmComments">Underwriter comments</label><textarea id="nqmComments" class="cell-input nqm-com" rows="3" placeholder="Printed on the worksheet - for example: paid through payment apps; seasonal, with heavier deposits in the summer; changed accounts in June" oninput="NQM.note(this.value)" onchange="NQM.note(this.value,1)">' + esc(B.comments || '') + '</textarea></div>' +
      requestDetails(B) +
      '<div class="notice info" style="margin-top:10px"><span>Each period: total deposits less the excluded large, other and additional deposits. The total eligible deposits are averaged over all ' + m + ' statements, less the expense ratio, times ownership - the income from bank statements; with a 1003 figure, qualifying income is the lower of the two. Excluded other deposits are transfers between accounts, loan proceeds, refunds and other non-business deposits. Uploaded statements fill one period each, in date order, into the first empty rows.</span></div>' +
      '<details class="nqm-rules"><summary>Program notes</summary><ul>' + RULES.map(function (r) { return '<li>' + r + '</li>'; }).join('') + '</ul></details></div></div>') + (!sh.pl ? '' :

      '<div class="card" id="nqmCard-pl"><div class="card-top"><span class="tag">P&amp;L</span><span class="doc-name">Profit and loss statement income</span><div class="spacer"></div>' + upBtn('pl', 'Upload P&amp;L', 0) + useSw('pl', L.use, 'Use in qualifying income') + rmBtn('pl', 'profit and loss income') + '</div><div class="card-body">' +
      '<div class="grid g4">' + f('P&amp;L period', 'pl', 'months', N(L.months) === 24 ? 24 : 12, {options: [[12, '12 months'], [24, '24 months']], num: 1}) +
      f('Gross revenue / sales ($)', 'pl', 'revenue', L.revenue) + f('Cost of goods sold ($)', 'pl', 'cogs', L.cogs, {hint: '0 if the P&L has none'}) + f('Total operating expenses ($)', 'pl', 'expenses', L.expenses) +
      f('Ownership (%)', 'pl', 'own', L.own) + f('Prepared by', 'pl', 'prep', L.prep, {options: Object.keys(NQM.PREP).map(function (k) { return [k, NQM.PREP[k]]; })}) + f('Borrower', 'pl', 'b', L.b, {options: bor, num: 1}) + '</div>' +
      '<div class="grid g4" style="margin-top:12px">' + box('Gross profit', 'nqmPlGross') + box('Net profit', 'nqmPlNet') + box('Net profit per month', 'nqmPlAvg') + box('Qualifying monthly income', 'nqmPlInc', 1) + '</div>' +
      '<div class="note" id="nqmPlNote" style="margin-top:10px"></div></div></div>') + (!sh.dscr ? '' :

      '<div class="card" id="nqmCard-dscr"><div class="card-top"><span class="tag">DSCR</span><span class="doc-name">Investor DSCR - the property qualifies on its own rent</span><div class="spacer"></div>' + useSw('dscr', D.use, 'Add the net cash flow to qualifying income') + rmBtn('dscr', 'DSCR') + '</div><div class="card-body">' +
      '<div class="grid g4">' + f('Loan amount ($)', 'dscr', 'loan', D.loan) + f('Note rate (%)', 'dscr', 'rate', D.rate) + f('Amortization (months)', 'dscr', 'term', D.term, {hint: '360 = 30 years; 480 = 40-year interest-only'}) +
      f('Payment used', 'dscr', 'io', D.io ? 1 : 0, {options: [[0, 'Amortizing P&I'], [1, 'Interest-only']], bool: 1}) +
      f('Rent - lower of lease or Form 1007 / 1025 ($/mo)', 'dscr', 'rent', D.rent) + f('Short-term rental haircut (%)', 'dscr', 'haircut', D.haircut, {hint: '0 for long-term leases; often 10-20% for short-term rentals'}) +
      f('Property taxes ($/mo)', 'dscr', 'taxes', D.taxes) + f('Insurance ($/mo)', 'dscr', 'ins', D.ins) + f('HOA ($/mo)', 'dscr', 'hoa', D.hoa) + '</div>' +
      '<div class="grid g4" style="margin-top:12px">' + box('Principal & interest', 'nqmPI') + box('Interest-only payment', 'nqmIO') + box('Qualifying PITIA', 'nqmPITIA') + box('DSCR', 'nqmRatio', 1) + '</div>' +
      '<div class="note" id="nqmTier" style="margin-top:10px"></div></div></div>' +

      '<div class="card"><div class="card-top"><span class="tag">Prepay</span><span class="doc-name">DSCR prepayment penalty</span></div><div class="card-body">' +
      '<div class="grid g4">' + f('Structure', 'prepay', 'type', P.type, {options: Object.keys(NQM.PREPAY).map(function (k) { return [k, NQM.PREPAY[k]]; })}) +
      f('Penalty term (years, 1-5)', 'prepay', 'years', P.years) + (P.type === 'flat' ? f('Flat penalty (%)', 'prepay', 'flat', P.flat) : '') +
      f('Penalty-free prepayment per year (% of original loan)', 'prepay', 'free', P.free, {hint: 'Commonly 20%'}) + f('Payoff balance at prepayment ($)', 'prepay', 'payoff', P.payoff) + '</div>' +
      '<div class="tbl-scroll" style="margin-top:12px"><table class="matrix"><thead><tr><th>Year</th><th class="num">5/4/3/2/1</th><th class="num">3/2/1</th><th class="num">Flat %</th><th class="num">6 months interest</th><th class="num">Selected</th><th class="num">% of payoff</th></tr></thead><tbody id="nqmPrepay"></tbody></table></div>' +
      '<div class="muted small" id="nqmSubject" style="margin-top:8px"></div></div></div>');
    paint();
  };
  function setT(id, v) { var e = $(id); if (e && e.textContent !== v) e.textContent = v; }
  function paint() {
    if (!$('nqmBody')) return;
    var b = NQM.bank(), d = NQM.dscr(), p = NQM.prepay(), l = NQM.pl(); if (!b) return;
    if (l) { setT('nqmPlGross', usd(l.gross)); setT('nqmPlNet', usd(l.net)); setT('nqmPlAvg', usd(l.avg)); setT('nqmPlInc', usd(l.monthly));
      var pn = $('nqmPlNote'), Q = state();
      if (pn) { var msg = !N(Q.pl.revenue) && !N(Q.pl.expenses) ? 'Enter the revenue and expenses from the P&L, or upload it.' :
          'Net profit ' + usd(l.net) + ' over ' + l.months + ' months is ' + usd(l.avg) + ' a month' + (l.own < 1 ? '; times ' + Math.round(l.own * 100) + '% ownership' : '') + ' = ' + usd(l.monthly) + ' a month. Profit margin ' + (100 * l.margin).toFixed(1) + '%.' +
          (l.net < 0 ? ' A loss cannot be used as income.' : '') + (Q.pl.prep === 'borrower' ? ' Borrower-prepared P&L: most programs also require recent business bank statements that support the revenue.' : '');
        if (pn.textContent !== msg) pn.textContent = msg; pn.className = 'note ' + (l.net < 0 ? 'bad' : N(Q.pl.revenue) ? 'ok' : ''); } }
    b.rows.forEach(function (r, i) { setT('nqmNet' + i, usd(r.net)); setT('nqmErr' + i, r.errors.join('; ')); var e = $('nqmErr' + i); if (e && e.parentNode) e.parentNode.classList.toggle('nqm-bad', r.errors.length > 0); });
    setT('nqmTNsf', String(b.nsf)); setT('nqmTGross', usd(b.gross)); setT('nqmTLarge', usd(b.large)); setT('nqmTInel', usd(b.inel)); setT('nqmTAdd', usd(b.add));
    setT('nqmTErr', b.errors ? b.errors + ' error' + (b.errors === 1 ? '' : 's') : '');
    Object.keys(NQM.FACTORS).forEach(function (k) { NQM.FACTORS[k].forEach(function (v, i) { setT('nqmFi-' + k + '-' + i, usd(b.avg * (1 - v / 100) * b.own)); }); });
    setT('nqmTot', usd(b.total)); setT('nqmAvg', usd(b.avg)); setT('nqmExp', '−' + usd(b.expense)); setT('nqmIncBs', usd(b.income)); setT('nqmInc', usd(b.monthly));
    var c1 = $('nqm1003'); if (c1) { var cm = cmp1003(b), cls = 'notice ' + cm.t; if (c1.className !== cls) c1.className = cls; if (c1.firstChild && c1.firstChild.innerHTML !== cm.h) c1.firstChild.innerHTML = cm.h; }
    var ck = $('nqmChecks'); if (ck) { var hh = NQM.bankChecks(b).map(function (c) { return '<div class="notice ' + c.t + '"><span>' + c.h + '</span></div>'; }).join(''); if (ck.__h !== hh) { ck.__h = hh; ck.innerHTML = hh; } }
    setT('nqmPI', usd(d.pi)); setT('nqmIO', usd(d.io)); setT('nqmPITIA', usd(d.pitia)); setT('nqmRatio', d.pitia ? d.ratio.toFixed(2) + 'x' : '—');
    var t = $('nqmTier'); if (t) { t.className = 'note ' + (!d.pitia ? '' : d.ratio >= 1 ? 'ok' : 'bad'); t.textContent = d.pitia ? d.tier + '. Net monthly cash flow ' + usd(d.net) + ' (rent ' + usd(d.rent) + ' less PITIA ' + usd(d.pitia) + ').' : 'Enter the loan, rate and rent to calculate the DSCR.'; }
    var tb = $('nqmPrepay'); if (tb) tb.innerHTML = p.rows.map(function (r) { return '<tr><td class="rowlabel">Year ' + r.year + '</td><td class="num">' + usd(r.s5) + '</td><td class="num">' + usd(r.s3) + '</td><td class="num">' + usd(r.flat) + '</td><td class="num">' + usd(r.sixmo) + '</td><td class="num"><b>' + usd(r.used) + '</b></td><td class="num">' + (100 * r.pct).toFixed(2) + '%</td></tr>'; }).join('');
    setT('nqmSubject', 'Balance subject to the penalty: ' + usd(p.subject) + ' (payoff balance less the penalty-free allowance on the original loan). The six-months-interest column is interest on the payoff less the allowance.');
  }

  /* -------------------------------------------------- the tab, totals, hooks */
  /* 56.0: Non-QM is part of Other Income - the old Non-QM tab is gone; switchTab('nqm') still lands on it */
  function buildTab() {
    var old = document.querySelector('#tabbar [data-tab="nqm"]'); if (old) old.remove();
    var oldP = $('panel-nqm'); if (oldP && !oldP.querySelector('#nqmBody')) oldP.remove();
    if ($('nqmBody')) return true;
    var panel = $('panel-other'); if (!panel) return false;
    var sec = document.createElement('section'); sec.id = 'nqmSection'; sec.className = 'nqm-section';
    sec.innerHTML = '<div id="nqmBody"></div>';
    panel.appendChild(sec);
    if (!$('nqmCss')) { var st = document.createElement('style'); st.id = 'nqmCss';
      st.textContent = '.nqm-section{margin-top:18px}.nqm-head{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:flex-end;justify-content:space-between;margin:0 0 10px}' +
        '.nqm-head h3{margin:0 0 2px;font-size:16px}.nqm-head p{margin:0}.nqm-add{position:relative}' +
        '.nqm-menu{position:absolute;right:0;top:calc(100% + 6px);z-index:40;min-width:290px;display:grid;gap:2px;padding:6px;border-radius:12px;background:var(--surface,#fff);border:1px solid var(--line,#d9e2ec);box-shadow:0 12px 30px rgba(3,12,32,.28)}' +
        '.nqm-menu[hidden]{display:none}.nqm-menu button{all:unset;box-sizing:border-box;display:grid;gap:2px;width:100%;padding:9px 11px;border-radius:8px;cursor:pointer;color:inherit}' +
        '.nqm-menu button b{font-size:13.5px}.nqm-menu button span{font-size:12px;opacity:.72}.nqm-menu button:hover:not([disabled]),.nqm-menu button:focus-visible{background:var(--surface-2,rgba(90,162,255,.12))}' +
        '.nqm-menu button[disabled]{opacity:.5;cursor:default}.nqm-empty{padding:14px 16px;border:1px dashed var(--line,#d9e2ec);border-radius:10px;margin-bottom:12px}' +
        '.nqm-up{position:relative;overflow:hidden;cursor:pointer;margin-right:8px}.nqm-up input{position:absolute;inset:0;opacity:0;cursor:pointer}.nqm-x{margin-left:8px}' +
        '.nqm-ocr{display:block;margin:0 0 12px;padding:10px 13px;border-radius:10px;font-size:13px;border:1px solid var(--line,#d9e2ec);background:var(--surface-2,rgba(90,162,255,.08))}.nqm-ocr[hidden]{display:none}.nqm-ocr.bad{border-color:#c0392b}.nqm-ocr ul{margin:6px 0 0 18px;padding:0}' +
        '.nqm-print{margin-right:8px}.nqm-led{width:100%;min-width:1040px}.nqm-led th.num{text-align:right}.nqm-led td .cell-input{text-align:right}.nqm-led td.nqm-per .cell-input{text-align:left;min-width:104px}' +
        '.nqm-led td:nth-child(2) .cell-input{max-width:70px;margin-left:auto;display:block;text-align:center}.nqm-led td.num{white-space:nowrap}' +
        '.nqm-err,.nqm-led td.nqm-err{font-size:12px;line-height:1.3;font-weight:600;color:var(--n-bad-tx,#c0392b);min-width:170px;max-width:260px;white-space:normal}.nqm-led tbody tr.nqm-bad td{background:var(--n-bad-bg,#fff1f2)}' +
        '.nqm-led tfoot td{padding:7px 8px;font-weight:800;border-top:2px solid var(--line,#d9e2ec)}.nqm-led tfoot td.num{text-align:right}' +
        '.nqm-cmp{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,3fr);gap:12px;align-items:end;margin-top:12px}.nqm-cmp .notice{margin:0}' +
        '.nqm-checks{display:grid;gap:6px;margin-top:10px}.nqm-checks:empty{display:none}.nqm-checks .notice{margin:0}' +
        '.nqm-comf{margin-top:12px}#nqmComments{width:100%;min-height:64px;resize:vertical;font-family:inherit;font-size:13px;line-height:1.4}' +
        '.nqm-rules{margin-top:8px;font-size:12.5px}.nqm-rules summary{cursor:pointer;font-weight:600}.nqm-rules ul{margin:6px 0 0 18px;padding:0}' +
        '.nqm-fac{padding:8px 10px;border:1px solid var(--line,#d9e2ec);border-radius:8px;background:var(--calc-bg,#eef4fd);font-weight:800;font-family:var(--font-num,inherit)}.nqm-fac span{font-weight:500}' +
        '.nqm-ft{margin-top:12px}.nqm-ft table{width:100%;min-width:560px}.nqm-ftcap{font-weight:600;font-size:13px;margin:0 0 6px}.nqm-ft th.nqm-ftg{text-align:center}.nqm-ft tbody th{text-align:left;font-weight:600;width:30%;white-space:normal;text-transform:none;letter-spacing:0;font-size:13px}.nqm-ft td{padding:4px}' +
        '.nqm-fc{all:unset;box-sizing:border-box;display:grid;gap:1px;width:100%;padding:6px 10px;border-radius:8px;border:1px solid var(--line,#d9e2ec);text-align:right;cursor:pointer;transition:background-color .14s ease-out,border-color .14s ease-out,transform .09s ease-out}' +
        '.nqm-fc b{font-size:14px}.nqm-fc span{font-size:12px;opacity:.78;font-family:var(--font-num,inherit)}.nqm-fc:hover{border-color:var(--accent,#3b82f6)}.nqm-fc:active{transform:scale(.97)}' +
        '.nqm-fc:focus-visible{outline:2px solid var(--accent,#3b82f6);outline-offset:2px}.nqm-fc.on{background:var(--accent,#3b82f6);border-color:var(--accent,#3b82f6);color:#fff}.nqm-fc.on span{opacity:.92}' +
        '.nqm-ft p{margin:6px 0 0}.nqm-req{margin-top:10px;font-size:13px}.nqm-req summary{cursor:pointer;font-weight:600}.nqm-req .grid{margin-top:8px}' +
        '.nqm-docs{border:1px solid var(--line,#d9e2ec);border-radius:8px;margin:10px 0;padding:6px 12px 10px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px 14px}' +
        '.nqm-docs legend{font-weight:600;padding:0 4px}.nqm-docs label{display:flex;gap:7px;align-items:center;cursor:pointer}' +
        '#nqmExc{width:100%;min-height:48px;resize:vertical;font-family:inherit;font-size:13px;line-height:1.4}' +
        '@media (prefers-reduced-motion:reduce){.nqm-fc{transition:none}.nqm-fc:active{transform:none}}' +
        '@media (max-width:760px){.nqm-cmp{grid-template-columns:1fr}.nqm-docs{grid-template-columns:1fr}.nqm-ft table{min-width:0}.nqm-ft tbody th{font-size:11px;padding:4px}.nqm-fc{padding:5px 6px}.nqm-fc b{font-size:13px}.nqm-fc span{font-size:11px}}';
      document.head.appendChild(st); }
    return true;
  }
  function wrapTotals() {
    if (typeof window.calcTotals !== 'function' || window.calcTotals.__nqm) return !!(window.calcTotals && window.calcTotals.__nqm);
    var base = window.calcTotals, w = function () {
      var t = base.apply(this, arguments), q = state(); if (!q) return t;
      var b = NQM.bank(), d = NQM.dscr(), l = NQM.pl(), add = 0;
      if (b && b.used) { add += b.used; if ((q.bank.b || 1) === 2) t.b2 += b.used; else t.b1 += b.used; }
      if (l && l.used > 0) { add += l.used; if ((q.pl.b || 1) === 2) t.b2 += l.used; else t.b1 += l.used; }
      if (d && d.used) { if (d.used > 0) { add += d.used; if ((q.dscr.b || 1) === 2) t.b2 += d.used; else t.b1 += d.used; } else t.debts += -d.used; }
      if (add) t.income += add; t.nqm = add;
      t.front = t.income ? t.pitia / t.income : 0; t.back = t.income ? (t.pitia + t.debts) / t.income : 0;
      return t;
    };
    w.__nqm = true; w.__va = base.__va; window.calcTotals = w; return true;
  }
  function wrapSwitch() {
    if (typeof window.switchTab !== 'function' || window.switchTab.__nqm) return !!(window.switchTab && window.switchTab.__nqm);
    var base = window.switchTab, w = function (t) {
      if (t === 'nqm') {
        var rr = base.call(this, 'other'); NQM.render();
        setTimeout(function () { var s = $('nqmSection'); if (s && s.scrollIntoView) s.scrollIntoView({behavior: 'smooth', block: 'start'}); }, 80);
        return rr;
      }
      var r = base.apply(this, arguments);
      if (t === 'aus') guides(); if (t === 'sche') personalUse(); if (t === 'other') NQM.render();
      return r;
    };
    w.__nqm = true; w.__va = base.__va; window.switchTab = w; return true;
  }
  function wrapRecalc() {
    if (typeof window.RECALC !== 'function' || window.RECALC.__nqm) return !!(window.RECALC && window.RECALC.__nqm);
    var base = window.RECALC, w = function () { var r = base.apply(this, arguments); try { paint(); personalUse(); } catch (e) {} return r; };
    w.__nqm = true; w.__vaRender = base.__vaRender; window.RECALC = w; return true;
  }

  /* ------------------------------------------- VA: 5% near a military base */
  function vaBase() {
    var VA = window.VA; if (!VA || !VA.residual || VA.residual.__base5) return;
    var base = VA.residual;
    VA.residual = function () {
      var r = base.apply(this, arguments), S = G('S'); if (!r || !S || !S.va || !S.va.residual || !S.va.residual.nearBase) return r;
      r.required = r.required * 0.95; r.effectiveRequired = r.overBenchmark ? r.required * 1.2 : r.required; r.pass = r.actual >= r.effectiveRequired; r.nearBase = true; return r;
    };
    VA.residual.__base5 = true;
    var render = VA.render; VA.render = function () { var x = render.apply(this, arguments); try {
      var card = $('vaResidual'), S = G('S'); if (card && !$('vaNearBase')) {
        var l = document.createElement('label'); l.className = 'sw'; l.id = 'vaNearBase'; l.style.cssText = 'gap:8px;margin:10px 0 0';
        l.innerHTML = '<input type="checkbox" ' + (S.va.residual.nearBase ? 'checked' : '') + ' onchange="G_vaNearBase(this.checked)"><span>Veteran or spouse is active-duty or retired military and lives near a base with commissary / exchange access <em class="muted small">(residual requirement reduced 5%)</em></span>';
        var grid = card.querySelector('.card-body .grid'); grid && grid.parentNode ? grid.parentNode.insertBefore(l, grid.nextSibling) : card.appendChild(l);
      } } catch (e) {} return x; };
    window.G_vaNearBase = function (on) { var S = G('S'); if (S && S.va) { S.va.residual.nearBase = !!on; window.RECALC && window.RECALC(); VA.render(); } };
  }

  /* ------------------------------------- Schedule E personal-use test */
  function personalUse() {
    var S = G('S'); if (!S || !S.sche) return;
    S.sche.forEach(function (p, i) {
      var card = document.querySelectorAll('#scheduleEEnhanced .se-worksheet')[i]; if (!card) return;
      var msgs = ['y2', 'y1'].map(function (y) { var d = p[y] || {}, fair = N(d.fairDays), pers = N(d.personalDays), lim = Math.max(14, 0.1 * fair);
        return pers > lim ? (d.yr || (y === 'y1' ? 'Prior year' : 'Recent year')) + ': ' + pers + ' personal-use days is above the limit of ' + Math.round(lim) + ' (greater of 14 days or 10% of ' + fair + ' fair rental days)' : ''; }).filter(Boolean);
      var el = card.querySelector('.mt-personal-use');
      if (!msgs.length) { if (el) el.remove(); return; }
      if (!el) { el = document.createElement('div'); el.className = 'notice warn mt-personal-use'; el.style.marginTop = '10px'; card.appendChild(el); }
      var html = '<span><b>Personal-use test.</b> ' + msgs.map(esc).join('; ') + '. The property is treated as a residence for tax purposes - vacation-home rules apply and Schedule E losses may not be deductible; confirm how the rental income is used.</span>';
      if (el.innerHTML !== html) el.innerHTML = html;
    });
  }

  /* ---------------------------------------------- AUS: guideline library */
  var GUIDE = [
    ['W-2 base pay: salaried and hourly', 'Monthly base by frequency: hourly rate x weekly hours x 52 / 12; weekly x 52 / 12; bi-weekly x 26 / 12; semi-monthly x 24 / 12; annual / 12. YTD months are the completed months plus the days worked in the current month over the days in that month. With consistent hours and a YTD run rate that supports it, use the current base; when hours fluctuate, average the actual YTD and prior one to two years of base earnings - the hourly rate cannot simply be multiplied by 40. A documented raise or unpaid leave explains a YTD shortfall.', 'Fannie Mae B3-3.1-01 · Freddie Mac 5303 · HUD 4000.1 II.A.4.c · VA 26-7 ch. 4'],
    ['Overtime, bonus, commission and other variable pay', 'Three benchmarks: YTD average, YTD + 1 year and YTD + 2 years. Stable or increasing: the YTD + 1 or 2-year average. Declining: the income must have stabilized, and the lowest figure is used; still declining, it cannot be used. Generally a 24-month history (12-24 months with compensating factors where the AUS allows). A once-a-year bonus is averaged over the two prior years (divided by 24) because a mid-year YTD overstates it. Un-reimbursed business expenses (Form 2106) apply only to the remaining eligible filers.', 'Fannie Mae B3-3.1-03 · Freddie Mac 5303.2 · HUD 4000.1 · VA 26-7'],
    ['NYC municipal and MTA employees', 'Base: contractual weekly hours (35, 37.5 or 40) x the current rate x 52 / 12, or the annual rate / 12. Retro pay from a union settlement is taken out of YTD - the new rate already gives credit for the raise. Shift, night, weekend and tour differentials, swing, report and travel time are variable pay with a 12-24-month history, averaged over YTD and the prior years. Longevity steps set by the collective bargaining agreement are a guaranteed add-on (annual rate / 12). Uniform and tool allowances count only when paid regularly as cash with a two-year history. 457(b) / 403(b) contributions and NYCERS / BERS / TRS pension loans are not deducted.', 'Agency variable-income and secured-debt rules'],
    ['Union and multiple-W-2 workers', 'For trade and hall employees with several W-2s: YTD days from January 1 to the pay date, months = days / 30; the lowest of the YTD trend, YTD + 1 year and YTD + 2 years is used. When the YTD + 2-year divisor is checked by hand it is YTD months + 24.', 'NMB Union Worker W2 sheet'],
    ['Freddie Mac 1099 contractors', 'YTD 1099 income over months in YTD (days / 30), and YTD + the prior year over months + 12. If income is decreasing the YTD figure is used, with management approval.', 'Freddie Mac 5304 · NMB Freddie 1099 sheet'],
    ['Self-employed: Schedule C, F and D', 'Schedule C line 31 plus depletion (12), depreciation (13), business use of home (30) and amortization or casualty loss, plus business miles x the IRS depreciation rate; less meals (24b) and non-recurring other income (line 6). FHA does not add back mileage depreciation unless it is documented on Form 4562 and does not require the meals deduction. Schedule F: line 34 plus depreciation (14) and recurring co-op / CCC payments. Schedule D: recurring like-for-like gains with two to three years of history and an asset base to continue them. Increasing: two-year average (/ 24); declining: most recent year (/ 12).', 'Fannie Mae Form 1084 · Freddie Mac Form 91 · HUD 4000.1'],
    ['K-1, 1120-S and 1065', 'K-1 ordinary income (line 1) plus net rental (lines 2-3), guaranteed payments (1065 line 4) and W-2 wages from the business. Conventional: if distributions are below ordinary income, the business must pass the liquidity (quick ratio) test or have a CPA letter confirming access; otherwise income is limited to distributions. Entity add-backs x ownership: depreciation, depletion, amortization; less non-recurring income, notes payable in under a year (unless a rolling line of credit) and non-deductible travel and meals. FHA and VA use ordinary income with the proportionate add-backs, less short-term debt, where the business is stable.', 'Fannie Mae B3-3.2 · Freddie Mac 5304 · HUD 4000.1'],
    ['1120 C-corporations', 'Corporate cash flow is usable only at 100% ownership (or a resolution allowing distribution of retained earnings): taxable income (30) less total tax (31), less non-recurring gains, plus depreciation, depletion, amortization and NOL, less notes due in under a year and non-deductible travel and meals; dividends already on Schedule B are not counted twice. Under 100% ownership only W-2 wages and dividends count.', 'Fannie Mae Form 1084 · Freddie Mac Form 91 · HUD 4000.1'],
    ['Business liquidity: quick and current ratio', 'Quick ratio (acid test) = (cash + receivables net of bad debt + government / tax-exempt securities + other current marketable assets) / (accounts payable + notes and mortgages due in under a year + other current liabilities). Inventory is excluded from the quick ratio and included in the current ratio. 1.00 or better confirms adequate liquidity; no current liabilities means the business is solvent.', 'NMB Liquidity Test and Quick Ratio Test sheets'],
    ['Non-taxable income and gross-up', 'Fannie Mae, Freddie Mac and VA: 25%; FHA: 15% or the actual prior-year tax rate. Only the non-taxable portion is grossed up - for Social Security, line 6a less line 6b. Residual income always uses the cash actually received, without the gross-up.', 'Fannie Mae B3-3.1-01 · HUD 4000.1 · VA 26-7'],
    ['Rental income', 'Schedule E: rents (3) less total expenses (20), plus insurance (9), mortgage interest (12), taxes (16), depreciation (18) and HOA or one-time repairs, over the months in service (fair rental days / 30.4167), less the full PITIA. FHA non-owner and VA: line 21 plus line 18. FHA owner-occupied 2-4 units: line 21 plus insurance, interest, taxes, depreciation and HOA, less the proposed PITIA. New or purchased rentals: 75% of the lease or Form 1007 / 1025 rent, less PITIA. Personal use above the greater of 14 days or 10% of fair rental days brings the vacation-home rules into play.', 'Fannie Mae B3-3.1-08 · Freddie Mac 5306 · HUD 4000.1 · VA 26-7'],
    ['Asset depletion', 'Fannie Mae (employment-related assets): retirement accounts, lump-sum distributions and business-sale proceeds; less a 10% penalty under age 59½, the down payment, closing costs and reserves; divided by the loan term in months. Purchase or limited cash-out, primary or second home, 70% LTV (80% if the owner is 62 or older). Freddie Mac 5307.1: depository, securities and retirement assets; less funds to close, reserves, gift or borrowed and pledged funds; divided by 240 months, or 180 under Bulletin 2026-10 with at least $30,000 remaining.', 'Fannie Mae B3-3.1-09 · Freddie Mac 5307.1'],
    ['VA residual income', 'Gross income (un-grossed) less federal, state and FICA taxes, the proposed PITIA, monthly debts and childcare, and maintenance and utilities at $0.14 per square foot of living area, compared with the regional table by family size and loan amount. Above a 41% ratio the residual must be at least 120% of the table. The table figure is reduced 5% for an active-duty or retired veteran or spouse living near a military base.', 'VA Pamphlet 26-7 ch. 4 · VA Form 26-6393'],
    ['Non-QM: bank statements, P&L and DSCR', 'Bank statement programs: net eligible deposits over 12 or 24 months, less a fixed or CPA expense factor, times ownership; transfers and non-business deposits are excluded. P&L-only programs: net profit over a 12 or 24-month P&L, times ownership; most want it prepared or signed by a CPA, EA or tax preparer, and a borrower-prepared P&L usually needs 2-3 months of business bank statements that support the revenue. DSCR: rent (lower of lease or Form 1007, with a haircut for short-term rentals) divided by PITIA or ITIA; 1.00x is standard, 1.20x and above prices best. Prepayment penalties run 1-5 years as a step-down, a flat percentage or six months of interest, usually with 20% a year penalty-free.', 'Investor guidelines - confirm against the program used']
  ];
  function guides() {
    var p = $('panel-aus'); if (!p || $('mtAusGuides')) return;
    var c = document.createElement('div'); c.className = 'card'; c.id = 'mtAusGuides';
    c.innerHTML = '<div class="card-top"><span class="tag">Guidelines</span><span class="doc-name">How each income type is calculated - by agency</span></div><div class="card-body">' +
      GUIDE.map(function (g, i) { return '<details class="mt-guide"' + (i === 0 ? ' open' : '') + '><summary><b>' + g[0] + '</b></summary><p>' + g[1] + '</p><div class="muted small">' + g[2] + '</div></details>'; }).join('') +
      '<div class="muted small" style="margin-top:12px">From the NMB income worksheet guide, cross-referenced with the Fannie Mae Selling Guide, Freddie Mac Guide, HUD Handbook 4000.1 and VA Pamphlet 26-7. Guidelines change - confirm against the current guide before relying on a figure.</div></div>';
    p.appendChild(c);
    if (!$('mtGuideCss')) { var st = document.createElement('style'); st.id = 'mtGuideCss';
      st.textContent = '.mt-guide{border-top:1px solid var(--line,#e3e8ef);padding:8px 0}.mt-guide:first-child{border-top:0}.mt-guide summary{cursor:pointer;font-size:13.5px}.mt-guide p{margin:6px 0 4px;font-size:13px;line-height:1.5}';
      document.head.appendChild(st); }
  }


  /* ------------------------------------------- Income Report pages (55.23) */
  function reportPages() {
    var H = G('rptHead'), BL = G('rptDetailBlock'), ID = G('rptIdBar'), TB = G('rptTotalBox'), S = G('S'), q = state();
    if (typeof H !== 'function' || typeof BL !== 'function' || !S || !q) return [];
    /* the same page the report builds for every other calculation (detailPage inside buildReportPages) */
    var dp = function (d) { return H(d.pageTitle, 'Every line item, the method applied, and the income used for qualifying') + (typeof ID === 'function' ? ID() : '') + BL(d) +
      (d.totalText ? '<div style="margin-top:14px;padding:10px 14px;border:2px solid #12263f;border-radius:6px;font-weight:700;display:flex;justify-content:space-between"><span>' + d.totalLabel + '</span><span>' + d.totalText + '</span></div>'
                   : (typeof TB === 'function' ? TB(d.totalLabel || 'Monthly Income Used', d.total || 0, d.totalSub || '') : '')); };
    var out = [], pct = function (v) { return (100 * v).toFixed(2) + '%'; };
    var b = NQM.bank();
    if (q.bank.use && b) out.push(dp({pageTitle: 'Bank Statement Income — ' + b.months + ' months', title: 'Non-QM Bank Statement Income' + (q.bank.bankName ? ' · ' + esc(q.bank.bankName) : '') + (q.bank.acct ? ' · account ' + esc(q.bank.acct) : ''), rows: [
      ['Total period deposits', b.months + ' statements', usd(b.gross)], ['Less: excluded large deposits', '', '− ' + usd(b.large)], ['Less: excluded other deposits', 'transfers, loan proceeds, refunds and other non-business deposits', '− ' + usd(b.inel)],
      ['Less: additional excluded deposits', '', '− ' + usd(b.add)], ['Total eligible deposits', '', usd(b.total)],
      ['Average eligible deposits', usd(b.total) + ' ÷ ' + b.months, usd(b.avg)], ['Less: expense ratio', NQM.METHODS[q.bank.method] + (q.bank.method === 'personal' ? '' : ' · ' + pct(b.ratio)) + (b.factor != null ? ' · from the table: ' + NQM.BIZ[b.bizType].toLowerCase() + ', ' + b.staff + ' full-time employees / contractors' : ''), '− ' + usd(b.expense)],
      ['Ownership', pct(b.own), ''], ['Income from bank statements', '', usd(b.income)]].concat(b.f1003 ? [['Initial monthly income from 1003', 'qualifying income is the lower of the two', usd(b.f1003)]] : [])
      .concat([['NSF / overdraft items', b.nsf + ' in ' + b.months + ' months', ''], ['Qualifying monthly income', '', usd(b.monthly)]]),
      total: b.monthly, totalLabel: 'Bank Statement Qualifying Income', note: '<b>How this was calculated.</b> Each statement\'s total deposits, less the excluded large, other and additional deposits, are averaged over the ' + b.months + ' statements, reduced by the expense ratio and multiplied by the ownership percentage' + (b.f1003 ? '; qualifying income is the lower of that and the income on the initial 1003' : '') + '.' + (b.errors ? ' <b>' + b.errors + ' error' + (b.errors === 1 ? '' : 's') + ' in the periods.</b>' : '')}));
    var l = NQM.pl();
    if (q.pl && q.pl.use && l && (N(q.pl.revenue) || N(q.pl.expenses))) out.push(dp({pageTitle: 'Profit and Loss Income — ' + l.months + ' months', title: 'Non-QM P&L Statement Income', rows: [
      ['Gross revenue / sales', q.pl.from ? esc(q.pl.from) + ' – ' + esc(q.pl.to) : '', usd(q.pl.revenue)], ['Less: cost of goods sold', '', '− ' + usd(q.pl.cogs)], ['Gross profit', '', usd(l.gross)],
      ['Less: operating expenses', '', '− ' + usd(q.pl.expenses)], ['Net profit', NQM.PREP[q.pl.prep] || '', usd(l.net)], ['Net profit per month', usd(l.net) + ' ÷ ' + l.months, usd(l.avg)],
      ['Ownership', pct(l.own), ''], ['Qualifying monthly income', '', usd(l.monthly)]],
      total: l.used, totalLabel: 'P&L Qualifying Income', note: '<b>How this was calculated.</b> Net profit (revenue less cost of goods sold and operating expenses) over the P&L period, times the ownership percentage. A loss is not used as income.'}));
    var d = NQM.dscr();
    if (q.dscr.use && d && d.pitia) out.push(dp({pageTitle: 'DSCR — Investor Property Cash Flow', title: 'Debt Service Coverage Ratio', rows: [
      ['Qualifying rent', 'lower of lease or Form 1007 / 1025' + (N(q.dscr.haircut) ? ' less ' + N(q.dscr.haircut) + '% short-term rental haircut' : ''), usd(d.rent)],
      ['Payment used', q.dscr.io ? 'Interest-only' : 'Amortizing P&I (' + N(q.dscr.term) + ' months)', usd(d.payment)], ['Taxes, insurance and HOA', '', usd(N(q.dscr.taxes) + N(q.dscr.ins) + N(q.dscr.hoa))],
      ['Qualifying PITIA', '', usd(d.pitia)], ['DSCR', usd(d.rent) + ' ÷ ' + usd(d.pitia), d.ratio.toFixed(2) + 'x'], ['Net monthly cash flow', d.tier, usd(d.net)]],
      total: d.used, totalLabel: 'DSCR Net Cash Flow Used', note: '<b>How this was calculated.</b> Qualifying rent divided by the full housing payment. 1.00x or better is the standard threshold; investor pricing improves at 1.20x.'}));
    var p = NQM.prepay();
    if (q.dscr.use && p && N(q.prepay.payoff)) out.push(dp({pageTitle: 'DSCR Prepayment Penalty', title: NQM.PREPAY[q.prepay.type] + ' · ' + q.prepay.years + ' years', rows:
      p.rows.map(function (r) { return ['Year ' + r.year, (100 * r.pct).toFixed(2) + '% of payoff', usd(r.used)]; }), total: p.rows[0].used, totalLabel: 'Penalty if Paid Off in Year 1',
      note: '<b>How this was calculated.</b> Balance subject to the penalty ' + usd(p.subject) + ' (payoff less the ' + N(q.prepay.free) + '% penalty-free allowance on the original loan).'}));
    var L = G('schL'), SL = G('SCHL_A'), LL = G('SCHL_L');
    if (typeof L === 'function') (S.corp || []).forEach(function (e) {
      var t = L(e); if (!t.has) return; var v = function (y, k) { return N(((e.schL || {})[y] || {})[k]); }, rows = [];
      (SL || []).forEach(function (a) { rows.push([a[1] + ' <span class="muted">(' + a[2] + ')</span>', usd(v('y2', a[0])), usd(v('y1', a[0]))]); });
      (LL || []).forEach(function (a) { rows.push(['Less: ' + a[1] + ' <span class="muted">(' + a[2] + ')</span>', usd(v('y2', a[0])), usd(v('y1', a[0]))]); });
      var f = function (r) { return !r ? '—' : r.quick >= 999 ? 'no current liabilities' : r.quick.toFixed(2) + ' / ' + r.current.toFixed(2); };
      rows.push(['Quick ratio / current ratio', f(t.y2), f(t.y1)]);
      out.push(dp({pageTitle: 'Business Liquidity Test — ' + (esc(e.name) || 'Business'), title: 'Schedule L: prior year | most recent year', rows: rows,
        totalLabel: 'Most recent quick ratio', totalText: (t.recent ? (t.recent.quick >= 999 ? 'no current liabilities' : t.recent.quick.toFixed(2)) : '—') + (t.pass ? ' — PASS' : ' — FAIL'), note: '<b>How this was calculated.</b> Quick ratio = (cash + receivables + government / tax-exempt securities + other current assets) ÷ current liabilities; the current ratio also counts inventory. ' +
        (t.pass ? '1.00 or better: adequate liquidity, so ordinary income is used.' : 'Below 1.00: conventional income is limited to distributions.')}));
    });
    return out;
  }
  function wrapReport() {
    var B = G('buildReportPages'); if (typeof B !== 'function' || B.__nqm) return !!(B && B.__nqm);
    var w = function () { var pages = B.apply(this, arguments); try { var extra = reportPages(); if (extra.length) pages = pages.concat(extra); } catch (e) {} return pages; };
    w.__nqm = true; window.buildReportPages = w; try { (0, eval)('buildReportPages = window.buildReportPages'); } catch (e) {}
    return true;
  }
  /* 57.53: a link straight to the calculator - income-calculator.html#bank opens Other Income with the bank statement calculator
     (adding it to the file if it is not there yet); #tab=nqm still opens the Non-QM section */
  function deepLink() {
    if (!/^#(bank|nqm-bank)$/i.test(String(location.hash || '')) && !/[?&]tab=(bank|nqm-bank)(&|$)/i.test(String(location.search || ''))) return;
    var q = state(); if (!q || typeof window.switchTab !== 'function') return;
    window.switchTab('other');
    setTimeout(function () { if (!q.shown.bank) NQM.add('bank'); else { NQM.render(); var c = $('nqmCard-bank'); if (c && c.scrollIntoView) c.scrollIntoView({block: 'start'}); } }, 120);
  }
  /* 57.53: a jump to a card (this link, Add, Search) stops below the sticky top bar instead of under it */
  function scrollPad() { var h = document.querySelector('header.appbar'), cs = h && getComputedStyle(h), px = cs && (cs.position === 'sticky' || cs.position === 'fixed') ? Math.round(h.getBoundingClientRect().height) + 10 : 0;
    document.documentElement.style.scrollPaddingTop = px ? px + 'px' : ''; }
  var padT = 0; window.addEventListener('resize', function () { clearTimeout(padT); padT = setTimeout(scrollPad, 150); });
  var tries = 0, t = setInterval(function () {
    var ok = buildTab() && wrapTotals() && wrapSwitch() && wrapRecalc() && wrapReport();
    vaBase();
    if (ok && state()) { guides(); NQM.render(); window.RECALC && window.RECALC(); clearInterval(t); scrollPad(); deepLink(); }
    else if (++tries > 200) clearInterval(t);
  }, 60);
})();
