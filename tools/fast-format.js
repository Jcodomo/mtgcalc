/* 57.40 fast formatting: numbers and dates keep the browser's own formatters instead of building a new one on every
   call. Same text by the ECMA-402 definitions; tools/polish-pages.py puts this at the top of every page and
   tests/fast-format.mjs compares it with the browser's own methods.
   - Number#toLocaleString(locales, options) is defined as new Intl.NumberFormat(locales, options).format(x): about
     6-10 us a call in Chrome, 0.3 us with the formatter kept.
   - Date#toLocaleDateString / toLocaleTimeString / toLocaleString with an options object: about 33 us a call, 3 us kept.
     Without options the browser already keeps its formatter, so those calls are left alone.
   Anything unusual (a locale list, options that are not a plain object, an invalid date, a value that is not a number
   or a date) goes to the browser's own method unchanged. */
(function () {
  try {
    if (window.__mtFastFormat || typeof Intl !== 'object' || typeof Map !== 'function' || !Object.getPrototypeOf) return;
    window.__mtFastFormat = 1;
    var OP = Object.prototype, J = JSON.stringify;
    /* a cache key for a string (or absent) locale and plain options; null = not cacheable, use the browser's method */
    function key(l, o) {
      if (l !== undefined && typeof l !== 'string') return null;
      var k = (l === undefined ? '~' : J(l)) + '|';
      if (o === undefined) return k;
      if (o === null || typeof o !== 'object' || Object.getPrototypeOf(o) !== OP) return null;
      for (var p in o) {
        var v = o[p], t = typeof v;
        if (t === 'string') k += J(p) + ':' + J(v) + ',';
        else if (t === 'boolean' || (t === 'number' && isFinite(v))) k += J(p) + ':' + t.charAt(0) + v + ',';
        else if (v !== undefined) return null;
      }
      return k;
    }
    var nOrig = Number.prototype.toLocaleString, NC = new Map();
    Number.prototype.toLocaleString = function toLocaleString(l, o) {
      var x = this;
      if (typeof x !== 'number') { if (!(x instanceof Number)) return nOrig.apply(this, arguments); x = Number.prototype.valueOf.call(x); }
      var k = key(l, o); if (k === null) return nOrig.apply(this, arguments);
      var f = NC.get(k);
      if (!f) { try { f = new Intl.NumberFormat(l, o); } catch (e) { return nOrig.apply(this, arguments); } if (NC.size < 300) NC.set(k, f); }
      return f.format(x);
    };
    /* dates: only calls with an options object. The fields each method fills in when none of its own are given
       (ECMA-402 CreateDateTimeFormat: toLocaleDateString needs a date field, toLocaleTimeString a time field,
       toLocaleString either) */
    var DATE = ['weekday', 'year', 'month', 'day'], TIME = ['dayPeriod', 'hour', 'minute', 'second', 'fractionalSecondDigits'];
    var DDEF = { year: 'numeric', month: 'numeric', day: 'numeric' }, TDEF = { hour: 'numeric', minute: 'numeric', second: 'numeric' };
    function has(o, list) { for (var i = 0; i < list.length; i++) if (o[list[i]] !== undefined) return true; return false; }
    function dwrap(name, needDate, needTime, defs, refuse) {
      var orig = Date.prototype[name], C = new Map();
      if (typeof orig !== 'function') return;
      Date.prototype[name] = function (l, o) {
        if (o === undefined || !(this instanceof Date) || (o && o[refuse] !== undefined)) return orig.apply(this, arguments);
        var t = Date.prototype.getTime.call(this); if (t !== t) return orig.apply(this, arguments);
        var k = key(l, o); if (k === null) return orig.apply(this, arguments);
        var f = C.get(k);
        if (!f) {
          var opts = {}, p;
          for (p in o) opts[p] = o[p];
          var given = o.dateStyle !== undefined || o.timeStyle !== undefined || (needDate && has(o, DATE)) || (needTime && has(o, TIME));
          if (!given) for (var i = 0; i < defs.length; i++) for (p in defs[i]) opts[p] = defs[i][p];
          try { f = new Intl.DateTimeFormat(l, opts); } catch (e) { return orig.apply(this, arguments); }
          if (C.size < 120) C.set(k, f);
        }
        return f.format(t);
      };
    }
    dwrap('toLocaleDateString', true, false, [DDEF], 'timeStyle');
    dwrap('toLocaleTimeString', false, true, [TDEF], 'dateStyle');
    dwrap('toLocaleString', true, true, [DDEF, TDEF], '\u0000');
  } catch (e) { /* formatting stays the browser's own */ }
})();
