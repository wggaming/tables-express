// « Mon compte » : un code d'achat y est reconnu et activé au lieu d'être coupé à 9 caractères (28/12).
// Usage : python3 -m http.server 8090 puis node test/compte-pass.mjs
import assert from 'assert'; import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(), errs = [];
async function essai(saisi, reponse) {
  const c = await b.newContext(), p = await c.newPage(), recus = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*.workers.dev/**', r => { const d = JSON.parse(r.request().postData()); recus.push(d); r.fulfill({ body: JSON.stringify(reponse(d)), contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' } }); });
  await p.goto('http://localhost:8090/index.html?sauvegarde');
  await p.locator('.wgs-fond input[name=c]').fill(saisi);
  await p.click('.wgs-fond [data-f=code] button');
  await p.waitForFunction(() => { const m = document.querySelector('.wgs-fond [data-m=code]'); return m && m.textContent && m.textContent !== 'Je cherche…'; });
  const msg = await p.textContent('.wgs-fond [data-m=code]');
  const codes = (await c.cookies()).find(x => x.name === 'wg_codes');
  await c.close();
  return { msg, recus, codes: codes ? decodeURIComponent(codes.value) : '' };
}
let r = await essai('c1-abcde-fghjk', () => ({ ok: true, produit: 'C1' }));
assert.match(r.msg, /activé/); assert.strictEqual(r.codes, 'C1-ABCDE-FGHJK'); assert.strictEqual(r.recus[0].action, 'verifier'); assert.ok(r.recus[0].appareil);
r = await essai('C1ABCDEFGHJK', () => ({ erreur: 'appareils' })); assert.match(r.msg, /3 appareils/); assert.strictEqual(r.codes, '');
r = await essai('C1ABCDEFGHJK', d => d.action === 'verifier' ? { erreur: 'code' } : { ok: true, existe: false }); assert.match(r.msg, /n'existe pas/);
r = await essai('K7PM-QX4R', () => ({ ok: true, existe: false })); assert.match(r.msg, /n'existe pas/); assert.strictEqual(r.recus[0].action, 'charger');
r = await essai('TE-ABCDE-FGHJK', () => ({})); assert.match(r.msg, /Tables Express/); assert.strictEqual(r.recus.length, 0);
{ // arrivée par le carré à scanner : on demande, puis la progression et le Pass arrivent (Pass vérifié avant d'être gardé)
  const c = await b.newContext(), p = await c.newPage(), recus = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*.workers.dev/**', r => { const d = JSON.parse(r.request().postData()); recus.push(d); r.fulfill({ body: JSON.stringify(d.action === 'charger' ? { ok: true, existe: true, partage: { t: 1, d: { wg_enfants: 'p1~Alice~3' }, pass: 'C1-ABCDE-FGHJK' }, site: null } : { ok: true }), contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' } }); });
  await p.goto('http://localhost:8090/index.html#reprendre=K7PMQX4R');
  await p.click('[data-a=oui]');
  await p.waitForFunction(() => /✓/.test((document.querySelector('.wgs-msg') || {}).textContent || ''));
  assert.match(await p.textContent('.wgs-msg'), /progression et le Pass/);
  assert.strictEqual((await c.cookies()).find(x => x.name === 'wg_codes').value, 'C1-ABCDE-FGHJK');
  assert.ok(recus.find(d => d.action === 'verifier').appareil);
  await c.close();
}
assert.deepStrictEqual(errs, []); await b.close(); console.log('compte-pass OK');
