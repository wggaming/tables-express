// Relecture « zéro faute » (07/12/2026) : typographie du texte visible de toutes les pages et fautes déjà corrigées.
// node test/textes.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const dir = path.join(__dirname, '..');
const visible = s => s.replace(/<(\w+) [^>]*(?:data-f|class="js-[\w-]+")[^>]*><\/\1>/g, 'X') // champs remplis par le script (délai, prix, mail)
  .replace(/<(script|style)[^>]*>[^]*?<\/\1>/g, ' ').replace(/<\/?(?:a|b|em|strong|span|i|small|code|abbr)\b[^>]*>/g, '').replace(/<[^>]+>/g, ' ')
  .replace(/&#x27;|&#39;/g, '\'').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/[ \t ]+/g, ' ');
let n = 0; const fautes = [];
const REGLES = [
  [/(?<!\b(?:av|env|etc|J\.-C|St|Jr|B\.V|Inc|www|jeux|wagramconseil))\. [a-zà-ÿ]/, 'minuscule après un point'],
  [/\b([a-zà-ÿ]{2,}) \1\b/i, 'mot répété'],
  [/[\p{L}\d] [,.](?![\d.])/u, 'espace avant la virgule ou le point'],
  [/\([^()]*\([^()]*\)\)/, 'parenthèses imbriquées'],
  [/Le piège : [A-Z]/, 'majuscule après les deux-points'],
  [/\b(?:mes|ses|nos) fils\b/i, 'le site est fait pour des filles'],
  [/Championne? (?:des tables|du calcul)/, 'titre de fin genré (garçons et filles jouent)'],
  [/\b(?:0|1),\d+ (?:secondes|minutes|heures)\b/, 'singulier sous 2']
];
fs.readdirSync(dir).filter(f => f.endsWith('.html')).forEach(f => {
  const brut = fs.readFileSync(path.join(dir, f), 'utf8');
  const t = /lang="en/.test(brut) ? '' : visible(brut);
  // les textes des scripts (messages du jeu) sont relus aussi
  const js = (brut.match(/<script(?![^>]*ld\+json)[^>]*>[^]*?<\/script>/g) || []).join('\n').match(/'(?:[^'\\\n]|\\.)*'/g) || [];
  [t].concat(js.map(x => x.slice(1, -1).replace(/\\'/g, '\''))).forEach(x => REGLES.forEach(([re, msg]) => {
    n++; const m = x.match(re); if (m && !/^(et et|nous nous|vous vous)$/i.test(m[0])) fautes.push(f + ' : ' + msg + ' → « ' + x.slice(Math.max(0, m.index - 30), m.index + 30) + ' »');
  }));
});
// la fiche à imprimer accorde « table » au nombre de tables choisies
const ok = /t\.length>1\?'tables':'table'/.test(fs.readFileSync(path.join(dir, 'tables-de-multiplication-a-imprimer.html'), 'utf8'));
assert(ok, '« (table de 7) » au singulier sur la fiche à imprimer');
assert.deepStrictEqual(fautes, [], 'fautes :\n' + fautes.join('\n'));
console.log('textes OK', n, 'vérifications');
