// « Ma progression », missions, badges, clavier, hors connexion, déblocage automatique après paiement (24/12/2026).
// Usage : python3 -m http.server 8090 puis node test/progression.mjs
import { createRequire } from 'module';
import assert from 'assert';
import fs from 'fs';
import vm from 'vm';
import crypto from 'crypto';
const { chromium } = createRequire(import.meta.url)('playwright');
const U = `http://localhost:${process.env.PORT || 8090}/`, b = await chromium.launch(), errs = [];
const ev = s => Function('return ' + s.replace(/×/g, '*').replace(/−/g, '-'))();
async function page(opt = {}, avant) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', ...opt }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.route(u => !u.toString().startsWith('http://localhost'), r => r.abort());
  if (avant) await p.addInitScript(avant);
  return p;
}
const prog = p => p.evaluate(() => { const d = JSON.parse(localStorage.getItem('te-prog')); return d['g' + d.g]; });
async function lancer(p) { await p.click('#start'); await p.clock.runFor(2500); await p.waitForFunction(() => document.getElementById('cd').hidden); }
async function repondre(p, juste = true) {
  const v = ev((await p.textContent('#q')).trim()), s = juste ? String(v) : String(v === 1 ? 2 : 1).padStart(String(v).length, '9');
  await p.keyboard.type(s); await p.clock.runFor(juste ? 300 : 2300);
}

/* 0. Le jeu s'adapte : les 10 calculs de la table passent avant toute répétition, les 3 premiers sont faciles, menu replié à l'ouverture */
{
  const p = await page(); await p.clock.install(); await p.goto(U + 'jeu.html?table=7');
  assert.ok(!(await p.isVisible('#tempo')), 'les choix avancés sont repliés'); assert.ok(!(await p.isVisible('#best')), 'pas de record à 0');
  await lancer(p); const vus = [];
  for (let i = 0; i < 10; i++) { const [a, b] = (await p.textContent('#q')).split('×').map(Number); vus.push(a === 7 ? b : a); await repondre(p); }
  assert.ok(vus.slice(0, 3).every(x => [1, 2, 5, 10].includes(x)), 'départ facile : ' + vus); assert.ok(new Set(vus).size >= 8, 'calculs variés : ' + vus);
  await p.context().close();
}
/* 1. Sans chrono, table de 2 : 20 calculs justes au clavier, mission, badge, progression enregistrée et relue */
{
  const p = await page(); await p.clock.install(); await p.goto(U + 'jeu.html');
  await p.click('#noneBtn'); assert.ok(await p.isDisabled('#start'), 'aucune table : Jouer désactivé');
  await p.click('#chips button:text-is("2")'); await p.click('#opts summary'); await p.click('#tempo button:nth-child(2)');
  assert.match(await p.textContent('#recap'), /Table de 2 · calculer · sans chrono/); assert.match(await p.textContent('#mission'), /réussis 10 calculs/);
  for (let g = 0; g < 4; g++) {
    await lancer(p); for (let i = 0; i < 20; i++) await repondre(p);
    assert.ok(await p.isVisible('#end'), 'fin après 20 calculs');
    if (!g) { assert.match(await p.textContent('#gains'), /Mission réussie/); assert.match(await p.textContent('#gains'), /10 d'affilée/); }
    await p.click('#toMenu');
  }
  assert.strictEqual((await prog(p)).n, 80);
  assert.strictEqual(await p.evaluate(() => localStorage.getItem('te-plays')), null, 'table de 2 : aucune partie gratuite décomptée');
  assert.strictEqual(await p.evaluate(() => WGProg.etatTable(2).e), 'su'); assert.match(await p.getAttribute('#chips button:nth-child(2)', 'aria-label'), /maîtrisée/);
  await p.reload(); await p.click('#progBtn');
  assert.match(await p.textContent('.wgp-l[data-t="2"]'), /maîtrisée/); assert.ok(await p.locator('.wgp-bs li.on').count() >= 2, 'badges gardés après rechargement');
  /* toucher une table la choisit ; remise à zéro avec confirmation, records gardés, et une ancienne copie du serveur ne la ramène pas */
  await p.click('.wgp-l[data-t="7"]'); assert.match(await p.textContent('#recap'), /Table de 7/);
  const vieux = await p.evaluate(() => { localStorage.setItem('te-best-30-2-3', '120'); return localStorage.getItem('te-prog'); });
  await p.click('#progBtn'); await p.click('.wgp-p summary'); await p.click('.wgp-r');
  assert.strictEqual((await prog(p)).n, 80, 'un seul toucher ne remet rien à zéro'); await p.click('.wgp-r');
  assert.strictEqual(await p.evaluate(() => WGProg.resume().reussis), 0); assert.strictEqual(await p.evaluate(() => localStorage.getItem('te-best-30-2-3')), '120');
  const apres = await p.evaluate(v => { const f = WGSauve.fusionSite({ 'te-prog': localStorage.getItem('te-prog') }, { 'te-prog': v }, 1, 2); localStorage.setItem('te-prog', f['te-prog']); return WGProg.resume().reussis; }, vieux);
  assert.strictEqual(apres, 0, 'la sauvegarde en ligne ne ramène pas la progression effacée');
  await p.context().close();
}
/* 2. Maîtrise : une bonne réponse ne suffit pas ; les erreurs répétées comptent */
{
  const p = await page(); await p.goto(U + 'jeu.html');
  const e = await p.evaluate(() => {
    const r = []; WGProg.table({ a: 7, b: 1 }, true); r.push(WGProg.etatTable(7).e);
    for (let k = 0; k < 2; k++) for (let i = 1; i <= 10; i++) WGProg.table({ a: 7, b: i }, true); r.push(WGProg.etatTable(7).e);
    WGProg.table({ a: 8, b: 7 }, false); r.push(WGProg.etatTable(7).e); WGProg.table({ a: 7, b: 8 }, false); WGProg.table({ a: 7, b: 9 }, false); WGProg.table({ a: 7, b: 9 }, false); r.push(WGProg.etatTable(7).e, WGProg.etatTable(7).rates.join());
    for (let i = 0; i < 19; i++) WGProg.calcul({ a: 3, b: 4, op: '+' }, true, 20); r.push(WGProg.etatNiveau('+20').e); WGProg.calcul({ a: 3, b: 4, op: '+' }, true, 20); r.push(WGProg.etatNiveau('+20').e, WGProg.etatNiveau('-20').e); return r;
  });
  assert.deepStrictEqual(e, ['neuf', 'su', 'su', 'revoir', '7 × 8,7 × 9', 'mieux', 'su', 'neuf']);
  await p.context().close();
}
/* 3. Les parties sans chrono sont décomptées comme les autres ; la 4e est refusée, l'offre s'affiche */
for (const [f, src] of [['jeu.html', 'tables'], ['additions.html', 'calcul']]) {
  const p = await page(); await p.clock.install(); await p.goto(U + f); await p.click('#opts summary'); await p.click('#tempo button:nth-child(2)');
  await lancer(p); await repondre(p); await repondre(p, false); assert.strictEqual(await p.textContent('#combo'), '', '« Presque ! » effacé à la question suivante');
  await p.click('#stop'); assert.ok(await p.isVisible('#end'), 'Arrêter la partie');
  await p.click('#again'); await p.clock.runFor(2500); await p.click('#stop'); await p.click('#toMenu');
  await lancer(p); await p.click('#stop'); await p.click('#toMenu');
  assert.ok(await p.isVisible('#lock') && !(await p.isVisible('#start')), f + ' : offre après 3 parties sans chrono');
  assert.strictEqual((await p.textContent('#pay')).trim(), 'Débloquer les 2 jeux pour 4,99 €'); assert.strictEqual(await p.getAttribute('#pay', 'href'), 'acheter.html?src=' + src);
  assert.match(await p.textContent('#lock'), /aucun abonnement[^]*3 appareils/);
  await p.reload(); assert.ok(await p.isVisible('#lock'), 'offre toujours là après rechargement'); assert.strictEqual(await p.getAttribute('#tempo button:nth-child(2)', 'aria-pressed'), 'true', 'dernier mode retrouvé');
  await p.context().close();
}
/* 4. Tout le pavé et le calcul tiennent à l'écran ; pas de défilement horizontal ; Entrée sur une touche du pavé ne valide pas à la place */
for (const [w, h] of [[320, 568], [360, 640], [390, 844], [768, 1024], [844, 390], [667, 375]]) for (const f of ['jeu.html', 'additions.html']) {
  const p = await page({ viewport: { width: w, height: h } }); await p.clock.install(); await p.goto(U + f); await lancer(p);
  const r = await p.evaluate(() => { scrollTo(0, 0); const z = s => document.querySelector(s).getBoundingClientRect(); const t = [...document.querySelectorAll('#pad button')].map(x => x.getBoundingClientRect()); return { bas: z('#pad').bottom, q: z('#q').top, larg: document.documentElement.scrollWidth - innerWidth, min: Math.min(...t.map(x => Math.min(x.width, x.height))) }; });
  assert.ok(r.bas <= h && r.q >= 0, `${f} ${w}×${h} : pavé hors écran (${r.bas})`); assert.ok(r.larg <= 1, `${f} ${w} : défilement horizontal`); assert.ok(r.min >= 44, `${f} ${w}×${h} : touche de ${r.min} px`);
  await p.click('#stop'); await p.click('#toMenu'); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await p.click('#progBtn'); assert.ok(await p.$eval('dialog.wgp', d => d.scrollWidth <= d.clientWidth + 1 && d.getBoundingClientRect().bottom <= innerHeight), 'progression dans l\'écran');
  await p.context().close();
}
{
  const p = await page(); await p.clock.install(); await p.goto(U + 'jeu.html?table=9'); await p.click('#opts summary'); await p.click('#modes [data-mode=calc]'); await lancer(p);
  const c1 = String(ev((await p.textContent('#q')).trim()))[0];
  await p.focus(`#pad button:text-is("${c1}")`); await p.keyboard.press('Enter'); assert.strictEqual(await p.textContent('#ans'), c1);
  await p.context().close();
}
/* 5. Hors connexion : la page s'ouvre, une partie se joue, la progression s'enregistre */
{
  const p = await page({ serviceWorkers: 'allow' }); await p.goto(U + 'jeu.html');
  await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(async () => !!(await caches.match('/progression.js')) && !!(await caches.match('/jeu.html')) && !!(await caches.match('/fete.js')));
  await p.context().setOffline(true); await p.reload(); await p.click('#start'); await p.waitForFunction(() => document.getElementById('cd').hidden && document.getElementById('q').textContent, null, { timeout: 6000 });
  await p.keyboard.type(String(ev((await p.textContent('#q')).trim()))); assert.strictEqual((await prog(p)).n, 1); await p.context().close();
}
/* 6. Script Google (faux Mollie) : le code n'est rendu que pour un paiement payé et avec le bon jeton */
const props = { SEED: 'graine-de-test', MOLLIE_KEY: 'test' }, paie = {}, mails = [], P = { getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } };
const gs = vm.createContext({ console, JSON, Date, PropertiesService: { getScriptProperties: () => P }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, MailApp: { sendEmail: m => mails.push(m) },
  ScriptApp: { getService: () => ({ getUrl: () => 'x' }) }, ContentService: { MimeType: {}, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
  Utilities: { getUuid: () => crypto.randomUUID(), formatDate: () => '', computeHmacSha256Signature: (m, k) => [...crypto.createHmac('sha256', k).update(m).digest()] },
  UrlFetchApp: { fetch: (u, o) => { let d; if (o.method === 'post') { const c = JSON.parse(o.payload), id = 'tr_test' + (Object.keys(paie).length + 1) + 'x'; d = paie[id] = { id, status: 'open', amount: c.amount, description: c.description, metadata: c.metadata, _links: { checkout: { href: 'https://paiement.exemple/' + id } } }; } else d = paie[u.split('/').pop()]; return { getContentText: () => JSON.stringify(d || {}), getResponseCode: () => d ? 200 : 404 }; } } });
vm.runInContext(fs.readFileSync(new URL('../automatisation/envoi-code.gs', import.meta.url), 'utf8'), gs);
const appel = o => { gs.__e = { parameter: {}, postData: { contents: JSON.stringify(o) } }; return JSON.parse(vm.runInContext('doPost(__e)', gs).t); };
const achat = appel({ nom: 'Marie Dupont', mail: 'marie@exemple.fr' });
assert.ok(achat.ok && /^[a-f0-9]{64}$/.test(achat.jeton)); const q = { action: 'etat', id: achat.id, jeton: achat.jeton };
assert.deepStrictEqual(appel(q), { ok: true, etat: 'open' }); paie[achat.id].status = 'paid';
assert.strictEqual(appel({ ...q, jeton: 'a'.repeat(64) }).ok, false); assert.strictEqual(appel({ ...q, jeton: '' }).ok, false); assert.strictEqual(mails.length, 0);
const rendu = appel(q); assert.match(rendu.code, /^TE-.{5}-.{5}$/); assert.strictEqual(appel(q).code, rendu.code); assert.strictEqual(mails.length, 1, 'un seul mail'); assert.ok(mails[0].body.includes('jeu.html?code=' + rendu.code) && mails[0].htmlBody.includes(rendu.code));
paie[achat.id].amountRefunded = { value: '4.99' }; assert.ok(!appel(q).code, 'remboursé : pas de code');
/* 7. merci.html : paiement en attente puis payé → débloqué ; annulé → dit clairement ; sans jeton → page d'avant */
for (const cas of ['paye', 'annule', 'rien', 'fermee']) {
  const p = await page(); let n = 0; await p.clock.install();
  await p.route('https://script.google.com/**', r => r.fulfill({ json: cas === 'annule' ? { ok: true, etat: 'canceled' } : ++n < 2 && cas === 'paye' ? { ok: true, etat: 'open' } : { ok: true, etat: 'paid', code: 'TE-AAAAA-BBBBB' } }));
  await p.route('**/codes.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.checkCode=function(c){return Promise.resolve(c==="TE-AAAAA-BBBBB")}' }));
  await p.goto(U + 'legal.html'); if (cas !== 'rien') await p.evaluate(() => localStorage.setItem('te-paiement', JSON.stringify({ id: 'tr_abcdef', jeton: 'x', t: Date.now() })));
  await p.goto(U + (cas === 'fermee' ? 'jeu.html' : 'merci.html'));
  if (cas === 'fermee') { await p.waitForFunction(() => /débloquée/.test(document.getElementById('free').textContent)); }
  else if (cas === 'paye') { await p.waitForTimeout(200); await p.clock.runFor(5200); await p.waitForSelector('#auto .ok'); assert.strictEqual(await p.textContent('#auto .code'), 'TE-AAAAA-BBBBB'); await p.goto(U + 'additions.html'); assert.match(await p.textContent('#free'), /débloquée/); }
  else if (cas === 'annule') await p.waitForFunction(() => /pas abouti/.test(document.getElementById('lead').textContent));
  else assert.ok(!(await p.isVisible('#auto')) && await p.isVisible('#etapes'));
  if (cas === 'paye') assert.strictEqual(await p.evaluate(() => localStorage.getItem('te-paiement')), null);
  await p.context().close();
}
assert.deepStrictEqual(errs, []); await b.close(); console.log('progression OK');
