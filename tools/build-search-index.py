"""Build data/search/<slug>-files.json, the text of every downloadable PDF page by page for the site search,
and data/search/summary.json, each course's question, file and page counts for the home page.

Run from the repository root after adding or replacing a course file:  python3 tools/build-search-index.py
poppler's pdftotext keeps the line order of Arabic text but splits the lam-alef ligature the wrong way round
(e.g. «األمن» for «الأمن»); pypdf keeps the letters right but jumbles the word order. So the text comes from
pdftotext, and each word with a swapped lam-alef is mended from the words pypdf reads on the same page.
"""
import itertools, json, os, re, subprocess, unicodedata
from pypdf import PdfReader

CTRL = re.compile('[‎‏‪-‮⁦-⁩﻿­]')
PAIR = re.compile('[اأإآ]ل')
TRIM = '.,،؛:;!?؟()[]«»"\'“”‐-–—/…*•◆'

def clean(t):
    return CTRL.sub('', unicodedata.normalize('NFKC', t))

def mend(word, vocab):
    core = word.strip(TRIM)
    if not core or core in vocab or not PAIR.search(core):
        return word
    spots = [m.start() for m in PAIR.finditer(core)][:4]
    for n in range(1, len(spots) + 1):
        for pick in itertools.combinations(spots, n):
            w = list(core)
            for i in pick: w[i], w[i + 1] = w[i + 1], w[i]
            w = ''.join(w)
            if w in vocab:
                return word.replace(core, w)
    return word

def pages(path):
    n = len(PdfReader(path).pages)
    reader = PdfReader(path)
    out = []
    for i in range(n):
        raw = subprocess.run(['pdftotext', '-f', str(i + 1), '-l', str(i + 1), path, '-'], capture_output=True, text=True).stdout
        try:
            vocab = {w.strip(TRIM) for w in re.split(r'[\s.،,؛:]+', clean(reader.pages[i].extract_text() or ''))}
        except Exception:
            vocab = set()
        lines = []
        for line in clean(raw).splitlines():
            line = ' '.join(mend(w, vocab) for w in line.split())
            if line: lines.append(line)
        text = re.sub(r'\s+', ' ', ' '.join(lines)).strip()
        text = re.sub(r'ا([أإآ])ل', r'ال\1', text)  # the hamza lam-alef ligature (ﻷ ﻹ) comes out reversed: األهداف → الأهداف
        text = re.sub(r' ([،؛:.,!؟])(?=\S)', r'\1 ', text)  # a comma pdftotext puts before the next word goes after the previous one
        out.append(text)
    return out

def main():
    courses = json.load(open('data/courses.json', encoding='utf-8'))['courses']
    os.makedirs('data/search', exist_ok=True)
    summary = {}
    for c in courses:
        if not c.get('files'): continue
        idx = []
        for f in c['files']:
            if not f['href'].endswith('.pdf'): continue
            for p, t in enumerate(pages(f['href']), 1):
                if len(t) > 20: idx.append({'f': f['key'], 'p': p, 't': t})
        json.dump(idx, open('data/search/%s-files.json' % c['slug'], 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        nq = len(json.load(open(c['bank'], encoding='utf-8'))['questions']) if c.get('bank') else 0
        summary[c['slug']] = {'nq': nq, 'nf': len(c['files']), 'np': sum(f.get('pages', 0) for f in c['files'])}
        print(c['slug'], len(idx), 'pages')
    json.dump(summary, open('data/search/summary.json', 'w', encoding='utf-8'), separators=(',', ':'))

main()
