# Mettre Prénomix en ligne (Cloudflare Pages, gratuit)

Méthode recommandée : **GitHub + Cloudflare Pages**. Elle publie les ~5 500 pages (aucune limite de 25 Mo à l'envoi) **et** les comptes (dossier `functions/`), ce que le glisser-déposer du tableau de bord ne sait pas faire.

Coût de départ : environ 8 à 10 € par an pour le nom de domaine .fr (à vérifier chez le bureau d'enregistrement). Le reste est gratuit : hébergement Pages, base D1, 3 000 e-mails par mois chez Resend (offre gratuite à vérifier).

## 1. Mettre le projet sur GitHub (5 minutes)
1. Créez un compte sur github.com, puis un dépôt **privé** nommé `prenomix` (bouton « New »).
2. Dans le dépôt : « Add file » puis « Upload files ». Glissez **tout le contenu** du dossier décompressé de ce projet (pas le zip lui-même), puis « Commit changes ». Le dossier `data/` pèse 21 Mo, c'est accepté.

## 2. Créer le site sur Cloudflare Pages
1. dash.cloudflare.com, menu **Workers & Pages**, bouton **Create**, onglet **Pages**, **Connect to Git**, choisissez le dépôt `prenomix`. (Attention : onglet *Pages*, pas *Workers*.)
2. Réglages de build :
   - Framework preset : **None**
   - Build command : `pip install -r requirements.txt && python build.py`
   - Build output directory : `dist`
   - Variable d'environnement : `PYTHON_VERSION` = `3.12`
3. **Save and Deploy**. Au bout d'environ 2 minutes le site répond sur `prenomix.pages.dev`.

## 3. Brancher le nom de domaine
Dans le projet Pages : **Custom domains**, **Set up a domain**, `www.prenomix.fr`. Suivez les deux lignes DNS demandées (ou transférez la zone DNS chez Cloudflare, c'est gratuit). Vérifiez que `site.config.json` contient bien `"url": "https://www.prenomix.fr"`.

## 4. Activer les comptes (optionnel, 10 minutes)
1. **Base de données** : Workers & Pages, **D1 SQL Database**, **Create** : nom `prenomix-db`. Ouvrez-la, onglet **Console**, collez le contenu de `functions/schema.sql`, **Execute**.
2. **Liaison** : projet Pages, **Settings**, **Bindings**, **Add**, **D1 database** : nom de variable `DB`, base `prenomix-db` (à faire pour Production, et Preview si utilisé).
3. **E-mails de confirmation** : créez un compte gratuit sur resend.com, ajoutez et validez votre domaine, créez une clé API. Dans Pages, **Settings**, **Variables and Secrets** : secret `RESEND_API_KEY` = la clé ; variable `MAIL_FROM` = `Prénomix <connexion@prenomix.fr>`.
4. **Google (facultatif)** : console.cloud.google.com, créez un projet, « APIs et services », « Identifiants », **ID client OAuth** de type *Application Web*. Origine JavaScript autorisée : `https://www.prenomix.fr`. Copiez l'ID client dans deux endroits : variable Pages `GOOGLE_CLIENT_ID` et `site.config.json`, section `comptes`, champ `google_client_id`. Validez l'écran de consentement (nom, logo, lien vers `/confidentialite/`).
5. **Redéployez** (Deployments, Retry) pour prendre en compte variables et liaison.
6. Test : ouvrez `/mon-espace/`, entrez votre e-mail, cliquez sur le lien reçu.

## 5. Avant d'annoncer le site
- Remplir les `[À COMPLÉTER]` dans `site.config.json` (éditeur, adresse, directeur de publication) : obligatoire en France pour les mentions légales.
- Search Console (search.google.com/search-console) : ajoutez le domaine, envoyez `https://www.prenomix.fr/sitemap.xml`.
- Statistiques : serveur pm-analytics (fourni séparément) puis renseignez `mesure_audience` dans `site.config.json`.
- Publicité et affiliation : laissées **inactives** tant que vous n'avez pas les comptes (`publicite.actif`, `affiliation.actif`).

## Variante sans GitHub (ligne de commande)
Avec Node installé : `npm i -g wrangler`, `wrangler login`, `python build.py`, puis `wrangler pages deploy dist --project-name prenomix`. Le dossier `functions/` est envoyé avec. Le simple glisser-déposer du tableau de bord, lui, publie le site **sans** les comptes.

## Contrôles avant publication
`python build.py` puis `python tools/check_publish.py` (fichiers et mentions), `python tools/check_links.py` (liens), `node tests/test_api.mjs` (API des comptes).
