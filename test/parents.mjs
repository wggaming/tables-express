/* Tableau de bord parents sur tous les jeux : chaque site répond pour ses propres progrès.
   Lancer : node test/parents.mjs, avec les dépôts maths, francais, anglais, sciences, geographie, histoire et dictee à côté de tables-express. */
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import assert from 'assert';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const ICI = path.resolve(import.meta.dirname, '..'), SITES = ['maths', 'francais', 'anglais', 'sciences', 'geographie', 'histoire', 'dictee'], J = 'https://jeux.wagramconseil.fr/', SHOT = process.env.SHOT;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
const b = await chromium.launch(), errs = [];
async function page(data, opt = {}, muets = []) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', ...opt }), vus = [];
  await ctx.route('**/*', (r) => {
    const u = new URL(r.request().url()), s = u.hostname.split('.')[0], ok = u.hostname.endsWith('.wagramconseil.fr') && !muets.includes(s) && u.pathname !== '/stats.js'; vus.push(u.hostname + u.pathname);
    const f = path.join(s === 'jeux' ? ICI : path.join(ICI, '..', s), u.pathname === '/' ? 'index.html' : u.pathname);
    if (u.pathname === '/vide') return r.fulfill({ contentType: 'text/html', body: '<title>v</title>' });
    if (!ok || !fs.existsSync(f)) return r.abort(); return r.fulfill({ contentType: T[path.extname(f)] || 'text/plain', body: fs.readFileSync(f) });
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
  for (const s in data) { if (s === 'cookies') { await ctx.addCookies(Object.entries(data.cookies).map(([name, v]) => ({ name, value: encodeURIComponent(v), domain: '.wagramconseil.fr', path: '/' }))); continue; }
    await p.goto('https://' + s + '.wagramconseil.fr/vide'); await p.evaluate(d => { for (const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, data[s]); }
  vus.length = 0; p.vus = vus; return p;
}
const jour = (n) => { const d = new Date(Date.now() - n * 864e5); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const pret = (p) => p.waitForSelector('#attente', { state: 'hidden' }), large = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), shot = (p, n) => SHOT && p.screenshot({ path: SHOT + '/' + n + '.png', fullPage: true });
const enfants = { wg_enfants: 'p1~Alice~3|p2~Zoé~0', wg_enfant: 'p1' };
await Promise.all([
  /d\.hist/.test(fs.readFileSync(path.join(ICI, '../maths/js/bilan.js'), 'utf8')) && (async () => { // (le site de maths voisin doit déjà dater ses résultats) le jeu qui progresse d'un jour à l'autre est montré, 50 % puis 90 %
    const id = fs.readFileSync(path.join(ICI, '../maths/js/maths.js'), 'utf8').match(/id: '([\w-]+)', niv: 'CE1'/)[1], t = Date.now();
    const p = await page({ cookies: { wg_enfants: 'p1~Alice~1', wg_enfant: 'p1' }, maths: { 'wg-maths-p1': { best: { [id]: 3 }, erreurs: {}, notes: [], hist: [{ t: t - 3 * 864e5, a: id, s: 5, n: 10 }, { t, a: id, s: 9, n: 10 }] } } });
    await p.goto(J + 'parents.html'); await pret(p); assert.match(await p.innerText('#matieres'), /📈[^\n]*50 % → 90 %/); assert.ok(await large(p));
  })(),
  (async () => { // deux enfants, six matières, puis achat déjà fait
    const p = await page({ cookies: enfants,
      maths: { 'wg-maths-p1': { erreurs: { a: { at: 'compter' }, b: { at: 'dizaines' } }, best: { noel: 3, compter: 1, dizaines: 2 }, notes: [] }, 'wg-jours-p1': { [jour(0)]: 2, [jour(2)]: 1 }, 'wg-maths-p2': { best: { noel: 1 }, erreurs: {} } },
      geographie: { 'wg-album-geo-p1': { best: { fleuves: 3, montagnes: 1 } }, 'wg-jours-p1': { [jour(2)]: 4, [jour(3)]: 1, [jour(20)]: 1 } },
      histoire: { 'wg-album-frise-p1': { best: { 'moyen-age': 2 } } }, dictee: { 'wg-album-dictee-p1': { best: { 'cm1-1': 3, 'cm1-2': 2 } } } });
    await p.goto(J + 'parents.html'); await pret(p); await shot(p, 'tous');
    const t = (await p.textContent('#matieres')).replace(/\s+/g, ' ');
    assert.strictEqual(await p.textContent('#titre'), 'Les progrès d\'Alice'); assert.ok(await p.isHidden('#exemple')); assert.ok(await p.isHidden('#vide'));
    assert.match(t, /MathsCP : 3 jeux réussis sur \d+, dont 1 avec trois étoiles/); assert.match(t, /Géographie2 jeux réussis sur 13, dont 1/); assert.match(t, /Histoire.*1 période réussie sur/); assert.match(t, /Dictée ?CM1 : 2 dictées réussies sur 1\d, dont 1/);
    assert.match(t, /Pas encore essayé.*Tables.*Français.*Anglais.*Sciences/); assert.deepStrictEqual(await p.$$eval('.matiere:first-of-type .liens a', l => l.map(a => a.getAttribute('href'))), ['https://maths.wagramconseil.fr/?jeu=compter', 'https://maths.wagramconseil.fr/?jeu=dizaines']);
    assert.match(await p.textContent('#semaine'), /3 jours de jeu/); assert.strictEqual(await p.$$eval('.semaine .oui', l => l.length), 3); assert.strictEqual(await p.innerHTML('#bord'), '');
    assert.ok(!p.vus.includes('sciences.wagramconseil.fr/js/sciences.js'), 'pas de liste chargée pour rien'); assert.ok(await p.isVisible('#offrePass')); assert.ok(await large(p));
    await p.click('#enfants [data-id="p2"]'); assert.match(await p.textContent('#matieres'), /1 jeu réussi sur/); assert.strictEqual(await p.innerHTML('#semaine'), ''); assert.ok(!/Dictée(CM1)/.test(await p.textContent('#matieres')));
    assert.strictEqual(await p.evaluate(() => JSON.stringify(localStorage).includes('album')), false);
  })(),
  (async () => { // rien nulle part : l'exemple, annoncé ; Pass famille : pas d'offre
    let p = await page({}); await p.goto(J + 'parents.html'); await pret(p); assert.ok(await p.isVisible('#exemple')); assert.ok(await p.isVisible('#vide')); await shot(p, 'vide');
    p = await page({ cookies: { wg_codes: 'PA-AAAAA-BBBBB' } }); await p.goto(J + 'parents.html'); await pret(p); assert.ok(await p.isHidden('#offre'));
  })(),
  (async () => { // un site muet : le reste s'affiche quand même ; petit écran
    const p = await page({ maths: { 'wg-maths-p1': { best: { noel: 2 } } } }, { viewport: { width: 320, height: 568 } }, ['anglais']); await p.goto(J + 'parents.html'); await pret(p); assert.match(await p.textContent('#matieres'), /Maths/); assert.ok(await large(p), '320 px');
  })(),
  (async () => { // un autre site ne reçoit rien
    const p = await page({ maths: { 'wg-maths-p1': { best: { noel: 2 } } } }); await p.goto('https://frais.wagramconseil.fr/vide');
    const n = await p.evaluate(() => new Promise(ok => { let n = 0; addEventListener('message', () => n++); const f = document.createElement('iframe'); f.src = 'https://maths.wagramconseil.fr/bilan.html'; document.body.appendChild(f); setTimeout(() => ok(n), 1500); })); assert.strictEqual(n, 0);
  })(),
  (async () => { // en jouant pour de vrai : une fin de partie est notée au bon jour, le lien parents est dans l'album
    const p = await page({ cookies: enfants }); await p.goto('https://maths.wagramconseil.fr/'); const r = await p.evaluate(() => { WGF.fin({ M: MATIERE, niv: 'CP', mode: 'atelier', a: MATIERE.ateliers[0], sc: 5, n: 10, e: 1, avant: 0, rec: 0, duree: 1e5, seuil: 1 }); return localStorage.getItem('wg-jours-p1'); }); assert.deepStrictEqual(JSON.parse(r), { [jour(0)]: 1 });
    assert.ok(await p.isVisible('footer a[href*="parents.html?src=maths"]'));
  })()
]);
await b.close(); assert.deepStrictEqual(errs, []); console.log('parents OK');
