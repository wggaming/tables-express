/* Les jeux doivent marcher sur un iPad resté à iPadOS 15 (Safari 15). Vérifie tous les scripts et feuilles de style du dossier courant, sans navigateur :
   syntaxe récente (?., ??, champs de classe…), script placé dans un simple bloc { } (Safari 15 y perd les const : panne du 24/12/2026), fonctions et CSS absents de Safari 15.
   Usage, à la racine du site : npm install --no-save acorn, puis node outils/vieux-safari.mjs */
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { execSync } from 'child_process';
const besoin = n => { for (const d of [process.cwd() + '/', execSync('npm root -g').toString().trim() + '/']) try { return createRequire(d)(n); } catch (e) { /* on essaie ailleurs */ } throw new Error('npm install --no-save ' + n); };
const acorn = besoin('acorn'), ko = [];
const fichiers = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => /^(\.|node_modules$|test$|outils$|worker$|automatisation$|insta$)/.test(e.name) ? [] : e.isDirectory() ? fichiers(path.join(d, e.name)) : /\.(js|html|css)$/.test(e.name) ? [path.join(d, e.name)] : []);
const RECENT = [[/\.at\(-?\d*\)/, '.at()'], [/\bstructuredClone\(/, 'structuredClone'], [/\bObject\.hasOwn\(/, 'Object.hasOwn'], [/\.findLast(Index)?\(/, 'findLast'], [/\.(toSorted|toReversed|toSpliced)\(/, 'toSorted…'], [/\/[^/\n]*\(\?<[=!]/, 'expression régulière (?<= )']];
function script(s, ou) {
  let a; try { a = acorn.parse(s, { ecmaVersion: 2019, sourceType: 'script' }); } catch (e) { ko.push(`${ou} : ${e.message}, syntaxe trop récente`); return; }
  if (a.body.some(n => n.type === 'BlockStatement' && n.body.some(x => x.type === 'FunctionDeclaration'))) ko.push(`${ou} : script dans un simple bloc { }, écrire (function () { … })()`);
  const nu = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '');
  RECENT.forEach(([r, n]) => { if (r.test(nu)) ko.push(`${ou} : ${n} n'existe pas dans Safari 15`); });
  if (/new ResizeObserver\(/.test(nu) && !/ResizeObserver['"]?\s*(in window|\)|&&|\?)/.test(nu)) ko.push(`${ou} : ResizeObserver sans repli`);
}
function css(s, ou) {
  s = s.replace(/\/\*[\s\S]*?\*\//g, '');
  if (/@container/.test(s)) ko.push(`${ou} : @container sans effet dans Safari 15`);
  /* color-mix() : la ligne entière est ignorée par Safari 15. Une zone à colorier (fill) doit donc avoir une couleur simple juste avant. */
  for (const m of s.matchAll(/\{([^{}]*)\}/g)) { const i = m[1].search(/(^|[;\s])fill\s*:\s*color-mix/); if (i >= 0 && !/(^|[;\s])fill\s*:/.test(m[1].slice(0, i))) ko.push(`${ou} : fill en color-mix() sans couleur de secours (${m[1].trim().slice(0, 60)})`); }
}
const l = fichiers('.');
for (const f of l) {
  const s = fs.readFileSync(f, 'utf8');
  if (f.endsWith('.js')) script(s, f); else if (f.endsWith('.css')) css(s, f);
  else {
    let i = 0; for (const m of s.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) { i++; if (!/type=["'](?!text\/javascript|module)/.test(m[1])) script(m[2], `${f} (script ${i})`); }
    for (const m of s.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) css(m[1], f);
  }
}
if (ko.length) { console.error(ko.join('\n')); process.exit(1); }
console.log(`${l.length} fichiers lisibles par Safari 15 : OK`);
