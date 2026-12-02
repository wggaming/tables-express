// « Mes erreurs » : une erreur est gardée sur l'appareil, le bouton « Réviser mes erreurs » la repose,
// et elle disparaît après 2 bonnes réponses. Usage : python3 -m http.server 8090 puis node test/erreurs.mjs
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = process.env.PORT || 8090, b = await chromium.launch(), errs = [];
const ev = s => Function('"use strict";return (' + s.replace(/×/g, '*').replace(/−/g, '-') + ')')();
for (const [page, P] of [['jeu.html', 'te'], ['additions.html', 'ca']]) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(page + ' ' + e));
  await p.route(u => !u.toString().startsWith('http://localhost'), r => r.abort());
  await p.clock.install();
  await p.goto(`http://localhost:${PORT}/${page}`);
  await p.evaluate(() => { localStorage.setItem('te-mode', '"calc"'); localStorage.setItem('ca-mode', '"add"'); }); await p.reload();
  if (await p.isVisible('#errBtn')) errs.push(page + ' : bouton visible sans erreur');
  const go = async sel => { await p.click(sel); await p.clock.runFor(3000); await p.waitForFunction(() => document.getElementById('cd').hidden); };
  const tape = async s => { for (const c of s) await p.click(`#pad button:text-is("${c}")`); };
  await go('#start');
  const q1 = (await p.textContent('#q')).trim(), j = ev(q1);
  await tape(String(j === 1 ? 2 : 1).padStart(String(j).length, '9')); // erreur
  await p.clock.runFor(130000); await p.click('#toMenu');
  const bank = await p.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), P + '-err');
  if (Object.keys(bank).length !== 1) errs.push(page + ' : erreur non gardée ' + JSON.stringify(bank));
  if (!/\(1\)/.test(await p.textContent('#errBtn').catch(() => ''))) errs.push(page + ' : bouton Réviser mes erreurs (1) absent');
  await go('#errBtn');
  for (let i = 0; i < 2; i++) {
    const q = (await p.textContent('#q')).trim();
    if (ev(q) !== j) errs.push(page + ` : révision pose ${q} au lieu de ${q1}`);
    await tape(String(ev(q))); await p.clock.runFor(400);
  }
  const after = await p.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), P + '-err');
  if (Object.keys(after).length) errs.push(page + ' : erreur pas effacée après 2 bonnes réponses');
  await p.clock.runFor(130000); await p.click('#toMenu');
  if (await p.isVisible('#errBtn')) errs.push(page + ' : bouton encore visible après révision');
  await ctx.close();
}
await b.close();
console.log(errs.length ? 'ÉCHEC\n' + errs.join('\n') : 'OK : Mes erreurs gardées, révisées, effacées après 2 bonnes réponses');
process.exit(errs.length ? 1 : 0);
