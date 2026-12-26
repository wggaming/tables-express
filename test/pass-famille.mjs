// Page « Pass famille » : jeu jouable, prix de la période, Pass déjà actif, 320 à 900 px. Usage : python3 -m http.server 8090 puis node test/pass-famille.mjs
import { createRequire } from 'module'; import assert from 'assert';
const { chromium } = createRequire(import.meta.url)('playwright');
const U = `http://localhost:${process.env.PORT || 8090}/pass-famille.html`, b = await chromium.launch(), errs = [];
async function page(date, w = 375, code) {
  const c = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.route(u => u.hostname !== 'localhost', r => r.abort()); await p.clock.install({ time: new Date(date) });
  if (code) await c.addCookies([{ name: 'wg_codes', value: code, domain: 'localhost', path: '/' }]);
  await p.goto(U); return p;
}
{ // deux enfants enregistrés : « Qui joue ? » s'ouvre dans les jeux, jamais sur cette page de parents
  const q = await page('2026-12-24T12:00:00Z'); await q.context().addCookies([{ name: 'wg_enfants', value: encodeURIComponent('p1~Alice~3|p2~Zoé~0'), domain: 'localhost', path: '/' }]);
  await q.reload(); await q.waitForTimeout(1500); assert.strictEqual(await q.locator('.wgs-fond').count(), 0);
  await q.goto(U.replace('pass-famille', 'nos-jeux')); await q.waitForSelector('.wgs-fond'); await q.context().close();
}
const prix = async p => (await p.innerText('.montant')).replace(/\s+/g, ' ');
let p = await page('2027-01-03T22:00:00Z'); assert.match(await prix(p), /^9,99 €/); assert(!/au lieu de/i.test(await p.innerText('body'))); assert(!(await p.$('s, del')));
assert.strictEqual(await p.isVisible('[data-hors-noel]'), false); assert.strictEqual(await p.isVisible('[data-six]'), false); // la 6e : achat avant le 1er janvier
assert.strictEqual(await p.innerText('h1'), 'Un seul Pass pour toutes les révisions de vos enfants !');
await p.click('.dx-rep button:nth-child(1)');
p = await page('2026-12-31T12:00:00Z'); assert(await p.isVisible('[data-six]'));
p = await page('2027-01-03T23:30:00Z'); assert.match(await prix(p), /^19,99 €/); assert(!/Noël/.test(await p.innerText('#achat'))); assert(await p.isVisible('[data-hors-noel]'));
p = await page('2027-01-10T10:00:00Z', 375, 'PA-AAAAA-BBBBB'); assert.match(await p.innerText('#actif'), /actif[\s\S]*PA-AAAAA-BBBBB/); assert.strictEqual(await p.isVisible('#achat'), false); assert.strictEqual(await p.getAttribute('.hero [data-acheter]', 'href'), 'nos-jeux.html');

/* ---------- achat, avec un faux service de paiement ---------- */
const O = new URL(U).origin, faux = async (p, repondre) => { const recus = []; await p.route('https://dictee-ia.wagramconseil15.workers.dev/**', r => { const d = JSON.parse(r.request().postData() || '{}'); recus.push(d); return r.fulfill({ json: repondre(d), headers: { 'access-control-allow-origin': '*' } }); }); return recus; };
const payer = O + '/pass-famille.html?achat=1';
{ // achat complet : un écran, retour, code affiché, commande retrouvée au passage suivant
  const p = await page('2027-01-10T10:00:00Z'); let tour = 0;
  const recus = await faux(p, d => d.action === 'acheter_jeu' ? { paiement: 'tr_essai1', url: payer, retour: payer } : tour++ ? { ok: true, code: 'PA-AAAAA-BBBBB', produit: 'PA', six: false } : { attente: true });
  await p.fill('#p-mail', 'pas un mail'); await p.click('#acheter'); assert(await p.isVisible('#p-err')); assert.strictEqual(recus.length, 0);
  await p.fill('#p-mail', 'parent@exemple.fr'); await p.click('#acheter'); await p.waitForURL(/achat=1/);
  assert.deepStrictEqual([recus[0].produit, recus[0].page, recus[0].de, recus[0].mail], ['pass', '/pass-famille.html', 'direct', 'parent@exemple.fr']);
  await p.waitForFunction(() => /vérifions/.test(document.querySelector('#actif').textContent)); await p.clock.runFor(4500);
  await p.waitForFunction(() => /Merci/.test(document.querySelector('#actif').textContent)); assert.match(await p.innerText('#actif'), /PA-AAAAA-BBBBB[\s\S]*tr_essai1/);
  const c = await p.context().cookies(); assert.strictEqual(c.find(x => x.name === 'wg_codes').value, 'PA-AAAAA-BBBBB'); assert.strictEqual(c.find(x => x.name === 'wg_six').value, '0');
  await p.goto(U); assert.match(await p.innerText('#actif'), /PA-AAAAA-BBBBB[\s\S]*tr_essai1/); await p.context().close();
}
{ // paiement abandonné : rien n'est débloqué, le bouton est toujours là
  const p = await page('2027-01-10T10:00:00Z'); await faux(p, d => d.action === 'acheter_jeu' ? { paiement: 'tr_essai2', url: payer, retour: payer } : { erreur: 'non_paye' });
  await p.click('#acheter'); await p.waitForURL(/achat=1/); await p.waitForSelector('#p-err:visible'); assert(await p.isVisible('#acheter')); assert(!(await p.context().cookies()).some(x => x.name === 'wg_codes')); await p.context().close();
}
{ // service en panne : message clair, bouton de nouveau utilisable
  const p = await page('2027-01-10T10:00:00Z'); await faux(p, () => ({ erreur: 'panne' })); await p.click('#acheter'); await p.waitForSelector('#p-err:visible'); assert(await p.isEnabled('#acheter')); await p.context().close();
}
{ // service qui ne sait pas revenir ici : écran d'achat du site de maths
  const p = await page('2027-01-10T10:00:00Z'); await faux(p, () => ({ paiement: 'tr_x', url: payer })); await p.route('https://maths.wagramconseil.fr/**', r => r.fulfill({ body: 'maths' })); await p.click('#acheter'); await p.waitForURL('https://maths.wagramconseil.fr/?offre=pass'); await p.context().close();
}
for (const w of [320, 768, 900]) { p = await page('2027-01-10T10:00:00Z', w); assert.strictEqual(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, w + ' px déborde'); }
assert.deepStrictEqual(errs, []); await b.close(); console.log('pass famille : OK');
