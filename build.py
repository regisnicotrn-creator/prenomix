#!/usr/bin/env python3
"""Génère le site Prénomix dans dist/.
  python build.py            production (toutes les pages)
  python build.py --preview  aperçu léger (échantillon, liens relatifs)
"""
import argparse, collections, hashlib, html, json, re, shutil, sys, unicodedata, urllib.parse
from datetime import date
from pathlib import Path

import markdown
from jinja2 import Environment, FileSystemLoader, select_autoescape

ROOT = Path(__file__).parent
DIST = ROOT / "dist"
TODAY = date.today().isoformat()
sys.path.insert(0, str(ROOT / "content"))
from fiches import F as FICHES  # noqa: E402
from fete_jour import FJ as FETE_JOUR  # noqa: E402

Y0, Y1 = 1900, 2024
MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
DEPTS = {"01": "l’Ain", "02": "l’Aisne", "03": "l’Allier", "04": "les Alpes-de-Haute-Provence", "05": "les Hautes-Alpes", "06": "les Alpes-Maritimes", "07": "l’Ardèche", "08": "les Ardennes", "09": "l’Ariège", "10": "l’Aube", "11": "l’Aude", "12": "l’Aveyron", "13": "les Bouches-du-Rhône", "14": "le Calvados", "15": "le Cantal", "16": "la Charente", "17": "la Charente-Maritime", "18": "le Cher", "19": "la Corrèze", "21": "la Côte-d’Or", "22": "les Côtes-d’Armor", "23": "la Creuse", "24": "la Dordogne", "25": "le Doubs", "26": "la Drôme", "27": "l’Eure", "28": "l’Eure-et-Loir", "29": "le Finistère", "2A": "la Corse-du-Sud", "2B": "la Haute-Corse", "30": "le Gard", "31": "la Haute-Garonne", "32": "le Gers", "33": "la Gironde", "34": "l’Hérault", "35": "l’Ille-et-Vilaine", "36": "l’Indre", "37": "l’Indre-et-Loire", "38": "l’Isère", "39": "le Jura", "40": "les Landes", "41": "le Loir-et-Cher", "42": "la Loire", "43": "la Haute-Loire", "44": "la Loire-Atlantique", "45": "le Loiret", "46": "le Lot", "47": "le Lot-et-Garonne", "48": "la Lozère", "49": "le Maine-et-Loire", "50": "la Manche", "51": "la Marne", "52": "la Haute-Marne", "53": "la Mayenne", "54": "la Meurthe-et-Moselle", "55": "la Meuse", "56": "le Morbihan", "57": "la Moselle", "58": "la Nièvre", "59": "le Nord", "60": "l’Oise", "61": "l’Orne", "62": "le Pas-de-Calais", "63": "le Puy-de-Dôme", "64": "les Pyrénées-Atlantiques", "65": "les Hautes-Pyrénées", "66": "les Pyrénées-Orientales", "67": "le Bas-Rhin", "68": "le Haut-Rhin", "69": "le Rhône", "70": "la Haute-Saône", "71": "la Saône-et-Loire", "72": "la Sarthe", "73": "la Savoie", "74": "la Haute-Savoie", "75": "Paris", "76": "la Seine-Maritime", "77": "la Seine-et-Marne", "78": "les Yvelines", "79": "les Deux-Sèvres", "80": "la Somme", "81": "le Tarn", "82": "le Tarn-et-Garonne", "83": "le Var", "84": "le Vaucluse", "85": "la Vendée", "86": "la Vienne", "87": "la Haute-Vienne", "88": "les Vosges", "89": "l’Yonne", "90": "le Territoire de Belfort", "91": "l’Essonne", "92": "les Hauts-de-Seine", "93": "la Seine-Saint-Denis", "94": "le Val-de-Marne", "95": "le Val-d’Oise", "971": "la Guadeloupe", "972": "la Martinique", "973": "la Guyane", "974": "La Réunion", "976": "Mayotte"}
GENRE = {"f": ("Prénom de fille", "girl"), "m": ("Prénom de garçon", "boy"), "x": ("Prénom mixte", "mix"), "pf": ("Plutôt un prénom de fille", "girl"), "pm": ("Plutôt un prénom de garçon", "boy")}
RARETE = {"tres-courant": "Très courant", "courant": "Courant", "peu-courant": "Peu courant", "rare": "Rare", "tres-rare": "Très rare", "disparu": "Quasi disparu"}
RARETE_AIDE = {"tres-courant": "dans les 100 prénoms les plus donnés ces 10 dernières années", "courant": "classé entre le 101e et le 600e rang ces 10 dernières années", "peu-courant": "classé entre le 601e et le 2 500e rang ces 10 dernières années",
               "rare": "donné à moins de 600 enfants par an environ, au-delà du 2 500e rang", "tres-rare": "donné à moins de 100 enfants en 10 ans", "disparu": "autrefois répandu, donné à moins de 20 enfants en 10 ans"}
from origines import LABELS as ORI_LABELS
from numerologie import NUM as NUM_RAW
NUMDATA = {k: {"t": v["trait"], "m": v["mots"], "p": v["pierre"], "r": v["resume"]} for k, v in NUM_RAW.items()}
STYLES = {"intemporel": "Intemporel", "retro": "Rétro", "nouveau": "Nouveau", "tendance": "Tendance"}
TREND = {"hausse": "En hausse", "baisse": "En baisse", "stable": "Stable"}
SIGNES = [("Capricorne", 12, 22, 1, 19), ("Verseau", 1, 20, 2, 18), ("Poissons", 2, 19, 3, 20), ("Bélier", 3, 21, 4, 19), ("Taureau", 4, 20, 5, 20), ("Gémeaux", 5, 21, 6, 20), ("Cancer", 6, 21, 7, 22), ("Lion", 7, 23, 8, 22), ("Vierge", 8, 23, 9, 22), ("Balance", 9, 23, 10, 22), ("Scorpion", 10, 23, 11, 21), ("Sagittaire", 11, 22, 12, 21)]


def slugify(s):
    s = unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def nb(n):
    return f"{int(round(n)):,}".replace(",", " ")


def pct(x, d=1):
    s = f"{x:.{d}f}".replace(".", ",")
    if "," in s:
        s = s.rstrip("0").rstrip(",")
    return s + " %"


def date_fr(iso):
    y, m, d = map(int, iso.split("-"))
    return f"{'1er' if d == 1 else d} {MOIS[m - 1]} {y}"


def fete_fr(dm):
    d, m = map(int, dm.split("-"))
    return f"{'1er' if d == 1 else d} {MOIS[m - 1]}"


PYTH = {c: (i % 9) + 1 for i, c in enumerate("ABCDEFGHIJKLMNOPQRSTUVWXYZ")}


def reduire(n):
    while n > 9 and n not in (11, 22, 33):
        n = sum(int(c) for c in str(n))
    return n


def num_detail(prenom):
    base = unicodedata.normalize("NFD", prenom.upper()).encode("ascii", "ignore").decode()
    lettres = [(c, PYTH[c]) for c in base if c.isalpha()]
    tot = sum(v for _, v in lettres); etapes = [tot]; n = tot
    while n > 9 and n not in (11, 22, 33):
        n = sum(int(c) for c in str(n)); etapes.append(n)
    return lettres, tot, etapes


def numero(prenom):
    base = unicodedata.normalize("NFD", prenom.upper()).encode("ascii", "ignore").decode()
    lettres = [c for c in base if c.isalpha()]
    tot = sum(PYTH[c] for c in lettres)
    voy = sum(PYTH[c] for c in lettres if c in "AEIOUY")
    return reduire(tot), reduire(voy), reduire(tot - voy)


NUM_TXT = {1: "meneur, indépendant, pionnier", 2: "diplomate, sensible, coopératif", 3: "créatif, communicatif, solaire", 4: "fiable, organisé, bâtisseur", 5: "curieux, libre, aventurier",
           6: "attentionné, protecteur, familial", 7: "réfléchi, intuitif, chercheur", 8: "ambitieux, déterminé, entreprenant", 9: "généreux, idéaliste, humaniste",
           11: "intuitif et inspiré (nombre maître)", 22: "bâtisseur visionnaire (nombre maître)", 33: "guide bienveillant (nombre maître)"}


def md(path):
    txt = Path(path).read_text(encoding="utf-8")
    return markdown.markdown(txt, extensions=["tables"])


def blocks(label, size="md", pop=False):
    out = []
    for i, ch in enumerate(label):
        out.append(f'<b style="--i:{i}">{html.escape(ch)}</b>' if ch != " " else '<b class="sp"></b>')
    return f'<span class="bw"><span class="blocks {size}{" pop" if pop else ""}" style="--n:{len(label)}" aria-hidden="true">{"".join(out)}</span></span>'


def chart_svg(series, year_tot, title, w=900, h=290):
    """series : [(label, couleur, [valeurs 1900..2024])] -> SVG (part des naissances de l'année, en %)."""
    L, R, T, B = 44, 12, 12, 26
    shares = [[(v / year_tot[k] * 100) if year_tot[k] else 0 for k, v in enumerate(s[2])] for s in series]
    ymax = max(max(sh) for sh in shares) or 1
    step = 10 ** (len(str(int(ymax))) - 1) if ymax >= 1 else 0.1
    for m in (1, 2, 2.5, 5, 10):
        if ymax / (step * m) <= 4:
            step *= m; break
    top = step * (int(ymax / step) + (1 if ymax % step else 0)) or step
    X = lambda k: L + (w - L - R) * k / (Y1 - Y0)
    Y = lambda v: T + (h - T - B) * (1 - v / top)
    g = []
    v = 0.0
    while v <= top + 1e-9:
        g.append(f'<line class="grid" x1="{L}" x2="{w - R}" y1="{Y(v):.1f}" y2="{Y(v):.1f}"/><text x="{L - 6}" y="{Y(v) + 4:.1f}" text-anchor="end">{pct(v, 1).replace(chr(8239) + "%", "").replace(",0", "")}%</text>')
        v += step
    for yr in range(1900, 2025, 25):
        g.append(f'<text x="{X(yr - Y0):.1f}" y="{h - 6}" text-anchor="middle">{yr}</text>')
    paths = []
    for (label, color, vals), sh in zip(series, shares):
        pts = " ".join(f"{X(k):.1f},{Y(x):.1f}" for k, x in enumerate(sh))
        if len(series) == 1:
            paths.append(f'<polygon points="{X(0):.1f},{Y(0):.1f} {pts} {X(Y1 - Y0):.1f},{Y(0):.1f}" fill="{color}" opacity=".18"/>')
        paths.append(f'<polyline points="{pts}" fill="none" stroke="{color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>')
    desc = html.escape(title)
    return f'<svg class="chart" viewBox="0 0 {w} {h}" role="img" aria-label="{desc}"><title>{desc}</title>{"".join(g)}{"".join(paths)}</svg>'


def spark(vals):
    w, h = 300, 60
    m = max(vals) or 1
    pts = " ".join(f"{w * k / (len(vals) - 1):.1f},{h - 4 - (h - 8) * v / m:.1f}" for k, v in enumerate(vals))
    return f'<svg viewBox="0 0 {w} {h}" class="sparkline" aria-hidden="true"><polyline points="{pts}" fill="none" stroke="#6d4cff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'


def signe(d, m):
    for nom, m1, d1, m2, d2 in SIGNES:
        if (m == m1 and d >= d1) or (m == m2 and d <= d2):
            return nom
    return "Capricorne"


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--preview", action="store_true")
    preview = ap.parse_args().preview
    site = json.load(open(ROOT / "site.config.json", encoding="utf-8"))
    names = json.load(open(ROOT / "data/names.json", encoding="utf-8"))
    yrs = json.load(open(ROOT / "data/years.json", encoding="utf-8"))
    year_tot = yrs["year_tot"]
    # affiliation : on ne garde que les offres actives qui ont un lien (Amazon : lien de recherche + identifiant partenaire)
    aff = site.get("affiliation", {})
    offres = []
    if aff.get("actif"):
        for o in site["partenaires"]["liste"]:
            if not o.get("actif"): continue
            u = o.get("url", "")
            if not u and o.get("reseau") == "amazon" and aff.get("amazon_tag") and o.get("recherche"):
                u = "https://www.amazon.fr/s?k=" + urllib.parse.quote_plus(o["recherche"]) + "&tag=" + urllib.parse.quote(aff["amazon_tag"])
            if u: offres.append({**o, "url": u})
    site["partenaires"]["liste"] = offres
    site_url = site["url"].rstrip("/")
    seuil = site["prenoms"]["seuil_indexation"]
    by_slug = {x["s"]: x for x in names}
    by_p = {x["p"]: x for x in names}
    if preview:
        keep = sorted(names, key=lambda x: -x["n"])[:45]
        keep += [by_slug[s] for s in ("camille", "lou", "dominique", "rose", "jean-pierre") if s in by_slug]
        show = {x["s"] for x in keep}
        # prénoms mis en avant dans l'aperçu : on garde ceux qui apparaissent dans les listes
        for x in sorted(names, key=lambda z: z["rr"])[:30]:
            show.add(x["s"])
        names_out = [x for x in names if x["s"] in show]
    else:
        names_out = names
    out_slugs = {x["s"] for x in names_out}
    # pages fixes uniquement pour les prénoms assez donnés ; les autres ont une fiche dynamique (/nom/?p=…) : 3 fois moins de fichiers
    static_slugs = out_slugs if preview else {x["s"] for x in names_out if x["n"] >= seuil}
    depts_data = json.load(open(ROOT / "data/depts.json", encoding="utf-8"))

    def DEPT_CAP(c):
        n = DEPTS[c]
        return n[0].upper() + n[1:] if n[:3] != "l’" else "L’" + n[2:]

    def DEPT_PREP(c):
        if c == "75": return "à Paris"
        if c in ("974", "976"): return "à " + DEPTS[c]
        n = DEPTS[c]
        return "dans " + n

    env = Environment(loader=FileSystemLoader(ROOT / "templates"), autoescape=select_autoescape(["html"]), trim_blocks=True, lstrip_blocks=True)
    HMUTE = {"helene", "helena", "henri", "henriette", "hector", "hortense", "honore", "hippolyte", "heloise", "herve", "hubert", "hugues", "hyacinthe", "hermine", "helie", "horace", "hilaire", "herbert", "honorine", "hyppolite", "hadrien", "hildegarde", "hermann", "herve", "hercule", "homere", "hiram", "hippolyta", "hesperia", "hermione", "hyacinthe", "hellene", "helie"}
    def de(n):
        k = unicodedata.normalize("NFD", n.lower()).encode("ascii", "ignore").decode()
        el = k[:1] in "aeiou" or (k[:1] == "y" and k[1:2] not in "aeiou") or k.split("-")[0] in HMUTE
        return ("d’" if el else "de ") + n
    def a_pv(t):
        for a, b in (("le ", "au "), ("la ", "à la "), ("l’", "à l’")):
            if t.startswith(a): t = b + t[len(a):]; break
        return t.replace(" et le ", " et au ").replace(" et la ", " et à la ").replace(" et l’", " et à l’")
    env.filters.update(nb=nb, pct=pct, de=de, a_pv=a_pv)
    if DIST.exists():
        shutil.rmtree(DIST)
    (DIST / "assets").mkdir(parents=True)
    shutil.copytree(ROOT / "static", DIST / "assets", dirs_exist_ok=True)

    # ---- données client ----
    (DIST / "assets/data").mkdir(parents=True, exist_ok=True)
    code_style = {"intemporel": "i", "retro": "r", "nouveau": "n", "tendance": "t"}
    mini = [[x["s"], x["d"], x["g"], x["n"], x["r"], x["rr"], x["ra"], x["tr"], "".join(code_style[s] for s in x["st"]), x["i"], x["len"], x["sy"], int(x["co"]), x["pk"][0], int(slugify(x["d"]) in FICHES), x.get("or") or "", numero(x["d"])[0], int(x["s"] in static_slugs)] for x in names_out]
    mini.sort(key=lambda a: a[5])
    def wjs(name, obj):
        (DIST / f"assets/data/{name}.js").write_text("PXD(" + json.dumps(name, ensure_ascii=False) + "," + json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + ");", encoding="utf-8")
    wjs("names", mini)
    shards = collections.defaultdict(dict)
    for x in names_out:
        shards[x["i"].lower() if x["i"].isalpha() else "_"][x["s"]] = x["a"]
    for k, v in shards.items():
        wjs(f"series-{k}", v)
    wjs("years", year_tot)
    fetes = collections.defaultdict(list)
    for key, f in FICHES.items():
        if f.get("f") and key in by_slug and by_slug[key]["s"] in out_slugs:
            dd, mm = f["f"][0].split("-"); fetes[f"{mm}-{dd}"].append(by_slug[key]["d"])
    wjs("fetes", fetes)
    fj = {}
    for k, v in FETE_JOUR.items():
        links = []
        for nm in v["n"]:
            sl = slugify(nm)
            links.append([nm, sl, 1 if sl in out_slugs else 0] if sl in by_slug else [nm, "", 0])
        fj[k] = {"t": v["t"], "l": v["l"], "n": links}
    wjs("fete-jour", fj)
    wjs("fiches", {k: [f.get("s", ""), fete_fr(f["f"][0]) if f.get("f") else "", f.get("o", "")] for k, f in FICHES.items() if k in by_slug and k in out_slugs})
    tops = {}
    for k in range(0, Y1 - Y0 + 1):
        tops[Y0 + k] = [[by_p[p]["d"] if p in by_p else p.title() for p, _ in yrs["tops"][sx][k][:3]] for sx in ("F", "M")]
    wjs("tops", tops)
    wjs("numerologie", {str(k): v for k, v in NUMDATA.items()})

    if not preview:  # minification (CSS + JS) : pages plus rapides
        import rcssmin, rjsmin
        for p in (DIST / "assets").rglob("*"):
            if p.suffix == ".css": p.write_text(rcssmin.cssmin(p.read_text(encoding="utf-8")), encoding="utf-8")
            elif p.suffix == ".js" and "/data/" not in p.as_posix(): p.write_text(rjsmin.jsmin(p.read_text(encoding="utf-8")), encoding="utf-8")
    h = hashlib.sha1()
    for p in sorted((DIST / "assets").rglob("*")):
        if p.is_file() and p.suffix in (".js", ".css"):
            h.update(p.read_bytes())
    ver = h.hexdigest()[:8]
    state = {"depth": 0}

    def url(path=""):
        path = path.lstrip("/")
        if preview:
            if not path or path.endswith("/"):
                path += "index.html"
            return "../" * state["depth"] + path
        return "/" + path

    def asset(path):
        if preview:
            return "../" * state["depth"] + "assets/" + path
        return f"/assets/{path}?v={ver}" if path.endswith((".js", ".css")) else f"/assets/{path}"

    def pname_url(s):
        return url(f"prenom/{s}/") if s in static_slugs else url("nom/") + f"?p={s}"

    def card_link(x):
        return x["s"] in out_slugs

    env.globals.update(url=url, asset=asset, site=site, nb=nb, pct=pct, blocks=blocks, GENRE=GENRE, RARETE=RARETE, TREND=TREND, STYLES=STYLES, ORI=ORI_LABELS, pname_url=pname_url,
                       linked=card_link, nnames=len(names), today=TODAY, Y0=Y0, Y1=Y1, date_fr=date_fr)
    cfg = {"pub": {"actif": site["publicite"]["actif"], "client": site["publicite"]["adsense_client"], "cmp": site["publicite"]["cmp"]},
           "audience": {"outil": site["mesure_audience"]["outil"], "code": site["mesure_audience"]["code"], "token": site["mesure_audience"]["token"], "url": site["mesure_audience"].get("url", "")},
           "comptes": {"actif": bool(site.get("comptes", {}).get("actif")), "google": site.get("comptes", {}).get("google_client_id", "")}}
    urls = []

    def render(tpl, out, depth, canonical, **ctx):
        state["depth"] = depth if preview else 0
        ctx.setdefault("jsonld", []); ctx.setdefault("section", ""); ctx.setdefault("noindex", False)
        p = DIST / out
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(env.get_template(tpl).render(canonical=f"{site_url}{canonical}", root="../" * state["depth"] if preview else "/", preview=preview, cfg=cfg, **ctx), encoding="utf-8")
        if not ctx["noindex"] and out != "404.html":
            urls.append(canonical)

    def crumbs_ld(items):
        return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": n, "item": f"{site_url}{u}"} for i, (n, u) in enumerate(items)]}

    # ---- index auxiliaires ----
    pref, suff = collections.defaultdict(list), collections.defaultdict(list)
    for x in names_out:
        k = slugify(x["d"]).replace("-", "")
        if len(k) >= 4:
            pref[k[:3]].append(x); suff[k[-3:]].append(x)
    grp = lambda g: "f" if g in ("f", "pf") else ("m" if g in ("m", "pm") else "x")
    SEX = {"f": ("des filles", "F"), "m": ("des garçons", "M")}

    def cards(lst):
        return lst

    # ---- pages prénoms ----
    total_pages = 0
    for x in names_out:
        if x["s"] not in static_slugs:
            continue
        d, s, g = x["d"], x["s"], x["g"]
        glabel, gcls = GENRE[g]
        fk = slugify(d)
        fiche = FICHES.get(fk)
        pk_y, pk_n = x["pk"]
        pk_share = pk_n / year_tot[pk_y - Y0] * 100
        a = x["a"]
        last = a[-1]
        rk = x["rk"]
        dom = "F" if grp(g) == "f" else "M" if grp(g) == "m" else ("F" if x["nf"] >= x["nm"] else "M")
        rk24 = rk.get(dom, [None, None, None])[2] if rk.get(dom) else None
        best = rk.get(dom)
        sexe_txt = "chez les filles" if dom == "F" else "chez les garçons"
        parts = [f"{d} est un {glabel.lower().replace('prénom de', 'prénom de') if g not in ('pf','pm') else glabel.lower()}."]
        parts[0] = {"f": f"{d} est un prénom de fille.", "m": f"{d} est un prénom de garçon.", "x": f"{d} est un prénom mixte, donné aussi bien aux filles qu’aux garçons.",
                    "pf": f"{d} est surtout un prénom de fille, mais il arrive qu’il soit donné à des garçons.", "pm": f"{d} est surtout un prénom de garçon, mais il arrive qu’il soit donné à des filles."}[g]
        parts.append(f"Depuis 1900, {nb(x['n'])} bébés l’ont reçu en France.")
        parts.append(f"Il a atteint son sommet en {pk_y}, avec {nb(pk_n)} naissances, soit {pct(pk_share, 2)} des naissances de l’année.")
        if rk24:
            parts.append(f"En 2024, il s’est classé n° {rk24} {sexe_txt}.")
        elif last >= 20:
            parts.append(f"En 2024, il a été donné à environ {nb(last)} enfants.")
        else:
            parts.append(f"Aujourd’hui, il est très peu donné : moins de {max(20, int(round(last, -1)) + 10)} naissances par an.")
        if x["tr"] == "hausse":
            parts.append("Sa popularité est en hausse ces dernières années.")
        elif x["tr"] == "baisse" and x["r"] >= 100:
            parts.append("Sa popularité recule ces dernières années.")
        intro = " ".join(parts)
        series = [("Naissances", "#6d4cff", a)]
        if x["sf"] and x["sm"]:
            series = [("Filles", "#ff5fa2", x["sf"]), ("Garçons", "#2f93ee", x["sm"])]
        chart = chart_svg(series, year_tot, f"Part des naissances portant le prénom {d}, de 1900 à 2024")
        num_exp, num_ame, num_per = numero(d)
        gk = grp(g)
        sim = {}
        k = slugify(d).replace("-", "")
        for z in (pref.get(k[:3], []) if len(k) >= 4 else []) + (suff.get(k[-3:], []) if len(k) >= 4 else []):
            if z["s"] != s and (grp(z["g"]) == gk or gk == "x") and z["s"] not in sim:
                sim[z["s"]] = z
        sim_list = sorted(sim.values(), key=lambda z: -z["n"])[:8]
        era = [z for z in names_out if z["s"] != s and abs(z["pk"][0] - pk_y) <= 3 and grp(z["g"]) == gk and z["n"] >= 3000 and z["s"] not in sim]
        era = sorted(era, key=lambda z: -z["n"])[:8]
        same_or = []
        if x.get("or"):
            same_or = sorted([z for z in names_out if z.get("or") == x["or"] and z["s"] != s and (grp(z["g"]) == gk or gk == "x" or grp(z["g"]) == "x")], key=lambda z: z["rr"])[:8]
        faq = []
        if x.get("or"):
            faq.append((f"Quelle est l’origine du prénom {d} ?", f"Le prénom {d} est généralement rattaché à l’origine {ORI_LABELS[x['or']].split(' (')[0].lower()} (étymologie usuelle)." + (f" {fiche['s']}" if fiche else "")))
        faq.append((f"Combien de personnes portent le prénom {d} en France ?", f"Depuis 1900, {nb(x['n'])} bébés ont reçu le prénom {d} en France d’après l’Insee, dont environ {nb(last)} en 2024."))
        faq.append((f"Quand le prénom {d} a-t-il été le plus donné ?", f"Son sommet date de {pk_y}, avec {nb(pk_n)} naissances, soit {pct(pk_share, 2)} des naissances de l’année."))
        depts = [(DEPT_CAP(c), c, i, v) for c, i, v in x["dp"] if i >= 1.4 and c in DEPTS][:5]
        desc = f"{d} : {glabel.lower()}, {nb(x['n'])} naissances depuis 1900, sommet en {pk_y}."
        if fiche:
            desc += f" Origine {fiche['o'].lower()}, {fiche['s'].rstrip('.')[:1].lower() + fiche['s'].rstrip('.')[1:]}."
        desc += " Popularité, fête, prénoms proches."
        render("prenom.html", f"prenom/{s}/index.html", 2, f"/prenom/{s}/", title=f"Prénom {d} : origine, popularité et signification | {site['nom']}", description=desc[:300],
               x=x, d=d, glabel=glabel, gcls=gcls, intro=intro, chart=chart, fiche=fiche, fete=fete_fr(fiche["f"][0]) if fiche and fiche.get("f") else None, pk_y=pk_y, pk_n=pk_n, pk_share=pk_share,
               rk24=rk24, sexe_txt=sexe_txt, best=best, num=(num_exp, num_ame or "–", num_per or "–"), NUM_TXT=NUM_TXT, nd=NUMDATA[num_exp], nd_ame=NUMDATA.get(num_ame, {"t": "sans objet"}), nd_per=NUMDATA.get(num_per, {"t": "sans objet"}), ndet=num_detail(d), nd_f=NUM_RAW[num_exp]["forces"], nd_v=NUM_RAW[num_exp]["vigil"], nd_pv=NUM_RAW[num_exp]["pvertu"], sim=sim_list, era=era, depts=depts, section="prenoms", last=last,
               noindex=x["n"] < seuil, series=series, same_or=same_or, faq=faq, jsonld=[crumbs_ld([("Accueil", "/"), ("Prénoms", "/explorer/"), (d, f"/prenom/{s}/")]), {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]}])
        total_pages += 1

    # ---- années ----
    ys = [1990, 2000, 2010, 2024] if preview else list(range(Y0, Y1 + 1))
    for y in ys:
        k = y - Y0
        rows = {}
        for sx, key in (("F", "F"), ("M", "M")):
            lst = []
            for r, (p, v) in enumerate(yrs["tops"][sx][k][:30]):
                z = by_p.get(p)
                lst.append(dict(rank=r + 1, d=z["d"] if z else p.title(), s=z["s"] if z and z["s"] in out_slugs else None, v=v, share=v / year_tot[k] * 100))
            rows[key] = lst
        render("annee.html", f"annee/{y}/index.html", 2, f"/annee/{y}/", title=f"Prénoms les plus donnés en {y} en France | {site['nom']}",
               description=f"Les 30 prénoms de filles et de garçons les plus donnés en {y} : classement, nombre de naissances et part des naissances de l’année.", y=y, rows=rows, tot=year_tot[k],
               prev=y - 1 if y > Y0 and not preview else None, nxt=y + 1 if y < Y1 and not preview else None, section="annees",
               jsonld=[crumbs_ld([("Accueil", "/"), ("Années", "/annee/"), (str(y), f"/annee/{y}/")])])
    render("annees.html", "annee/index.html", 1, "/annee/", title=f"Les prénoms de votre année de naissance | {site['nom']}", description="Entrez une date de naissance : signe astrologique, chemin de vie, fête du jour et prénoms les plus donnés cette année-là.",
           ys=ys, section="annees", jsonld=[crumbs_ld([("Accueil", "/"), ("Années", "/annee/")])])

    # ---- listes ----
    recent = lambda f, n=100, key=lambda z: z["rr"]: sorted([z for z in names_out if f(z)], key=key)[:n]
    LISTS = [
        ("filles-populaires", "Prénoms de fille les plus populaires", "Les prénoms féminins les plus donnés ces 10 dernières années.", recent(lambda z: grp(z["g"]) == "f" and z["g"] != "x")),
        ("garcons-populaires", "Prénoms de garçon les plus populaires", "Les prénoms masculins les plus donnés ces 10 dernières années.", recent(lambda z: grp(z["g"]) == "m")),
        ("mixtes", "Prénoms mixtes : pour une fille ou un garçon", "Des prénoms donnés autant aux filles qu’aux garçons, classés par popularité récente.", recent(lambda z: z["g"] == "x" and z["r"] >= 100)),
        ("composes", "Prénoms composés : Jean-Pierre, Marie-Louise…", "Les prénoms composés les plus donnés depuis 1900.", sorted([z for z in names_out if z["co"]], key=lambda z: -z["n"])[:100]),
        ("rares-filles", "Prénoms de fille rares et originaux", "Des prénoms féminins peu courants mais bien présents : ils ont de 100 à 600 naissances par an environ.", recent(lambda z: grp(z["g"]) == "f" and z["g"] != "x" and z["ra"] == "rare", 100, lambda z: -z["r"])),
        ("rares-garcons", "Prénoms de garçon rares et originaux", "Des prénoms masculins peu courants mais bien présents.", recent(lambda z: grp(z["g"]) == "m" and z["ra"] == "rare", 100, lambda z: -z["r"])),
        ("en-hausse", "Prénoms en hausse : ceux qui montent", "Les prénoms dont la popularité progresse le plus ces dernières années.", recent(lambda z: z["tr"] == "hausse" and z["r"] >= 300, 100, lambda z: -z["r"])),
        ("retro", "Prénoms rétro : les classiques qui reviennent", "Des prénoms d’avant 1960, aujourd’hui peu donnés, qui ont un charme d’autrefois.", sorted([z for z in names_out if "retro" in z["st"]], key=lambda z: -z["n"])[:100]),
        ("intemporels", "Prénoms intemporels", "Des prénoms donnés sans interruption depuis des décennies : ils ne se démodent pas.", sorted([z for z in names_out if "intemporel" in z["st"]], key=lambda z: -z["n"])[:100]),
        ("courts", "Prénoms courts : 4 lettres ou moins", "Courts, simples à écrire et à prononcer.", recent(lambda z: z["len"] <= 4 and not z["co"], 100)),
        ("longs", "Prénoms longs : 9 lettres ou plus", "Pour ceux qui aiment les prénoms qui se déploient.", recent(lambda z: z["len"] >= 9 and not z["co"] and z["r"] >= 100, 100)),
    ]
    for slug, ti, de, lst in LISTS:
        render("liste.html", f"liste/{slug}/index.html", 2, f"/liste/{slug}/", title=f"{ti} | {site['nom']}", description=de, ti=ti, de=de, lst=lst, section="listes", lists=LISTS,
               jsonld=[crumbs_ld([("Accueil", "/"), ("Listes", "/liste/"), (ti, f"/liste/{slug}/")])])
    render("listes.html", "liste/index.html", 1, "/liste/", title=f"Listes de prénoms par thème | {site['nom']}", description="Prénoms populaires, mixtes, composés, rares, en hausse, rétro ou intemporels : des listes prêtes à parcourir.", lists=LISTS, section="listes",
           letters=sorted({z["i"] for z in names_out if z["i"].isalpha()}), jsonld=[crumbs_ld([("Accueil", "/"), ("Listes", "/liste/")])])
    letters = sorted({z["i"] for z in names_out if z["i"].isalpha()})
    for L in letters:
        sub = [z for z in names_out if z["i"] == L]
        fil = sorted([z for z in sub if grp(z["g"]) == "f"], key=lambda z: z["rr"])[:60]
        gar = sorted([z for z in sub if grp(z["g"]) == "m"], key=lambda z: z["rr"])[:60]
        render("lettre.html", f"initiale/{L.lower()}/index.html", 2, f"/initiale/{L.lower()}/", title=f"Prénoms commençant par {L} : filles et garçons | {site['nom']}", description=f"Les prénoms de fille et de garçon qui commencent par {L}, classés par popularité récente.", L=L, fil=fil, gar=gar, letters=letters, section="listes",
               jsonld=[crumbs_ld([("Accueil", "/"), ("Listes", "/liste/"), (f"Initiale {L}", f"/initiale/{L.lower()}/")])])

    # ---- origines ----
    ORIG = []
    for ok, olab in ORI_LABELS.items():
        sub = [z for z in names_out if z.get("or") == ok]
        if len(sub) < 3: continue
        short = olab.split(" (")[0]
        fil = sorted([z for z in sub if grp(z["g"]) == "f"], key=lambda z: z["rr"])[:80]
        gar = sorted([z for z in sub if grp(z["g"]) == "m"], key=lambda z: z["rr"])[:80]
        mix = sorted([z for z in sub if z["g"] == "x"], key=lambda z: z["rr"])[:40]
        ORIG.append((ok, short, olab, len(sub)))
        render("origine.html", f"origine/{ok}/index.html", 2, f"/origine/{ok}/", title=f"Prénoms d’origine {short.lower()} : filles et garçons | {site['nom']}",
               description=f"{len(sub)} prénoms d’origine {short.lower()} classés par popularité : prénoms de fille, de garçon et mixtes, avec leur courbe depuis 1900.", ok=ok, short=short, olab=olab, fil=fil, gar=gar, mix=mix, nsub=len(sub), section="listes",
               jsonld=[crumbs_ld([("Accueil", "/"), ("Origines", "/origine/"), (short, f"/origine/{ok}/")])])
    render("origines.html", "origine/index.html", 1, "/origine/", title=f"Prénoms par origine : latine, hébraïque, arabe, celtique… | {site['nom']}", description="Parcourez les prénoms selon leur origine : latine, grecque, hébraïque, germanique, celtique, arabe, anglaise, slave, italienne, espagnole et plus.",
           orig=ORIG, section="listes", jsonld=[crumbs_ld([("Accueil", "/"), ("Origines", "/origine/")])])

    # ---- départements (Insee 2000-2024) ----
    DLIST = []
    for code in sorted(depts_data["tops"], key=lambda c: DEPTS.get(c, c).lower().replace("l’", "").replace("la ", "").replace("le ", "").replace("les ", "")):
        if code not in DEPTS: continue
        tp = depts_data["tops"][code]
        def mk(lst):
            out = []
            for p, v in lst:
                z = by_p.get(p)
                if z and z["s"] in out_slugs: out.append(dict(z=z, v=v))
            return out[:20]
        fil, gar = mk(tp["f"]), mk(tp["m"])
        if not fil and not gar: continue
        loc = sorted([(z["dp"][[a[0] for a in z["dp"]].index(code)], z) for z in names_out if any(a[0] == code and a[1] >= 2.5 and a[2] >= 120 for a in z["dp"])], key=lambda t: -t[0][1])[:16]
        loc = [dict(z=z, i=a[1], v=a[2]) for a, z in loc]
        tot = depts_data["tot"][code]
        DLIST.append((code, DEPT_CAP(code), tot))
        render("departement.html", f"departement/{code}/index.html", 2, f"/departement/{code}/", title=f"Prénoms les plus donnés {DEPT_PREP(code)} | {site['nom']}",
               description=f"Les prénoms de filles et de garçons les plus donnés {DEPT_PREP(code)} depuis 2000, et ceux qui y sont plus fréquents qu’ailleurs en France (Insee).",
               code=code, dn=DEPT_CAP(code), dprep=DEPT_PREP(code), fil=fil, gar=gar, loc=loc, tot=tot, section="listes",
               jsonld=[crumbs_ld([("Accueil", "/"), ("Départements", "/departement/"), (DEPT_CAP(code), f"/departement/{code}/")])])
    render("departements.html", "departement/index.html", 1, "/departement/", title=f"Prénoms par département : la carte des prénoms en France | {site['nom']}",
           description="Choisissez un département : prénoms les plus donnés depuis 2000 et prénoms plus fréquents localement (Insee).", dlist=DLIST, section="listes",
           jsonld=[crumbs_ld([("Accueil", "/"), ("Départements", "/departement/")])])

    # ---- fiche dynamique pour les prénoms sans page fixe ----
    render("nom.html", "nom/index.html", 1, "/nom/", title=f"Fiche d’un prénom | {site['nom']}", description="Fiche détaillée d’un prénom : popularité depuis 1900, genre, origine, numérologie.", noindex=True, section="prenoms", letters=sorted({z["i"] for z in names_out if z["i"].isalpha()}))

    # ---- accueil et outils ----
    home_f = recent(lambda z: grp(z["g"]) == "f" and z["g"] != "x", 12)
    home_m = recent(lambda z: grp(z["g"]) == "m", 12)
    home_up = recent(lambda z: z["tr"] == "hausse" and z["r"] >= 300, 12, lambda z: -z["r"])
    home_mix = recent(lambda z: z["g"] == "x" and z["r"] >= 100, 12)
    demo = by_slug.get("camille") or names_out[0]
    render("home.html", "index.html", 0, "/", title=f"{site['nom']} : trouvez le prénom de votre bébé (origine, popularité)", description="Plus de 17 000 prénoms : popularité depuis 1900, origine, fête, numérologie. Comparez, triez par critères et jouez à choisir le prénom en couple.",
           jsonld=[{"@context": "https://schema.org", "@graph": [{"@type": "WebSite", "@id": site_url + "/#site", "url": site_url + "/", "name": site["nom"], "inLanguage": "fr-FR"}, {"@type": "Organization", "@id": site_url + "/#org", "name": site["nom"], "url": site_url + "/", "logo": site_url + "/assets/icon-512.png"}, {"@type": "WebApplication", "name": site["nom"], "url": site_url + "/", "applicationCategory": "LifestyleApplication", "operatingSystem": "Web, Android", "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR"}, "inLanguage": "fr-FR"}]}],
           girls=home_f, boys=home_m, up=home_up, mix=home_mix, demo=demo, demo_spark=spark(demo["a"]), nnames=len(names), section="accueil", letters=letters)
    for tpl, path, ti, de, sec in [("explorer.html", "explorer", "Explorer les prénoms : filtres par genre, rareté, initiale", "Filtrez plus de 17 000 prénoms : fille, garçon ou mixte, très courant ou rare, composé, initiale, longueur, tendance.", "explorer"),
                                   ("comparer.html", "comparer", "Comparer des prénoms : courbes de popularité", "Comparez jusqu’à 5 prénoms : popularité depuis 1900, classement, genre et tendance.", "comparer"),
                                   ("choisir.html", "choisir", "Choisir un prénom en couple : le jeu des prénoms", "Faites défiler des prénoms, gardez vos coups de cœur et comparez votre liste avec celle de votre partenaire.", "choisir"),
                                   ("numerologie.html", "numerologie", "Numérologie des prénoms : calculez votre chiffre", "Entrez un prénom : chiffre d’expression, chiffre de l’âme, de la personnalité. Un jeu, sans valeur scientifique.", "outils"),
                                   ("test-nom.html", "test-nom", "Test prénom et nom de famille : sonorité et initiales", "Testez un prénom avec votre nom de famille : initiales, rythme, enchaînement des sons.", "outils"),
                                   ("quiz.html", "quiz", "Quiz : quel prénom vous ressemble ?", "Un quiz de personnalité en 12 questions : douceur, audace, réflexion, goût du classique. On vous propose les prénoms dont les caractéristiques correspondent à votre profil.", "choisir"),
                                   ("creer.html", "creer", "Créer un prénom original : le générateur", "Inventez un prénom original selon le genre, l’ambiance, la longueur et l’origine : des idées absentes de la base, avec leur chiffre de numérologie.", "choisir"),
                                   ("espace.html", "mon-espace", "Mon espace : favoris, recherches et résultats", "Retrouvez vos favoris, vos recherches enregistrées, vos résultats de quiz et de jeu à deux, enregistrés sur votre appareil.", "favoris")]:
        render(tpl, f"{path}/index.html", 1, f"/{path}/", title=f"{ti} | {site['nom']}", description=de, section=sec, NUMS=sorted(NUM_RAW.items()), noindex=(path == "mon-espace"), letters=letters,
               jsonld=[crumbs_ld([("Accueil", "/"), (ti.split(" :")[0], f"/{path}/")])])

    render("guide.html", "liste-de-naissance/index.html", 1, "/liste-de-naissance/", title=f"Liste de naissance : l’essentiel pour préparer bébé | {site['nom']}", description="La liste des indispensables avant la naissance, la valise de maternité, ce qui peut attendre et comment acheter malin.", section="outils",
           jsonld=[crumbs_ld([("Accueil", "/"), ("Liste de naissance", "/liste-de-naissance/")])])

    # ---- pages fixes ----
    pages = {p.stem: markdown.markdown(p.read_text(encoding="utf-8"), extensions=["tables"]) for p in (ROOT / "content/pages").glob("*.md")}
    for slug, ti, de in [("methode", "Méthode et sources", "D’où viennent les chiffres, comment sont calculés genre, rareté et tendance, et limites."), ("a-propos", "À propos", "Qui édite Prénomix et comment le site est financé."),
                         ("mentions-legales", "Mentions légales", "Mentions légales."), ("confidentialite", "Confidentialité et cookies", "Données personnelles, cookies et mesure d’audience.")]:
        render("page.html", f"{slug}/index.html", 1, f"/{slug}/", title=f"{ti} | {site['nom']}", description=de, ptitle=ti, body=pages.get(slug, ""), noindex=slug in ("mentions-legales", "confidentialite"))
    render("404.html", "404.html", 0, "/404.html", title=f"Page introuvable | {site['nom']}", description="Page introuvable.", noindex=True, girls=home_f[:6], boys=home_m[:6])

    if not preview:
        (DIST / "manifest.webmanifest").write_text(json.dumps({"id": "/?source=pwa", "name": site["nom"], "short_name": site["nom"], "description": "Trouvez le prénom de votre bébé : popularité, origine, quiz et jeu à deux.", "lang": "fr", "dir": "ltr", "start_url": "/?source=pwa", "scope": "/", "display": "standalone", "display_override": ["standalone", "minimal-ui"], "orientation": "portrait-primary", "categories": ["lifestyle", "parenting", "reference"],
            "background_color": "#f6f5fb", "theme_color": "#6c4cf1",
            "icons": [{"src": "/assets/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"}, {"src": "/assets/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"}, {"src": "/assets/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}],
            "screenshots": [{"src": f"/assets/screens/{n}.png", "sizes": "1080x1920", "type": "image/png", "form_factor": "narrow"} for n in ("accueil", "jeu", "fiche", "quiz")] if (ROOT / "static/screens").exists() else [],
            "shortcuts": [{"name": "Jeu à deux ou seul", "url": "/choisir/", "icons": [{"src": "/assets/icon-192.png", "sizes": "192x192"}]}, {"name": "Quiz", "url": "/quiz/"}, {"name": "Créer un prénom", "url": "/creer/"}, {"name": "Mon espace", "url": "/mon-espace/"}]}, ensure_ascii=False), encoding="utf-8")
        shell = ["/", "/explorer/", "/choisir/", "/quiz/", "/mon-espace/", "/comparer/", "/assets/css/site.css?v=" + ver, "/assets/css/bento.css?v=" + ver, "/assets/js/ui.js?v=" + ver, "/assets/js/account.js?v=" + ver, "/assets/data/names.js", "/assets/fonts/gabarito.woff2", "/assets/fonts/figtree.woff2", "/assets/favicon.svg"]
        (DIST / "sw.js").write_text("const V='px-" + ver + "',SHELL=" + json.dumps(shell) + ";\n" + '''self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>0)))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
 if(r.mode==='navigate'){e.respondWith(fetch(r).then(x=>{const c=x.clone();caches.open(V).then(h=>h.put(r,c));return x}).catch(()=>caches.match(r).then(m=>m||caches.match('/'))));return}
 e.respondWith(caches.match(r).then(m=>m||fetch(r).then(x=>{if(x.ok){const c=x.clone();caches.open(V).then(h=>h.put(r,c))}return x})))});
''', encoding="utf-8")
        sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'] + [f"<url><loc>{html.escape(site_url + u)}</loc><lastmod>{TODAY}</lastmod></url>" for u in urls] + ["</urlset>"]
        (DIST / "sitemap.xml").write_text("\n".join(sm), encoding="utf-8")
        (DIST / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {site_url}/sitemap.xml\n", encoding="utf-8")
        if site["publicite"]["actif"]:
            (DIST / "ads.txt").write_text(f"google.com, {site['publicite']['adsense_client'].replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n", encoding="utf-8")
        cp = site.get("comptes", {}); G = bool(cp.get("google_client_id")); au = site["mesure_audience"]; ads = site["publicite"]["actif"]
        script_src = ["'self'"]; connect = ["'self'"]; frame = []; img_src = ["'self'", "data:"]; style_src = ["'self'", "'unsafe-inline'"]
        if G: script_src.append("https://accounts.google.com/gsi/client"); connect.append("https://accounts.google.com/gsi/"); frame.append("https://accounts.google.com/gsi/"); style_src.append("https://accounts.google.com/gsi/style")
        if au["outil"] == "pm" and au.get("url"): o = "/".join(au["url"].split("/")[:3]); script_src.append(o); connect.append(o)
        if au["outil"] == "goatcounter": script_src.append("https://gc.zgo.at"); connect.append(f"https://{au['code']}.goatcounter.com")
        if au["outil"] == "cloudflare": script_src.append("https://static.cloudflareinsights.com"); connect.append("https://cloudflareinsights.com")
        if ads:
            script_src += ["'unsafe-inline'", "https://pagead2.googlesyndication.com", "https://*.googlesyndication.com", "https://*.doubleclick.net", "https://www.googletagservices.com", "https://*.adtrafficquality.google"]
            connect += ["https://*.googlesyndication.com", "https://*.doubleclick.net", "https://*.adtrafficquality.google"]; frame += ["https://*.googlesyndication.com", "https://*.doubleclick.net"]; img_src += ["https:"]
        csp = "default-src 'self'; script-src " + " ".join(script_src) + "; style-src " + " ".join(style_src) + "; img-src " + " ".join(img_src) + "; font-src 'self'; connect-src " + " ".join(connect) + "; frame-src " + (" ".join(frame) or "'none'") + "; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; upgrade-insecure-requests"
        hdr = ["/*", "  X-Content-Type-Options: nosniff", "  X-Frame-Options: SAMEORIGIN", "  Referrer-Policy: strict-origin-when-cross-origin", "  Strict-Transport-Security: max-age=31536000; includeSubDomains", "  Cross-Origin-Opener-Policy: same-origin-allow-popups", "  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), interest-cohort=()", "  Content-Security-Policy: " + csp, "",
               "/assets/*", "  Cache-Control: public, max-age=31536000, immutable", "", "/assets/data/*", "  Cache-Control: public, max-age=86400", "", "/sw.js", "  Cache-Control: no-cache", "", "/manifest.webmanifest", "  Cache-Control: public, max-age=86400", "", "/.well-known/*", "  Access-Control-Allow-Origin: *", "  Cache-Control: public, max-age=3600", ""]
        (DIST / "_headers").write_text("\n".join(hdr), encoding="utf-8")
        (DIST / "_routes.json").write_text(json.dumps({"version": 1, "include": ["/api/*"], "exclude": []}), encoding="utf-8")
        andr = site.get("android", {})
        if andr.get("package") and andr.get("sha256"):
            (DIST / ".well-known").mkdir(exist_ok=True)
            (DIST / ".well-known/assetlinks.json").write_text(json.dumps([{"relation": ["delegate_permission/common.handle_all_urls"], "target": {"namespace": "android_app", "package_name": andr["package"], "sha256_cert_fingerprints": [x.strip() for x in andr["sha256"].split(",")]}}], indent=1), encoding="utf-8")
    print(f"{total_pages} pages prénoms · {len(urls)} URLs indexables · {'aperçu' if preview else 'production'} OK")


if __name__ == "__main__":
    main()
