/* Release 55.12: shared five-item navigation, compact suite workspace, FHA MIP auto-follow. */
(function () {
  'use strict';
  if (window.__mtgcalcWorkflowUi) return; window.__mtgcalcWorkflowUi = true;
  const pages = [
    ['home','Home','index.html','M3 10l9-7 9 7v11H3z M9 21v-8h6v8'],
    ['pages','All pages','pages.html','M4 5h16 M4 12h16 M4 19h16'],
    ['docs','Doc Organizer','doc-organizer.html','M6 3h8l4 4v14H6z M14 3v5h5 M9 13h6 M9 17h6'],
    ['property','Property','property.html','M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z M12 12.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6'],
    ['income','Income','income-calculator.html','M5 3h14v18H5z M8 7h8 M8 11h2 M14 11h2 M8 15h2 M14 15h2'],
    ['enc','Encompass','loan-suite-encompass.html','M3 4h18v16H3z M3 9h18 M8 9v11'],
    ['guide','Guidelines','guidelines.html','M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M16.5 16.5L21 21'],
    ['full','Full Suite','full-suite.html','M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z']
  ];
  const path = location.pathname;
  const active = /guidelines.html/.test(path) ? 'guide' : /income-calculator/.test(path) ? 'income' : /pages\.html/.test(path) ? 'pages' : (/quick/.test(path) || /\/(index\.html)?$/.test(path)) ? 'home' : /doc-organizer/.test(path) ? 'docs' : /property\.html/.test(path) ? 'property' : /encompass/.test(path) ? 'enc' : /(?:full-suite|all-in-one|loan-suite|renovation-suite)/.test(path) ? 'full' : 'home';
  const css = document.createElement('style');
  css.id = 'mtgcalc-5512-css';
  css.textContent =
    /* navigation: compact pill, slides away while scrolling down */
    '#los55Nav,#suiteNav{display:none!important}' +
    '#mtgcalcPageNav{position:fixed;right:14px;bottom:12px;z-index:9000;display:flex;gap:2px;padding:3px;background:var(--surface,#132942);border:1px solid var(--line,#30465f);border-radius:24px;box-shadow:0 3px 12px #0003;max-width:calc(100vw - 20px);transition:transform .18s ease,opacity .18s ease}' +
    '#mtgcalcPageNav.mtgcalc-away{transform:translateY(calc(100% + 16px));opacity:0;pointer-events:none}' +
    '#mtgcalcPageNav a{display:flex;align-items:center;gap:5px;padding:5px 10px;border-radius:20px;font:600 11px/1.2 system-ui,sans-serif;color:var(--text,#cddced);text-decoration:none;white-space:nowrap}' +
    '#mtgcalcPageNav a:hover{background:#ffffff1a}#mtgcalcPageNav a[aria-current]{background:#226ccc;color:#fff}' +
    '#mtgcalcPageNav svg{width:13px;height:13px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}' +
    'body{padding-bottom:52px}' +
    '@media(max-width:760px){#mtgcalcPageNav{right:6px;left:6px;bottom:6px;justify-content:space-between}#mtgcalcPageNav a{padding:7px 8px;font-size:10px}#mtgcalcPageNav a span{display:none}#mtgcalcPageNav a[aria-current] span{display:inline}}' +
    '@media print{#mtgcalcPageNav{display:none!important}}' +
    /* suite: compact cards outside Full view (from 55.11) */
    '#suite-root:not(.v25-full-active) .v44-metric-strip,#suite-root:not(.v25-full-active) .v20-kpis{gap:6px!important}' +
    '#suite-root:not(.v25-full-active) .v44-metric-strip>*,#suite-root:not(.v25-full-active) .v20-kpis>button{min-height:50px!important;padding:8px 10px!important;border-radius:9px!important}' +
    '#suite-root:not(.v25-full-active) .v44-metric-strip b,#suite-root:not(.v25-full-active) .v20-kpis b{font-size:16px!important}' +
    '#suite-root:not(.v25-full-active) .v22-metric-icon{width:25px!important;height:25px!important}#suite-root:not(.v25-full-active) .v20-kpis>button{padding-left:42px!important}' +
    '#suite-root .v20-grid{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}#suite-root .v20-grid .wide{grid-column:span 2}#suite-root .v20-grid input{width:100%;min-width:0}#suite-root .v20-grid .field{min-width:0}' +
    '@media(max-width:900px){#suite-root .v20-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
    /* 55.12 declutter: the second metric row repeats the four stat cards directly above it */
    '#suite-root #v44PunchIn #v46Extra,#v44PunchIn #v46Extra{display:none!important}' +
    /* empty sub-tab band in Full view */
    '#suite-root.v25-full-active .chrome .tabs.v23-context-tabs,#suite-root.v25-full-active .v23-context-tabs.v48-context{display:none!important}' +
    /* in-page Renovation / Max mortgage switch repeats the sub-tabs above it */
    'html[data-v50] body #suite-root nav#v35LinkedSubnav,html body #suite-root nav#v35LinkedSubnav.v35-linked-subtabs{display:none!important}' +
    /* Live Summary carries the same hint twice */
    '#suite-root .rail .v39-rail>.body>.note,body .rail .v39-rail>.body>.note{display:none!important}' +
    /* 57.21: page changes cross-fade; the dock, Documents and Ghost buttons stay put */
    '@view-transition{navigation:auto}' +
    '::view-transition-old(root),::view-transition-new(root){animation-duration:.16s}' +
    '#mtgcalcPageNav{view-transition-name:mt-dock}#mtDocsBtn{view-transition-name:mt-docs}.ghost-fab{view-transition-name:mt-ghost}' +
    '@media(prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}}';
  document.head.appendChild(css);

  /* 57.21: faster page changes - each page in the dock is fetched ahead while the browser is idle, a page's scripts
     when the pointer rests on its link, and a dock page opens on press rather than on release. */
  const fetched = new Set();
  function prefetch(url, as) {
    try {
      const u = new URL(url, location.href); if (u.origin !== location.origin) return;
      const key = u.pathname + u.search; if (fetched.has(key) || u.pathname === location.pathname) return; fetched.add(key);
      const l = document.createElement('link'); l.rel = 'prefetch'; l.href = u.pathname + u.search; if (as) l.as = as; document.head.appendChild(l);
    } catch (_) {}
  }
  const deep = new Set();
  function prefetchDeep(url) {
    let u; try { u = new URL(url, location.href); } catch (_) { return; }
    if (u.origin !== location.origin || !/\.html$/.test(u.pathname) || deep.has(u.pathname) || u.pathname === location.pathname) return;
    deep.add(u.pathname); prefetch(u.pathname, 'document');
    if (navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ''))) return;
    fetch(u.pathname, {credentials: 'same-origin'}).then((r) => r.ok ? r.text() : '').then((html) => {
      /* spaces allowed around the equals sign, so the single-file page's link check does not read this pattern as a link */
      (html.match(/<script[^>]+src\s*=\s*"([^"]+)"/g) || []).forEach((t) => { const m = t.match(/src\s*=\s*"([^"]+)"/); if (m) prefetch(new URL(m[1], u).href, 'script'); });
    }).catch(() => {});
  }
  window.MTPrefetch = prefetchDeep;
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
  window.addEventListener('load', () => setTimeout(() => idle(() => pages.forEach(([, , url]) => prefetch(url, 'document'))), 1500), {once: true});
  document.addEventListener('pointerover', (e) => {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target === '_blank') return;
    clearTimeout(prefetchDeep.t); prefetchDeep.t = setTimeout(() => prefetchDeep(a.href), 70);
  }, {passive: true});
  document.addEventListener('touchstart', (e) => { const a = e.target.closest && e.target.closest('a[href]'); if (a) prefetchDeep(a.href); }, {passive: true});

  function propertyLine() {
    const j = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
    const mk = (st, c, s, z) => st ? [st, c, [s, z].filter(Boolean).join(' ')].filter(Boolean).join(', ') : '';
    try { const a = window.mortgageSuite && mortgageSuite.store && mortgageSuite.store.activeInputs; if (a && a.propertyAddress) return mk(a.propertyAddress, a.city, a.state, a.zipCode); } catch (_) {}
    const wf = j('mtgcalc-shared-workflow-v1'), si = wf && wf.suiteInputs; if (si && si.propertyAddress) return mk(si.propertyAddress, si.city, si.state, si.zipCode);
    const r = (j('mt.addr.recent') || [])[0]; return r ? mk(r.street, r.city, r.state, r.zip) : '';
  }
  function mount() {
    if (document.getElementById('mtgcalcPageNav')) return;
    const nav = document.createElement('nav'); nav.id = 'mtgcalcPageNav'; nav.setAttribute('aria-label', 'Mortgage tools');
    nav.innerHTML = pages.map(([id, label, url, icon]) => `<a href="${url}" title="${label}" ${id === active ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}"/></svg><span>${label}</span></a>`).join('');
    /* open on press: about a tenth of a second sooner than waiting for the click */
    nav.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.pointerType === 'touch') return;
      const link = event.target.closest('a'); if (!link || link.hasAttribute('aria-current')) return;
      const go = new MouseEvent('click', {bubbles: true, cancelable: true});
      if (link.dispatchEvent(go)) location.href = link.href;
      nav.__pressed = Date.now();
    });
    nav.addEventListener('click', (event) => {
      const link = event.target.closest('a'); if (!link) return;
      if (event.isTrusted && nav.__pressed && Date.now() - nav.__pressed < 1500) { event.preventDefault(); return; }
      try { window.MtgcalcSync && window.MtgcalcSync.syncNow(); } catch (_) {}
      /* 57.10: Property opens on the address in use - the loan file's property, else the last address picked anywhere */
      if (/property\.html/.test(link.getAttribute('href')) && !/property\.html/.test(path)) { try { const line = propertyLine(); if (line) { link.href = 'property.html?a=' + encodeURIComponent(line); return; } } catch (_) {} }
      try { const token = window.LOS55 && LOS55.Shared && LOS55.Shared.token(); if (token) link.href = link.getAttribute('href').split('#')[0] + '#los55=' + token; } catch (_) {}
    });
    document.body.appendChild(nav);
    window.MTDock = {setActive(id) { nav.querySelectorAll('a').forEach((a, i) => { if (pages[i][0] === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }, pages};
    // Hide while scrolling down so it never sits over a field; show on scroll up or at the end.
    let last = null, ticking = false;   /* 57.54: read on the first scroll, not while mounting (that forced an early layout of the page) */
    window.addEventListener('scroll', () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY, atEnd = y + innerHeight >= document.documentElement.scrollHeight - 80;
        if (last === null) last = y;
        if (Math.abs(y - last) > 6) { nav.classList.toggle('mtgcalc-away', y > last && y > 120 && !atEnd); last = y; }
        ticking = false;
      });
    }, { passive: true });
    nav.addEventListener('focusin', () => nav.classList.remove('mtgcalc-away'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true }); else mount();

  // Moving a header field to its current position still blurs it in Chromium.
  // Skip those no-op moves while keeping real layout changes intact.
  function guardHeaderMoves() {
    document.querySelectorAll('#suite-root .topbar, #v25HeaderMain').forEach(host => {
      if (host.__mtgcalcMoveGuard) return;
      host.__mtgcalcMoveGuard = true;
      const insert = host.insertBefore.bind(host), append = host.appendChild.bind(host);
      host.insertBefore = function(node, reference) {
        if (node.parentNode === this && (node === reference || node.nextSibling === reference)) return node;
        return insert(node, reference);
      };
      host.appendChild = function(node) {
        if (node.parentNode === this && node === this.lastChild) return node;
        return append(node);
      };
    });
  }

  /* FHA annual MIP follows the HUD table (term, base-loan band, LTV) until the user picks a
     rate; picking the table rate again returns the file to automatic. */
  (function hookSuite(tries) {
    const s = window.mortgageSuite && window.mortgageSuite.store;
    if (!s) { if (/(?:full-suite|all-in-one|loan-suite|renovation-suite)/.test(path) && tries < 60) setTimeout(() => hookSuite(tries + 1), 250); return; }
    if (s.__v5512) return; s.__v5512 = true;
    guardHeaderMoves();
    const setField = s.setField.bind(s);
    s.setField = function (field, value) {
      if (field === 'fhaAnnualMipRate') {
        try { const sug = s.outputs.payment.fhaMipSuggestedRate; s.activeInputs.fhaMipManual = !(sug > 0 && Math.abs(Number(value) - sug) < 1e-9); } catch (_) {}
      }
      const out = setField.apply(s, arguments);
      /* 57.30: a value set for the as-is / appraised value - read from an appraisal, imported, or typed - is that value; it no
         longer follows the purchase price (the page used to put the price back within a second, so a low appraisal was lost) */
      if (field === 'asIsValue' && Number(value) > 0) try { s.activeInputs.v20ValueAuto = false; } catch (_) {}
      return out;
    };
    let pending = false;
    const sync = () => {
      try {
        const i = s.activeInputs, o = s.outputs;
        if (!o || !o.isFha || i.fhaMipManual || Number(i.fhaMipOverrideRate) > 0) return;
        const r = o.payment && o.payment.fhaMipRateUsed;
        if (r > 0 && Number(i.fhaAnnualMipRate) !== r) { i.fhaAnnualMipRate = r; if (!pending) { pending = true; setTimeout(() => { pending = false; s.emit(); }, 0); } }
      } catch (_) {}
    };
    s.subscribe(() => { guardHeaderMoves(); sync(); }); sync();
  })(0);
})();
