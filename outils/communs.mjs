/* Fichiers communs à nos 8 sites de jeux : une seule source, des copies (24/12/2026).
   On modifie le fichier dans son dépôt d'origine (« de »), on le recopie, puis on fusionne d'abord le dépôt d'origine.
     node outils/communs.mjs copier              recopie vers les dépôts voisins (../maths, ../francais…)
     node outils/communs.mjs verifier <dépôt>    dans le dépôt : compare ses copies à la source en ligne (GitHub, branche main) */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const MATIERES = ['maths', 'francais', 'anglais', 'sciences'], AUTRES = ['dictee', 'geographie', 'histoire'], SEPT = [...MATIERES, ...AUTRES];
export const COMMUNS = [
  { de: 'tables-express', vers: SEPT, f: ['sauvegarde.js', 'qr.js', 'suggestion.js', 'ecran-accueil.js', 'wagram.css', 'wagram-jeux.svg'] },
  { de: 'tables-express', vers: ['geographie', 'histoire'], f: ['veille.js'] },
  { de: 'maths', vers: SEPT, f: ['js/fidelite.js', 'js/bilan.js'] },
  { de: 'maths', vers: MATIERES, f: ['js/commun.js', 'js/moteur.js', 'jeux.css', 'test/jouer.mjs', 'test/textes-classe.mjs', 'test/seance.mjs', 'test/test.mjs'] },
  { de: 'geographie', vers: ['dictee', 'histoire'], f: ['js/serie.js'] },
  { de: 'geographie', vers: ['histoire'], f: ['js/commun.js'] }
];
const [action, depot] = process.argv.slice(2);
if (action === 'copier') {
  const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
  for (const { de, vers, f } of COMMUNS) for (const v of vers) if (v !== de) for (const x of f) {
    const s = path.join(racine, de, x), c = path.join(racine, v, x);
    if (fs.existsSync(path.join(racine, v)) && (!fs.existsSync(c) || fs.readFileSync(s, 'utf8') !== fs.readFileSync(c, 'utf8'))) { fs.copyFileSync(s, c); console.log(`${de} → ${v} : ${x}`); }
  }
} else if (action === 'verifier') {
  const ko = [];
  await Promise.all(COMMUNS.filter(c => c.vers.includes(depot) && c.de !== depot).flatMap(({ de, f }) => f.map(async x => {
    const r = await fetch(`https://raw.githubusercontent.com/wggaming/${de}/main/${x}`);
    if (!r.ok) throw new Error(`${de}/${x} : ${r.status}`);
    if (await r.text() !== fs.readFileSync(x, 'utf8')) ko.push(`${x} est différent de sa source (dépôt ${de}).`);
  })));
  if (ko.length) { console.error(ko.join('\n') + '\nModifier la source, la recopier (node outils/communs.mjs copier, dépôt tables-express) et fusionner la source en premier.'); process.exit(1); }
  console.log('fichiers communs identiques à leur source : OK');
}
