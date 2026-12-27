/* Menu et pied de page communs aux 8 sites Wagram Jeux (26/12/2026) : écrits en HTML dans chaque page (liens lisibles par Google), depuis ce seul fichier.
     node outils/cadre.mjs            met à jour toutes les pages des 8 dépôts (rangés côte à côte)
     node outils/cadre.mjs verifier   dit seulement quelles pages ne sont pas à jour
   On ne modifie jamais ces blocs à la main dans une page. Ce qui est propre à une page (classes, liens de saison…) va entre <!-- wg:propre --> et <!-- /wg:propre -->, qui est conservé. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), VERIF = process.argv[2] === 'verifier';
const J = 'https://jeux.wagramconseil.fr/', u = s => `https://${s}.wagramconseil.fr/`;
/* m = couleur de la matière ; pont = phrase qui mène aux autres matières (parents) */
const SITES = {
  francais: { m: '#c8323a', pont: 'Découvrez aussi nos jeux de mathématiques et d\'anglais.' },
  maths: { m: '#5a3fe0', pont: 'Votre enfant peut aussi progresser en français, en anglais et en sciences.' },
  anglais: { m: '#1769c2', pont: 'Un seul Pass pour toutes les matières scolaires.' },
  sciences: { m: '#0b7a57', pont: 'Après les sciences, place aux maths et au français.' },
  dictee: { m: '#b4540a', pont: 'Pour aller plus loin que la dictée : nos jeux de français, de maths et d\'anglais.' },
  geographie: { m: '#0e7490', pont: 'Après la carte de France, essayez l\'histoire, les sciences et l\'anglais.' },
  histoire: { m: '#8a5a12', pont: 'Après la frise d\'histoire, essayez la géographie, le français et les sciences.' },
  'tables-express': { m: '#8a3fc4', pont: 'Après le calcul, essayez les problèmes de maths, le français et l\'anglais.' }
};
const RUB = [['accueil', J + 'nos-jeux.html', '🏠', 'Accueil', 'tous'], ['francais', u('francais'), '📖', 'Français'], ['maths', u('maths'), '🔢', 'Maths'], ['anglais', u('anglais'), '🇬🇧', 'Anglais'], ['sciences', u('sciences'), '🔬', 'Sciences']];
const AUTRES = [['tables', J, '✖️', 'Tables'], ['calcul', J + 'additions.html', '➕', 'Calcul'], ['dictee', u('dictee'), '✏️', 'Dictée'], ['geo', u('geographie'), '🧩', 'Régions'], ['carte', u('geographie') + 'france.html', '🗺️', 'Carte de France'], ['histoire', u('histoire'), '📜', 'Histoire']];
const CLE = { 'tables-express': 'tables', geographie: 'geo' };
const SANS = /^(404|bilan|frise|enseignants|merci|jeu|additions)\.html$/; /* pages techniques, redirections, et écrans de jeu sans menu (consigne : rien au-dessus d'un jeu) */
const LEGER = /^(acheter)\.html$/; /* page de paiement : pas de menu, pour ne pas distraire */
const track = n => ` onclick="window.track&amp;&amp;track('${n}')"`;
function ici(site, page) {
  if (site === 'tables-express') return page === 'index.html' || /^(table-de|tables-de|meilleurs|apprendre|vacances-de)/.test(page) ? 'tables' : /^calcul-/.test(page) ? 'calcul' : page === 'nos-jeux.html' ? 'accueil' : page === 'pass-famille.html' ? 'pass' : '';
  if (page === 'legal.html') return '';
  if (site === 'geographie' && page !== 'index.html') return page === 'france.html' ? 'carte' : 'geo';
  return CLE[site] || site;
}
const estAccueil = (site, page) => page === 'index.html' || ['nos-jeux.html', 'pass-famille.html', 'france.html'].includes(page);
function menu(site, page) {
  const k = ici(site, page), cur = x => x === k ? ` aria-current="${estAccueil(site, page) ? 'page' : 'true'}"` : '';
  const lien = ([id, h, e, t, w]) => `<a href="${h}" data-wg="${w || id}"${cur(id)}${track('barre-jeux-' + (w || id))}><i aria-hidden="true">${e}</i>${t}</a>`;
  return `<!-- wg:menu (outils/cadre.mjs, dépôt tables-express) -->
<nav class="wg-jeux" aria-label="Wagram Jeux" style="--m:${SITES[site].m}"><a class="wg-logo" href="${J}nos-jeux.html"${track('barre-logo')}><img src="/wagram-jeux.svg" width="131" height="22" alt="Wagram Jeux"></a><div class="wg-rub">${RUB.map(lien).join('')}<details class="wg-autres${AUTRES.some(a => a[0] === k) ? ' wg-ici' : ''}"><summary><i aria-hidden="true">🎲</i>Autres jeux</summary><div>${AUTRES.map(lien).join('')}</div></details></div><div class="wg-outils"></div><a class="wg-pass" href="${J}pass-famille.html" data-wg="pass"${cur('pass')}${track('barre-pass')}>Pass famille</a></nav>
<!-- /wg:menu -->`;
}
function pied(site, page, propre) {
  const k = ici(site, page), src = site === 'tables-express' ? 'jeux' : site;
  const lien = ([id, h, e, t]) => id === k ? '' : `<a href="${h}"${track('pied-jeux-' + id)}><span aria-hidden="true">${e}</span>${t}</a>`;
  const invite = k === 'pass' || /^(legal|acheter)/.test(page) ? '' : `
<div class="wg-invite"><p><b>${SITES[site].pont}</b> Le Pass famille ouvre toutes les matières, du CP au CM2, pour tous vos enfants.</p><a class="wg-btn" href="${J}pass-famille.html"${track('pied-pass')}>Découvrir le Pass famille</a></div>`;
  return `<!-- wg:pied (outils/cadre.mjs, dépôt tables-express) -->
<footer class="wg-pied" style="--m:${SITES[site].m}"${page === 'baby-sitter-en.html' ? ' lang="fr"' : ''}>
<!-- wg:propre -->${propre}<!-- /wg:propre -->${invite}
<nav class="wg-matieres" aria-label="Toutes les matières">${RUB.slice(1).concat(AUTRES).map(lien).join('')}</nav>
<div class="wg-marque"><img src="/wagram-jeux.svg" width="155" height="26" loading="lazy" alt="Wagram Jeux"><p>Tous les jeux éducatifs pour apprendre en s'amusant.<br>Créés par un papa pour les devoirs de ses filles. Sans publicité, sans abonnement, rien à installer.</p></div>
<p class="wg-legal"><a href="${J}parents.html?src=${src}">Espace parents</a> · <a href="${J}pass-famille.html">Pass famille</a> · <a href="legal.html">Mentions légales</a> · <a href="legal.html#cgv">Conditions de vente</a> · <a href="legal.html#confidentialite">Confidentialité</a> · <a href="mailto:matthieu@wagramconseil.fr">Contact</a><br>Édité par <a href="https://wagramconseil.fr/">Wagram Conseil</a></p>
</footer>
<!-- /wg:pied -->`;
}
/* premier passage : ce qui est propre à la page dans l'ancien pied (le reste est maintenant commun) */
function garder(ancien) {
  let t = ancien.replace(/^<footer[^>]*>|<\/footer>$/g, '').trim();
  if (/© 2026 WG Conseil|^Édité par/.test(t)) return '';
  t = t.replace(/<br>\s*Édité par[\s\S]*$/, '')
    .replace(/<p>[^\n]*Nos jeux pour réviser[^\n]*<\/p>/, '').replace(/(<br>)?Nos autres jeux pour réviser[^\n]*\n?/, '')
    .replace(/<br><a href="legal\.html">[^\n]*(Contact<\/a>)?\n?/, '\n').replace(/<a href="\.\/">Toutes les dictées<\/a>[^\n]*/, '<p><a href="./">Toutes les dictées</a></p>')
    .replace(/ · <a href="legal\.html">[^<]*<\/a>( · Édité par <a href="https:\/\/wagramconseil\.fr\/">Wagram Conseil<\/a>)?/g, '').replace(/ · Édité par <a href="https:\/\/wagramconseil\.fr\/">Wagram Conseil<\/a>/, '')
    .replace(/ · Un site <a href="https:\/\/wagramconseil\.fr">Wagram Conseil<\/a>/, '').replace(/<br>Fait par un papa[^\n]*\n?/, '').replace(/<p>Des jeux créés par un papa[^\n]*<\/p>/, '').replace(/<p><a href="https:\/\/jeux\.wagramconseil\.fr\/nos-jeux\.html">Tous nos jeux<\/a><\/p>/, '');
  return t.trim();
}
const ko = [];
for (const site of Object.keys(SITES)) {
  const d = path.join(RACINE, site); if (!fs.existsSync(d)) continue;
  for (const page of fs.readdirSync(d).filter(f => f.endsWith('.html') && !SANS.test(f)).sort()) {
    const f = path.join(d, page), avant = fs.readFileSync(f, 'utf8'); let s = avant;
    if (!LEGER.test(page)) {
      const m = () => menu(site, page);
      if (s.includes('<!-- wg:menu')) s = s.replace(/<!-- wg:menu[\s\S]*?<!-- \/wg:menu -->/, m);
      else if (s.includes('<nav class="wg-jeux"')) s = s.replace(/(<!-- Barre commune[^\n]*-->\s*)?<nav class="wg-jeux"[\s\S]*?<\/nav>(\s*<style>\.wg-jeux\{[\s\S]*?<\/style>)?/, m);
      else s = s.replace(/<body[^>]*>/, b => b + '\n' + m());
    }
    if (s.includes('<!-- wg:pied')) s = s.replace(/<!-- wg:pied[\s\S]*?<!-- \/wg:pied -->/, b => pied(site, page, (b.match(/<!-- wg:propre -->([\s\S]*?)<!-- \/wg:propre -->/) || [, ''])[1]));
    else if (/<footer[\s\S]*?<\/footer>/.test(s)) s = s.replace(/<footer[\s\S]*?<\/footer>/, b => pied(site, page, garder(b)));
    else if (page === 'parents.html') s = s.replace('</main>', () => '</main>\n' + pied(site, page, ''));
    else s = s.replace(/<\/body>/, () => pied(site, page, '') + '\n</body>');
    /* repère principal pour les lecteurs d'écran : tout ce qui est entre le menu et le pied (27/12/2026) */
    if (!/<main[\s>]/.test(s) && s.includes('<!-- /wg:menu -->')) s = s.replace(/(<!-- \/wg:menu -->)([\s\S]*?)(<!-- wg:pied)/, (tout, a, corps, z) => {
      const ouvertes = t => (t.match(/<(div|section|article)[\s>]/g) || []).length - (t.match(/<\/(div|section|article)>/g) || []).length;
      if (!ouvertes(corps)) return a + '\n<main>' + corps + '</main>\n' + z;
      /* le pied est dans un bloc ouvert juste après le menu (.wrap) : le repère va dedans, sinon le bloc serait coupé */
      const m = corps.match(/^\s*<div[^>]*>/);
      return m && ouvertes(corps) === 1 ? a + m[0] + '\n<main class="wg-main">' + corps.slice(m[0].length) + '</main>\n' + z : tout;
    });
    if (!s.includes('href="/wagram.css"')) s = s.replace('</head>', '<link rel="stylesheet" href="/wagram.css">\n</head>');
    if (!s.includes('og:site_name') && /property="og:title"/.test(s)) s = s.replace(/<meta property="og:title"/, x => '<meta property="og:site_name" content="Wagram Jeux">\n' + x);
    if (page === 'legal.html' && !s.includes('id="confidentialite"')) s = s.replace(/<(h[12])>(\s*Confidentialité)/, '<$1 id="confidentialite">$2');
    if (s !== avant) { ko.push(site + '/' + page); if (!VERIF) fs.writeFileSync(f, s); }
  }
}
console.log(ko.length ? ko.length + (VERIF ? ' pages pas à jour :\n' + ko.join('\n') : ' pages mises à jour') : 'menu et pied de page : tout est à jour');
if (VERIF && ko.length) process.exit(1);
