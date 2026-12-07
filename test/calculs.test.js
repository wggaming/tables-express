// Relecture « zéro faute » (07/12/2026) : tous les calculs écrits dans les pages sont justes.
// Repère chaque chaîne « 4 × 7 = 2 × 14 = 28 », « 13 − 5 = 13 − 3 − 2 = 8 », « 56 ÷ 7 = 8 » et vérifie que tous les membres sont égaux.
// node test/calculs.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const dir = path.join(__dirname, '..');
let n = 0, faux = [];
const texte = s => s.replace(/<script[^>]*type="application\/ld\+json"[^>]*>/g, ' ').replace(/<(script|style)[^>]*>[^]*?<\/\1>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;|&thinsp;|&#8239;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/[  ]/g, ' ');
const NB = '\\d+(?:,\\d+)?', OP = '[×÷+−]', MEMBRE = NB + '(?: ?' + OP + ' ?' + NB + ')*';
const CHAINE = new RegExp('(?<![\\d,×÷+−] ?)(?<!(?:de|moitié|double) )' + MEMBRE + '(?: ?= ?' + MEMBRE + ')+(?! ?[×÷+−] ?\\d)(?![\\d,])', 'g');
const evalue = m => Function('return ' + m.replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-'))();
fs.readdirSync(dir).filter(f => f.endsWith('.html')).forEach(f => {
  const t = texte(fs.readFileSync(path.join(dir, f), 'utf8'));
  (t.match(CHAINE) || []).forEach(ch => {
    const v = ch.split(/ ?= ?/).map(evalue);
    n++;
    if (!v.every(x => Math.abs(x - v[0]) < 1e-9)) faux.push(f + ' : ' + ch + ' (' + v.join(' / ') + ')');
  });
});
assert(n > 300, 'trop peu de calculs trouvés : ' + n);
assert.deepStrictEqual(faux, [], 'calculs faux :\n' + faux.join('\n'));
console.log('calculs OK', n, 'chaînes vérifiées');
