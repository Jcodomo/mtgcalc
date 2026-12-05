#!/usr/bin/env python3
"""57.40: speed and polish steps for the generated pages (run after tools/decompile.py, and tools/lazy-suite.py where present).

usage: python tools/polish-pages.py            (edit the pages in place; running it again changes nothing)
       python tools/polish-pages.py --check    (exit 1 if a page still needs a step)

1. fast-format (every page): tools/fast-format.js goes right after <meta charset>. Number and date formatting keep the
   browser's formatters instead of building one per call (same text; tests/fast-format.mjs).
2. Quote styles up front (pages that show the v57 Quote screen): quote-embed.js used to add quote.css only when it
   mounted, seconds into a slow load, so the whole screen re-laid out once the styles arrived (layout shift 0.51 on a
   throttled phone load of loan-suite-quote.html). The same file, same ?v=, now loads with the page; quote-embed.js
   sees id="q57css" and adds nothing.
3. Quick worksheet starts folded (Quick pages): it was drawn open, then folded by its script half a second later,
   moving everything under it (layout shift 0.21). It now starts folded and a one-line script opens it at once when
   it was left open. The duplicated "Optional:" in its subtitle goes (the title already says optional).
4. Income Calculator motion: "transition: all" names the properties it animates (as 57.38 did for the Loan Suite).
5. Income Calculator figures: decimal inputs in the worksheet tables are right-aligned, on the same edge as the
   totals and averages printed under them.
6. Quick: the salary field takes the full row while Hours / week is hidden.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
FF_MARK = 'mt-fast-format'
FF_SRC = (ROOT / 'tools' / 'fast-format.js').read_text(encoding='utf-8')
FF_BODY = re.sub(r'^/\*.*?\*/\s*', '', FF_SRC, count=1, flags=re.S).strip()        # drop the long header comment
FF_BODY = ' '.join(l.strip() for l in FF_BODY.splitlines() if l.strip())              # one line (block comments only, every statement ends in ; or })
FF_TAG = '<script id="' + FF_MARK + '">/* 57.40 fast formatting (tools/fast-format.js, tools/polish-pages.py) */' + FF_BODY + '</script>'

QUICK_PAGES = ['quick.html', 'index.html', 'quick-income.html']
INCOME_PAGES = ['income-calculator.html', 'income-calculator-standalone.html']
QW_KEY = 'mtgcalc-quick-worksheet-open'
QW_OPEN = ('<script id="mt-qw-open">/* 57.40: open at once if it was left open, so nothing moves while loading (tools/polish-pages.py) */'
           "try{if(localStorage.getItem('" + QW_KEY + "')==='1')document.getElementById('quickWorksheet').classList.remove('qw-closed')}catch(e){}</script>")
POLISH_MARK = 'mt-polish-5740'
POLISH_INCOME = ('<style id="' + POLISH_MARK + '">/* 57.40 (tools/polish-pages.py): figures typed into the worksheet tables sit on the same right edge as the totals under them */'
                 'table .cell-input[inputmode="decimal"]:not(.yr-in){text-align:right}</style>')
POLISH_QUICK = ('<style id="' + POLISH_MARK + '">/* 57.40 (tools/polish-pages.py): a field whose partner is hidden takes the whole row */'
                '.pair:has(> [hidden]){grid-template-columns:1fr}</style>')
TRANS = re.compile(r'transition:\s*all\s+(\.\d+s|\d+(?:\.\d+)?m?s)')


def nl_of(t): return '\r\n' if '\r\n' in t else '\n'


def put_fast_format(t):
    if FF_MARK in t:                                    # already there: bring it up to date
        return re.sub(r'<script id="' + FF_MARK + r'">.*?</script>', lambda m: FF_TAG, t, count=1, flags=re.S)
    m = re.search(r'<meta charset=[^>]*>', t, flags=re.I)
    if not m:
        return t
    return t[:m.end()] + FF_TAG + t[m.end():]


def put_quote_css(t):
    if 'id="q57css"' in t:
        return t
    s = re.search(r'<script src="(assets/v57/)quote-embed\.js\?v=([^"]+)"', t)
    shows = ('LOS_EMBED={"page": "quote"' in t) or ('LOS_PAGE="full"' in t)
    if not s or not shows:
        return t
    tag = '<link rel="stylesheet" id="q57css" href="' + s.group(1) + 'quote.css?v=' + s.group(2) + '">'
    i = t.index('</head>')
    return t[:i] + tag + nl_of(t) + t[i:]


def put_quick(t):
    if 'id="quickWorksheet"' not in t:
        return t
    t = t.replace('<section class="card quick-worksheet" id="quickWorksheet"', '<section class="card quick-worksheet qw-closed" id="quickWorksheet"', 1)
    t = t.replace('<p>Optional: jobs, two-year history and other income, then send the total to the calculator.</p>',
                  '<p>Jobs, two-year history and other income, then send the total to the calculator.</p>', 1)
    if 'id="mt-qw-open"' not in t:
        a = t.index('id="quickWorksheet"'); e = t.index('</section>', a) + len('</section>')
        t = t[:e] + QW_OPEN + t[e:]
    return put_style(t, POLISH_QUICK)


def put_style(t, tag):
    if POLISH_MARK in t:
        return re.sub(r'<style id="' + POLISH_MARK + r'">.*?</style>', lambda m: tag, t, count=1, flags=re.S)
    i = t.index('</head>')
    return t[:i] + tag + nl_of(t) + t[i:]


def put_income(t):
    t = TRANS.sub(lambda m: 'transition:' + ','.join(p + ' ' + m.group(1) for p in ['background-color', 'border-color', 'color', 'box-shadow', 'opacity', 'transform']), t)
    return put_style(t, POLISH_INCOME)


def pages():
    return sorted(p for p in ROOT.glob('*.html') if p.is_file())


def main():
    check = '--check' in sys.argv
    todo = []
    for p in pages():
        with open(p, encoding='utf-8', newline='') as f: t = f.read()       # keep CRLF / LF exactly as stored
        t2 = put_quote_css(put_fast_format(t))
        if p.name in QUICK_PAGES: t2 = put_quick(t2)
        if p.name in INCOME_PAGES: t2 = put_income(t2)
        if t2 != t:
            todo.append(p.name)
            if not check:
                with open(p, 'w', encoding='utf-8', newline='') as f: f.write(t2)
    if check:
        if todo: print('polish-pages: needs updating:', ', '.join(todo)); sys.exit(1)
        print('polish-pages: every page is up to date'); return
    print('polish-pages: updated', len(todo), 'pages' + (': ' + ', '.join(todo) if todo else ''))


if __name__ == '__main__':
    main()
