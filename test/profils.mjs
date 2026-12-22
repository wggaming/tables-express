// Profils par enfant : le 1er prénom garde les anciennes erreurs, un 2e enfant repart de zéro, on revient au 1er.
// Usage : python3 -m http.server 8090 puis node test/profils.mjs
import { createRequire } from 'module';
import assert from 'assert';
const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = process.env.PORT || 8090, b = await chromium.launch(), errs = [];
for (const [page, P, w] of [['jeu.html', 'te', 390], ['additions.html', 'ca', 768]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 844 }, isMobile: w < 500, hasTouch: true }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(page + ' ' + e));
  await ctx.addCookies([{ name: 'wg_qui', value: '1', domain: 'localhost', path: '/' }]); // fenêtre « Qui joue ? » (sauvegarde.js) déjà passée
  await p.route(u => !u.toString().startsWith('http://localhost'), r => r.abort());
  await p.goto(`http://localhost:${PORT}/${page}`);
  await p.evaluate(P => { localStorage.setItem('te-mode', '"calc"'); localStorage.setItem('ca-mode', '"add"'); localStorage.setItem(P + '-err', JSON.stringify({ k: { q: { a: 6, b: 7, op: '+' }, n: 2 } })); }, P);
  await p.reload();
  assert.match(await p.textContent('#profilBtn'), /Qui joue/);
  assert.match(await p.textContent('#errBtn'), /\(1\)/);
  const ajoute = async n => { await p.click('#profilBtn'); await p.fill('#tep-nom', n); await Promise.all([p.waitForNavigation(), p.click('.tep-f button')]); };
  await ajoute('Lina');
  assert.match(await p.textContent('#profilBtn'), /Lina/); assert.match(await p.textContent('#errBtn'), /\(1\)/, 'Lina garde les erreurs');
  await ajoute('Tom');
  assert.match(await p.textContent('#profilBtn'), /Tom/); assert.ok(!(await p.isVisible('#errBtn')), 'Tom repart de zéro');
  await p.click('#profilBtn'); await Promise.all([p.waitForNavigation(), p.click('.tep-b[data-id="p1"]')]);
  assert.match(await p.textContent('#profilBtn'), /Lina/); assert.match(await p.textContent('#errBtn'), /\(1\)/);
  const sw = await p.evaluate(() => document.documentElement.scrollWidth); assert.ok(sw <= w, 'pas de défilement horizontal');
  await p.click('#profilBtn'); await p.screenshot({ path: `/tmp/profils-${P}.png` });
  await ctx.close();
}
assert.deepStrictEqual(errs, []);
await b.close(); console.log('profils OK');
