import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(), errs = [];
const ev = s => Function('"use strict";return (' + s.replace(/×/g,'*').replace(/=.*$/,'') + ')')();
for (const unlocked of [false, true]) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push('' + e));
  await p.route(u => !u.toString().startsWith('http://localhost'), r => r.abort());
  await p.addInitScript(u => { localStorage.setItem('te-mode', '"cmp"'); localStorage.setItem('te-tables', '[2,3]'); if (u) localStorage.setItem('te-unlock', 'true'); window.__ev = []; window.track = e => window.__ev.push(e); }, unlocked);
  await p.clock.install();
  await p.goto('http://localhost:8090/jeu.html');
  await p.evaluate(() => { window.track = e => window.__ev.push(e); });
  await p.click('#opts summary');
  if (!(await p.isVisible('#noelBtn'))) errs.push('bouton Noël invisible');
  await p.click('#noelBtn');
  if (!unlocked) {
    if (!(await p.isVisible('#lock'))) errs.push('verrou absent');
    const t = await p.textContent('#lockTitle'); if (!/Noël/.test(t)) errs.push('titre ' + t);
    if (!(await p.isVisible('#start'))) errs.push('start caché alors que parties gratuites restantes');
    const evs = await p.evaluate(() => window.__ev); if (!evs.includes('tables-verrou-noel')) errs.push('event absent ' + evs);
    await p.screenshot({ path: '/tmp/gc/noel-verrou.png', fullPage: false });
  } else {
    await p.clock.runFor(3000);
    const seen = new Set();
    for (let i = 0; i < 10; i++) {
      const q = (await p.textContent('#q')).trim();
      let rep;
      if (q.includes('?')) { const [l, r] = q.split('='); const [a, bb] = l.split('×').map(x => x.trim()); rep = String(a === '?' ? +r / +bb : +r / +a); seen.add('trou'); }
      else { rep = String(ev(q)); seen.add('calc'); }
      const nums = q.match(/\d+/g).map(Number); if (!nums.slice(0, 2).some(n => n >= 6 && n <= 9)) errs.push('hors tables 6-9 : ' + q);
      const avant = +(await p.textContent('#okc'));
      for (const c of rep) await p.click(`#pad button:text-is("${c}")`);
      await p.clock.runFor(300);
      if (+(await p.textContent('#okc')) !== avant + 1) errs.push('non validé ' + q + ' ' + rep);
    }
    if (seen.size < 2) errs.push('pas de mélange ' + [...seen]);
    await p.clock.runFor(150000);
    await p.waitForSelector('#end:not([hidden])');
    const rk = await p.textContent('#rank'); if (!/🎄|🎁|⭐/.test(rk)) errs.push('rang ' + rk);
    await p.screenshot({ path: '/tmp/gc/noel-fin.png' });
    const st = await p.evaluate(() => [localStorage.getItem('te-mode'), localStorage.getItem('te-tables')]);
    await p.click('#toMenu');
    const pressed = await p.$$eval('#modes button', bs => bs.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.mode));
    if (pressed[0] !== 'cmp') errs.push('mode non restauré ' + pressed + ' ' + st);
    const ch = await p.$$eval('#chips button', bs => bs.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.textContent));
    if (ch.join() !== '2,3') errs.push('tables non restaurées ' + ch);
    const evs = await p.evaluate(() => window.__ev); if (!evs.includes('partie-noel-payant')) errs.push('partie-noel-payant absent');
  }
  const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (w > 1) errs.push('débordement ' + w);
  await ctx.close();
}
await b.close();
console.log(errs.length ? errs.join('\n') : 'OK noel');
