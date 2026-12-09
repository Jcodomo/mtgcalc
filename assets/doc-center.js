/* Mortgage Suite 56.0 - Document Center.
   One document library for the whole suite. A document uploaded on any page (Loan Suite, Income Calculator, Quick, Doc
   Organizer) is kept in this browser (IndexedDB) and listed on every page, by section: Income, Assets, Property, Loan & costs,
   Renovation, Credit, Non-QM.
   Each document is read (PDF text, or OCR for scans and photos), its type is recognised, and the values it prints are listed
   with the field each one goes to. Send puts the ticked values in those fields - straight away when that field is on the page,
   otherwise the next time the page that owns it opens (Loan Suite or Income Calculator). Income documents (pay stubs, W-2s,
   tax returns, benefit letters) go through the Income Calculator's own document reader. Nothing leaves the browser. */
(function () {
  'use strict';
  if (window.MTDocs && window.MTDocs.__v56) return;
  var $ = function (id) { return document.getElementById(id); };
  function G(n) { try { return (0, eval)(n); } catch (e) { return undefined; } }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
  function N(v) { var t = String(v == null ? '' : v).trim(), neg = /^\(.*\)$/.test(t) || /^-/.test(t); t = t.replace(/[()$,\s%]/g, '').replace(/^-/, ''); var n = parseFloat(t); return isFinite(n) ? (neg ? -n : n) : 0; }
  function usd(v) { var n = N(v); return (n < 0 ? '−' : '') + '$' + Math.abs(n).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}); }
  function uid() { return 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function suiteStore() { try { return window.mortgageSuite && window.mortgageSuite.store; } catch (e) { return null; } }
  function calcState() { var S = G('S'); return S && S.w2 && S.dti ? S : null; }
  var PAGE = /income-calculator/i.test(location.pathname) ? 'income' : /loan-suite|full-suite|all-in-one/i.test(location.pathname) ? 'suite' : /quick|index/i.test(location.pathname) || location.pathname.slice(-1) === '/' ? 'quick' : /doc-organizer/i.test(location.pathname) ? 'docorg' : 'other';
  if (window.LOS_EMBED && LOS_EMBED.page === 'income') PAGE = 'income';

  /* ===================================================================== reading */
  function loadScript(srcs) {
    return new Promise(function (resolve) {
      var i = 0; (function next() {
        if (i >= srcs.length) return resolve(false);
        /* 56.1: hide the Loan Suite's AMD loader so UMD libraries register as globals */
        var d = window.define; window.define = undefined;
        var s = document.createElement('script'); s.src = srcs[i++]; s.async = true;
        s.onload = function () { window.define = d; resolve(true); }; s.onerror = function () { window.define = d; next(); }; document.head.appendChild(s);
      })();
    });
  }
  var PDFJS = '3.11.174';
  async function pdfLib() {
    /* 57.6: the real pdf.js only - an older text-only stand-in (window.pdfjsLib.__mtgcalcNative) cannot draw scanned pages */
    var fix = function (L) { if (L && L.GlobalWorkerOptions && !L.GlobalWorkerOptions.workerSrc) L.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/' + (L.version || PDFJS) + '/pdf.worker.min.js'; return L; };
    var real = function () { return (window.pdfjsLib && window.pdfjsLib.getDocument && !window.pdfjsLib.__mtgcalcNative && window.pdfjsLib) || (window['pdfjs-dist/build/pdf'] && window['pdfjs-dist/build/pdf'].getDocument && window['pdfjs-dist/build/pdf']) || null; };
    if (real()) return fix(real());
    var stub = window.pdfjsLib && window.pdfjsLib.__mtgcalcNative ? window.pdfjsLib : null; if (stub) window.pdfjsLib = undefined;
    await loadScript(['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/' + PDFJS + '/pdf.min.js', 'https://cdn.jsdelivr.net/npm/pdfjs-dist@' + PDFJS + '/build/pdf.min.js']);
    if (real()) return fix(real());
    if (stub && !window.pdfjsLib) window.pdfjsLib = stub;
    var lp = G('loadPdfJs'); if (typeof lp === 'function') { try { await lp(); } catch (e) {} if (window.pdfjsLib) return pdfjsLib; }
    await loadScript(['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/' + PDFJS + '/pdf.min.js', 'https://cdn.jsdelivr.net/npm/pdfjs-dist@' + PDFJS + '/build/pdf.min.js']);
    if (window.pdfjsLib && pdfjsLib.GlobalWorkerOptions && !pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/' + PDFJS + '/pdf.worker.min.js';
    return window.pdfjsLib || null;
  }
  async function tess() {
    if (window.Tesseract) return window.Tesseract;
    var lt = G('loadTesseract'); if (typeof lt === 'function') { try { await lt(); } catch (e) {} if (window.Tesseract) return Tesseract; }
    await loadScript(['https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/5.1.0/tesseract.min.js', 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.0/dist/tesseract.min.js']);
    return window.Tesseract || null;
  }
  /* v57: better OCR for screenshots and photos.
     1. The image is prepared first: small images are enlarged (screen text is often 11-13 px, too small for OCR), turned to
        greyscale with the contrast stretched, and dark screens (light text on navy, as in this suite) are flipped to dark on white.
     2. One OCR worker is kept and reused, with spacing between columns kept (tables, condition grids, statements).
     3. If the first reading is unsure (confidence under 65), the page is read again as one block of text and the surer reading wins. */
  /* 57.14: up to three OCR workers read pages side by side (one per spare processor core); each is kept and reused. */
  var pool = [], progs = [], curProg = null;
  function poolSize() { return Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)); }
  function worker(T, k) {
    k = k || 0;
    if (!pool[k]) pool[k] = T.createWorker('eng', 1, {logger: function (m) { if (curProg && m.status === 'recognizing text') { progs[k] = m.progress; curProg(); } }})
      .then(function (w) { return w.setParameters({preserve_interword_spaces: '1'}).then(function () { return w; }); })
      .catch(function (e) { pool[k] = null; throw e; });
    return pool[k];
  }
  function dropWorker(k) { var p = pool[k]; pool[k] = null; if (p) p.then(function (w) { try { w.terminate(); } catch (e) {} }, function () {}); }
  function prep(src) {
    var w = src.naturalWidth || src.width, h = src.naturalHeight || src.height; if (!w || !h) return src;
    var scale = Math.min(4, Math.max(1, 2200 / w)); if (w * h * scale * scale > 24e6) scale = Math.max(1, Math.sqrt(24e6 / (w * h)));
    var c = document.createElement('canvas'); c.width = Math.round(w * scale); c.height = Math.round(h * scale);
    var g = c.getContext('2d', {willReadFrequently: true}); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
    var d = g.getImageData(0, 0, c.width, c.height), p = d.data, n = p.length / 4, hist = new Uint32Array(256), sum = 0, k, y;
    for (k = 0; k < p.length; k += 4) { y = (0.299 * p[k] + 0.587 * p[k + 1] + 0.114 * p[k + 2]) | 0; p[k] = y; hist[y]++; sum += y; }
    /* 57.19: the ink end of the stretch is taken from the darkest 0.2% (the lightest 0.2% on a dark screen): a sparse page - a letter, a
       short statement - has under 1% ink, and a 1% cut landed in the paper's grain, stretching that into speckle the reader saw as no text */
    var pct = function (f, fromTop) { var a = 0, q; if (fromTop) { for (q = 255; q >= 0; q--) { a += hist[q]; if (a > n * f) return q; } return 255; } for (q = 0; q < 256; q++) { a += hist[q]; if (a > n * f) return q; } return 0; };
    var inv = sum / n < 110, lo = pct(inv ? 0.01 : 0.002, false), hi = pct(inv ? 0.002 : 0.01, true);
    if (hi - lo < 40) { lo = 0; hi = 255; }   /* nothing worth stretching */
    var span = Math.max(1, hi - lo);
    for (k = 0; k < p.length; k += 4) { y = Math.max(0, Math.min(255, (p[k] - lo) * 255 / span)); if (inv) y = 255 - y; p[k] = p[k + 1] = p[k + 2] = y; p[k + 3] = 255; }
    g.putImageData(d, 0, 0);
    return c;
  }
  /* 57.31 (from the Ghost Calligrapher reader): a page turned by 90, 180 or 270 degrees reads with low confidence; a small copy
     is read at each turn and one clearly surer (10 points) than upright wins */
  function turnCanvas(c, deg) { var k = document.createElement('canvas'), q = deg === 90 || deg === 270; k.width = q ? c.height : c.width; k.height = q ? c.width : c.height; var g = k.getContext('2d'); g.translate(k.width / 2, k.height / 2); g.rotate(deg * Math.PI / 180); g.drawImage(c, -c.width / 2, -c.height / 2); return k; }
  async function upright(W, c, limit) {
    var s = Math.min(1, 1000 / Math.max(c.width, c.height)), sm = document.createElement('canvas'); sm.width = Math.round(c.width * s); sm.height = Math.round(c.height * s); sm.getContext('2d').drawImage(c, 0, 0, sm.width, sm.height);
    var conf = async function (d) { try { var r = await limit(W.recognize(d ? turnCanvas(sm, d) : sm), 30000); return (r.data && r.data.confidence) || 0; } catch (e) { if (String(e && e.message) === 'timeout') throw e; return 0; } };
    var best = 0, bc = await conf(0), ds = [180, 90, 270];
    for (var i = 0; i < ds.length; i++) { var v = await conf(ds[i]); if (v > bc + 10) { bc = v; best = ds[i]; } }
    return best;
  }
  var lastOcr = {pages: 0, blank: 0, how: '', err: ''};
  /* 57.50: the pictures a file's words were read from (after levelling), so inkAt looks at the same page the words came from */
  var seenPics = typeof WeakMap === 'function' ? new WeakMap() : null;
  /* 57.50: a page photographed or scanned at a slight angle, turned level before OCR - its rows of words, and a form's rules,
     then run straight across, so a figure stays on its label's line. The angle is the one (within 5 degrees) at which the dark
     pixels fall into the sharpest rows; a page already level, or one with too little on it to tell, is left as it is. */
  function level(img) {
    try {
      var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height; if (!w || !h) return img;
      var s = Math.min(1, 1000 / w), sw = Math.max(1, Math.round(w * s)), sh = Math.max(1, Math.round(h * s)), c = document.createElement('canvas'); c.width = sw; c.height = sh;
      var g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#fff'; g.fillRect(0, 0, sw, sh); g.drawImage(img, 0, 0, sw, sh);
      var d = g.getImageData(0, 0, sw, sh).data, xs = [], ys = [], i, sum = 0;
      for (i = 0; i < sw * sh; i++) sum += d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
      var cut = Math.min(150, sum / (sw * sh) - 60); if (cut < 40) return img;
      for (var y = 0; y < sh; y++) for (var x = 0; x < sw; x++) { i = (y * sw + x) * 4; if (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 < cut) { xs.push(x - sw / 2); ys.push(y); } }
      if (xs.length < 2000 || xs.length > sw * sh * 0.4) return img;
      var rows = new Float64Array(sh * 2 + 200), score = function (deg) { var t = Math.tan(deg * Math.PI / 180), q, v = 0; rows.fill(0); for (q = 0; q < xs.length; q++) { var r = Math.round(ys[q] - xs[q] * t) + 100; if (r >= 0 && r < rows.length) rows[r]++; } for (q = 0; q < rows.length; q++) v += rows[q] * rows[q]; return v; };
      var s0 = score(0), best = 0, bs = s0, a, cols = new Float64Array(sw + 1), cv = 0;
      /* a page lying on its side (its lines run down the picture) is left for OCR's own turning */
      for (i = 0; i < xs.length; i++) cols[Math.round(xs[i] + sw / 2)]++; for (i = 0; i < cols.length; i++) cv += cols[i] * cols[i];
      if (cv * sw > s0 * sh) return img;
      for (a = -5; a <= 5.001; a += 0.25) { var v = score(a); if (v > bs) { bs = v; best = a; } }
      for (a = best - 0.25; a <= best + 0.251; a += 0.05) { var v2 = score(a); if (v2 > bs) { bs = v2; best = a; } }
      if (Math.abs(best) < 0.15 || bs < s0 * 1.03) return img;
      var out = document.createElement('canvas'); out.width = w; out.height = h; var o = out.getContext('2d'); o.fillStyle = '#fff'; o.fillRect(0, 0, w, h);
      o.imageSmoothingEnabled = true; o.imageSmoothingQuality = 'high'; o.translate(w / 2, h / 2); o.rotate(-best * Math.PI / 180); o.drawImage(img, -w / 2, -h / 2);
      out.__levelled = best; return out;
    } catch (e) { return img; }
  }
  /* 57.35: every OCR shows the progress bar (assets/rapid-ocr.js), and reading the same pages again uses RapidOCR - the third
     time Tesseract again, and so on. The pages are recognised by a small grey thumbnail of each. */
  var SELF = (document.currentScript && document.currentScript.src) || '', kitP = null;
  function kit() {
    if (window.MTOcrBar && window.MTRapidOCR) return Promise.resolve(true);
    if (!kitP) kitP = loadScript([SELF ? SELF.replace(/doc-center\.js[^\/]*$/, 'rapid-ocr.js?v=57.36') : 'assets/rapid-ocr.js?v=57.35']);
    return kitP;
  }
  var NOBAR = {progress: function () {}, pages: function () {}, engine: function () {}, finish: function () {}, fail: function () {}};
  function fingerprint(images) {
    try { return images.map(function (im) { var c = document.createElement('canvas'); c.width = c.height = 20; var g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(im, 0, 0, 20, 20);
      var d = g.getImageData(0, 0, 20, 20).data, s = (im.naturalWidth || im.width) + 'x' + (im.naturalHeight || im.height) + ':';
      for (var i = 0; i < d.length; i += 4) s += String.fromCharCode(65 + (((d[i] + d[i + 1] + d[i + 2]) / 3) >> 4)); return s; }).join('|'); } catch (e) { return ''; }
  }
  function timesRead(fp) {
    if (!fp) return 0; var h = 2166136261; for (var i = 0; i < fp.length; i++) { h ^= fp.charCodeAt(i); h = Math.imul(h, 16777619); } var key = (h >>> 0).toString(36), m = {};
    try { m = JSON.parse(sessionStorage.getItem('mt-ocr-seen') || '{}'); } catch (e) {}
    var n = m[key] || 0; m[key] = n + 1; var ks = Object.keys(m); if (ks.length > 300) delete m[ks[0]];
    try { sessionStorage.setItem('mt-ocr-seen', JSON.stringify(m)); } catch (e) {}
    return n;
  }
  async function ocr(images, prog, retried, opts) {
    opts = opts || {};
    if (!retried) {
      await kit();
      var own = !opts.job, job = opts.job || (window.MTOcrBar ? MTOcrBar.job({title: opts.title || 'Reading text (OCR)', pages: images.length}) : NOBAR);
      var engine = opts.engine || (timesRead(fingerprint(images)) % 2 === 1 ? 'rapid' : 'tesseract'), t0 = Date.now(), from = opts.from || 0, note = '';
      job.pages(images.length);
      var prog2 = function (f) { job.progress(from + (1 - from) * f); if (prog) prog(f); };
      try {
        var out;
        if (engine === 'rapid' && window.MTRapidOCR) {
          try { out = await rapidOcr(images, job, from, prog); }
          catch (e) { note = 'RapidOCR could not run (' + (e && e.message || e) + '), so Tesseract read it. '; engine = 'tesseract'; }
        }
        if (engine !== 'rapid' || out == null) {
          job.engine('Tesseract'); out = await ocr(images, prog2, true);
          /* 57.36: a second opinion where it pays: on a small file (up to 5 pages) a page Tesseract was unsure of (under 60, mostly
             photos) is read again by RapidOCR in the background worker, and its reading is kept when it is clearly surer. A long file
             is left to Tesseract alone - RapidOCR costs several seconds a page; press again to read all of it with RapidOCR. */
          var cf = lastOcr.confs || [], tx = (lastOcr.texts || []).slice(), unsure = [];
          cf.forEach(function (c, i) { if (c < 60) unsure.push(i); });
          if (!opts.engine && window.MTRapidOCR && unsure.length && images.length <= 5) {
            job.engine('Tesseract + RapidOCR');
            try {
              await MTRapidOCR.ready(function (f, label) { job.progress(0.9, label); });
              for (var u = 0; u < unsure.length; u++) {
                var pi = unsure[u], rr = await MTRapidOCR.read(prep(images[pi]), function (f, label) { job.progress(0.9 + 0.1 * (u + f) / unsure.length, 'second opinion on page ' + (pi + 1) + (label ? ' · ' + label : '')); });
                if (rr && rr.text && rr.confidence >= (cf[pi] || 0) + 10) { tx[pi] = rr.text; note += 'Page ' + (pi + 1) + ' read better with RapidOCR. '; }
              }
              out = tx.map(function (s) { return (s || '') + '\n'; }).join('');
            } catch (e2) { /* RapidOCR could not run: Tesseract's reading stands */ }
          }
        }
        var n = images.length, sec = Math.round((Date.now() - t0) / 100) / 10;
        if (own) job.finish(note + 'Read ' + n + ' page' + (n === 1 ? '' : 's') + ' with ' + (engine === 'rapid' ? 'RapidOCR' : 'Tesseract') + ' in ' + sec + ' s. ' +
          (engine === 'rapid' ? 'Read it again to go back to Tesseract.' : 'Press the same button again to read it with RapidOCR.'));
        lastOcr.engine = engine;
        return out;
      } catch (e) { if (own) job.fail(String(e && e.message || e)); throw e; }
    }
    return tessOcr(images, prog, retried);
  }
  async function rapidOcr(images, job, from, prog) {
    job.engine('RapidOCR');
    await MTRapidOCR.ready(function (f, label) { job.progress(from * f, label); });
    var texts = [];
    for (var i = 0; i < images.length; i++) {
      var r = await MTRapidOCR.read(window.__rapidPrep === false ? images[i] : prep(images[i]), function (f, label) { var g = (i + f) / images.length; job.progress(from + (1 - from) * g, label); if (prog) prog(g); });
      if (r.turned) lastOcr.turned = (lastOcr.turned || 0) + 1;
      texts.push(r.text);
    }
    return texts.map(function (t) { return (t || '') + '\n'; }).join('');
  }
  async function tessOcr(images, prog, retried) {
    var T = await tess(); if (!T) throw new Error('The OCR engine could not be loaded - an internet connection is needed the first time OCR runs (cdnjs.cloudflare.com or cdn.jsdelivr.net may be blocked).');
    var n = Math.min(poolSize(), images.length), texts = new Array(images.length), confs = new Array(images.length), boxes = new Array(images.length), skipped = 0, next = 0, finished = 0;
    try { await worker(T, 0); } catch (e) { throw new Error('The OCR engine could not start (' + (e && e.message || e) + '). Reload the page and try again.'); }
    /* 57.8: a page that hangs the engine is given up after 75 seconds - the engine is restarted and the next page goes on */
    var limit = function (pr, ms) { var t; return Promise.race([pr, new Promise(function (_, no) { t = setTimeout(function () { no(new Error('timeout')); }, ms); })]).then(function (v) { clearTimeout(t); return v; }, function (e) { clearTimeout(t); throw e; }); };
    curProg = function () { if (!prog) return; var f = 0; for (var q = 0; q < n; q++) f += progs[q] || 0; prog(Math.min(1, (finished + f) / images.length)); };
    async function lane(k) {
      var W = await worker(T, k);
      while (next < images.length) {
        var i = next++, img = prep(images[i]); progs[k] = 0;
        try {
          await W.setParameters({tessedit_pageseg_mode: '3'});
          var r = await limit(W.recognize(img, {rotateAuto: true}), 75000), best = r.data;
          /* 57.31: an unsure first reading may be a sideways or upside-down photo: turn it upright and read it again */
          if ((best.confidence || 0) < 60) { var turn = await upright(W, img, limit); if (turn) { img = turnCanvas(img, turn); lastOcr.turned = (lastOcr.turned || 0) + 1; var rt = await limit(W.recognize(img, {rotateAuto: true}), 75000); if ((rt.data.confidence || 0) > (best.confidence || 0)) best = rt.data; } }
          if ((best.confidence || 0) < 65) { await W.setParameters({tessedit_pageseg_mode: '6'}); try { var r2 = await limit(W.recognize(img, {rotateAuto: true}), 45000); if ((r2.data.confidence || 0) > (best.confidence || 0)) best = r2.data; } catch (e2) { if (String(e2 && e2.message) === 'timeout') throw e2; } }
          texts[i] = best.text; confs[i] = best.confidence || 0;
          /* 57.45: where each word sits, for readers that tell a form's columns apart (readWords) */
          boxes[i] = {w: img.width, h: img.height, words: (best.words || []).map(function (w) { var b = w.bbox || {}; return {s: String(w.text || ''), x: b.x0 || 0, y: b.y0 || 0, w: (b.x1 || 0) - (b.x0 || 0), h: (b.y1 || 0) - (b.y0 || 0)}; }).filter(function (w) { return w.s.trim(); })};
        } catch (e) {
          if (String(e && e.message) !== 'timeout') throw e;
          skipped++; dropWorker(k); W = await worker(T, k);
        }
        progs[k] = 0; finished++; curProg();
      }
    }
    var lanes = []; for (var k = 0; k < n; k++) lanes.push(lane(k));
    await Promise.all(lanes);
    lastOcr.texts = texts; lastOcr.confs = confs; lastOcr.boxes = boxes;
    var out = texts.map(function (t) { return (t || '') + '\n'; }).join('');
    lastOcr.skipped = skipped;
    curProg = null;
    /* 57.6: an engine left in a bad state by an earlier read returns nothing - start fresh ones and read once more */
    if (!out.replace(/\s/g, '') && !retried) { for (var z = 0; z < pool.length; z++) dropWorker(z); return ocr(images, prog, true); }
    return out;
  }
  /* 57.6: is a rendered page blank (all white or all transparent)? */
  function blankCanvas(c) {
    try { var w = Math.min(c.width, 400), h = Math.min(c.height, 520), t = document.createElement('canvas'); t.width = w; t.height = h; var g = t.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(c, 0, 0, w, h);
      var d = g.getImageData(0, 0, w, h).data, dark = 0; for (var i = 0; i < d.length; i += 16) if (d[i] < 140) dark++; return dark < 25; } catch (e) { return false; }
  }
  /* 57.6: the page pictures inside a scanned PDF, taken straight from it (when drawing the page gives a blank image) */
  async function pdfImages(pdf, page, L) {
    var out = [];
    try {
      var ops = await page.getOperatorList(), OPS = L.OPS || {};
      for (var i = 0; i < ops.fnArray.length; i++) {
        if (ops.fnArray[i] !== OPS.paintImageXObject && ops.fnArray[i] !== OPS.paintJpegXObject) continue;
        var id = ops.argsArray[i][0], img = await new Promise(function (res) { var done = false; try { page.objs.get(id, function (o) { done = true; res(o); }); } catch (e) { res(null); } setTimeout(function () { if (!done) res(null); }, 4000); });
        if (!img) continue;
        var c = document.createElement('canvas'), w = img.width, h = img.height; c.width = w; c.height = h; var g = c.getContext('2d');
        if (img.bitmap) g.drawImage(img.bitmap, 0, 0);
        else if (img.data) { var id2 = g.createImageData(w, h), src = img.data, dst = id2.data;
          if (src.length === w * h * 4) dst.set(src);
          else if (src.length === w * h * 3) { for (var a = 0, b = 0; a < src.length; a += 3, b += 4) { dst[b] = src[a]; dst[b + 1] = src[a + 1]; dst[b + 2] = src[a + 2]; dst[b + 3] = 255; } }
          else { var rb = (w + 7) >> 3; for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var bit = (src[y * rb + (x >> 3)] >> (7 - (x & 7))) & 1, v = bit ? 255 : 0, o = (y * w + x) * 4; dst[o] = dst[o + 1] = dst[o + 2] = v; dst[o + 3] = 255; } }
          g.putImageData(id2, 0, 0); }
        if (w > 300 && h > 300) out.push(c);
      }
    } catch (e) {}
    return out;
  }
  /* 56.1: a text layer counts only when it reads as text - scanned PDFs can carry encoded binary that is long but unreadable */
  function readable(t) { t = String(t || ''); var s = t.replace(/\s/g, ''); if (s.length < 40) return false; var good = (s.match(/[A-Za-z0-9$.,:;%()\/#&'"-]/g) || []).length, words = (t.match(/[A-Za-z]{3,}/g) || []).length; return good / s.length > 0.85 && words >= 8; }
  window.MTReadable = readable;
  async function pdfText(file, prog) {
    var native = G('nativePdfText'), t = '';
    if (typeof native === 'function') { try { t = await native(file); } catch (e) {} if (readable(t)) return t; }
    var L = await pdfLib(); if (!L) { if (t) return t; throw new Error('The PDF reader could not be loaded.'); }
    var pdf = await L.getDocument({data: await file.arrayBuffer(), disableWorker: true}).promise, out = '';
    for (var p = 1; p <= pdf.numPages; p++) {
      var pg = await pdf.getPage(p), tc = await pg.getTextContent();
      var items = (tc.items || []).map(function (it) { return {s: String(it.str || ''), x: +(it.transform && it.transform[4]) || 0, y: +(it.transform && it.transform[5]) || 0}; }).filter(function (it) { return it.s.trim(); });
      items.sort(function (a, b) { return b.y - a.y || a.x - b.x; });
      var rows = []; items.forEach(function (it) { var r = rows[rows.length - 1]; if (!r || Math.abs(r.y - it.y) > 2) { r = {y: it.y, items: []}; rows.push(r); } r.items.push(it); });
      rows.forEach(function (r) { r.items.sort(function (a, b) { return a.x - b.x; }); out += r.items.map(function (i) { return i.s; }).join(' ').replace(/\s+/g, ' ').trim() + '\n'; });
      if (prog) prog(p / pdf.numPages * 0.5);
    }
    if (readable(out)) return out;
    await kit();
    var job = window.MTOcrBar ? MTOcrBar.job({title: 'Reading ' + (file.name || 'the PDF'), pages: Math.min(pdf.numPages, 20)}) : NOBAR;
    var imgs = [], blanks = 0, how = 'drawn pages';
    try {
    for (var k = 1; k <= Math.min(pdf.numPages, 20); k++) {
      job.progress((k - 1) / Math.min(pdf.numPages, 20) * 0.1, 'preparing page ' + k);
      var page = await pdf.getPage(k);
      /* 57.6: a scanned page is one full-page picture - OCR the original scan (sharper and faster than drawing the page) */
      var own = await pdfImages(pdf, page, L);
      if (own.length === 1 && own[0].width >= 1000 && !blankCanvas(own[0])) { imgs.push(own[0]); how = 'the scanned pictures in the PDF'; if (prog) prog(0.5 + k / pdf.numPages * 0.05); continue; }
      var vp = page.getViewport({scale: 2}), c = document.createElement('canvas');
      c.width = vp.width; c.height = vp.height;
      try { await page.render({canvasContext: c.getContext('2d'), viewport: vp, intent: 'print', background: 'rgb(255,255,255)'}).promise; } catch (e) {}
      if (blankCanvas(c)) {   /* 57.6: a blank drawing - draw it again for the screen, then take the scanned picture straight out of the PDF */
        try { var c2 = document.createElement('canvas'), vp2 = page.getViewport({scale: 2.5}); c2.width = vp2.width; c2.height = vp2.height; await page.render({canvasContext: c2.getContext('2d'), viewport: vp2, intent: 'display', background: 'rgb(255,255,255)'}).promise; if (!blankCanvas(c2)) { c = c2; how = 'pages drawn a second way'; } } catch (e) {}
        if (blankCanvas(c)) { var pics = await pdfImages(pdf, page, L); if (pics.length) { imgs = imgs.concat(pics); how = 'pictures taken from the PDF'; continue; } blanks++; }
      }
      imgs.push(c);
      if (prog) prog(0.5 + k / pdf.numPages * 0.05);
    }
    lastOcr = {pages: pdf.numPages, blank: blanks, how: how, err: ''};
    } catch (e) { job.fail(String(e && e.message || e)); throw e; }
    var txt = await ocr(imgs, function (f) { if (prog) prog(0.55 + f * 0.45); }, false, {job: job, from: 0.1});
    var sec = '', eng = lastOcr.engine === 'rapid' ? 'RapidOCR' : 'Tesseract';
    job.finish('Read ' + imgs.length + ' page' + (imgs.length === 1 ? '' : 's') + ' of ' + (file.name || 'the PDF') + ' with ' + eng + '. ' +
      (eng === 'RapidOCR' ? 'Read it again to go back to Tesseract.' : 'Press the same button again to read it with RapidOCR.'));
    if (!txt.replace(/\s/g, '')) throw new Error('OCR found no text in the ' + pdf.numPages + ' page' + (pdf.numPages === 1 ? '' : 's') + ' of this PDF (' + (blanks ? blanks + ' page image' + (blanks === 1 ? ' was' : 's were') + ' blank' : 'the page images were ' + how) + '). Try: reload the page and drop it again; or open the PDF, take a screenshot of each page (Win+Shift+S) and paste them with "Paste text / several".');
    return ocrFix(txt);
  }
  async function readText(file, prog) {
    var name = file.name || '', type = file.type || '';
    if (/\.pdf$/i.test(name) || type === 'application/pdf') return pdfText(file, prog);
    if (/^image\//.test(type) || /\.(png|jpe?g|webp|gif|bmp|tiff?)$/i.test(name)) {
      var img = await new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { rej(new Error('This image could not be opened.')); }; i.src = URL.createObjectURL(file); });
      /* 57.31: OCR text leaves here cleaned (amounts: letters read for digits, split thousands); the clean-up is idempotent */
      return ocr([img], prog, false, {title: 'Reading ' + (name || 'the picture')}).then(ocrFix);
    }
    return file.text();
  }

  /* 57.45: the words of a document with where each sits on its page ({s, x, y, w, h}, y from the top), and the text as readText
     gives it - a form whose columns share their lines (Form 1005 items 1 and 2) can then be read column by column. A PDF's own
     text first; a scan, a drawn-only PDF or a picture is read with Tesseract, which gives the boxes. */
  /* 57.47: how much ink is inside each box on a PDF page (0 to 1), for check boxes a form draws instead of typing an X - the
     page is drawn as it prints (with its filled-in fields); rects are {x, y, w, h} in the page's own units, y from the top */
  async function inkAt(file, pageNo, rects, frameW) {
    /* 57.50: frameW - the width of the page the rects were measured on (OCR words); without it the rects are PDF points */
    var pics = seenPics && seenPics.get(file), c, k;
    if (pics && pics[pageNo - 1]) {
      var im = pics[pageNo - 1], iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height; c = document.createElement('canvas'); c.width = iw; c.height = ih;
      var g0 = c.getContext('2d', {willReadFrequently: true}); g0.fillStyle = '#fff'; g0.fillRect(0, 0, iw, ih); g0.drawImage(im, 0, 0); k = frameW ? iw / frameW : 1;
    } else {
      var L = await pdfLib(); if (!L) return null;
      var pdf = await L.getDocument({data: await file.arrayBuffer(), disableWorker: true}).promise;
      if (pageNo < 1 || pageNo > pdf.numPages) return null;
      var page = await pdf.getPage(pageNo), vp = page.getViewport({scale: 3}); c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; k = frameW ? c.width / frameW : 3;
      try { await page.render({canvasContext: c.getContext('2d', {willReadFrequently: true}), viewport: vp, intent: 'print', background: 'rgb(255,255,255)'}).promise; } catch (e) { return null; }
    }
    var g = c.getContext('2d', {willReadFrequently: true});
    return (rects || []).map(function (r) {
      var x0 = Math.max(0, Math.round(r.x * k)), y0 = Math.max(0, Math.round(r.y * k)), w = Math.min(c.width - x0, Math.round(r.w * k)), h = Math.min(c.height - y0, Math.round(r.h * k));
      if (w < 2 || h < 2) return 0;
      var d = g.getImageData(x0, y0, w, h).data, n = 0;
      for (var i = 0; i < d.length; i += 4) if (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 < 140) n++;
      return n / (w * h);
    });
  }
  /* 57.49: what was typed into a PDF's form fields (a filled-in VOE sent back unflattened), as words where the field sits -
     a ticked check box reads as an X before its label; the page's own text does not include them */
  async function formWords(pg, vp) {
    var out = [], an = []; try { an = await pg.getAnnotations(); } catch (e) { return out; }
    (an || []).forEach(function (a) {
      if (!a || a.subtype !== 'Widget' || !a.rect) return;
      var x0 = Math.min(a.rect[0], a.rect[2]), y0 = vp.height - Math.max(a.rect[1], a.rect[3]), rh = Math.abs(a.rect[3] - a.rect[1]);
      if (a.checkBox || a.radioButton) { var v0 = a.fieldValue; if (v0 && v0 !== 'Off' && (!a.radioButton || v0 === a.buttonValue)) out.push({s: 'X', x: x0 + rh * 0.1, y: y0, w: rh * 0.8, h: rh}); return; }
      if (a.fieldType !== 'Tx') return;
      var v = String(Array.isArray(a.fieldValue) ? a.fieldValue.join(' ') : a.fieldValue == null ? '' : a.fieldValue); if (!v.trim()) return;
      var fs = a.defaultAppearanceData && +a.defaultAppearanceData.fontSize, h = fs > 0 ? Math.min(fs, rh) : Math.max(6, Math.min(10, a.multiLine ? 10 : rh * 0.7));
      var top = a.multiLine ? y0 + 2 : y0 + Math.max(0, (rh - h) / 2);
      v.split(/\r\n|\r|\n/).forEach(function (ln, li) { var x = x0 + 2; ln.split(/(\s+)/).forEach(function (s) { if (!s) return; var w = s.length * h * 0.5; if (s.trim()) out.push({s: s, x: x, y: top + li * h * 1.15, w: w, h: h}); x += w; }); });
    });
    return out;
  }
  function wordsText(pages) {
    return pages.map(function (pg) {
      var ws = pg.words.slice().sort(function (a, b) { return (a.y + a.h / 2) - (b.y + b.h / 2) || a.x - b.x; }), rows = [];
      ws.forEach(function (w) { var c = w.y + w.h / 2, r = rows[rows.length - 1]; if (!r || Math.abs(c - r.c) > Math.min(r.h, w.h) * 0.5) { r = {c: c, h: w.h, ws: []}; rows.push(r); } r.ws.push(w); });
      return rows.map(function (r) { return r.ws.sort(function (a, b) { return a.x - b.x; }).map(function (w) { return w.s; }).join(' ').replace(/\s+/g, ' ').trim(); }).join('\n');
    }).join('\n');
  }
  async function readWords(file, prog) {
    var name = file.name || '', type = file.type || '', images = [], i;
    if (/\.pdf$/i.test(name) || type === 'application/pdf') {
      var L = await pdfLib(); if (!L) throw new Error('The PDF reader could not be loaded.');
      var pdf = await L.getDocument({data: await file.arrayBuffer(), disableWorker: true}).promise, pages = [], typed = false;
      for (var p = 1; p <= Math.min(pdf.numPages, 6); p++) {
        var pg = await pdf.getPage(p), vp = pg.getViewport({scale: 1}), tc = await pg.getTextContent(), words = [];
        (tc.items || []).forEach(function (it) { var s = String(it.str || ''); if (!s.trim()) return; var tr = it.transform || [1, 0, 0, 1, 0, 0], h = Math.abs(tr[3]) || it.height || 10;
          words.push({s: s, x: tr[4], y: vp.height - tr[5] - h * 0.8, w: it.width || s.length * h * 0.5, h: h}); });
        var fw = await formWords(pg, vp); if (fw.length) { words = words.concat(fw); typed = true; }
        pages.push({w: vp.width, h: vp.height, words: words});
      }
      if (pages.some(function (q) { return q.words.length > 20; }) && readable(pages.map(function (q) { return q.words.map(function (w) { return w.s; }).join(' '); }).join('\n'))) return {pages: pages, text: typed ? wordsText(pages) : await pdfText(file, prog), how: 'pdf'};
      for (i = 1; i <= Math.min(pdf.numPages, 4); i++) { var page = await pdf.getPage(i), v2 = page.getViewport({scale: 2}), c = document.createElement('canvas'); c.width = v2.width; c.height = v2.height;
        try { await page.render({canvasContext: c.getContext('2d'), viewport: v2, intent: 'print', background: 'rgb(255,255,255)'}).promise; } catch (e) {}
        if (blankCanvas(c)) { var pics = await pdfImages(pdf, page, L); if (pics.length) { images = images.concat(pics); continue; } } images.push(c); }
    } else if (/^image\//.test(type) || /\.(png|jpe?g|webp|gif|bmp|tiff?)$/i.test(name)) {
      images.push(await new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { rej(new Error('This image could not be opened.')); }; im.src = URL.createObjectURL(file); }));
    } else return {pages: [], text: await file.text(), how: 'text'};
    images = images.map(level); if (seenPics) seenPics.set(file, images);
    var out = await ocr(images.map(unruled), prog, false, {engine: 'tesseract', title: 'Reading ' + (name || 'the picture')});
    return {pages: (lastOcr.boxes || []).filter(Boolean), text: ocrFix(out), how: 'ocr', levelled: images.map(function (m) { return m.__levelled || 0; })};
  }
  /* a form's ruled lines taken out before OCR (runs of dark pixels far longer than any letter stroke), so a figure typed on a
     line or against a box edge reads as itself - the page keeps its size, so word positions stay where they were */
  function unruled(img) {
    try {
      var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height; if (!w || !h || w * h > 40e6) return img;
      var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0);
      var d = g.getImageData(0, 0, w, h), px = d.data, dark = new Uint8Array(w * h), i, x, y, run, minH = Math.max(40, Math.round(w * 0.045)), minV = Math.max(40, Math.round(h * 0.035)), wipe = new Uint8Array(w * h);
      for (i = 0; i < w * h; i++) dark[i] = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) < 150 ? 1 : 0;
      for (y = 0; y < h; y++) { run = 0; for (x = 0; x <= w; x++) { if (x < w && dark[y * w + x]) run++; else { if (run >= minH) for (var k = x - run; k < x; k++) wipe[y * w + k] = 1; run = 0; } } }
      for (x = 0; x < w; x++) { run = 0; for (y = 0; y <= h; y++) { if (y < h && dark[y * w + x]) run++; else { if (run >= minV) for (var q = y - run; q < y; q++) wipe[q * w + x] = 1; run = 0; } } }
      var n = 0; for (i = 0; i < w * h; i++) if (wipe[i]) { px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = 255; n++; }
      if (!n) return img; g.putImageData(d, 0, 0); return c;
    } catch (e) { return img; }
  }

  /* ============================================================== shared storage */
  var DB = 'mtgcalc-docs', VER = 1, OS = 'docs', mem = [], ready = null;
  var bc = null; try { bc = new BroadcastChannel('mtgcalc-docs'); bc.onmessage = function () { load().then(paint); }; } catch (e) {}
  function db() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error('no indexedDB'));
      var r = indexedDB.open(DB, VER);
      r.onupgradeneeded = function () { var d = r.result; if (!d.objectStoreNames.contains(OS)) d.createObjectStore(OS, {keyPath: 'id'}); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
  }
  function tx(mode, fn) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction(OS, mode), s = t.objectStore(OS), out = fn(s); t.oncomplete = function () { res(out && out.result !== undefined ? out.result : out); }; t.onerror = function () { rej(t.error); }; }); }); }
  function load() { ready = tx('readonly', function (s) { return s.getAll(); }).then(function (all) { mem = (all || []).sort(function (a, b) { return b.added - a.added; }); return mem; }).catch(function () { return mem; }); return ready; }
  function save(doc) { var i = mem.findIndex(function (d) { return d.id === doc.id; }); if (i < 0) mem.unshift(doc); else mem[i] = doc; return tx('readwrite', function (s) { s.put(doc); }).catch(function () {}).then(function () { try { bc && bc.postMessage('x'); } catch (e) {} }); }
  function drop(id) { mem = mem.filter(function (d) { return d.id !== id; }); return tx('readwrite', function (s) { s.delete(id); }).catch(function () {}).then(function () { try { bc && bc.postMessage('x'); } catch (e) {} }); }

  /* ======================================================== types and extraction */
  var SECTIONS = [['all', 'All'], ['income', 'Income'], ['assets', 'Assets'], ['property', 'Property'], ['loan', 'Loan & costs'], ['renovation', 'Renovation'], ['credit', 'Credit'], ['nqm', 'Non-QM']];
  var TYPES = [
    {id: 'paystub', label: 'Pay stub', sec: 'income', income: 1, kw: [/pay\s*(stub|statement|slip)/i, /earnings statement/i, /gross pay/i, /net pay/i, /pay period/i, /\bytd\b/i]},
    {id: 'w2', label: 'W-2', sec: 'income', income: 1, kw: [/wage and tax statement/i, /form\s*w-?2\b/i, /\bw-2\b/i, /employer identification/i]},
    {id: 'voe', label: 'Verification of employment', sec: 'income', income: 1, kw: [/verification of employment/i, /\bvoe\b/i, /work number/i, /employment data report/i, /employment status/i, /date of employment/i, /form 1005/i]},
    {id: 'taxreturn', label: 'Tax return (1040, Schedule C / E, K-1, 1120-S, 1065)', sec: 'income', income: 1, kw: [/form 1040/i, /schedule c\b/i, /schedule e\b/i, /schedule k-1/i, /1120-?s/i, /form 1065/i, /u\.s\. individual income tax/i, /profit or loss from business/i, /supplemental income and loss/i, /(partner|shareholder)'?s share of/i, /form 1120\b/i, /corporation income tax return/i, /net profit or \(loss\)/i]},
    {id: 'benefits', label: 'Social Security / pension / 1099', sec: 'income', income: 1, kw: [/social security/i, /ssa-1099/i, /1099-r/i, /pension/i, /annuity/i, /award letter/i, /benefit statement/i, /notice of award/i, /monthly benefit/i, /pension benefit/i]},
    {id: 'bank', label: 'Bank statement', sec: 'assets', kw: [/statement period/i, /beginning balance/i, /ending balance/i, /deposits and (other )?(credits|additions)/i, /\bchecking\b/i, /\bsavings\b/i, /account summary/i]},
    {id: 'retirement', label: 'Retirement / investment statement', sec: 'assets', kw: [/401\s*\(?k\)?/i, /403\s*\(?b\)?/i, /\bira\b/i, /vested (balance|value)/i, /brokerage/i, /investment account/i, /portfolio value/i, /total account value/i]},
    {id: 'gift', label: 'Gift letter', sec: 'assets', kw: [/gift letter/i, /\bdonor\b/i, /gift of \$/i, /no repayment/i, /is a gift/i]},
    {id: 'emd', label: 'Earnest money receipt', sec: 'assets', kw: [/earnest money/i, /deposit receipt/i, /good faith deposit/i, /escrow deposit/i]},
    {id: 'contract', label: 'Purchase contract', sec: 'loan', kw: [/purchase (and sale )?(agreement|contract)/i, /contract of sale/i, /purchase price/i, /seller('s)? (concession|credit|contribution)/i, /\bpurchaser\b/i, /\bseller\b/i]},
    {id: 'lecd', label: 'Loan Estimate / Closing Disclosure', sec: 'loan', kw: [/loan estimate/i, /closing disclosure/i, /projected payments/i, /loan costs/i, /origination charges/i]},
    {id: 'fees', label: 'Fee sheet', sec: 'loan', kw: [/fee (sheet|worksheet)/i, /itemization/i, /origination fee/i, /settlement charges/i]},
    {id: 'mortgage', label: 'Mortgage statement (another property)', sec: 'loan', kw: [/mortgage statement/i, /principal balance/i, /unpaid principal/i, /payment due/i, /escrow balance/i, /amount due/i]},
    {id: 'appraisal', label: 'Appraisal', sec: 'property', kw: [/uniform residential appraisal/i, /appraised value/i, /opinion of market value/i, /form 10(04|25|73)/i, /\bas (is|completed|repaired)\b/i, /sales comparison/i]},
    {id: 'tax', label: 'Property tax bill', sec: 'property', kw: [/tax bill/i, /property tax/i, /school tax/i, /(town|county|city) tax/i, /assessed value/i, /tax year/i, /tax receiver/i]},
    {id: 'insurance', label: 'Homeowners / flood insurance', sec: 'property', kw: [/declarations?/i, /homeowners? (insurance|policy)/i, /dwelling coverage/i, /annual premium/i, /policy period/i, /flood insurance/i]},
    {id: 'hoa', label: 'HOA / condo statement', sec: 'property', kw: [/homeowners association/i, /\bhoa\b/i, /condominium/i, /common charges/i, /association dues/i, /maintenance fee/i]},
    {id: 'lease', label: 'Lease / rent schedule (Form 1007)', sec: 'property', kw: [/lease agreement/i, /monthly rent/i, /\btenant\b/i, /\blandlord\b/i, /rent schedule/i, /form 1007/i, /residential lease/i]},
    {id: 'reno', label: 'Contractor bid / renovation estimate', sec: 'renovation', kw: [/contractor/i, /scope of work/i, /\bbid\b/i, /proposal/i, /renovation/i, /rehab/i, /\blabor\b/i, /materials/i]},
    {id: 'credit', label: 'Credit report', sec: 'credit', kw: [/credit report/i, /\bfico\b/i, /equifax/i, /experian/i, /transunion/i, /credit score/i, /tradelines?/i]},
    {id: 'nqmbank', label: 'Business bank statements (Non-QM)', sec: 'nqm', kw: [/business (checking|account)/i, /\bllc\b|\binc\.?\b|\bcorp\b/i]},
    {id: 'pl', label: 'Profit and loss statement', sec: 'nqm', kw: [/profit\s*(and|&)\s*loss/i, /\bp\s*&\s*l\b/i, /income statement/i, /total expenses/i, /net (income|profit)/i, /gross profit/i]},
    {id: 'other', label: 'Other document', sec: 'all', kw: []}
  ];
  var TYPE = {}; TYPES.forEach(function (t) { TYPE[t.id] = t; });
  function detect(text, name) {
    var head = ocrFix(String(text).slice(0, 8000)), best = 'other', score = 0;
    TYPES.forEach(function (t) {
      var s = 0; t.kw.forEach(function (k) { if (k.test(head)) s++; if (k.test(name || '')) s += 2; });
      if (s > score) { score = s; best = t.id; }
    });
    if (best === 'nqmbank' && TYPE.bank.kw.filter(function (k) { return k.test(head); }).length < 2) best = 'bank';
    if (best === 'bank' && /profit\s*(and|&)\s*loss/i.test(head)) best = 'pl';
    /* 57.30: a 401(k) or IRA statement also prints beginning and ending balances; it is a retirement account, not cash */
    if (best === 'bank' && TYPE.retirement.kw.filter(function (k) { return k.test(head); }).length >= 2) best = 'retirement';
    return score >= 1 ? best : 'other';
  }

  /* destinations: 'loan:<path>' Loan Suite field; 'calc:...' Income Calculator */
  var DEST = [
    ['Loan Suite - File & property', [['loan:borrowerName', 'Borrower name', 'text'], ['loan:propertyAddress', 'Property address', 'text'], ['loan:zipCode', 'ZIP code', 'text'], ['loan:units', 'Units', 'num'], ['loan:closingDate', 'Closing date', 'date']]],
    ['Loan Suite - Loan & value', [['loan:basePurchasePrice', 'Purchase price', 'num'], ['loan:asIsValue', 'As-is / appraised value', 'num'], ['loan:afterRepairValue', 'After-repair value', 'num'], ['loan:interestRate', 'Note rate (%)', 'pct'], ['loan:termYears', 'Term (years)', 'num'], ['loan:creditScore', 'Credit score', 'num'], ['loan:sellerConcessionAmount', 'Seller concession ($)', 'num'], ['loan:closing.earnestMoneyDeposit', 'Earnest money deposit', 'num']]],
    ['Loan Suite - Escrow', [['loan:propertyTaxAmount', 'Property tax (annual)', 'num'], ['loan:insuranceAmount', 'Homeowners insurance (annual)', 'num'], ['loan:escrow.annualFlood', 'Flood insurance (annual)', 'num'], ['loan:hoaMonthly', 'HOA (monthly)', 'num']]],
    ['Loan Suite - Closing costs', [['loan:closing.overrides.appraisal', 'Appraisal fee', 'num'], ['loan:closing.overrides.creditReport', 'Credit report fee', 'num'], ['loan:closing.overrides.floodTaxService', 'Flood cert / tax service', 'num'], ['loan:closing.overrides.titleInsurance', 'Title insurance', 'num'], ['loan:closing.overrides.titleSearchSettlement', 'Title search / settlement', 'num'], ['loan:closing.overrides.attorney', 'Attorney fee', 'num'], ['loan:closing.overrides.survey', 'Survey', 'num'], ['loan:closing.overrides.recording', 'Recording fees', 'num'], ['loan:closing.overrides.other', 'Other fees', 'num']]],
    ['Loan Suite - Renovation', [['loan:reno.baseCost', 'Contractor / renovation cost', 'num'], ['loan:reno.permits', 'Permits', 'num'], ['loan:reno.architectural', 'Architectural / engineering', 'num'], ['loan:draws.manualDrawCount', 'Number of draws', 'num']]],
    ['Loan Suite - Assets & rent', [['loan:assets.liquidAssets', 'Liquid assets', 'num'], ['loan:assets.retirementOtherAssets', 'Retirement / other assets', 'num'], ['loan:assets.giftFunds', 'Gift funds', 'num'], ['loan:rental.mainUnit.gross', 'Main unit gross rent', 'num'], ['loan:rental.unit2.gross', 'Unit 2 gross rent', 'num'], ['loan:rental.unit3.gross', 'Unit 3 gross rent', 'num'], ['loan:rental.unit4.gross', 'Unit 4 gross rent', 'num']]],
    ['Income Calculator', [['calc:asset:checking', 'Asset account - checking / savings', 'num'], ['calc:asset:mm', 'Asset account - money market / CD', 'num'], ['calc:asset:stocks', 'Asset account - stocks / bonds', 'num'], ['calc:asset:ret59', 'Asset account - retirement 59½+', 'num'], ['calc:asset:ret', 'Asset account - retirement under 59½', 'num'], ['calc:debt', 'Monthly debt (PITIA & DTI)', 'num'], ['calc:nqm.bank', 'Non-QM bank statement month (deposits)', 'num'], ['calc:nqm.pl.revenue', 'Non-QM P&L revenue', 'num'], ['calc:nqm.pl.cogs', 'Non-QM P&L cost of goods sold', 'num'], ['calc:nqm.pl.expenses', 'Non-QM P&L expenses', 'num'], ['calc:nqm.dscr.rent', 'Non-QM DSCR rent (monthly)', 'num']]]
  ];
  var DESTBY = {}; DEST.forEach(function (g) { g[1].forEach(function (d) { DESTBY[d[0]] = {id: d[0], label: d[1], kind: d[2], group: g[0]}; }); });

  var MONEY = /\(?-?\$?\s?\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?\)?|\(?-?\$?\s?\d+\.\d{2}\)?|\$\s?\d+(?:\.\d{1,2})?/g;
  function moneys(s) { return (String(s).match(MONEY) || []).map(N); }
  /* 57.30: OCR clean-up before reading. Letters OCR reads for digits inside amounts (O and o for 0, l I | for 1, S for 5,
     B for 8), a space after a thousands comma ("1, 234.56"), a decimal comma ("1,234,56"), and runs of spaces. Only tokens
     that are amounts change (two or more digits and a comma or point); words, dates and section numbers are left alone. */
  /* 57.34: an "S" in front of an amount is a "$" read wrong when the amounts beside it carry a "$" (or an "S") too - it was turned
     into a 5 (S29,508.30 read 529,508.30). On a row whose other amounts carry no sign it is a 5 read wrong ("S2,496.96" for
     52,496.96) and is left to the digit clean-up */
  function fixDollarS(s){
    var A = '[0-9OolI|B](?:[0-9OolIS|B,]*[.,][0-9OolIS|B]{2}|[0-9OolIS|B]{0,2}(?:,[0-9OolIS|B]{3})+)(?![0-9])', docDollar = /\$\s?\d/.test(s) || (s.match(new RegExp('(?:^|[\\s(|:])S ?' + A, 'g')) || []).length >= 3;
    var sre = new RegExp('(^|[\\s(|:])(?<!\\$\\s?)S ?(?=' + A + ')', 'g'), any = new RegExp(A, 'g');
    return s.split('\n').map(function (ln) {
      var nS = (ln.match(sre) || []).length; if (!nS) return ln;
      var nD = (ln.match(/\$\s?[0-9OolI|B]/g) || []).length, nAll = (ln.match(any) || []).length;
      return (nD > 0 || nS >= 2 || (nAll <= nS && docDollar)) ? ln.replace(sre, '$1$$') : ln;
    }).join('\n');
  }
  function ocrFix(text){
    var s = String(text == null ? '' : text).replace(/\r\n?/g, '\n').replace(/[ \t ]+/g, ' ')
      .replace(/^[\s\S]*$/, fixDollarS)   /* 57.34: "$" read as "S" */
    .replace(/(^|[^A-Za-z0-9])(\$?\s?[0-9OolIS|B][0-9OolIS|B,.]*[0-9OolIS|B])(?![A-Za-z0-9])/g, function (m, p, t) {
        if ((t.match(/[0-9]/g) || []).length < 2 || !/[,.]/.test(t) || !/[OolIS|B]/.test(t)) return m;
        return p + t.replace(/[Oo]/g, '0').replace(/[lI|]/g, '1').replace(/S/g, '5').replace(/B/g, '8'); });
    s = s.replace(/^([ \t]*\$?[ \t]?)(\d{1,3}) (\d{3}[.,]\d{2})[ \t]*$/gm, '$1$2,$3')   /* 57.34: "148 983.24" alone on its row: a space for the comma */
    .replace(/(^|[^\d.,])(\d{1,3}),(\d{2}) (\d)(?=\.?[ \t]*$)/gm, '$1$2,$3$4')   /* 57.34: "31 140,91 1": the last digit split off */
    .replace(/(\d{1,3}); ?(?=\d{3}(?!\d))/g, '$1,').replace(/(^|[^\d\/])(\d{1,3})\/ (\d{3})(?![\d\/])/g, '$1$2,$3')   /* 57.34: "20/ 591": a slash for the comma */
       /* 57.34: "2;022", "58; 173.47": a semicolon for the comma */
    .replace(/(\d{1,3}), ?(\d{3}): ?(\d{2})(?!\d)/g, '$1,$2.$3')   /* 57.34: "42, 560: 00": a colon for the decimal point */
    .replace(/(^|[^\d.])(\$?\s?\d{1,3}(?:, ?\d{3})*|\d{4,})\. (\d{2})(?![\d.,%])/g, function (m, p, a, c, at, all) { var e = all.indexOf('\n', at), ln = all.slice(all.lastIndexOf('\n', at) + 1, e < 0 ? all.length : e);
        return /^[ \t]+[A-Za-z]{3}/.test(all.slice(at + m.length)) && (ln.replace(m, '').match(/\d\.\d{2}(?!\d)/g) || []).length < 2 ? m : p + a + '.' + c; })   /* 57.34: "32. 87", "123, 520. 08": a space after the decimal point */
      .replace(/(^|[^\d:])(\d{1,3}):(\d{3})(?=[.,]\d{2}(?!\d))/g, '$1$2,$3')   /* 57.34: "61:268.00": a colon for the comma */
      .replace(/(^|[^\d.,])(\d{1,3}(?:,\d{3})*), ?(\d{3})(\d{2})(?![\d.,])/g, '$1$2,$3.$4');   /* 57.34: "145,92148", "7, 43583": the decimal point lost (a group after a comma is never five digits) */
    for (var k = 0; k < 3; k++) s = s
      .replace(/(\$ ?\d{1,3}(?:,\d{3})*), (\d{3})(?!\d)/g, '$1,$2')                                       /* "$1, 090,000" */
      .replace(/(^|[^\d,.$])(\d{1,3}(?:,\d{3})*), (\d{3}(?:,\d{3})*[.,]\d{2}|\d{3}(?:,\d{3})+)(?!\d)/gm, '$1$2,$3')   /* "22, 500.00 to", "1, 554,000 as of": cents or more groups make it one amount */
      .replace(/(^|[^\d,.$])(\d{1,3}(?:,\d{3})*), (\d{3}(?:,\d{3})*(?:[.,]\d{2})?\)?\.?)(?=[ \t]*$|[ \t]+[\d$(%]|[ \t]+[A-Z]{1,2}[ \t]+\(?\d|[ \t]+(?:[a-cA-C]|\d{1,2}[a-z]?)[ \t]+[A-Za-z]{3}|[ \t]+[^\s\d$(]{1,3}[ \t]*$)/gm, '$1$2,$3');   /* 57.34: "3, 069 A 91, 988" (K-1 box codes), "1, 098. b Other" (the next item) */   /* "39, 289" and "(15, 193)" at the end of a row */
    s = s
      .replace(/(^|[^\d.,])(\d{1,3}(?:\.\d{3})+)\.(\d{2})(?![\d.,%])/g, function (m, p, a, c) { return p + a.replace(/\./g, ',') + '.' + c; })   /* "192.251.37" */
      .replace(/(^|[^\d.,$])(\d{1,3}(?:\.\d{3})+)(\.?)(?=[ \t]*$)/gm, function (m, p, a, e) { return p + a.replace(/\./g, ',') + e; });   /* "3.160." at the end of a tax-form row */
    s = s.replace(/(^|[^\d.,])(\d{1,3}),(\d{2}) (\d)\.(\d{2})(?![\d.,])/g, '$1$2,$3$4.$5')   /* "192,25 1.37": a space inside an amount */
      .replace(/(^|[^\d.,])(\d{1,3})[.,](\d{3}) (\d{2})(?![\d.,%])/g, function (m, p, a, b, c, at, all) { var e = all.indexOf('\n', at), ln = all.slice(all.lastIndexOf('\n', at) + 1, e < 0 ? all.length : e);
        return /^[ \t]+[A-Za-z]{3}/.test(all.slice(at + m.length)) && (ln.match(/\d\.\d{2}(?!\d)/g) || []).length < 2 ? m : p + a + ',' + b + '.' + c; })   /* not "13 1,353 21 Repairs": the next item's line number */
        /* "192.251 37": a space for the decimal point */
      .replace(/(\d{1,3},\d{3}|\$ ?\d{1,3}):(\d{2})(?!\d)/g, '$1.$2');   /* "$4,649:90": a colon for the decimal point (never a time: it needs $ or a thousands group) */
      s = s.replace(/^(\s*\d{1,2}[a-z]?\s.*[\s\-]\d{1,2}[a-z]?\s+)(\(?\d{1,2}) (\d{3}\)?)(\.?)[ \t]*$/gm, '$1$2,$3$4');   /* "20 ... 20 23 418.": a space read for the comma, at the end of a numbered form row */
      return s
      .replace(/(\d{1,3}(?:,\d{3})+),(\d{2})(?![\d,])/g, '$1.$2')       /* "1,234,56" */
      .replace(/(\$ ?\d{1,3}),(\d{2})(?![\d,])/g, '$1.$2')               /* "$234,56" */
      .replace(/(^|[^\d,.])(\d{4,}|\d{1,3}),(\d{2})(?![\d,])/g, '$1$2.$3');   /* "165934,60", "66,44", "33,33%": two digits after a comma are cents, never thousands */
  }
  window.MTOcrFix = ocrFix;
  function lines(t) { return ocrFix(t).split(/\r?\n/).map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean); }
  /* 57.30: OCR often drops the $ and the commas ("Opinion of Market Rent 3200 per month"): after a money label a plain number of
     three or more digits counts, never a year, a date or part of one */
  function bare(s) { return (String(s).match(/(?<!\d, ?)(^|[^\d\/.,\-])(\d{3,9})(?![\d\/,%]|\.\d)/g) || []).map(function (x) { return +x.replace(/\D/g, ''); }).filter(function (n) { return !(n >= 1900 && n <= 2099); }); }
  /* first amount printed after a label (same line, else the next line) */
  function amt(L, labels, opt) {
    opt = opt || {};
    for (var a = 0; a < labels.length; a++) for (var i = 0; i < L.length; i++) {
      var low = L[i].toLowerCase(), k = low.indexOf(labels[a]); if (k < 0) continue;
      if (opt.avoid && opt.avoid.test(low)) continue;
      var v = moneys(L[i].slice(k + labels[a].length)); if (!v.length) v = bare(L[i].slice(k + labels[a].length)); if (!v.length && L[i + 1]) v = moneys(L[i + 1]); if (!v.length && L[i + 1]) v = bare(L[i + 1]);
      v = v.filter(function (x) { return (opt.min == null || Math.abs(x) >= opt.min) && (opt.max == null || Math.abs(x) <= opt.max); });
      if (v.length) return {v: Math.abs(opt.last ? v[v.length - 1] : v[0]), line: L[i]};
    }
    return null;
  }
  function pctAfter(L, labels) {
    for (var a = 0; a < labels.length; a++) for (var i = 0; i < L.length; i++) { var low = L[i].toLowerCase(), k = low.indexOf(labels[a]); if (k < 0) continue;
      var m = L[i].slice(k).match(/(\d{1,2}\.\d{1,4})\s*%/) || (L[i + 1] || '').match(/(\d{1,2}\.\d{1,4})\s*%/); if (m) return +m[1]; }
    return null;
  }
  function intAfter(L, labels, lo, hi) {
    for (var a = 0; a < labels.length; a++) for (var i = 0; i < L.length; i++) { var low = L[i].toLowerCase(), k = low.indexOf(labels[a]); if (k < 0) continue;
      var m = (L[i].slice(k + labels[a].length) + ' ' + (L[i + 1] || '')).match(/\b(\d{1,4})\b/g) || []; for (var j = 0; j < m.length; j++) { var n = +m[j]; if (n >= lo && n <= hi) return n; } }
    return null;
  }
  function dateAfter(L, labels) {
    var re = /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})|([A-Z][a-z]{2,8})\.?\s+(\d{1,2}),?\s+(\d{4})/;
    var MO = {jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12};
    for (var a = 0; a < labels.length; a++) for (var i = 0; i < L.length; i++) { var low = L[i].toLowerCase(), k = low.indexOf(labels[a]); if (k < 0) continue;
      var m = (L[i].slice(k) + ' ' + (L[i + 1] || '')).match(re); if (!m) continue;
      var y, mo, d; if (m[1]) { mo = +m[1]; d = +m[2]; y = +m[3]; if (y < 100) y += 2000; } else { mo = MO[m[4].slice(0, 3).toLowerCase()]; d = +m[5]; y = +m[6]; }
      if (mo && d && y) return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2); }
    return null;
  }
  function textAfter(L, labels) {
    for (var a = 0; a < labels.length; a++) for (var i = 0; i < L.length; i++) { var low = L[i].toLowerCase(), k = low.indexOf(labels[a]); if (k < 0) continue;
      var rest = L[i].slice(k + labels[a].length).replace(/^[\s:#\-]+/, '').trim(); if (rest.length < 4 && L[i + 1]) rest = L[i + 1];
      if (rest) return rest.slice(0, 90); }
    return null;
  }
  function row(label, value, dest, on, note) { return {id: uid(), label: label, value: value, dest: dest || '', on: on !== false && !!dest, note: note || ''}; }
  var EX = {
    bank: function (L, t) {
      var r = [], bal = amt(L, ['ending balance', 'closing balance', 'new balance', 'ending daily balance', 'balance as of', 'current balance'], {avoid: /average|minimum|beginning|previous/});
      if (bal) { r.push(row('Ending balance', bal.v, 'loan:assets.liquidAssets')); r.push(row('Ending balance (asset account)', bal.v, 'calc:asset:checking')); }
      var dep = amt(L, ['total deposits and other credits', 'deposits and other credits', 'deposits and additions', 'total deposits', 'total credits'], {avoid: /number|#|count/});
      if (dep) r.push(row('Total deposits this period', dep.v, '', false, 'For the large-deposit review'));
      var big = []; L.forEach(function (l) { if (/deposit|transfer|zelle|wire|credit/i.test(l) && !/total|balance|summary|deposits and|deposits &|other credits|withdrawals/i.test(l)) { var v = moneys(l); if (v.length && Math.abs(v[0]) >= 5000) big.push(Math.abs(v[0])); } });
      if (big.length) r.push(row('Large deposits (' + big.length + ')', big.reduce(function (s, x) { return s + x; }, 0), '', false, big.slice(0, 6).map(usd).join(', ') + ' - each needs a source'));
      return r;
    },
    nqmbank: function (L, t) {
      var NQ = window.NQM, list = NQ && NQ.parseBank ? NQ.parseBank(t) : [];
      if (!list.length) { var d = amt(L, ['total deposits and other credits', 'deposits and other credits', 'deposits and additions', 'total deposits', 'total credits'], {avoid: /number|#|count/}); if (d) list = [{label: '', deposits: d.v, transfers: 0}]; }
      return list.map(function (s) { var x = row('Deposits' + (s.label ? ' - ' + s.label : ''), s.deposits, 'calc:nqm.bank', true, [s.transfers ? 'Transfers in ' + usd(s.transfers) + ' go to Excluded other deposits' : '', s.nsf ? s.nsf + ' NSF / overdraft item' + (s.nsf === 1 ? '' : 's') : ''].filter(Boolean).join('; ')); x.meta = {label: s.label, transfers: s.transfers, nsf: s.nsf || 0, bank: s.bank || '', last4: s.last4 || ''}; return x; });
    },
    retirement: function (L) {
      var b = amt(L, ['vested balance', 'vested value', 'total account value', 'ending balance', 'total value', 'market value', 'account balance', 'closing balance'], {avoid: /beginning|previous|loan/});
      return b ? [row('Vested / ending balance', b.v, 'loan:assets.retirementOtherAssets'), row('Balance (asset account)', b.v, 'calc:asset:ret')] : [];
    },
    gift: function (L) { var g = amt(L, ['gift in the amount of', 'gift amount', 'amount of gift', 'gift of', 'the sum of', 'amount']); return g ? [row('Gift amount', g.v, 'loan:assets.giftFunds')] : []; },
    emd: function (L) { var e = amt(L, ['earnest money', 'deposit amount', 'amount received', 'the sum of', 'amount']); return e ? [row('Earnest money deposit', e.v, 'loan:closing.earnestMoneyDeposit')] : []; },
    contract: function (L) {
      var r = [], p = amt(L, ['purchase price', 'sales price', 'contract price', 'total price', 'price'], {min: 10000});
      if (p) r.push(row('Purchase price', p.v, 'loan:basePurchasePrice'));
      var e = amt(L, ['earnest money', 'down payment deposit', 'initial deposit', 'deposit'], {min: 100, max: 2e6}); if (e) r.push(row('Earnest money deposit', e.v, 'loan:closing.earnestMoneyDeposit'));
      var s = amt(L, ['seller concession', 'seller credit', 'seller contribution', 'seller shall credit', 'seller to pay']); if (s) r.push(row('Seller concession', s.v, 'loan:sellerConcessionAmount'));
      var d = dateAfter(L, ['closing date', 'settlement date', 'closing shall', 'on or before', 'closing on']); if (d) r.push(row('Closing date', d, 'loan:closingDate'));
      var a = textAfter(L, ['property address', 'premises known as', 'property located at', 'premises']); if (a) r.push(row('Property address', a, 'loan:propertyAddress', false));
      return r;
    },
    lecd: function (L) {
      var r = [], rate = pctAfter(L, ['interest rate', 'note rate']); if (rate) r.push(row('Interest rate (%)', rate, 'loan:interestRate'));
      var term = intAfter(L, ['loan term'], 5, 40); if (term) r.push(row('Loan term (years)', term, 'loan:termYears'));
      var price = amt(L, ['sale price', 'purchase price', 'property value'], {min: 10000}); if (price) r.push(row('Sale price', price.v, 'loan:basePurchasePrice', false));
      return r.concat(EX.fees(L)).concat((function () {
        var o = [], tx = amt(L, ['property taxes'], {max: 50000}), ins = amt(L, ["homeowner's insurance", 'homeowners insurance'], {max: 50000});
        if (tx) o.push(row('Property taxes (monthly x 12)', Math.round(tx.v * (tx.v < 3000 ? 12 : 1) * 100) / 100, 'loan:propertyTaxAmount', false, 'Check: an LE prints taxes per month'));
        if (ins) o.push(row('Homeowners insurance (monthly x 12)', Math.round(ins.v * (ins.v < 1000 ? 12 : 1) * 100) / 100, 'loan:insuranceAmount', false));
        return o; })());
    },
    fees: function (L) {
      var r = [], F = [[['appraisal fee', 'appraisal'], 'Appraisal fee', 'loan:closing.overrides.appraisal'], [['credit report'], 'Credit report fee', 'loan:closing.overrides.creditReport'], [['flood certification', 'flood determination', 'tax service'], 'Flood cert / tax service', 'loan:closing.overrides.floodTaxService'],
        [["lender's title", 'lenders title', 'title insurance', "title - lender's"], 'Title insurance', 'loan:closing.overrides.titleInsurance'], [['settlement fee', 'title search', 'closing fee', 'settlement agent'], 'Title search / settlement', 'loan:closing.overrides.titleSearchSettlement'],
        [['attorney fee', 'attorney'], 'Attorney fee', 'loan:closing.overrides.attorney'], [['survey'], 'Survey', 'loan:closing.overrides.survey'], [['recording fees', 'recording fee', 'recording'], 'Recording fees', 'loan:closing.overrides.recording']];
      F.forEach(function (f) { var v = amt(L, f[0], {max: 100000}); if (v) r.push(row(f[1], v.v, f[2])); });
      return r;
    },
    mortgage: function (L) {
      var r = [], p = amt(L, ['regular monthly payment', 'monthly payment', 'total payment due', 'payment amount', 'amount due'], {max: 50000}); if (p) r.push(row('Monthly mortgage payment', p.v, 'calc:debt'));
      var b = amt(L, ['unpaid principal balance', 'principal balance', 'outstanding principal'], {min: 1000}); if (b) r.push(row('Principal balance', b.v, '', false, 'For the REO schedule'));
      var e = amt(L, ['escrow balance', 'escrow payment'], {max: 50000}); if (e) r.push(row('Escrow', e.v, '', false));
      return r;
    },
    appraisal: function (L) {
      var r = [], v = amt(L, ['appraised value', 'opinion of market value', 'indicated value by sales comparison', 'market value of the subject', 'indicated value', 'market value'], {min: 10000, avoid: /rent|land/});
      if (v) r.push(row('Appraised value', v.v, 'loan:asIsValue'));
      var arv = amt(L, ['as completed', 'as repaired', 'subject to completion', 'after repair', 'as-completed'], {min: 10000}); if (arv) r.push(row('As-completed value', arv.v, 'loan:afterRepairValue'));
      var rent = amt(L, ['opinion of market rent', 'estimated monthly market rent', 'market rent', 'monthly rent'], {min: 100, max: 50000}); if (rent) { r.push(row('Market rent (monthly)', rent.v, 'loan:rental.mainUnit.gross')); r.push(row('Market rent for DSCR', rent.v, 'calc:nqm.dscr.rent', false)); }
      var hoa = amt(L, ['hoa $', 'hoa dues', 'hoa'], {max: 5000}); if (hoa) r.push(row('HOA (monthly)', hoa.v, 'loan:hoaMonthly', false));
      var u = intAfter(L, ['number of units', '# of units', 'units'], 1, 4); if (u) r.push(row('Units', u, 'loan:units'));
      var a = textAfter(L, ['property address', 'subject property']); if (a) r.push(row('Property address', a, 'loan:propertyAddress', false));
      return r;
    },
    tax: function (L, t) {
      var x = amt(L, ['total annual tax', 'annual tax', 'total taxes', 'total tax', 'tax amount', 'total amount due', 'amount due'], {min: 50, max: 500000, avoid: /penalty|interest/});
      if (!x) return [];
      var m = /quarter/i.test(t) ? 4 : /semi-?annual|half/i.test(t) ? 2 : 1;
      return [row('Property tax (annual)' + (m > 1 ? ' - bill x ' + m : ''), Math.round(x.v * m * 100) / 100, 'loan:propertyTaxAmount', true, m > 1 ? 'The bill reads as ' + (m === 4 ? 'quarterly' : 'semi-annual') + ' - check' : '')];
    },
    insurance: function (L, t) {
      var p = amt(L, ['total annual premium', 'annual premium', 'total policy premium', 'total premium', 'policy premium', 'premium'], {min: 50, max: 100000});
      if (!p) return [];
      return /flood/i.test(t.slice(0, 3000)) && !/homeowner/i.test(t.slice(0, 3000)) ? [row('Flood premium (annual)', p.v, 'loan:escrow.annualFlood')] : [row('Homeowners premium (annual)', p.v, 'loan:insuranceAmount')];
    },
    hoa: function (L, t) {
      var m = amt(L, ['monthly assessment', 'monthly dues', 'monthly common charges', 'monthly maintenance', 'per month', 'monthly'], {max: 20000});
      if (m) return [row('HOA dues (monthly)', m.v, 'loan:hoaMonthly')];
      var q = amt(L, ['quarterly assessment', 'quarterly dues', 'per quarter', 'quarterly'], {max: 60000}); if (q) return [row('HOA dues (quarterly / 3)', Math.round(q.v / 3 * 100) / 100, 'loan:hoaMonthly')];
      var y = amt(L, ['annual assessment', 'annual dues', 'per year', 'annually'], {max: 240000}); if (y) return [row('HOA dues (annual / 12)', Math.round(y.v / 12 * 100) / 100, 'loan:hoaMonthly')];
      return [];
    },
    lease: function (L) { var r = amt(L, ['monthly rent', 'rent of', 'base rent', 'rent:', 'per month', 'rent'], {min: 100, max: 50000}); return r ? [row('Monthly rent', r.v, 'loan:rental.mainUnit.gross'), row('Rent for DSCR', r.v, 'calc:nqm.dscr.rent', false)] : []; },
    reno: function (L) {
      var r = [], t = amt(L, ['grand total', 'contract total', 'total estimate', 'total cost', 'total bid', 'total price', 'total'], {min: 500, last: true, avoid: /sub-?total|tax/});
      if (t) r.push(row('Renovation total', t.v, 'loan:reno.baseCost'));
      var p = amt(L, ['permits', 'permit fees', 'permit'], {max: 100000}); if (p) r.push(row('Permits', p.v, 'loan:reno.permits', false, 'Only if not already in the total'));
      var a = amt(L, ['architect', 'engineering', 'plans'], {max: 200000}); if (a) r.push(row('Architectural / engineering', a.v, 'loan:reno.architectural', false));
      return r;
    },
    credit: function (L) {
      var s = []; L.forEach(function (l) { if (/score|fico|equifax|experian|transunion|beacon|vantage/i.test(l)) (l.match(/\b([3-8]\d{2})\b/g) || []).forEach(function (x) { var n = +x; if (n >= 300 && n <= 850 && s.length < 6) s.push(n); }); });
      if (!s.length) return [];
      var three = s.slice(0, 3).sort(function (a, b) { return a - b; }), mid = three.length === 3 ? three[1] : three[0];
      return [row('Representative (middle) score', mid, 'loan:creditScore', true, 'Scores read: ' + s.slice(0, 3).join(', '))];
    },
    pl: function (L, t) {
      var NQ = window.NQM, p = NQ && NQ.parsePL ? NQ.parsePL(t) : {}, r = [];
      if (p.revenue != null) r.push(row('Revenue', p.revenue, 'calc:nqm.pl.revenue')); if (p.cogs != null) r.push(row('Cost of goods sold', p.cogs, 'calc:nqm.pl.cogs'));
      if (p.expenses != null) r.push(row('Total expenses', p.expenses, 'calc:nqm.pl.expenses')); if (p.net != null) r.push(row('Net income (as printed)', p.net, '', false, p.months ? p.months + '-month period' : ''));
      return r;
    }
  };
  function extract(doc) {
    var f = EX[doc.docType], t = ocrFix(doc.text || ''); doc.rows = f ? f(lines(t), t) : [];
    return doc;
  }

  /* ============================================================ sending values */
  var QKEY = 'mt.docs.queue.v1';
  function queue() { try { return JSON.parse(localStorage.getItem(QKEY) || '[]'); } catch (e) { return []; } }
  function setQueue(q) { try { localStorage.setItem(QKEY, JSON.stringify(q)); } catch (e) {} }
  function coerce(dest, v) {
    var d = DESTBY[dest]; if (!d) return null;
    if (d.kind === 'num') { var n = N(v); return isFinite(n) ? n : null; }
    if (d.kind === 'pct') { var p = N(v); return Math.abs(p) > 1 ? p / 100 : p; }
    return String(v == null ? '' : v).trim();
  }
  function applyLoan(dest, value) {
    var st = suiteStore(); if (!st || !st.setField) return false;
    var path = dest.slice(5), v = coerce(dest, value); if (v === null || v === '') return false;
    if (path === 'propertyTaxAmount') try { st.setField('propertyTaxBasis', 'Annual', 'Document'); } catch (e) {}
    if (path === 'insuranceAmount') try { st.setField('insuranceBasis', 'Annual', 'Document'); } catch (e) {}
    /* 57.32: a seller concession in dollars only counts when the concession is entered in dollars (it stayed on percent and was ignored) */
    if (path === 'sellerConcessionAmount') try { st.setField('concessionInputMode', 'dollar', 'Document'); } catch (e) {}
    /* 57.32: rent for unit 2, 3 or 4 needs that many units on the file to be used and shown */
    var um = /^rental\.unit([234])\.gross$/.exec(path); if (um) try { var nu = +((st.activeInputs || {}).units) || 1; if (nu < +um[1]) st.setField('units', +um[1], 'Document'); } catch (e) {}
    st.setField(path, v, 'Document Center');
    return true;
  }
  function applyCalc(dest, value, meta, docName) {
    var S = calcState(); if (!S) return false;
    var v = N(value), up = G('uid'), id = typeof up === 'function' ? up() : uid();
    if (dest.indexOf('calc:asset:') === 0) {
      var type = dest.slice(11), T = (G('ASSET_TYPES') || []).filter(function (x) { return x.v === type; })[0];
      S.assets.rows.push({id: id, name: (docName || 'Statement').replace(/\.[a-z0-9]+$/i, '').slice(0, 40), type: type, bal: v, elig: T ? T.e : 100});
      try { G('renderAssets')(); } catch (e) {}
    } else if (dest === 'calc:debt') {
      S.dti.debts.push({id: id, name: (docName || 'Mortgage').replace(/\.[a-z0-9]+$/i, '').slice(0, 40), amt: v});
      try { G('renderDTI')(); } catch (e) {}
    } else if (dest.indexOf('calc:nqm.') === 0) {
      var NQ = window.NQM; if (!S.nonqm) { try { NQ && NQ.render && NQ.render(); } catch (e) {} }
      var q = S.nonqm; if (!q) return false;
      if (dest === 'calc:nqm.bank') {
        var dep = q.bank.deposits, k = -1, lab = meta && meta.label;
        for (var j = 0; j < 24 && lab; j++) if (dep[j].label === lab) { k = j; break; }
        if (k < 0) for (var j2 = 0; j2 < 24; j2++) if (!N(dep[j2].gross)) { k = j2; break; }
        if (k < 0) return false;
        dep[k].gross = v; dep[k].inel = meta && meta.transfers || 0; if (lab) dep[k].label = lab;
        /* 57.52: the bank statement income calculator also takes the NSF count, the bank and the account's last 4 digits */
        if (meta && meta.nsf != null) dep[k].nsf = meta.nsf;
        if (meta && meta.bank && !String(q.bank.bankName || '').trim()) q.bank.bankName = meta.bank;
        if (meta && meta.last4) { var a4 = String(q.bank.acct || '').trim(); if (!a4) q.bank.acct = meta.last4; else if (a4.split(/[,\s]+/).indexOf(meta.last4) < 0 && /^[\d,\s]+$/.test(a4)) q.bank.acct = a4 + ', ' + meta.last4; }
        q.shown = q.shown || {}; q.shown.bank = true; q.bank.use = true;
      } else {
        var parts = dest.slice(9).split('.'); q[parts[0]][parts[1]] = v; q.shown = q.shown || {}; q.shown[parts[0]] = true; q[parts[0]].use = true;
      }
      try { NQ && NQ.render && NQ.render(); } catch (e) {}
    } else return false;
    try { window.RECALC && window.RECALC(); } catch (e) {}
    return true;
  }
  function send(doc) {
    var done = 0, later = 0, failed = 0;
    var q = queue();
    (doc.rows || []).forEach(function (r) {
      if (!r.on || !r.dest) return;
      var isLoan = r.dest.indexOf('loan:') === 0, ok = false;
      try { ok = isLoan ? applyLoan(r.dest, r.value) : applyCalc(r.dest, r.value, r.meta, doc.name); } catch (e) { ok = false; }
      if (ok) { done++; r.sent = Date.now(); return; }
      if ((isLoan && PAGE !== 'suite') || (!isLoan && PAGE !== 'income')) { q.push({dest: r.dest, value: r.value, meta: r.meta || null, label: r.label, doc: doc.name, at: Date.now()}); later++; r.sent = -1; }
      else failed++;
    });
    setQueue(q); save(doc);
    var parts = [];
    if (done) parts.push(done + ' value(s) placed');
    if (later) parts.push(later + ' waiting for the ' + (PAGE === 'income' ? 'Loan Suite' : 'Income Calculator') + ' - they are placed when it opens' + (window.MtLive && MtLive.on() ? '' : ''));
    if (failed) parts.push(failed + ' could not be placed');
    return parts.join('; ') || 'Nothing ticked to send.';
  }
  function drainQueue() {
    var q = queue(); if (!q.length) return;
    var keep = [], n = 0;
    q.forEach(function (it) {
      var isLoan = it.dest.indexOf('loan:') === 0;
      if ((isLoan && PAGE === 'suite') || (!isLoan && PAGE === 'income')) {
        var ok = false; try { ok = isLoan ? applyLoan(it.dest, it.value) : applyCalc(it.dest, it.value, it.meta, it.doc); } catch (e) {}
        if (ok) { n++; return; }
      }
      keep.push(it);
    });
    setQueue(keep);
    if (n) toast(n + ' value(s) from your documents were placed on this page.');
  }

  /* ======================================================================== UI */
  var CSS = [
    '#mtDocsBtn{position:fixed;left:16px;bottom:16px;z-index:2147482000;display:inline-flex;align-items:center;gap:8px;padding:10px 15px;border-radius:999px;border:1px solid rgba(90,162,255,.5);background:#0b2350;color:#fff;font:600 13px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.3)}',
    '#mtDocsBtn:hover{background:#123a75}#mtDocsBtn:focus-visible{outline:2px solid #8cc0ff;outline-offset:2px}#mtDocsBtn em{font-style:normal;min-width:20px;padding:3px 6px;border-radius:999px;background:#5aa2ff;color:#04122b;text-align:center;font-size:11.5px}',
    '@media print{#mtDocsBtn,#mtDocs{display:none!important}}',
    '#mtDocs{position:fixed;inset:0;z-index:2147483100;display:none}#mtDocs.open{display:block}',
    '#mtDocs .mtd-back{position:absolute;inset:0;border:0;background:rgba(3,12,32,.55);cursor:pointer}',
    '#mtDocs .mtd-sheet{position:absolute;top:0;right:0;bottom:0;width:min(760px,100vw);overflow:auto;background:#06142e;color:#e6eefb;box-shadow:-20px 0 60px rgba(0,0,0,.45);border-left:1px solid #123058}',
    '.mtd{font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:inherit;--mtd-line:rgba(127,160,210,.28);--mtd-soft:rgba(90,162,255,.1);--mtd-acc:#5aa2ff;--mtd-mute:#9db0c8}',
    '.mtd-in{padding:18px 20px 28px}.mtd-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:12px}',
    '.mtd-head h2{margin:0;font-size:19px;letter-spacing:-.01em}.mtd-head p{margin:4px 0 0;font-size:12.5px;color:var(--mtd-mute)}',
    '.mtd-x{all:unset;cursor:pointer;width:34px;height:34px;display:grid;place-items:center;border-radius:9px;border:1px solid var(--mtd-line);font-size:17px}.mtd-x:focus-visible{outline:2px solid var(--mtd-acc)}',
    '.mtd-tabs{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 12px;padding:3px;border-radius:11px;border:1px solid var(--mtd-line);background:var(--mtd-soft)}',
    '.mtd-tabs button{all:unset;cursor:pointer;padding:7px 11px;border-radius:8px;font-weight:600;font-size:12.5px;color:var(--mtd-mute);display:inline-flex;gap:6px;align-items:center}',
    '.mtd-tabs button[aria-selected="true"]{background:var(--mtd-acc);color:#04122b}.mtd-tabs button:focus-visible{outline:2px solid var(--mtd-acc);outline-offset:1px}.mtd-tabs i{font-style:normal;font-size:11px;opacity:.8}',
    '.mtd-drop{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border:1.5px dashed var(--mtd-line);border-radius:12px;margin-bottom:14px}',
    '.mtd-drop.over{border-color:var(--mtd-acc);background:var(--mtd-soft)}.mtd-drop b{display:block}.mtd-drop span{font-size:12.5px;color:var(--mtd-mute)}',
    '.mtd-btn{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:9px;border:1px solid var(--mtd-line);font-weight:600;font-size:13px;position:relative;overflow:hidden}',
    '.mtd-btn.pri{background:var(--mtd-acc);border-color:var(--mtd-acc);color:#04122b}.mtd-btn:hover{border-color:var(--mtd-acc)}.mtd-btn:focus-visible{outline:2px solid var(--mtd-acc);outline-offset:2px}.mtd-btn input{position:absolute;inset:0;opacity:0;cursor:pointer}',
    '.mtd-list{display:grid;gap:12px}.mtd-empty{padding:18px;border-radius:12px;border:1px solid var(--mtd-line);color:var(--mtd-mute);font-size:13px}',
    '.mtd-doc{border:1px solid var(--mtd-line);border-radius:12px;overflow:hidden}.mtd-dh{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:11px 14px;background:var(--mtd-soft)}',
    '.mtd-dh .nm{flex:1;min-width:160px;font-weight:700;word-break:break-word}.mtd-dh .nm small{display:block;font-weight:500;font-size:12px;color:var(--mtd-mute)}',
    '.mtd select,.mtd input[type=text]{box-sizing:border-box;max-width:100%;padding:6px 8px;border-radius:7px;border:1px solid var(--mtd-line);background:rgba(4,18,43,.6);color:inherit;font:13px/1.3 inherit}',
    '.mtd-db{padding:10px 14px 14px}.mtd-db table{width:100%;border-collapse:collapse;font-size:13px}.mtd-db th{text-align:left;font-size:11px;letter-spacing:.05em;text-transform:uppercase;color:var(--mtd-mute);font-weight:600;padding:6px}',
    '.mtd-db td{padding:6px;border-top:1px solid var(--mtd-line);vertical-align:top}.mtd-db td small{display:block;color:var(--mtd-mute);font-size:11.5px}.mtd-db input[type=text]{width:130px}.mtd-db select{width:100%}',
    '.mtd-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center}.mtd-st{font-size:12.5px;color:var(--mtd-mute)}.mtd-st.ok{color:#3fcf8e}.mtd-st.bad{color:#ff7b6b}',
    '.mtd-sent{color:#3fcf8e;font-size:11.5px;font-weight:700}.mtd-wait{color:#f0b357;font-size:11.5px;font-weight:700}',
    '.mtd-prog{height:4px;border-radius:4px;background:var(--mtd-line);overflow:hidden;margin-top:6px}.mtd-prog i{display:block;height:100%;background:var(--mtd-acc);width:0;transition:width .2s}',
    '@media (max-width:600px){.mtd-in{padding:14px 14px 24px}.mtd-db thead{display:none}.mtd-db tr{display:grid;grid-template-columns:28px 1fr;gap:4px 8px;padding:8px 0;border-top:1px solid var(--mtd-line)}.mtd-db td{border:0;padding:0}.mtd-db td:nth-child(n+3){grid-column:2}.mtd-db input[type=text]{width:100%}}',
    /* inline panel on the Documents pages */
    '.mtd-biz{margin:0 0 8px;padding:6px 10px;border-radius:8px;background:var(--mtd-soft);font-size:12.5px}.mtd-biz b{color:var(--mtd-acc)}',
    '.mtd.inline{border:1px solid var(--mtd-line);border-radius:14px;margin:0 0 16px;background:rgba(6,20,46,.55)}html[data-mt-mode="light"] .mtd.inline{background:#fff;color:#13263d;--mtd-mute:#5b6b7e;--mtd-line:#d9e2ec;--mtd-acc:#1f6fd6}html[data-mt-mode="light"] .mtd.inline select,html[data-mt-mode="light"] .mtd.inline input[type=text]{background:#fff}'
  ].join('\n');
  function toast(msg) {
    try { if (window.LOS && LOS.say) return LOS.say('Documents', msg, 'good', 6000); } catch (e) {}
    try { var T = G('toast'); if (typeof T === 'function') return T(msg); } catch (e) {}
    var t = document.createElement('div'); t.setAttribute('role', 'status'); t.textContent = msg;
    t.style.cssText = 'position:fixed;left:50%;bottom:76px;transform:translateX(-50%);z-index:2147483200;background:#0b2350;color:#fff;padding:10px 16px;border-radius:10px;font:600 13px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35)';
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 5000);
  }
  var view = {sec: 'all'}, hosts = [], status = {}, progress = {};
  function count(sec) { return mem.filter(function (d) { return sec === 'all' || TYPE[d.docType] && TYPE[d.docType].sec === sec; }).length; }
  function destOptions(sel) {
    return '<option value="">— do not send —</option>' + DEST.map(function (g) {
      return '<optgroup label="' + esc(g[0]) + '">' + g[1].map(function (d) { return '<option value="' + d[0] + '"' + (d[0] === sel ? ' selected' : '') + '>' + esc(d[1]) + '</option>'; }).join('') + '</optgroup>';
    }).join('');
  }
  /* 57.21: income documents for the same business or employer (two years of returns, a W-2 and a pay stub) */
  var bizGroups = {};
  function bizOf(d) {
    if (!window.MTBizId || !d.text) return null;
    if (d._bizT !== d.docType || !d._biz) { try { d._biz = MTBizId.ident(d.text, d.docType); d._bizT = d.docType; } catch (e) { d._biz = null; } }
    return d._biz;
  }
  function groupDocs() {
    bizGroups = {};
    if (!window.MTBizId) return;
    MTBizId.group(mem.filter(function (d) { return (TYPE[d.docType] || TYPE.other).income && !d.error; }), bizOf).forEach(function (g) {
      if (g.items.length < 2) return;
      g.items.sort(function (a, b) { return ((b._biz || {}).year || 0) - ((a._biz || {}).year || 0); });
      g.items.forEach(function (d) { bizGroups[d.id] = g; });
    });
  }
  function bizLine(d) {
    var g = bizGroups[d.id]; if (!g) return '';
    var yrs = g.items.map(function (x) { return (x._biz || {}).year; }).filter(Boolean).filter(function (y, i, a) { return a.indexOf(y) === i; });
    return '<p class="mtd-biz">Same ' + (g.ident.role === 'employer' ? 'employer' : 'business') + ' as ' + (g.items.length - 1) + ' other document' + (g.items.length > 2 ? 's' : '') + ': <b>' + esc(g.ident.name || g.ident.ein) + '</b>' + (yrs.length ? ' · ' + yrs.join(', ') : '') + '</p>';
  }
  function bizButton(d) {
    var g = bizGroups[d.id]; if (!g || g.items[0] !== d) return '';
    return '<button type="button" class="mtd-btn" data-a="incomeall" data-id="' + d.id + '">Read all ' + g.items.length + ' together</button>';
  }
  function docHtml(d) {
    var T = TYPE[d.docType] || TYPE.other, inc = !!T.income, rows = d.rows || [], st = status[d.id] || {};
    var head = '<div class="mtd-dh"><div class="nm">' + esc(d.name) + '<small>' + new Date(d.added).toLocaleDateString() + ' · ' + Math.round((d.size || 0) / 1024) + ' KB' + (d.page ? ' · added on ' + esc(d.page) : '') + '</small></div>' +
      '<label><span class="mtd-st">Type </span><select data-a="type" data-id="' + d.id + '">' + TYPES.map(function (t) { return '<option value="' + t.id + '"' + (t.id === d.docType ? ' selected' : '') + '>' + esc(t.label) + '</option>'; }).join('') + '</select></label>' +
      '<button type="button" class="mtd-btn" data-a="del" data-id="' + d.id + '" aria-label="Remove ' + esc(d.name) + '">Remove</button></div>';
    var body;
    if (progress[d.id] != null) body = '<div class="mtd-db"><div class="mtd-st">Reading… scanned pages use OCR and can take a little while.</div><div class="mtd-prog"><i style="width:' + Math.round(progress[d.id] * 100) + '%"></i></div></div>';
    else if (d.error) body = '<div class="mtd-db"><div class="mtd-st bad">' + esc(d.error) + '</div></div>';
    else if (inc) body = '<div class="mtd-db"><p class="mtd-st" style="margin:0 0 8px">Income documents are read by the Income Calculator\'s own worksheet reader, where each figure is reviewed against its worksheet.</p>' +
      bizLine(d) +
      '<div class="mtd-acts"><button type="button" class="mtd-btn pri" data-a="income" data-id="' + d.id + '">' + (PAGE === 'income' ? 'Read it on the Documents tab' : 'Open in the Income Calculator') + '</button>' + bizButton(d) + '</div></div>';
    else if (!rows.length) body = '<div class="mtd-db"><p class="mtd-st" style="margin:0">No values recognised for a ' + esc(T.label.toLowerCase()) + '. Pick another type above if this is a different document' + (d.text && d.text.replace(/\s/g, '').length < 40 ? ' - very little text could be read from it' : '') + '.</p></div>';
    else body = '<div class="mtd-db"><table><thead><tr><th style="width:28px"></th><th>On the document</th><th>Value</th><th>Send to</th></tr></thead><tbody>' + rows.map(function (r) {
        return '<tr><td><input type="checkbox" data-a="on" data-id="' + d.id + '" data-r="' + r.id + '"' + (r.on ? ' checked' : '') + ' aria-label="Send ' + esc(r.label) + '"></td>' +
          '<td>' + esc(r.label) + (r.note ? '<small>' + esc(r.note) + '</small>' : '') + (r.sent > 0 ? ' <span class="mtd-sent">sent</span>' : r.sent === -1 ? ' <span class="mtd-wait">waiting</span>' : '') + '</td>' +
          '<td><input type="text" data-a="val" data-id="' + d.id + '" data-r="' + r.id + '" value="' + esc(r.value) + '" aria-label="' + esc(r.label) + ' value"></td>' +
          '<td><select data-a="dest" data-id="' + d.id + '" data-r="' + r.id + '" aria-label="Where ' + esc(r.label) + ' goes">' + destOptions(r.dest) + '</select></td></tr>';
      }).join('') + '</tbody></table><div class="mtd-acts"><button type="button" class="mtd-btn pri" data-a="send" data-id="' + d.id + '">Send ticked values</button><span class="mtd-st ' + (st.kind || '') + '">' + esc(st.text || 'Check each value against the document before sending.') + '</span></div></div>';
    return '<article class="mtd-doc" data-doc="' + d.id + '">' + head + body + '</article>';
  }
  function panelHtml(inline) {
    groupDocs();
    var list = mem.filter(function (d) { return view.sec === 'all' || (TYPE[d.docType] || TYPE.other).sec === view.sec; });
    return '<div class="mtd-in"><div class="mtd-head"><div><h2>Documents</h2><p>Shared by every page of the suite and kept in this browser only. Upload once; send the values to the Loan Suite and the Income Calculator.</p></div>' +
      '<div style="display:flex;gap:8px;align-items:center">' + (window.MTBuild ? '<button type="button" class="mtd-btn" data-a="build">Build a document</button>' : '') + (inline ? '' : '<button type="button" class="mtd-x" data-a="close" aria-label="Close documents">×</button>') + '</div></div>' +
      '<div class="mtd-tabs" role="tablist" aria-label="Document sections">' + SECTIONS.map(function (s) { return '<button type="button" role="tab" data-a="sec" data-sec="' + s[0] + '" aria-selected="' + (view.sec === s[0]) + '">' + s[1] + ' <i>' + count(s[0]) + '</i></button>'; }).join('') + '</div>' +
      '<div class="mtd-drop" data-drop="1"><div><b>Add documents</b><span>PDF, photo or scan. Pay stubs, W-2s, returns, bank and retirement statements, gift letters, contracts, appraisals, tax bills, insurance, HOA, leases, contractor bids, credit reports, LE / CD, mortgage statements, P&amp;Ls.</span></div>' +
      '<label class="mtd-btn pri"><input type="file" multiple accept=".pdf,image/*,.txt,.csv" data-a="file">Upload</label></div>' +
      '<div class="mtd-list">' + (list.length ? list.map(docHtml).join('') : '<div class="mtd-empty">' + (mem.length ? 'No documents in this section yet.' : 'No documents yet. Anything you upload here is available on every page of the suite.') + '</div>') + '</div></div>';
  }
  function paint() {
    var b = $('mtDocsBtn'); if (b) b.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>Documents' + (mem.length ? ' <em>' + mem.length + '</em>' : '');
    hosts.forEach(function (h) {
      if (!h.el.isConnected) return;
      var focus = document.activeElement && h.el.contains(document.activeElement) ? {a: document.activeElement.dataset.a, id: document.activeElement.dataset.id, r: document.activeElement.dataset.r, sec: document.activeElement.dataset.sec} : null;
      var sc = h.scroller ? h.scroller.scrollTop : 0;
      h.el.innerHTML = panelHtml(h.inline);
      if (h.scroller) h.scroller.scrollTop = sc;
      if (focus) { var sel = '[data-a="' + focus.a + '"]' + (focus.id ? '[data-id="' + focus.id + '"]' : '') + (focus.r ? '[data-r="' + focus.r + '"]' : '') + (focus.sec ? '[data-sec="' + focus.sec + '"]' : ''); var f = h.el.querySelector(sel); if (f) f.focus(); }
    });
  }
  function find(id) { return mem.filter(function (d) { return d.id === id; })[0]; }
  function rowOf(d, rid) { return (d.rows || []).filter(function (r) { return r.id === rid; })[0]; }
  async function add(files) {
    files = Array.prototype.slice.call(files || []); if (!files.length) return;
    for (var i = 0; i < files.length; i++) {
      var f = files[i], d = {id: uid(), name: f.name, mime: f.type, size: f.size, added: Date.now(), page: document.title.split('·')[0].trim().slice(0, 40), blob: f, docType: 'other', rows: [], text: ''};
      mem.unshift(d); progress[d.id] = 0; paint();
      try {
        d.text = (await readText(f, function (p) { progress[d.id] = p; var bar = document.querySelector('[data-doc="' + d.id + '"] .mtd-prog i'); if (bar) bar.style.width = Math.round(p * 100) + '%'; })).slice(0, 1000000);   /* v57: long statements and pasted spreadsheets are kept whole */
        d.docType = detect(d.text, d.name); extract(d);
      } catch (e) { d.error = 'Could not read this file: ' + (e && e.message || e); }
      delete progress[d.id];
      var sec = (TYPE[d.docType] || TYPE.other).sec; if (view.sec !== 'all' && view.sec !== sec) view.sec = sec === 'all' ? 'all' : sec;
      await save(d); paint();
    }
  }
  function openIncome(d) {
    var list = Array.isArray(d) ? d : [d];
    if (PAGE === 'income') {
      var hf = G('handleFiles'); if (typeof hf !== 'function') { toast('The Documents tab reader is not available on this page.'); return; }
      try { window.switchTab && window.switchTab('docs'); } catch (e) {}
      close();
      /* oldest year first, so the worksheet's columns fill in order */
      list = list.slice().sort(function (a, b) { return ((a._biz || {}).year || 0) - ((b._biz || {}).year || 0); });
      hf(list.map(function (x) { return x.blob instanceof File ? x.blob : new File([x.blob], x.name, {type: x.mime || ''}); })); return;
    }
    location.href = 'income-calculator.html?mtdoc=' + list.map(function (x) { return encodeURIComponent(x.id); }).join(',');
  }
  function wire(el) {
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
      var a = b.dataset.a, d = b.dataset.id ? find(b.dataset.id) : null;
      if (a === 'close') close();
      else if (a === 'build') { close(); window.MTBuild && MTBuild.open(); }
      else if (a === 'sec') { view.sec = b.dataset.sec; paint(); }
      else if (a === 'del' && d) { if (confirm('Remove "' + d.name + '" from the document library in this browser?')) drop(d.id).then(paint); }
      else if (a === 'send' && d) { var msg = send(d); status[d.id] = {text: msg, kind: /could not/.test(msg) ? 'bad' : 'ok'}; paint(); }
      else if (a === 'income' && d) openIncome(d);
      else if (a === 'incomeall' && d) { var g = bizGroups[d.id]; openIncome(g ? g.items : d); }
    });
    el.addEventListener('change', function (e) {
      var t = e.target, a = t.dataset && t.dataset.a, d = t.dataset && t.dataset.id ? find(t.dataset.id) : null;
      if (a === 'file') { add(t.files); t.value = ''; return; }
      if (!d) return;
      if (a === 'type') { d.docType = t.value; extract(d); save(d); paint(); return; }
      var r = rowOf(d, t.dataset.r); if (!r) return;
      if (a === 'on') r.on = t.checked; else if (a === 'dest') { r.dest = t.value; r.on = !!t.value; paint(); } else if (a === 'val') r.value = t.value;
      save(d);
    });
    el.addEventListener('input', function (e) { var t = e.target; if (t.dataset && t.dataset.a === 'val') { var d = find(t.dataset.id), r = d && rowOf(d, t.dataset.r); if (r) r.value = t.value; } });
    el.addEventListener('dragover', function (e) { var z = e.target.closest && e.target.closest('[data-drop]'); if (z) { e.preventDefault(); z.classList.add('over'); } });
    el.addEventListener('dragleave', function (e) { var z = e.target.closest && e.target.closest('[data-drop]'); if (z) z.classList.remove('over'); });
    el.addEventListener('drop', function (e) { var z = e.target.closest && e.target.closest('[data-drop]'); if (!z) return; e.preventDefault(); z.classList.remove('over'); add(e.dataTransfer.files); });
  }
  var lastFocus = null;
  function open(sec) {
    var w = $('mtDocs'); if (!w) return;
    if (sec) view.sec = sec; lastFocus = document.activeElement;
    w.classList.add('open'); document.documentElement.style.overflow = 'hidden'; paint();
    var x = w.querySelector('.mtd-x'); if (x) x.focus();
  }
  function close() { var w = $('mtDocs'); if (!w || !w.classList.contains('open')) return; w.classList.remove('open'); document.documentElement.style.overflow = ''; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function mount() {
    if (!$('mtDocsCss')) { var s = document.createElement('style'); s.id = 'mtDocsCss'; s.textContent = CSS; document.head.appendChild(s); }
    if (!$('mtDocs')) {
      var w = document.createElement('div'); w.id = 'mtDocs'; w.className = 'no-print';
      w.innerHTML = '<button type="button" class="mtd-back" tabindex="-1" aria-label="Close documents"></button><aside class="mtd-sheet" role="dialog" aria-modal="true" aria-label="Documents"><div class="mtd"></div></aside>';
      document.body.appendChild(w);
      w.querySelector('.mtd-back').addEventListener('click', close);
      var host = w.querySelector('.mtd'); hosts.push({el: host, inline: false, scroller: w.querySelector('.mtd-sheet')}); wire(host);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    }
    if (!$('mtDocsBtn')) {
      var b = document.createElement('button'); b.type = 'button'; b.id = 'mtDocsBtn'; b.className = 'no-print'; b.setAttribute('aria-haspopup', 'dialog');
      b.addEventListener('click', function () { open(); }); document.body.appendChild(b);
    }
    inline(); paint();
  }
  /* inline on the Documents pages: Loan Suite Documents & OCR / Worksheets, the calculator's Documents tab, Doc Organizer */
  function inline() {
    var targets = [];
    var E = window.LOS_EMBED || {};
    if (E.page === 'documents-ocr' || E.page === 'documents-worksheets') targets.push($('v50UnifiedDocuments') || $('panel-docs'));
    if (PAGE === 'income') targets.push($('panel-docs'));
    if (PAGE === 'docorg') targets.push($('mtDocsHub'));   /* v57.4: the Documents page (Doc Organizer) shows the library inline */
    targets.forEach(function (t) {
      if (!t || t.querySelector(':scope > .mtd.inline')) return;
      var el = document.createElement('section'); el.className = 'mtd inline no-print';
      var head = t.querySelector(':scope > .section-head, :scope > header');
      head && head.nextSibling ? t.insertBefore(el, head.nextSibling) : t.insertBefore(el, t.firstChild);
      hosts.push({el: el, inline: true}); wire(el);
    });
  }

  /* ====================================================================== boot */
  function boot() {
    mount();
    load().then(function () {
      paint();
      /* a document sent from another page to the calculator's reader */
      var q = new URLSearchParams(location.search), id = q.get('mtdoc');
      if (id && PAGE === 'income') {
        var ds = id.split(',').map(find).filter(Boolean), d = ds.length > 1 ? ds : ds[0]; var tries = 0;
        (function go() { if (typeof G('handleFiles') === 'function' && window.switchTab) { if (d) openIncome(d); return; } if (tries++ < 60) setTimeout(go, 150); })();
      }
    });
    /* place values that were waiting for this page */
    var n = 0; (function drain() { if ((PAGE === 'suite' && suiteStore() && suiteStore().setField) || (PAGE === 'income' && calcState() && typeof window.RECALC === 'function')) { setTimeout(drainQueue, 900); return; } if (n++ < 120) setTimeout(drain, 150); })();
    /* v57 phase 4: no polling - the inline library is placed when the page is ready and shortly after clicks, when the Documents panels appear */
    var it = 0; setTimeout(inline, 1500); document.addEventListener('click', function () { clearTimeout(it); it = setTimeout(inline, 300); }, true);
  }
  window.MTDocs = {__v56: true, readText: readText, readWords: readWords, inkAt: inkAt, ocr: ocr, detect: detect, extract: extract, TYPES: TYPES, DEST: DEST, SECTIONS: SECTIONS, open: open, close: close, list: function () { return mem; }, add: add, send: send, queue: queue, EX: EX, __pdfPictures: async function (file) { var L = await pdfLib(), pdf = await L.getDocument({data: await file.arrayBuffer()}).promise, out = []; for (var k = 1; k <= pdf.numPages; k++) out = out.concat(await pdfImages(pdf, await pdf.getPage(k), L)); return out; }, openIncome: function (id) { var d = typeof id === 'object' ? id : find(id); if (d) openIncome(d); }, find: find, ready: function () { return ready || load(); }};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
