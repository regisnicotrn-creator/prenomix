# Prénomix — site statique des prénoms (Insee 2024)

17 063 prénoms (≥ 60 naissances depuis 1900), fiches, comparateur, jeu à deux, numérologie, test du nom de famille, tops par année.

## Lancer
    pip install -r requirements.txt
    python build.py --preview   # petit échantillon, liens relatifs
    python build.py             # production -> dist/ (≈5 560 fichiers, 40 Mo en zip ; limite Cloudflare Pages : 20 000 fichiers)
    python tools/check_links.py

## Déployer (Cloudflare Pages)
Build : `pip install -r requirements.txt && python build.py` — Sortie : `dist`. Puis renseigner `url` dans `site.config.json`.

## À compléter avant la mise en ligne
- `site.config.json` : éditeur, e-mail, domaine.
- `content/pages/mentions-legales.md`, `confidentialite.md`, `a-propos.md` : remplacer les `[À COMPLÉTER]`.
- Mesure d'audience : `mesure_audience.outil` (GoatCounter / Cloudflare, sans cookie).

## Monétisation (dans cet ordre)
1. Affiliation : `partenaires.liste[*].actif=true` + `url` (inactif par défaut).
2. AdSense seulement une fois le trafic établi : `publicite.actif=true` + identifiant client + bandeau de consentement.

## Données
`python tools/build_data.py` (nécessite pyarrow) régénère `data/names.json` depuis le parquet Insee (`data/raw/`). Mise à jour annuelle.
Fiches rédigées à la main : `content/fiches.py` (169). Les autres prénoms n'ont que des statistiques, avec mention honnête.
Pages < 500 naissances : `noindex` (évite le contenu mince).

## Ajouts v2
- Origines : `content/origines.py` (1 413 prénoms renseignés, à enrichir). Pages `/origine/<origine>/` générées automatiquement.
- Quiz de personnalité : `static/js/quiz.js` (questions et pondérations en haut du fichier).
- Jeu à deux en aveugle : même lot de prénoms (graine dans le lien), codes de résultat échangés, seuls les prénoms communs sont révélés. Sans serveur.
- Mon espace : favoris, listes, recherches enregistrées, résultats, export/import JSON (localStorage).
- PWA : `manifest.webmanifest` + `sw.js` générés au build de production (installable sur mobile).
- Limite Cloudflare Pages : 20 000 fichiers. Seuil actuel 60 naissances => ≈17 300 fichiers. Ne pas descendre sous ≈ 45.

## Ajouts v3
- **Créer un prénom original** (`/creer/`) : générateur côté navigateur (chaînes de Markov sur les prénoms réels, filtres genre / ambiance / longueur / origine / début / fin, fusion de prénoms aimés). Les créations gardées sont dans `px:made` (Mon espace).
- **Numérologie prénom + nom complet** : `/numerologie/?p=Prénom&n=Nom` (préremplissage depuis la fiche prénom).
- Logo animé au survol, comparateur corrigé (le champ de recherche du menu ne capte plus la sélection), CSS tablette, espacements harmonisés.
- Contrôle de publication : `python3 build.py && python3 tools/check_links.py && python3 tools/check_publish.py`.

## Avant la mise en ligne
1. Compléter `site.config.json` (éditeur, adresse, directeur de publication) et les `[À COMPLÉTER]` de `content/pages/`.
2. Vérifier `url` dans `site.config.json` (domaine réel).
3. Cloudflare Pages : build `pip install -r requirements.txt && python3 build.py`, sortie `dist`, variable `PYTHON_VERSION=3.12`. Moins de 20 000 fichiers (actuellement ~17 300).
4. Publicité et partenaires restent désactivés tant que `actif` est à `false`.

## Ajouts v4
- **Légèreté** : pages fixes seulement pour les prénoms ≥ 500 naissances (5 208) ; les autres s'ouvrent sur `/nom/?p=…` (fiche composée côté navigateur). Résultat : 5 560 fichiers, zip de 40 Mo.
- **Données** : `python tools/build_data.py` recalcule aussi `data/depts.json` (palmarès par département) ; 1 887 prénoms ont une origine (`content/origines.py`, bloc « Compléments v4 »).
- **Départements** : `/departement/` et 99 pages. **Liste de naissance** : `/liste-de-naissance/`.
- **Affiliation** : `site.config.json` → `affiliation` (actif, amazon_tag, mention) et `partenaires.liste` (offres, contextes d'affichage, lien ou recherche Amazon). Clics suivis par l'événement `affiliation_clic`.
- **Mon espace** : onglet « Compte et données » (déconnexion avec sauvegarde, suppression complète, désactivation de la mesure).
- **Front** : vignettes à cube initial et jauge de rareté, puces actif/inactif, comparateur en colonnes alignées, quiz avec 3 prénoms en une, CSS minifié en production.

## Ajouts v5 (design bento, comptes, Play Store)
- **Design bento** : `static/css/bento.css` (couche au-dessus de `site.css`), icônes SVG en sprite (`templates/_icons.html`, macro `ico`, `PX.ico` en JS), illustrations de bébés générées par `tools/make_avatars.py` (9 SVG dans `static/img/`).
- **Jeu** : choisir à deux (match en aveugle) ou seul (coups de cœur puis duel), cartes illustrées selon le genre. Création de prénom intégrée à l'accueil et au menu.
- **Comptes** : `functions/api/[[route]].js` (Cloudflare Pages Functions + D1), schéma dans `functions/schema.sql`, client `static/js/account.js` et `static/js/espace.js`. Connexion e-mail (lien de confirmation, usage unique) ou Google, synchronisation, archives, déconnexion, suppression. Test : `node tests/test_api.mjs` ; serveur local complet : `node tests/devserver.mjs`.
- **Sécurité** : en-têtes et CSP stricte générés par `build.py` (`_headers`), plus aucun script en ligne, cookie de session `__Host-` HttpOnly/Secure/SameSite, CSRF, limitation de débit.
- **Play Store** : dossier `play-store/` (guide, textes de fiche, visuels, `twa-manifest.json`), fichier `assetlinks.json` créé au build via la section `android` de `site.config.json`.
- **Déploiement** : voir `DEPLOIEMENT.md`.
