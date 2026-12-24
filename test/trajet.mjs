// Défi Trajet (tables et additions) et tableau de bord parents (24/12/2026).
// Usage : python3 -m http.server 8090 puis node test/trajet.mjs   (SHOTS=<dossier> pour les captures)
import { createRequire } from 'module';
import assert from 'assert';
const { chromium } = createRequire(import.meta.url)('playwright');
const U = `http://localhost:${process.env.PORT || 8090}/`, b = await chromium.launch(), errs = [];
async function page(url, avant, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', ...opt }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(url + ' : ' + e.message)); await p.route(u => !u.toString().startsWith('http://localhost'), r => r.abort());
  if (avant) await p.addInitScript(o => { if (window.top === window && !localStorage.getItem('test-ok')) { localStorage.setItem('test-ok', '1'); for (const k in o) localStorage.setItem(k, JSON.stringify(o[k])); } }, avant);
  await ctx.addCookies(url === 'legal.html' ? [] : [{ name: 'wg_qui', value: '1', domain: 'localhost', path: '/' }]); // « Qui joue ? » déjà passé
  await p.clock.install({ time: new Date('2027-01-05T10:00:00') }); await p.goto(U + url); if (url === 'parents.html') { await p.clock.runFor(6500); await p.waitForSelector('#attente', { state: 'hidden' }); } /* les autres sites ne répondent pas ici : test/parents.mjs */ return p;
}
const shot = async (p, n, full) => { if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${n}.png`, fullPage: !!full }); };
const lire = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k)), k);
async function partir(p, min) { if (!(await p.isVisible('.wgt'))) await p.click('#trajetBtn'); await p.click(`.wgt [data-min="${min}"]`); await p.clock.runFor(2500); assert.ok(await p.isHidden('#cd')); }
/* bonne réponse au calcul affiché, « 7 × ? = 56 » compris */
const solution = p => p.evaluate(() => { const t = document.getElementById('q').textContent.trim(), n = t.match(/\d+/g).map(Number);
  if (t.includes('?')) return String(n[1] / n[0]);
  return String(t.includes('×') ? n[0] * n[1] : t.includes('+') ? n[0] + n[1] : n[0] - n[1]); });
async function repondre(p, juste = true) { const v = await solution(p); await p.keyboard.type(juste ? v : (v === '1' ? '2' : '1').padStart(v.length, '9')); await p.clock.runFor(juste ? 300 : 2300); }

await Promise.all([
  (async () => { // 5 minutes de tables : étapes, temps qui descend, écran éteint, dernier calcul fini, bilan
    const p = await page('jeu.html', { 'te-unlock': true, 'te-tables': [3, 7], 'te-mode': 'trou' }); await shot(p, 'menu');
    await p.click('#trajetBtn'); await shot(p, 'choix'); assert.deepStrictEqual(await p.$$eval('.wgt [data-min]', l => l.map(x => x.dataset.min)), ['5', '10', '20']);
    await partir(p, 5); assert.strictEqual((await p.textContent('#clock')).trim(), '5 min'); assert.match(await p.textContent('#q'), /^\d+ × \d+$/);
    for (let i = 0; i < 10; i++) await repondre(p);
    assert.match(await p.textContent('#combo'), /Étape 2/); assert.match(await p.textContent('#q'), /\?/, 'étape 2 : nombre caché'); await shot(p, 'jeu');
    await repondre(p, false); for (let i = 0; i < 9; i++) await repondre(p); assert.match(await p.textContent('#q'), /^\d+ × \d+$/, 'étape 3 : calculer');
    await p.evaluate(() => Object.defineProperty(document, 'hidden', { value: true, configurable: true })); await p.clock.runFor(120000);
    await p.evaluate(() => Object.defineProperty(document, 'hidden', { value: false, configurable: true })); assert.strictEqual((await p.textContent('#clock')).trim(), '5 min', 'écran éteint : le temps attend');
    await p.clock.runFor(305000); assert.ok(await p.isVisible('#game'), 'le calcul commencé peut être fini'); assert.match(await p.textContent('#clock'), /🏁/);
    await repondre(p); assert.ok(await p.isVisible('#end')); assert.match(await p.textContent('#rank'), /Trajet terminé/); assert.strictEqual(await p.textContent('#final'), '20');
    assert.match(await p.textContent('#newbest'), /calculs réussis pendant ton trajet/); assert.match(await p.getAttribute('#final', 'data-partage'), /20 calculs pendant mon trajet/); await shot(p, 'fin', true);
    assert.strictEqual(await lire(p, 'te-mode'), 'trou', 'le réglage de l\'enfant est gardé');
    const d = await lire(p, 'te-prog'), j = d.g0.s.t['20270105']; assert.deepStrictEqual([j.n, j.o], [21, 20]);
    await p.click('#again'); assert.ok(await p.isVisible('.wgt'), 'Rejouer redemande la durée'); await p.click('.wgt-x');
    await p.click('#toMenu'); await p.click('#start'); await p.clock.runFor(2500); assert.strictEqual((await p.textContent('#clock')).trim(), '30', 'la partie normale reste chronométrée'); assert.ok(!(await p.$('.wgt-v')));
  })(),
  (async () => { // additions : le lien ouvre le choix, arrêt en route, étapes + puis −
    const p = await page('additions.html?trajet=1', { 'ca-mode': 'cmp' }); await partir(p, 10); assert.strictEqual(await lire(p, 'ca-plays'), 1, 'compte pour une partie gratuite');
    assert.match(await p.textContent('#q'), /\+/); for (let i = 0; i < 10; i++) await repondre(p); assert.match(await p.textContent('#q'), /−/);
    await p.click('#stop'); assert.match(await p.textContent('#rank'), /arrêté en route/); assert.strictEqual(await lire(p, 'ca-mode'), 'cmp');
  })(),
  (async () => { // deux enfants : « Qui joue ? » passe avant le choix du trajet, et ne vient pas sur la page des parents
    const p = await page('legal.html'); await p.context().addCookies([{ name: 'wg_enfants', value: encodeURIComponent('p1~Alice~|p2~Zoé~'), domain: 'localhost', path: '/' }, { name: 'wg_enfant', value: 'p1', domain: 'localhost', path: '/' }]);
    await p.goto(U + 'jeu.html?trajet=1'); for (let i = 0; i < 20 && !(await p.$('.wgs-fond')); i++) { await p.clock.runFor(500); await p.waitForTimeout(50); }
    await p.clock.runFor(500); assert.ok(await p.isVisible('.wgs-fond')); await p.waitForSelector('.wgt', { state: 'detached', timeout: 5000 }); /* l'événement « close » qui la retire n'attend pas l'horloge simulée */ await p.click('.wgs-fond [data-id="p1"]'); await p.clock.runFor(500); await partir(p, 5); assert.ok(await p.isVisible('#game'));
    await p.context().clearCookies({ name: 'wg_qui' }); await p.goto(U + 'parents.html'); for (let i = 0; i < 6; i++) { await p.clock.runFor(1000); await p.waitForTimeout(50); } assert.ok(!(await p.$('.wgs-fond')));
  })(),
  (async () => { // limites gratuites : bouton absent quand c'est fini, présent pour 2, 5, 10 sans décompte ; le tableau parents reste ouvert
    let p = await page('jeu.html?trajet=1', { 'te-plays': 3, 'te-tables': [7] }); assert.ok(await p.isHidden('#trajetBtn')); assert.ok(!(await p.$('.wgt'))); assert.ok(await p.isVisible('.lock a[href="parents.html"]'));
    p = await page('additions.html?trajet=1', { 'ca-plays': 3 }); assert.ok(await p.isHidden('#trajetBtn')); assert.ok(!(await p.$('.wgt')));
    p = await page('jeu.html', { 'te-plays': 3, 'te-tables': [2, 5, 10] }); await partir(p, 20); assert.strictEqual(await lire(p, 'te-plays'), 3); assert.strictEqual((await p.textContent('#clock')).trim(), '20 min');
    p = await page('jeu.html', { 'te-plays': 2, 'te-tables': [7] }); await partir(p, 5); await repondre(p); await p.click('#stop'); assert.strictEqual(await lire(p, 'te-plays'), 3); await p.click('#again'); assert.ok(!(await p.isVisible('.wgt'))); assert.ok(await p.isVisible('#lock'), 'plus de partie : écran d\'achat');
    p = await page('jeu.html', null, { viewport: { width: 320, height: 568 } }); await partir(p, 5); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '320 px'); await shot(p, 'jeu-320');
  })(),
  (async () => { // parents : exemple annoncé, puis vrais chiffres, évolution seulement avec deux périodes, enfants séparés
    let p = await page('parents.html', { 'te-plays': 3 }); assert.ok(await p.isVisible('#exemple')); assert.ok(await p.isVisible('#vide')); assert.ok(await p.isVisible('#offre')); await shot(p, 'parents-vide', true);
    const f = {}; for (let i = 1; i <= 10; i++) { f[Math.min(2, i) + 'x' + Math.max(2, i)] = { n: 5, h: '11111' }; f[Math.min(7, i) + 'x' + Math.max(7, i)] = { n: 5, h: i > 5 ? '10010' : '11111' }; } f['2x7'] = { n: 5, h: '11111' };
    const s = (o) => ({ g: 0, g0: { n: 90, f, b: {}, s: { t: o } } });
    p = await page('parents.html', { 'te-unlock': true, 'te-profils': [{ id: 'p1', nom: 'Alice' }, { id: 'p2', nom: 'Zoé' }], 'te-prog': s({ 20270101: { n: 25, o: 18, d: 1116 }, 20270103: { n: 30, o: 27, d: 1026 } }), 'te-prog@p2': s({ 20270101: { n: 50, o: 40, d: 2000 } }) });
    assert.strictEqual(await p.textContent('#titre'), 'Les progrès d\'Alice'); assert.ok(await p.isHidden('#exemple')); assert.ok(await p.isHidden('#offreTables'), 'version complète : pas d\'offre pour les tables');
    let t = await p.textContent('#bord'); assert.match(t, /1 sur 10✅ table maîtrisée/); assert.match(t, /La table de 7\./); assert.match(t, /72 % → 90 %/); assert.match(t, /6,2 s → 3,8 s/); assert.strictEqual(await p.getAttribute('#bord a.btn', 'href'), 'jeu.html?table=7'); assert.deepStrictEqual(await p.$$eval('.chiffre b', l => l.filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent)), [], 'chiffres entiers dans leur case'); await shot(p, 'parents', true);
    await p.click('#enfants [data-id="p2"]'); t = await p.textContent('#bord'); assert.strictEqual(await p.textContent('#titre'), 'Les progrès de Zoé'); assert.match(t, /80 %/); assert.ok(!/→/.test(t), 'un seul jour : pas d\'évolution'); assert.ok(!(await p.$('#bord a.btn')));
    p = await page('parents.html', { 'te-prog': 'cassé' }, { viewport: { width: 320, height: 568 } }); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '320 px');
  })()
]);
/* hors connexion : le jeu, le trajet et le tableau de bord s'ouvrent sans réseau */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage(); p.on('pageerror', e => errs.push('hors ligne : ' + e.message));
  await ctx.route(u => !u.toString().startsWith('http://localhost'), r => r.abort());
  await p.goto(U + 'jeu.html'); await p.evaluate(() => navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready)); await p.waitForFunction(() => caches.match('/parents.html').then(x => !!x)); await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await p.reload(); await ctx.setOffline(true); await p.goto(U + 'jeu.html?trajet=1'); await p.click('.wgt [data-min="5"]'); await p.waitForFunction(() => /\d/.test(document.getElementById('q').textContent), null, { timeout: 6000 });
  await p.goto(U + 'parents.html'); assert.ok(await p.isVisible('#titre'));
}
await b.close(); assert.deepStrictEqual(errs, []); console.log('trajet OK');
