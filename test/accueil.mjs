// Accueil et nos-jeux : démo jouable, choix de la classe en un toucher, liens directs, aucun débordement.
// Usage : python3 -m http.server 8090 puis node test/accueil.mjs
import { createRequire } from 'module';
import assert from 'assert';
const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = process.env.PORT || 8090, U = `http://localhost:${PORT}/`, b = await chromium.launch(), errs = [], S = process.env.SHOTS;
async function ouvre(url, w) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 700 ? 844 : 900 }, isMobile: w < 700, hasTouch: w < 700, colorScheme: process.env.DARK ? 'dark' : 'light' }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(url + ' ' + e)); await p.route(u => !u.toString().startsWith('http://localhost'), r => r.abort());
  await p.goto(U + url); return p;
}
for (const w of [320, 390, 768, 1280]) {
  let p = await ouvre('index.html', w);
  const bas = await p.$eval('.dx-rep', e => e.getBoundingClientRect().bottom);
  if (w === 390) assert.ok(bas <= 660, 'réponses de la démo visibles sans défiler : ' + bas);
  if (S) await p.screenshot({ path: `${S}/a-${w}.png` });
  await p.click('.dx-rep button:text-is("12")'); assert.match(await p.textContent('.dx-dit'), /Presque/);
  for (const r of ['15', '17', '56']) { await p.click(`.dx-rep button:text-is("${r}")`); await p.waitForTimeout(1250); }
  assert.match(await p.textContent('.dx-fin'), /50 points/); assert.strictEqual(await p.getAttribute('.dx-go', 'href'), 'jeu.html');
  assert.strictEqual(await p.evaluate(() => Object.keys(localStorage).filter(k => /^te-/.test(k)).length), 0, 'la démo ne consomme pas de partie');
  if (S) { await p.screenshot({ path: `${S}/af-${w}.png` }); await p.screenshot({ path: `${S}/afull-${w}.png`, fullPage: true }); }
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'débordement accueil ' + w); await p.context().close();
  p = await ouvre('nos-jeux.html', w); if (S) await p.screenshot({ path: `${S}/n-${w}.png` });
  await p.click('[data-classe="ce1"]'); assert.strictEqual(await p.locator('.kg').count(), 7, 'jeux de CE1 affichés en un toucher');
  await p.waitForTimeout(700); if (S) { await p.screenshot({ path: `${S}/nc-${w}.png` }); await p.screenshot({ path: `${S}/nfull-${w}.png`, fullPage: true }); }
  await p.click('#mats [data-m="maths"]'); assert.strictEqual(await p.locator('.kg').count(), 3);
  await p.click('[data-voix="h"]'); assert.strictEqual(await p.evaluate(() => localStorage.getItem('wg_maitre')), 'maitre');
  await p.reload(); assert.strictEqual(await p.getAttribute('[data-classe="ce1"]', 'aria-pressed'), 'true');
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'débordement nos-jeux ' + w); await p.context().close();
}
let p = await ouvre('nos-jeux.html#cm2', 390); assert.strictEqual(await p.getAttribute('[data-classe="cm2"]', 'aria-pressed'), 'true');
p = await ouvre('nos-jeux.html#prix', 390); await p.waitForTimeout(400); assert.ok(await p.evaluate(() => scrollY > 500), '#prix défile jusqu\'aux prix');
assert.deepStrictEqual(errs, []); await b.close(); console.log('accueil OK');
