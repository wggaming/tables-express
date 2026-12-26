/* Pages par classe des 4 matières (maths-cp.html … sciences-cm2.html) : liste des vrais jeux, exemples corrigés, règles à retenir (26/12/2026).
     node outils/pages-classe.mjs            met à jour les 20 pages (dépôts rangés côte à côte)
     node outils/pages-classe.mjs verifier   dit seulement quelles pages ne sont pas à jour (après l'ajout d'un jeu, par exemple)
   La liste des jeux et les règles viennent des fichiers du site (js/<matière>.js et js/plus.js). Les exemples ci-dessous sont recopiés des vrais jeux :
   énoncé, réponse, explication. Le reste de la page (menu, pied, autres classes, fiches par notion) n'est pas touché. */
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { fileURLToPath } from 'url';
const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), VERIF = process.argv[2] === 'verifier';
const NOM = { maths: 'maths', francais: 'français', anglais: 'anglais', sciences: 'sciences' };
/* d : description pour Google ; debut : 2 jeux pour commencer, puis un 3e ; regles : jeux dont on affiche la règle ; ex : [question, réponse, explication] */
const PAGES = {
  'maths-cp': { d: 'compter jusqu\'à 100, dizaines et unités, petits problèmes, monnaie et heure', debut: ['compter', 'complements', 'problemes'], regles: ['complements', 'dizaines', 'problemes'], ex: [
    ['Quel nombre est entre 97 et 99 ?', '98', '97, 98, 99 : le nombre du milieu est 98.'],
    ['Jade a 3 bonbons. On lui en donne 4. Combien en a-t-elle maintenant ?', '7', '3 + 4 = 7'],
    ['Il y a 4 paquets de 3 étoiles. Combien d\'étoiles en tout ?', '12', '4 paquets de 3, c\'est 3 + 3 + 3 + 3 = 12.'],
    ['Dans le bus, il y a 13 passagers. Au premier arrêt, 4 passagers descendent. Au deuxième arrêt, 3 passagers montent. Combien de passagers y a-t-il dans le bus maintenant ?', '12', 'Première étape : 13 − 4 = 9. Deuxième étape : 9 + 3 = 12.'],
    ['Pour mesurer une feuille d\'arbre, on compte plutôt en mètres ou en centimètres ?', 'en centimètres (cm)', 'Une feuille d\'arbre mesure environ 8 cm.']] },
  'maths-ce1': { d: 'nombres jusqu\'à 1 000, sens de la multiplication, partages, monnaie et problèmes', debut: ['centaines', 'multiplier-sens', 'problemes-ce1'], regles: ['centaines', 'multiplier-sens', 'pair-impair-ce1'], ex: [
    ['17 · 15 · 13 · 11 · ? Quel nombre vient ensuite ?', '9', 'On enlève 2 à chaque fois : 11 − 2 = 9.'],
    ['Il y a 3 paquets de 6 étoiles. Quelle multiplication correspond à ces paquets ?', '3 × 6', '3 paquets de 6 : 6 + 6 + 6, c\'est 3 fois 6, qui s\'écrit 3 × 6 = 18.'],
    ['La maîtresse a 2 boîtes de 10 craies et 9 craies toutes seules. Combien de craies a-t-elle en tout ?', '29', '2 boîtes de 10, c\'est 20 craies, plus 9 : 29.'],
    ['Qu\'est-ce qui est le plus lourd : 2 kg ou 1 900 g ?', '2 kg', '2 kg = 2 000 g. 1 900 g, c\'est moins que 2 000 g : 2 kg est plus lourd.'],
    ['Je pense à un nombre. J\'ajoute 40, puis j\'enlève 7, et je trouve 279. Quel est ce nombre ?', '246', 'À l\'envers : 279 + 7 = 286, puis 286 − 40 = 246.']] },
  'maths-ce2': { d: 'nombres jusqu\'à 10 000, durées, périmètre, prix à virgule, multiplier et partager', debut: ['encadrer', 'paquets', 'problemes-ce2'], regles: ['encadrer', 'calcul-malin-ce2', 'problemes-ce2'], ex: [
    ['4 393 est entre quels milliers ?', 'entre 4 000 et 5 000', 'On regarde le chiffre des milliers : 4 000 < 4 393 < 5 000.'],
    ['La promenade commence à 15 h et finit à 17 h. Combien de temps dure-t-elle ?', '2 h', 'De 15 h à 17 h : 2 h. Rappel : 1 h = 60 min.'],
    ['Les côtés d\'un triangle mesurent 7 m, 6 m et 7 m. Quelle est la longueur de son tour ?', '20 m', 'On ajoute les 3 côtés : 7 + 6 + 7 = 20 m.'],
    ['42 élèves se mettent par équipes de 6. Combien d\'équipes peut-on former ?', '7', 'On cherche combien de fois 6 dans 42 : 7 × 6 = 42, donc 7 équipes.'],
    ['Comment écrit-on 18 euros et 50 centimes ?', '18,50 €', 'Après la virgule, on écrit toujours 2 chiffres pour les centimes.']] },
  'maths-cm1': { d: 'fractions, nombres décimaux, division, aires, durées et problèmes à étapes', debut: ['fractions', 'decimaux', 'pb-etapes-cm1'], regles: ['comparer-dec', 'division', 'perimetre'], ex: [
    ['Quel nombre est le plus petit : 2,84 ou 2,2 ?', '2,2', 'Écris-les avec autant de chiffres après la virgule : 2,20 et 2,84, puis compare.'],
    ['Le spectacle commence à 18 h 40 et dure 1 h 45 min. À quelle heure finit-il ?', '20 h 25', 'On ajoute d\'abord les heures, puis les minutes ; 60 minutes font une heure.'],
    ['Calcule 1,5 × 3.', '4,5', '1,5 = 15 dixièmes. 15 × 3 = 45 dixièmes, c\'est-à-dire 4,5.'],
    ['Je suis un triangle : seulement 2 de mes côtés ont la même longueur, et je n\'ai pas d\'angle droit. Qui suis-je ?', 'un triangle isocèle', 'Isocèle veut dire que deux côtés ont la même longueur.'],
    ['Une classe de 24 élèves part en sortie. Le car coûte 240 € et l\'entrée du musée coûte 5 € par élève. Combien coûte la sortie en tout ?', '360 €', 'Les entrées : 24 × 5 = 120 €. Avec le car : 240 + 120 = 360 €.']] },
  'maths-cm2': { d: 'proportionnalité, pourcentages, fractions, aires, angles et problèmes de tarifs', debut: ['fraction-de', 'proportion', 'pourcentages'], regles: ['proportion', 'arrondir', 'aires'], ex: [
    ['5 bouteilles contiennent 25 litres. Combien pour 50 bouteilles ?', '250 litres', '50 bouteilles, c\'est 10 fois plus que 5, donc 10 × 25 = 250 litres.'],
    ['Combien font 20 % de 120 ?', '24', '20 %, c\'est un cinquième : 120 ÷ 5 = 24.'],
    ['30,6 ÷ 9 = ?', '3,4', 'On vérifie en multipliant : 3,4 × 9 = 30,6.'],
    ['Un film commence à 15 h 45 et dure 100 min. À quelle heure finit-il ?', '17 h 25', '100 min = 1 h 40 min. 15 h 45 + 1 h = 16 h 45, puis + 40 min = 17 h 25.'],
    ['Un taxi coûte 2 € au départ, puis 2 € par kilomètre. Le trajet a coûté 10 €. Combien de kilomètres a-t-on parcourus ?', '4 km', 'On enlève le prix de départ : 10 − 2 = 8 €. Puis 8 ÷ 2 = 4 km.']] },
  'francais-cp': { d: 'lettres, sons, syllabes, premiers mots, petites phrases et accents', debut: ['lettres', 'sons', 'syllabes'], regles: ['lettres', 'phrase-ecrite', 'pluriel-cp'], ex: [
    ['Quel son entends-tu au début de « nez » ?', 'n', '« nez » commence par « n ».'],
    ['Quel est le contraire de « blanc » ?', 'noir', 'Le contraire de « blanc », c\'est « noir ».'],
    ['Lequel n\'est pas un vêtement : le pantalon, le vélo, l\'écharpe ou la robe ?', 'le vélo', 'Le vélo n\'est pas un vêtement : c\'est un moyen de transport.'],
    ['« Le bébé pleure, car il a faim. » Pourquoi le bébé pleure-t-il ?', 'car il a faim', 'La réponse est écrite dans le texte.'],
    ['Quelle phrase dit le contraire de « Tom joue au ballon. » ?', 'Tom ne joue pas au ballon.', 'Pour dire non, on met « ne » (ou « n\' ») avant le verbe et « pas » après.']] },
  'francais-ce1': { d: 'présent, futur, imparfait, pluriel des noms, sujet du verbe et lecture', debut: ['sons-ce1', 'genre', 'present-ce1'], regles: ['sons-ce1', 'pluriel-ce1', 'sujet-ce1'], ex: [
    ['« un poi…on » : quelles lettres manquent, s ou ss ?', 'ss', 'Entre deux voyelles, il faut ss pour faire le son [s] : poisson.'],
    ['un nez → des … Comment s\'écrit le nom au pluriel ?', 'nez', 'Le mot « nez » finit par z : il ne change pas.'],
    ['« Ce matin, papa prépare le petit déjeuner. » Qui fait l\'action ?', 'papa', 'Le sujet répond à la question « Qui est-ce qui fait l\'action ? ».'],
    ['« Demain, je jouerai au football. » Est-ce le passé, le présent ou le futur ?', 'le futur', 'Demain : ce n\'est pas encore arrivé.'],
    ['chau… : quelle lettre muette faut-il écrire à la fin ?', 'd', 'Au féminin, on entend le d : chaude. Donc chaud.']] },
  'francais-ce2': { d: 'imparfait, futur, passé composé, homophones a/à et et/est, accords et vocabulaire', debut: ['accord-verbe', 'homophones-ce2', 'imparfait-ce2'], regles: ['homophones-ce2', 'accord-verbe', 'passe-compose-ce2'], ex: [
    ['Les enfants … fini leurs devoirs : on ou ont ?', 'ont', 'On peut dire « avaient » : c\'est le verbe avoir, ont.'],
    ['les pommes … (vert) : comment écrit-on l\'adjectif ?', 'vertes', '« les pommes » est au féminin pluriel : l\'adjectif s\'accorde.'],
    ['Quel est le féminin de « un vendeur » ?', 'une vendeuse', '-eur devient souvent -euse.'],
    ['Quel verbe veut dire « faire à nouveau » ?', 'refaire', 'Le préfixe re- veut dire « encore une fois ».'],
    ['« Nous faisons » : quel est l\'infinitif de ce verbe ?', 'faire', 'L\'infinitif est le nom du verbe : « nous faisons » vient du verbe « faire ».']] },
  'francais-cm1': { d: 'conjugaison, homophones, accords, nature des mots, sujet et compléments', debut: ['present', 'homophones', 'accords'], regles: ['homophones', 'pp-etre', 'sujet'], ex: [
    ['Rouge … vert ? ou ou où ?', 'ou', 'On peut dire « ou bien » : Rouge ou bien vert ?'],
    ['Mes cousines sont (sortir) … : comment écrit-on le participe passé ?', 'sorties', 'Avec être, le participe passé s\'accorde avec le sujet : mes cousines, féminin pluriel.'],
    ['Demain, il (appeler) … sa grand-mère.', 'appellera', 'Au futur aussi, appeler double le l : il appellera.'],
    ['Mets à la forme négative : « Tu as répondu à la question. »', 'Tu n\'as pas répondu à la question.', 'Au passé composé, la négation entoure l\'auxiliaire (as).'],
    ['« Sous le pont coule une rivière. » Quel est le sujet du verbe « coule » ?', 'une rivière', 'Qui est-ce qui coule ? Une rivière : ici, le sujet est placé après le verbe.']] },
  'francais-cm2': { d: 'passé simple, plus-que-parfait, participe passé, fonctions et phrase complexe', debut: ['temps', 'homophones-cm2', 'participe'], regles: ['participe', 'phrase-complexe', 'plus-que-parfait'], ex: [
    ['Il (regarder) … au passé simple.', 'regarda', 'Verbes en -er au passé simple : il -a, ils -èrent.'],
    ['Ma tante est (partir) … : comment écrit-on le participe passé ?', 'partie', 'Avec être : accord avec « ma tante » (féminin singulier).'],
    ['Lucie (entendre) … un bruit étrange, au plus-que-parfait.', 'avait entendu', 'Auxiliaire avoir à l\'imparfait + participe passé.'],
    ['« Le garçon qui court est mon frère. » Phrase simple ou complexe ?', 'complexe', 'Verbes conjugués : court, est. Plusieurs verbes conjugués : la phrase est complexe.'],
    ['« On a mangé une tarte aux pommes. » Quel est le complément du nom ?', 'aux pommes', '« aux pommes » complète le nom « tarte ».']] },
  'anglais-cp': { d: 'couleurs, nombres, animaux, corps, famille et premières phrases à écouter', debut: ['colors', 'numbers', 'hello'], regles: ['hello', 'big-small', 'where-is-cp'], ex: [
    ['L\'enfant entend « Point to the cat. » Quel animal touche-t-il ?', 'le chat', '« cat » veut dire chat.'],
    ['What colour is the rose? (une rose rouge)', 'It\'s red.', 'red = rouge.'],
    ['« Where do you live? » Que répondre ?', 'I live in Lille.', 'Où habites-tu ? — J\'habite à Lille.'],
    ['L\'enfant entend « Touch the big rabbit. » Le grand ou le petit lapin ?', 'le grand', 'big = grand, small = petit.'],
    ['L\'enfant entend « The teddy bear is in the box. » Où est l\'ours en peluche ?', 'dans la boîte', 'in = dans.']] },
  'anglais-ce1': { d: 'nombres jusqu\'à 20, maison, jouets, météo, date et phrases avec I like', debut: ['numbers-20', 'actions', 'likes-ce1'], regles: ['likes-ce1', 'date-ce1', 'left-right-ce1'], ex: [
    ['L\'enfant entend « Simon says: touch your nose! » Que fait-il ?', 'il touche son nez', 'Touch your nose! = Touche ton nez !'],
    ['L\'enfant entend « I like apples. » Est-ce que la personne aime les pommes ?', 'oui', 'I like = j\'aime, I don\'t like = je n\'aime pas.'],
    ['What\'s the weather like? (un orage)', 'It\'s stormy.', 'Il y a de l\'orage.'],
    ['L\'enfant entend « Today is Monday, the fifth of March. » Quelle est la date ?', 'lundi 5 mars', 'Monday = lundi, the fifth = le 5, March = mars.'],
    ['How many balls? (18 ballons)', 'Eighteen balls.', 'eighteen = 18.']] },
  'anglais-ce2': { d: 'lire ses premiers mots, nature, sports, métiers, l\'heure et petites devinettes', debut: ['read-toys', 'numbers-50', 'read-sentences'], regles: ['clock-ce2', 'read-house', 'small-talk-ce2'], ex: [
    ['Comment dit-on « cerf-volant » : puzzle, kite, bike ou train ?', 'kite', 'cerf-volant = kite'],
    ['« My favourite colour is blue. » Que veut dire cette phrase ?', 'Ma couleur préférée est le bleu.', 'favourite = préféré, colour = couleur.'],
    ['« I\'m yellow and black. I can fly. I make honey. Who am I? »', 'a bee (une abeille)', 'Je suis jaune et noire, je sais voler, je fais du miel.'],
    ['« How many sisters have you got? » Que répondre quand on n\'a pas de sœur ?', 'I haven\'t got a sister.', 'La question veut dire : combien de sœurs as-tu ?'],
    ['L\'enfant entend « It\'s half past eleven. » Quelle heure est-il ?', '11 h 30', 'half past = et demie.']] },
  'anglais-cm1': { d: 'jours, mois, nombres jusqu\'à 100, se présenter, décrire et demander poliment', debut: ['days', 'phrases', 'about-me'], regles: ['my-his-her', 'present-cm1', 'this-that-cm1'], ex: [
    ['Comment dit-on « Désolé, je suis en retard. » en anglais ?', 'Sorry, I\'m late.', 'late = en retard.'],
    ['Lucy has got a bike. It\'s … bike. (my, your, his ou her)', 'her', 'Lucy est une fille : her (son, sa, ses à elle).'],
    ['My friend … apples. (like ou likes)', 'likes', 'Avec he, she ou une seule personne, le verbe prend un s.'],
    ['Can I have a … of water, please? (chair, knife ou glass)', 'glass', 'A glass of water = un verre d\'eau.'],
    ['There … four cats. (is ou are)', 'are', 'Il y a plusieurs chats : there are.']] },
  'anglais-cm2': { d: 'verbes be et have got, questions, heure, prix, chemin et phrases au passé', debut: ['to-be', 'have-got', 'questions'], regles: ['questions', 'present-continuous', 'must'], ex: [
    ['… much is this book? — It\'s five pounds. (Who, How ou What)', 'How', 'How much = combien, pour un prix.'],
    ['You … shout in the library. (must ou mustn\'t)', 'mustn\'t', 'C\'est interdit : mustn\'t.'],
    ['Yesterday, I … at home. (was ou were)', 'was', 'Avec I, he, she, it : was.'],
    ['1:30 : What time is it?', 'It\'s half past one.', 'half past one = une heure et demie.'],
    ['I\'m from Ireland. I\'m …', 'Irish', 'En anglais, la nationalité prend une majuscule.']] },
  'sciences-cp': { d: 'vivant ou non, cinq sens, saisons, animaux, matériaux et corps', debut: ['vivant', 'sens', 'saisons'], regles: ['vivant', 'eau-cp', 'petites-betes'], ex: [
    ['En hiver, les journées sont-elles plus courtes ou plus longues qu\'en été ?', 'plus courtes', 'En hiver, le Soleil se lève tard et se couche tôt.'],
    ['Avec quoi fabrique-t-on le fromage ?', 'avec le lait de la vache', 'On fait cailler le lait, puis on le laisse mûrir. Le lait de chèvre ou de brebis convient aussi.'],
    ['Combien de pattes a la mouche ?', '6', 'Elle a 6 pattes : c\'est un insecte.'],
    ['Quelle articulation permet de plier le bras ?', 'le coude', 'Le coude relie le bras et l\'avant-bras.'],
    ['Comment s\'appelle le petit de la cane ?', 'le caneton', 'Le petit de la cane, c\'est le caneton.']] },
  'sciences-ce1': { d: 'animaux et plantes, alimentation, solide ou liquide, électricité et santé', debut: ['cycles', 'etats', 'aliments'], regles: ['etats', 'regimes-ce1', 'circuit-ce1'], ex: [
    ['Une plante qui a soif a des feuilles… comment ?', 'molles et tombantes', 'Arrosée, elle se redresse en quelques heures.'],
    ['Le cerf est-il herbivore, carnivore ou omnivore ?', 'herbivore', 'Le cerf mange des feuilles et de l\'herbe.'],
    ['Une feuille d\'aluminium placée dans le circuit laisse-t-elle passer le courant ?', 'oui, c\'est un conducteur', 'L\'aluminium est un métal : il conduit le courant.'],
    ['Comment s\'appelle la partie de la dent que l\'on voit ?', 'la couronne', 'La couronne est la partie visible, recouverte d\'émail.'],
    ['On ne voit pas l\'air. Comment savoir qu\'il est là ?', 'on sent le vent, on voit les feuilles bouger', 'L\'air est invisible, mais on remarque ses effets.']] },
  'sciences-ce2': { d: 'squelette, dents, météo, ombres, chaînes alimentaires et vie des plantes', debut: ['squelette', 'dents', 'chaines-ce2'], regles: ['dents', 'ombres', 'chaines-ce2'], ex: [
    ['Qu\'est-ce qui fait bouger les os ?', 'les muscles', 'Les muscles se contractent et tirent sur les os.'],
    ['Comment la lumière se déplace-t-elle ?', 'en ligne droite', 'C\'est pourquoi l\'ombre a la forme de l\'objet.'],
    ['Le poussin ressemble-t-il déjà à la poule adulte ?', 'oui, il grandit sans se transformer', 'Le poussin a déjà la forme générale de l\'adulte, contrairement à la chenille ou au têtard.'],
    ['On transvase 1 L d\'eau dans deux bouteilles. Combien d\'eau y a-t-il en tout ?', 'toujours 1 L', 'Partager l\'eau ne change pas sa quantité totale.'],
    ['Que se passe-t-il quand on pousse le piston d\'une seringue vide et bouchée ?', 'il s\'enfonce un peu, puis l\'air résiste', 'On peut comprimer l\'air : il prend moins de place, mais il résiste.']] },
  'sciences-cm1': { d: 'cycle de l\'eau, planètes, corps humain, classification et mélanges', debut: ['eau', 'corps', 'classification'], regles: ['classification', 'melanges', 'phases-lune'], ex: [
    ['L\'eau de la mer s\'évapore, puis que devient-elle ?', 'elle forme des nuages', 'Évaporation, condensation en nuages, pluie, rivières, mer : c\'est le cycle de l\'eau.'],
    ['Il a des écailles et une carapace. Mammifère, oiseau, poisson ou reptile ?', 'un reptile', 'C\'est le cas de la tortue.'],
    ['Du sirop dans de l\'eau : mélange homogène ou hétérogène ?', 'homogène', 'Le sirop se répartit partout : on ne distingue plus deux parties.'],
    ['On rapproche l\'objet de la lampe. Que fait son ombre sur le mur ?', 'elle grandit', 'Plus l\'objet est près de la source, plus il cache de lumière.'],
    ['Combien d\'os environ y a-t-il dans le squelette d\'un adulte ?', 'un peu plus de 200', 'Un adulte a environ 206 os.']] },
  'sciences-cm2': { d: 'énergies, volcans, écosystèmes, digestion, électricité et climat', debut: ['energies', 'changements-etat', 'digestion'], regles: ['energies', 'changements-etat', 'digestion'], ex: [
    ['Laquelle de ces énergies n\'est pas renouvelable : l\'eau des rivières, le vent ou le gaz naturel ?', 'le gaz naturel', 'Son stock est limité, il s\'épuise.'],
    ['La fonte des neiges, au printemps, est-elle une fusion ou une solidification ?', 'une fusion', 'L\'eau passe de l\'état solide à l\'état liquide.'],
    ['Pourquoi met-on les aliments au réfrigérateur ?', 'le froid ralentit les microbes', 'Les microbes se multiplient beaucoup moins vite au froid.'],
    ['Dans quel ordre les aliments passent-ils dans le corps ?', 'bouche, œsophage, estomac, intestin grêle, gros intestin', 'C\'est le trajet du tube digestif.'],
    ['Quel appareil transforme l\'électricité surtout en mouvement ?', 'un moteur', 'Le moteur fait tourner un axe : ventilateur, voiture électrique…']] }
};
const e = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/* espaces insécables dans les exemples : pas de « ? » seul en début de ligne, pas de nombre ni de mesure coupés en deux */
const ins = s => e(s).replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (?=\d{3}\b)/g, '$1\u00a0').replace(/(\d) (?=(€|%|cm|km|kg|min|m|g|h|L)(?![\wÀ-ÿ]))/g, '$1\u00a0');
const att = s => e(s).replace(/"/g, '&quot;');
/* charge les jeux et les règles sans navigateur : les fichiers du site ne font que remplir window.MATIERE et window.PLUS */
function charger(site) {
  const faux = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : faux(), set: () => true, apply: () => faux() });
  const w = { document: faux(), location: { search: '', hash: '' }, navigator: {}, localStorage: { getItem: () => null, setItem() {} }, setTimeout() {}, console }; w.window = w;
  vm.createContext(w);
  for (const f of [site, 'plus']) vm.runInContext(fs.readFileSync(path.join(RACINE, site, 'js', f + '.js'), 'utf8'), w);
  return { jeux: w.MATIERE.ateliers, plus: w.PLUS };
}
const ORG = { '@type': 'Organization', '@id': 'https://jeux.wagramconseil.fr/#wagram-jeux', name: 'Wagram Jeux', url: 'https://jeux.wagramconseil.fr/nos-jeux.html' };
const CSS = `<style id="pc-css">.pc-jeux{list-style:none;padding:0;display:grid;gap:8px 18px;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr))}.pc-jeux a{font-weight:700}.pc-jeux span{display:block;font-size:.92em}.pc-ex li{margin:0 0 12px}.pc-ex b{white-space:normal}</style>`;
const pas = [];
for (const [id, P] of Object.entries(PAGES)) {
  const [site, c] = id.split('-'), C = c.toUpperCase(), nom = NOM[site], de = site === 'anglais' ? 'd\'' : 'de ', f = path.join(RACINE, site, id + '.html');
  const { jeux, plus } = charger(site), avant = fs.readFileSync(f, 'utf8');
  const liste = jeux.filter(a => a.niv === C && !/^(noel|hiver|christmas|read-christmas)/.test(a.id)); /* sans les jeux de saison */
  const jeu = x => { const a = liste.find(y => y.id === x); if (!a) throw new Error(`${id} : jeu « ${x} » introuvable`); return a; };
  const lien = a => `<a href="./?jeu=${a.id}#${c}">${e(a.titre)}</a>`;
  let h = avant;
  const entre = (deb, fin, txt) => { const i = h.indexOf(deb), j = h.indexOf(fin, i + 1); if (i < 0 || j < 0) throw new Error(`${id} : repère absent (${deb})`); h = h.slice(0, i) + txt + h.slice(j); };
  /* programme : sans les « Nouveau (décembre 2026) : » qui dataient la page */
  const m = h.match(/<h2>Ce qu'on révise en [^<]+<\/h2>\s*<ul>([\s\S]*?)<\/ul>/); if (!m) throw new Error(id + ' : programme absent');
  const prog = [...m[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map(x => x[1].replace(/^(?:Nouveau|Aussi)[^:]*:\s*(.)/, (_, l) => l.toUpperCase()));
  const [a, b, d] = P.debut.map(jeu);
  const faq = [
    [`Par quels jeux commencer en ${C} ?`, `Commencez par ${lien(a)} et ${lien(b)}, puis essayez ${lien(d)}. Une partie compte le plus souvent 10 questions : une ou deux parties par jour suffisent pour prendre l'habitude.`],
    ['Faut-il créer un compte ?', 'Non. On joue tout de suite, sans inscription ni publicité, sur téléphone, tablette ou ordinateur. Les premières parties sont gratuites.'],
    ['L\'enfant peut-il jouer seul ?', 'Oui. La bonne réponse est validée automatiquement et l\'explication s\'affiche quand il se trompe ; la voix lit les consignes aux plus jeunes.']];
  entre('<h2>Ce qu\'on révise en', h.includes('<!--notions-->') ? '<!--notions-->' : '<h2>Les autres classes</h2>',
`<h2>Ce qu'on révise en ${C}</h2>
<ul>${prog.map(x => `<li>${x}</li>`).join('')}</ul>
<h2>Les ${liste.length} jeux ${de}${nom} du ${C}</h2>
<ul class="pc-jeux">
${liste.map(x => `<li>${lien(x)}${x.desc ? `<span>${e(x.desc)}</span>` : ''}</li>`).join('\n')}
</ul>
<h2>Exemples de questions, avec la réponse</h2>
<ol class="pc-ex">
${P.ex.map(([q, r, x]) => `<li>${ins(q)}<br><b>Réponse\u00a0: ${ins(r)}${/[.!?…]$/.test(r) ? '' : '.'}</b> ${ins(x)}</li>`).join('\n')}
</ol>
<h2>Trois règles à retenir en ${C}</h2>
${P.regles.map(x => { jeu(x); if (!plus[x]) throw new Error(`${id} : règle « ${x} » absente`); return `<h3>${e(jeu(x).titre)}</h3>\n${plus[x].trim()}`; }).join('\n')}
<h2>Questions des parents</h2>
${faq.map(([q, r]) => `<h3>${e(q)}</h3><p>${r}</p>`).join('')}
`);
  /* en-tête : description, image de partage, données structurées */
  const desc = `${liste.length} jeux ${de}${nom} pour le ${C} : ${P.d}. Avec exemples corrigés, sans inscription.`, url = `https://${site}.wagramconseil.fr/${id}.html`;
  if (desc.length > 165) throw new Error(`${id} : description trop longue (${desc.length})`);
  h = h.replace(/(<meta name="description" content=")[^"]*/, (_, x) => x + att(desc)).replace(/(<meta property="og:description" content=")[^"]*/, (_, x) => x + att(desc));
  if (!h.includes('og:image')) h = h.replace(/(<meta property="og:type"[^>]*>)/, `$1\n<meta property="og:image" content="https://${site}.wagramconseil.fr/og.jpg">\n<meta name="twitter:card" content="summary_large_image">`);
  h = h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, (s) => {
    const j = JSON.parse(s.replace(/^<[^>]+>|<\/script>$/g, '')), g = t => j['@graph'].find(x => x['@type'] === t), nu = x => x.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    Object.assign(g('LearningResource'), { description: desc, teaches: prog.map(nu), publisher: ORG });
    g('FAQPage').mainEntity = faq.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: nu(r) } }));
    return `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`;
  });
  h = h.replace(/<style id="pc-css">[\s\S]*?<\/style>\n?/, '').replace('</head>', CSS + '\n</head>');
  if (!h.includes(url)) throw new Error(id + ' : adresse canonique absente');
  if (h !== avant) { pas.push(id); if (!VERIF) fs.writeFileSync(f, h); }
}
if (VERIF && pas.length) { console.error('Pages pas à jour : ' + pas.join(', ') + '\nLancer node outils/pages-classe.mjs'); process.exit(1); }
console.log(VERIF ? 'pages par classe à jour : OK' : `${pas.length} page(s) mise(s) à jour`);
