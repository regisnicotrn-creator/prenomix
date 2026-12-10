"""Contrôle avant mise en ligne : python3 tools/check_publish.py (après python3 build.py)."""
import json, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parents[1]; D = R / "dist"; ok = True
def say(c, m, warn=False):
    global ok
    print(("OK   " if c else ("AVERT " if warn else "ECHEC ")) + m)
    if not c and not warn: ok = False
fs = [p for p in D.rglob("*") if p.is_file()]
say(len(fs) < 20000, f"{len(fs)} fichiers (limite Cloudflare Pages gratuit : 20 000)")
say(max(p.stat().st_size for p in fs) < 25 * 2**20, "aucun fichier au-dessus de 25 MiB")
for f in ["index.html", "404.html", "robots.txt", "sitemap.xml", "_headers", "manifest.webmanifest", "sw.js", "assets/css/site.css", "assets/js/ui.js", "assets/data/names.js", "creer/index.html", "numerologie/index.html", "nom/index.html", "departement/index.html", "liste-de-naissance/index.html", "assets/data/fiches.js"]:
    say((D / f).exists(), f"présent : {f}")
cfg = json.loads((R / "site.config.json").read_text(encoding="utf-8"))
say(cfg["url"].startswith("https://"), f"URL du site : {cfg['url']}")
say("localhost" not in (D / "sitemap.xml").read_text(encoding="utf-8"), "sitemap sans localhost")
ph = [str(p.relative_to(D)) for p in D.rglob("index.html") if "À COMPLÉTER" in p.read_text(encoding="utf-8") and "/prenom/" not in str(p)]
say(not ph, "mentions légales / contact à compléter (site.config.json, content/pages) : " + ", ".join(ph[:5]), warn=True)
say(not cfg["publicite"]["actif"], "publicité désactivée (à activer après accord de la régie)", warn=True)
bad = [p.name for p in D.glob("*.html") if re.search(r"https?://localhost", p.read_text(encoding="utf-8"))]
say(not bad, "aucun lien localhost")
sys.exit(0 if ok else 1)
