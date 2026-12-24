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
let p = await page('2027-01-03T22:00:00Z'); assert.strictEqual(await p.innerText('.montant'), '9,99\u00a0€'); assert(!/au lieu de/i.test(await p.innerText('body'))); assert(!(await p.$('s, del')));
await p.click('.dx-rep button:nth-child(1)'); assert.match(await p.getAttribute('#acheter', 'href'), /^https:\/\/maths\.wagramconseil\.fr\/\?offre=pass$/);
p = await page('2027-01-03T23:30:00Z'); assert.strictEqual(await p.innerText('.montant'), '19,99\u00a0€'); assert(!/Noël/.test(await p.innerText('#prix')));
p = await page('2027-01-10T10:00:00Z', 375, 'PA-AAAAA-BBBBB'); assert.match(await p.innerText('#acheter'), /Votre Pass est actif/);
for (const w of [320, 768, 900]) { p = await page('2027-01-10T10:00:00Z', w); assert.strictEqual(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, w + ' px déborde'); }
assert.deepStrictEqual(errs, []); await b.close(); console.log('pass famille : OK');
