# tables-express

**Site en ligne : [jeux.wagramconseil.fr](https://jeux.wagramconseil.fr/)** · tous les jeux et simulateurs : [jeux.wagramconseil.fr/nos-jeux.html](https://jeux.wagramconseil.fr/nos-jeux.html) · [vote.wagramconseil.fr](https://vote.wagramconseil.fr/) · [frais.wagramconseil.fr](https://frais.wagramconseil.fr/) · [freelance.wagramconseil.fr](https://freelance.wagramconseil.fr/)
## Barre « Nos jeux » et prix discrets (02/12/2026)

- Une barre commune `<nav class="wg-jeux">` (Tables · Dictée · Géographie · Histoire) est collée en tête des pages des trois sites de jeux (jeux, dictee, geographie), avec son style juste après. Même code partout : si un jeu est ajouté, modifier la barre sur les trois dépôts.
- Depuis le 22/12/2026 (Matthieu) : un prix est permis dans un bouton quand c'est mieux (Pass famille de nos-jeux.html). Avant :
- Consigne de Matthieu : pas de prix dans les accroches, titres ou boutons des pages ; le prix n'apparaît qu'à la fin des parties gratuites (écran d'offre), avec le lien vers le Pass famille (`https://geographie.wagramconseil.fr/france.html?offre=pass` ouvre directement l'offre Pass).

## Défi de Noël (07/12/2026, Romulus)

- `jeu.html` : bouton « 🎄 Défi de Noël : les tables de 6 à 9 » sous « C'est parti ! ». Version gratuite : ouvre l'offre (titre « Le défi de Noël est dans la version complète »), mesure `tables-verrou-noel`. Version complète : partie mêlant Calculer et Nombre caché sur les tables 6 à 9 (`partie-noel-payant`), record séparé, réglages de l'enfant restaurés à la fin. Test : `node test/noel.mjs`. Bilan 21/12 ; à retirer après les fêtes (début janvier).

## Relecture « zéro faute » (07/12/2026)

- `node test/textes.test.js` : typographie du texte visible et des messages des jeux (minuscule après un point, mot répété, parenthèses imbriquées, titres de fin non genrés…).
- `node test/calculs.test.js` : chaque calcul écrit dans les pages (« 4 × 7 = 2 × 14 = 28 », « 13 − 5 = 13 − 3 − 2 = 8 ») est vérifié.

## Accueil et nos-jeux : démo jouable (22/12/2026, Vulcain)

- `demo.js` : 3 calculs jouables, le train avance à chaque bonne réponse (`<div data-demo="jeu.html"></div>`). Hors des 3 parties gratuites. Mesure : `demo-commencee`, `demo-terminee`, `demo-vers-jeu`.
- `nos-jeux.html` : la classe en un toucher, tous ses jeux aussitôt ; plus de portes enfant / parent ; voix réglable sous les jeux (maîtresse par défaut).
- `fete.js` : étoiles et confettis de fin de partie, affichage seulement.
- Test : `node test/accueil.mjs`.

## Progression, missions et déblocage automatique (24/12/2026)

- `progression.js` (`window.WGProg`) : fenêtre « Ma progression », étoile sur les tables maîtrisées, une mission par partie, badges. Les règles de maîtrise sont écrites en tête du fichier. Données dans `te-prog` (par enfant), avec un numéro de génération : une remise à zéro n'est pas annulée par la sauvegarde en ligne. Les records ne sont jamais effacés.
- `achat-retour.js` (`window.WGAchat`) : après un paiement, le jeu demande au script Google si le paiement est réglé, puis enregistre le code tout seul. La preuve est un jeton aléatoire de 64 caractères créé avec le paiement ; seul le script connaît la clé de paiement.
- **À faire une fois** : recoller `automatisation/envoi-code.gs` dans Apps Script et le redéployer (« Nouvelle version », même adresse). Tant que ce n'est pas fait, le code arrive par mail comme avant.
- Test : `node test/progression.mjs` (progression, limite gratuite, 6 tailles d'écran, clavier, hors connexion, déblocage).

## Fichiers communs aux 8 sites

Une seule source par fichier, listée dans `outils/communs.mjs`. Modifier la source, lancer `node outils/communs.mjs copier` (dépôts côte à côte), fusionner la source en premier. Chaque PR vérifie les copies et la lecture par Safari 15 (`outils/vieux-safari.mjs`).
