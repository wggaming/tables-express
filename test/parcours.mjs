// Parcours complet des jeux à 390 px (téléphone) et 768 px (tablette), horloge accélérée :
// calculer (validation automatique de la bonne réponse, sans OK), comparer (<, =, >), fin de partie,
// verrou après 3 parties gratuites, lien Débloquer. Usage : python3 -m http.server 8090 puis node test/parcours.mjs
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = process.env.PORT || 8090, b = await chromium.launch(), errs = [];
const ev = s => Function('"use strict";return (' + s.replace(/×/g, '*').replace(/−/g, '-') + ')')();
async function partie(p, page, mode) {
  await p.click('#start');
  await p.clock.runFor(3000);
  await p.waitForFunction(() => document.getElementById('cd').hidden);
  for (let i = 0; i < 6; i++) {
    if (mode === 'cmp') {
      const [L, R] = await p.$$eval('#q > span:not(.sym)', s => s.map(x => x.textContent));
      const l = ev(L), r = ev(R), k = l < r ? '<' : l > r ? '>' : '=';
      const avant = await p.textContent('#okc');
      await p.click(`#pad button:text-is("${k}")`);
      await p.clock.runFor(1600);
      if (+(await p.textContent('#okc')) !== +avant + 1) errs.push(`${page} comparer : bonne réponse ${L} ${k} ${R} non comptée`);
    } else {
      const q = (await p.textContent('#q')).trim();
      const rep = String(ev(q));
      const avant = await p.textContent('#okc');
      for (const c of rep) await p.click(`#pad button:text-is("${c}")`);
      await p.clock.runFor(300);
      if (+(await p.textContent('#okc')) !== +avant + 1) errs.push(`${page} calculer : ${q} = ${rep} non validé automatiquement`);
    }
  }
  if (mode !== 'cmp') { // une erreur : la question doit être revue en fin de partie
    const q = (await p.textContent('#q')).trim(), juste = ev(q);
    const faux = String(juste === 1 ? 2 : 1).padStart(String(juste).length, '9');
    for (const c of faux) await p.click(`#pad button:text-is("${c}")`);
    await p.clock.runFor(1600);
  }
  await p.clock.runFor(120000);
  await p.waitForSelector('#end:not([hidden])', { timeout: 5000 }).catch(() => errs.push(`${page} ${mode} : écran de fin absent`));
  const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (w > 1) errs.push(`${page} ${mode} : débordement ${w}px`);
  await p.click('#toMenu');
}
for (const vp of [{ width: 390, height: 844 }, { width: 768, height: 1024 }]) for (const page of ['jeu.html', 'additions.html']) {
  const ctx = await b.newContext({ viewport: vp, isMobile: true, hasTouch: true }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(page + ' ' + e)); p.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load/.test(m.text())) errs.push(page + ' console ' + m.text()); });
  await p.route(u => !u.toString().startsWith('http://localhost'), r => r.abort());
  await p.clock.install();
  await p.goto(`http://localhost:${PORT}/${page}`);
  await partie(p, page + '@' + vp.width, 'calc');
  if (page === 'jeu.html') await p.click('#opts summary'); // les autres jeux sont repliés
  await p.click('#menu button:has-text("Comparer")', { timeout: 5000 }).catch(async e => errs.push(page + '@' + vp.width + ' : bouton Comparer introuvable, écran visible = ' + await p.evaluate(() => [...document.querySelectorAll('.screen')].filter(s => !s.hidden).map(s => s.id).join(','))));
  await partie(p, page + '@' + vp.width, 'cmp');
  await partie(p, page + '@' + vp.width, 'cmp');
  // 3 parties jouées : verrou attendu
  if (!(await p.isVisible('#lock'))) errs.push(`${page}@${vp.width} : verrou absent après 3 parties`);
  if (await p.isVisible('#start')) errs.push(`${page}@${vp.width} : bouton Jouer encore visible après 3 parties`);
  const href = await p.getAttribute('#pay', 'href');
  if (!href || href === '#') errs.push(`${page}@${vp.width} : lien Débloquer vide`);
  if (!/^acheter\.html\?src=(tables|calcul)$/.test(href || '')) errs.push(`${page}@${vp.width} : lien Débloquer sans origine (${href})`);
  if ((await p.textContent('#again')).trim() !== 'Débloquer pour rejouer') errs.push(`${page}@${vp.width} : bouton de fin non adapté au blocage`);
  await ctx.close();
}
await b.close();
console.log(errs.length ? 'ÉCHEC\n' + errs.join('\n') : 'OK : tables et additions, calculer et comparer, fin de partie, verrou, 390 et 768 px');
process.exit(errs.length ? 1 : 0);
