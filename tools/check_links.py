#!/usr/bin/env python3
"""Vérifie les liens internes du build de production (dist/)."""
import re, sys
from pathlib import Path
D = Path(__file__).resolve().parent.parent / "dist"
bad, n = [], 0
titles = {}
for f in D.rglob("*.html"):
    s = f.read_text(encoding="utf-8")
    m = re.search(r"<title>(.*?)</title>", s)
    if m: titles.setdefault(m.group(1), []).append(f)
    for h in re.findall(r'(?:href|src)="(/[^"#?]*)(?:[?#][^"]*)?"', s):
        n += 1
        p = D / h.lstrip("/")
        if h.endswith("/"): p = p / "index.html"
        if not p.exists(): bad.append((str(f.relative_to(D)), h))
dups = {t: v for t, v in titles.items() if len(v) > 1}
print(f"{n} liens vérifiés · {len(bad)} cassés · {len(dups)} titres en double")
for b in bad[:15]: print(" cassé :", b)
for t, v in list(dups.items())[:5]: print(" double :", t, len(v))
sys.exit(1 if bad else 0)
