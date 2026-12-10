#!/usr/bin/env python3
"""Agrège le fichier des prénoms de l'Insee (data.gouv.fr, Licence Ouverte) en données compactes pour le site.

Entrée : data/raw/prenoms-2024.parquet (sexe, prenom, periode, niveau_geographique, geographie, valeur)
Sortie : data/names.json, data/years.json, data/meta.json
"""
import json, re, unicodedata, collections, sys
from pathlib import Path
import pyarrow.parquet as pq

R = Path(__file__).resolve().parent.parent
Y0, Y1 = 1900, 2024
NY = Y1 - Y0 + 1
MIN_TOTAL = 60          # en dessous : pas de fiche
t = pq.read_table(R / "data/raw/prenoms-2024.parquet").to_pydict()
n = len(t["prenom"])

ser = collections.defaultdict(lambda: {"F": [0] * NY, "M": [0] * NY})
dep = collections.defaultdict(lambda: collections.defaultdict(int))     # prenom -> dept -> naissances 2000-2024
depTot = collections.defaultdict(int)
for i in range(n):
    p, lvl, y, v = t["prenom"][i], t["niveau_geographique"][i], int(t["periode"][i]), t["valeur"][i]
    if lvl == "FRANCE":
        ser[p]["F" if t["sexe"][i] == "2" else "M"][y - Y0] += v
    elif lvl == "DEP" and y >= 2000:
        dep[p][t["geographie"][i]] += v
        depTot[t["geographie"][i]] += v
# sexe : 1 = garçon, 2 = fille (vérification sur MARIE / JEAN)
assert sum(ser["MARIE"]["F"]) > 1_000_000 and sum(ser["MARIE"]["M"]) < 200_000, "codage du sexe inattendu"

year_tot = [0] * NY
for p, s in ser.items():
    for k in range(NY):
        year_tot[k] += s["F"][k] + s["M"][k]
natTot = sum(depTot.values())

def display(p):
    out, up = [], True
    for ch in p.lower():
        out.append(ch.upper() if up else ch)
        up = ch in "-' "
    return "".join(out)

def slugify(s):
    s = unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")

def syllabes(s):
    s = unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode()
    parts = re.split(r"[-' ]", s)
    tot = 0
    for w in parts:
        g = re.findall(r"[aeiouy]+", w)
        c = len(g)
        if w.endswith("e") and c > 1 and not w.endswith(("ie", "ue")): c -= 1
        tot += max(c, 1) if w else 0
    return max(tot, 1)

import sys as _sys; _sys.path.insert(0, str(R / "content"))
import origines as _og
ORI = _og.BY_KEY; origkey = _og.key
def composed_origin(p):
    parts = [q for q in re.split(r"[- ]", p) if q]
    if len(parts) < 2: return None
    o = {ORI.get(origkey(q)) for q in parts}
    return o.pop() if len(o) == 1 and None not in o else None

names = []
for p, s in ser.items():
    f, m = sum(s["F"]), sum(s["M"])
    if f + m < MIN_TOTAL or not re.fullmatch(r"[A-ZÀ-ÖØ-Þ'’\- ]+", p):
        continue
    names.append({"p": p, "F": s["F"], "M": s["M"], "f": f, "m": m})
names.sort(key=lambda x: -(x["f"] + x["m"]))

# slugs uniques
seen = {}
for x in names:
    sl = slugify(x["p"]) or "x"
    if sl in seen:
        seen[sl] += 1; sl = f"{sl}-{seen[sl]}"
    else:
        seen[sl] = 1
    x["slug"] = sl; x["d"] = display(x["p"])

# classements annuels par sexe (sur l'ensemble des prénoms, y compris rares)
rank = {"F": [dict() for _ in range(NY)], "M": [dict() for _ in range(NY)]}
tops = {"F": [], "M": []}
for sx in ("F", "M"):
    for k in range(NY):
        order = sorted(((p, s[sx][k]) for p, s in ser.items() if s[sx][k] > 0), key=lambda z: (-z[1], z[0]))
        rank[sx][k] = {p: r + 1 for r, (p, _) in enumerate(order[:2000])}
        tops[sx].append([[p, v] for p, v in order[:50]])

# classement récent (10 dernières années, sexes cumulés) pour les niveaux de rareté
rec10 = {x["p"]: sum(x["F"][-10:]) + sum(x["M"][-10:]) for x in names}
rec_rank = {p: r + 1 for r, (p, _) in enumerate(sorted(rec10.items(), key=lambda z: -z[1]))}

out = []
for x in names:
    F, M = x["F"], x["M"]
    tot = [F[k] + M[k] for k in range(NY)]
    total = x["f"] + x["m"]
    f30, m30 = sum(F[-30:]), sum(M[-30:])
    base_f, base_m = (f30, m30) if f30 + m30 >= 50 else (x["f"], x["m"])
    sh = min(base_f, base_m) / max(base_f + base_m, 1)
    major = "f" if base_f >= base_m else "m"
    if sh >= 0.15: g = "x"
    elif sh >= 0.03: g = "pf" if major == "f" else "pm"
    else: g = major
    peak_k = max(range(NY), key=lambda k: tot[k])
    r10 = rec10[x["p"]]; rr = rec_rank[x["p"]]
    if r10 < 20: raret = "disparu" if total >= 3000 else "tres-rare"
    elif rr <= 100: raret = "tres-courant"
    elif rr <= 600: raret = "courant"
    elif rr <= 2500: raret = "peu-courant"
    elif r10 >= 100: raret = "rare"
    else: raret = "tres-rare"
    last5, prev5 = sum(tot[-5:]), sum(tot[-10:-5])
    ratio = (last5 + 1) / (prev5 + 1) * (year_tot[-10:-5].__len__() and sum(year_tot[-10:-5]) / sum(year_tot[-5:]))
    trend = "hausse" if ratio > 1.25 and last5 >= 50 else ("baisse" if ratio < 0.8 and prev5 >= 50 else "stable")
    dec = [sum(tot[k:k + 10]) for k in range(40, NY - 5, 10)]   # 1940..2019
    style = []
    if all(d >= 600 for d in dec): style.append("intemporel")
    if Y0 + peak_k < 1960 and rr > 700 and total >= 3000: style.append("retro")
    if sum(tot[100:]) >= 0.7 * total and total >= 300: style.append("nouveau")
    if r10 >= 100 and trend == "hausse": style.append("tendance")
    ranks = {}
    for sx in ("F", "M"):
        best = min((rank[sx][k].get(x["p"], 99999), k) for k in range(NY))
        if best[0] < 99999: ranks[sx] = [best[0], Y0 + best[1], rank[sx][NY - 1].get(x["p"])]
    # départements (>=1000 naissances au total) : indice de sur-représentation 2000-2024
    dtop = []
    if total >= 1000:
        dd = dep[x["p"]]; s2 = sum(dd.values())
        if s2 >= 600:
            sc = sorted(((d, (v + 3) / (s2 * depTot[d] / natTot + 3), v) for d, v in dd.items() if v >= 40), key=lambda z: -z[1])[:6]
            dtop = [[d, round(i, 1), v] for d, i, v in sc]
    out.append({"s": x["slug"], "d": x["d"], "p": x["p"], "g": g, "n": total, "nf": x["f"], "nm": x["m"], "r": r10, "pk": [Y0 + peak_k, tot[peak_k]],
                "rr": rr, "ra": raret, "tr": trend, "st": style, "i": slugify(x["d"])[:1].upper() or "#", "len": len(re.sub(r"[^A-Za-zÀ-ÿ]", "", x["d"])),
                "sy": syllabes(x["d"]), "co": bool(re.search(r"[- ]", x["d"])), "rk": ranks, "dp": dtop,
                "or": ORI.get(origkey(x["p"])) or composed_origin(x["p"]), "sf": F if x["f"] and sh >= 0.03 else None, "sm": M if x["m"] and sh >= 0.03 else None, "a": tot})
# premiers prénoms de chaque département (2000-2024, filles et garçons séparés)
sexe_of = {x["p"]: ("f" if x["f"] >= x["m"] else "m") for x in names}
dtops = {}
for d in depTot:
    by = {"f": [], "m": []}
    for p_, dd in dep.items():
        if d in dd and p_ in sexe_of:
            by[sexe_of[p_]].append((dd[d], p_))
    dtops[d] = {k: [[p_, v] for v, p_ in sorted(L, reverse=True)[:30]] for k, L in by.items()}
json.dump({"tot": dict(depTot), "tops": dtops}, open(R / "data/depts.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
json.dump(out, open(R / "data/names.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
json.dump({"y0": Y0, "y1": Y1, "year_tot": year_tot, "tops": tops}, open(R / "data/years.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
cnt = collections.Counter(o["ra"] for o in out); gc = collections.Counter(o["g"] for o in out)
print(len(out), "prénoms ; rareté", dict(cnt), "; genre", dict(gc), "; styles", collections.Counter(s for o in out for s in o["st"]), "; tendances", collections.Counter(o["tr"] for o in out))
print("naissances recensées totales", sum(year_tot), "; 2024 :", year_tot[-1])
