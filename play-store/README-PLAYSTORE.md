# Publier Prénomix sur Google Play (application TWA)

L'application Android est le site lui-même, empaqueté en **Trusted Web Activity** : même code, mêmes comptes, mises à jour instantanées côté site. Il faut donc d'abord que le site soit **en ligne en HTTPS** (voir `DEPLOIEMENT.md`).

Coût : 25 $ une seule fois (compte développeur Google Play).

## Ce que contient ce dossier
- `graphics/` : icône 512, image de présentation 1024x500, captures d'écran téléphone (1080x1920).
- `fiche-play-store.md` : textes de la fiche (titre, descriptions), réponses « sécurité des données », classification.
- `twa-manifest.json` : configuration Bubblewrap (si vous préférez la ligne de commande).

## Méthode simple : PWABuilder (sans rien installer)
1. Compte développeur : play.google.com/console, paiement de 25 $, vérification d'identité (quelques jours possibles).
2. Allez sur **pwabuilder.com**, collez `https://www.prenomix.fr`, **Start**. Le site doit valider manifeste et service worker (c'est le cas).
3. **Package for stores**, **Android**. Réglages : Package ID `fr.prenomix.app`, nom « Prénomix », version 1, **Signing key : New** (PWABuilder la crée et vous fait télécharger un fichier `.keystore`). **Gardez ce fichier et son mot de passe en lieu sûr** : sans eux, plus de mise à jour possible.
4. Téléchargez le zip : il contient le fichier **.aab** (à envoyer à Google) et `assetlinks.json`.
5. Dans Play Console : **Créer une application**, puis dans « Intégrité de l'application » > « Signature de l'application », **copiez l'empreinte SHA-256** du certificat de signature Play.
6. Collez cette empreinte (et celle de votre clé d'envoi si vous la gardez) dans `site.config.json`, section `android`, champ `sha256` (séparées par une virgule). Lancez `python build.py` ou poussez sur GitHub : le fichier `/.well-known/assetlinks.json` est créé automatiquement. Sans lui, l'appli affiche une barre d'adresse au lieu du plein écran.
7. Vérifiez : `https://www.prenomix.fr/.well-known/assetlinks.json` doit s'afficher.
8. Fiche du store : copiez les textes de `fiche-play-store.md`, ajoutez les images de `graphics/`.
9. Envoyez le .aab sur une piste de **test fermé**. Les nouveaux comptes personnels doivent généralement faire tester l'appli par un groupe de testeurs pendant une durée minimale avant la production (règle à vérifier dans la console au moment de votre inscription).
10. Passez en production après validation.

## Méthode ligne de commande (Bubblewrap)
`npm i -g @bubblewrap/cli`, puis dans un dossier vide : `bubblewrap init --manifest https://www.prenomix.fr/manifest.webmanifest` (ou partez de `twa-manifest.json`), `bubblewrap build`. Nécessite Java et le SDK Android (Bubblewrap propose de les installer).

## Règles Google Play à respecter
- **Suppression de compte** : Google exige un lien web. Indiquez `https://www.prenomix.fr/mon-espace/#account` (le bouton « Supprimer mon compte et mes données » y est).
- **Politique de confidentialité** : `https://www.prenomix.fr/confidentialite/` (renseignez d'abord les `[À COMPLÉTER]`).
- Public cible : **adultes** (futurs parents), pas « enfants ».
- Publicité : déclarez « contient des annonces » seulement si AdSense est activé.
- Application payante ou achats intégrés : aucun.
