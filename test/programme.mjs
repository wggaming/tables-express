// Nouveautés du 24/12/2026 (calcul mental face aux programmes) : tirages de Calcul Express, « Nombre caché », « Diviser », × 0,
// réglage de départ selon la classe, records gardés, hors connexion.
// Usage : python3 -m http.server 8090 puis node test/programme.mjs
import { createRequire } from 'module';
import assert from 'assert';
import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const U = `http://localhost:${process.env.PORT || 8090}/`, lire = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const T = lire('jeu.html'), A = lire('additions.html');
function fn(s, n) { const i = s.indexOf('function ' + n + '('); assert.ok(i > 0, n); let d = 0; for (let k = s.indexOf('{', i); ; k++) { if (s[k] === '{') d++; if (s[k] === '}' && !--d) return s.slice(i, k + 1); } }

/* 1. Calcul Express : 40 000 tirages par niveau et par mode */
const tirer = new Function('mode', 'maxN', 'asked', 'N', "var G={retry:[],asked:asked,lastKey:''},errPick=function(){return null};" + ['errKey', 'hasard', 'tirage', 'tirageCache', 'pickQuestion', 'answer', 'attendu'].map(n => fn(A, n)).join('\n') +
  ";var o=[];for(var i=0;i<N;i++){var q=pickQuestion();if(mode==='trou'&&q.h===undefined)q.h=q.op==='−'?1:hasard(2);G.lastKey=errKey(q);o.push({a:q.a,b:q.b,op:q.op,h:q.h,r:answer(q),rep:attendu(q)});}return o;");
for (let max = 10; max <= 100; max += 10) for (const mode of ['add', 'sub', 'both', 'trou']) for (const asked of [0, 9]) {
  const o = tirer(mode, max, asked, 20000);
  o.forEach(q => {
    const juste = q.op === '+' ? q.a + q.b : q.a - q.b, dit = `${mode} ${max} : ${JSON.stringify(q)}`;
    assert.ok([q.a, q.b, q.r].every(x => Number.isInteger(x) && x >= 1 && x <= max) && q.r === juste, dit);
    if (mode === 'trou') { assert.ok(q.op === '+' || q.h === 1, dit); const a = q.h === 0 ? q.rep : q.a, b = q.h === 1 ? q.rep : q.b; assert.strictEqual(q.op === '+' ? a + b : a - b, q.r, dit); }
    else assert.strictEqual(q.rep, juste, dit);
  });
  const part = (l, f) => l.filter(f).length / l.length, sous = o.filter(q => q.op === '−');
  if (max === 100 && asked && mode === 'sub') { const dur = part(sous, q => q.a > 9 && q.b > 9 && q.b % 10 > q.a % 10 && q.b % 10 !== 9); assert.ok(dur < .06, 'soustractions difficiles encore trop fréquentes : ' + dur); }
  if (mode === 'trou' && asked) { const c = part(o, q => q.op === '+' && q.r % 10 === 0); assert.ok(c > .3 && c < .5, 'compléments : ' + c); }
}

/* 2. Tables Express : × 0 seulement en « Calculer », deux fois au plus */
const tables = new Function('mode', 'selected', 'N', "var G={retry:[],asked:0,vus:{},zeros:0,cur:null},errPick=function(){return null},WGProg={sait:function(){return 0}};" + ['errKey', 'facile', 'pickQuestion'].map(n => fn(T, n)).join('\n') + ';var o=[];for(var i=0;i<N;i++){G.cur=pickQuestion();G.asked++;o.push(G.cur);}return o;');
let zeros = 0;
for (let i = 0; i < 400; i++) for (const mode of ['calc', 'trou', 'div']) {
  const o = tables(mode, [2, 7], 30), z = o.filter(q => q.a * q.b === 0).length;
  assert.ok(o.every(q => [2, 7].includes(q.a) || [2, 7].includes(q.b)), 'hors des tables choisies'); assert.ok(mode === 'calc' ? z <= 2 : z === 0, mode + ' : ' + z + ' zéros'); zeros += z;
}
assert.ok(zeros > 200, 'le × 0 est bien posé : ' + zeros);

/* 3. Dans le navigateur */
const b = await chromium.launch(), errs = [];
async function page(classe, avant, sw = 'block') {
  const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, serviceWorkers: sw }), p = await ctx.newPage();
  if (classe) await ctx.addCookies([{ name: 'wg_classe', value: classe, url: U }]);
  p.on('pageerror', e => errs.push(e.message)); await ctx.route(u => !u.toString().startsWith('http://localhost'), r => r.abort());
  if (avant) { await p.goto(U + 'favicon.svg'); await p.evaluate(a => Object.entries(a).forEach(([k, v]) => localStorage.setItem(k, v)), avant); }
  return p;
}
const debut = async p => { await p.click('#start'); await p.waitForFunction(() => document.getElementById('cd').hidden && /\d/.test(document.getElementById('q').textContent)); };
/* cherche la réponse à partir de ce qui est écrit à l'écran, comme l'enfant */
function solution(t) {
  t = t.trim(); const ev = s => Function('return ' + s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-'))();
  if (!t.includes('?')) return ev(t);
  const [g, d] = t.split('='), l = []; for (let i = 0; i <= 100; i++) if (ev(g.replace('?', i)) === +d) l.push(i);
  assert.strictEqual(l.length, 1, 'une seule réponse possible : ' + t); return l[0];
}
async function jouer(p, forme, n = 8) {
  await debut(p);
  for (let i = 0; i < n; i++) {
    const t = await p.textContent('#q'), ok = +(await p.textContent('#okc')), r = solution(t);
    assert.match(t.trim(), forme); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.getElementById('q').scrollWidth <= document.getElementById('q').clientWidth), 'déborde : ' + t);
    await p.keyboard.type(String(r)); await p.waitForFunction(x => +document.getElementById('okc').textContent === x, ok + 1); await p.waitForTimeout(260);
  }
  const t = (await p.textContent('#q')).trim(), r = solution(t), faux = String(r === 1 ? 2 : 1).padStart(String(r).length, '9');
  await p.keyboard.type(faux); const mot = await p.textContent('#combo'); assert.match(mot, /Presque !/); assert.strictEqual(await p.textContent('#ans'), String(r));
  await p.click('#stop'); await p.waitForSelector('#end:not([hidden])'); return { t, r, mot, revoir: await p.textContent('#review') };
}
await Promise.all([
  (async () => { // diviser, ancien record gardé
    const p = await page('', { 'te-best-30-2-3': '120', 'te-best-30-2-3-trou': '90', 'te-unlock': 'true', 'te-tables': '[7]' }); await p.goto(U + 'jeu.html'); assert.strictEqual(await p.textContent('#best'), '120');
    await p.click('#opts summary'); await p.click('#modes [data-mode="trou"]'); assert.strictEqual(await p.textContent('#best'), '90');
    await p.click('#modes [data-mode="div"]'); assert.match(await p.textContent('#recap'), /Table de 7 · diviser/); if (process.env.VUES) await p.screenshot({ path: process.env.VUES + '/tables-menu.png', fullPage: true });
    const x = await jouer(p, /^\d+ ÷ 7$/); assert.ok(x.mot.includes(`${x.t} = ${x.r}`) && x.revoir.includes(`${x.t} = ${x.r}`), JSON.stringify(x));
    assert.strictEqual(await p.evaluate(() => localStorage.getItem('te-best-30-2-3')), '120'); await p.context().close();
  })(),
  (async () => { // une erreur sur × 0 se revoit en multiplication, même en mode Diviser ou Nombre caché
    for (const m of ['diviser', 'cache']) { const p = await page('', { 'te-err': '{"0x7":{"q":{"a":7,"b":0},"n":2}}' }); await p.goto(U + 'jeu.html?mode=' + m); await p.click('#errBtn');
      await p.waitForFunction(() => /\d/.test(document.getElementById('q').textContent)); assert.match((await p.textContent('#q')).trim(), /^(7 × 0|0 × 7)$/); await p.keyboard.type('0'); await p.waitForFunction(() => document.getElementById('okc').textContent === '1'); await p.context().close(); }
  })(),
  ...[10, 20, 100].map(async max => { // nombre caché de Calcul Express
    const p = await page('', { 'ca-best-both-20-30-2-3': '77', 'ca-unlock': 'true', 'ca-max': '20' }); await p.goto(U + 'additions.html'); assert.strictEqual(await p.textContent('#best'), '77');
    await p.goto(U + 'additions.html?mode=cache&max=' + max); assert.match(await p.textContent('#recap'), new RegExp('Nombre caché jusqu\'à ' + max));
    if (process.env.VUES && max === 100) await p.screenshot({ path: process.env.VUES + '/calcul-menu.png', fullPage: true });
    const x = await jouer(p, /^(\? \+ \d+|\d+ [+−] \?) = \d+$/); assert.ok(x.mot.includes(x.t.replace('?', x.r)) && x.revoir.includes(x.t.replace('?', x.r)), JSON.stringify(x));
    assert.deepStrictEqual(await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('te-prog')); return Object.keys(d.g0.c); }), [], 'ne compte pas dans la maîtrise du niveau');
    if (process.env.VUES && max === 100) { await p.click('#again'); await p.waitForFunction(() => document.getElementById('cd').hidden && /\d/.test(document.getElementById('q').textContent)); await p.screenshot({ path: process.env.VUES + '/calcul-jeu.png' }); }
    await p.context().close();
  }),
  (async () => { // classe : conseil au premier passage, jamais contre un choix
    const lu = p => p.evaluate(() => [localStorage.getItem('te-tables'), localStorage.getItem('ca-max')]);
    for (const [c, t, m] of [['CP', '[2,5,10]', '20'], ['CE1', '[2,3,4,5,10]', '50'], ['CE2', '[2,3,4,5,6,7,8,9,10]', '100'], ['', '[2,3,4,5,6,7,8,9,10]', '20'], ['XX', '[2,3,4,5,6,7,8,9,10]', '20']]) {
      const p = await page(c); await p.goto(U + 'jeu.html'); await p.goto(U + 'additions.html'); assert.deepStrictEqual(await lu(p), [t, m], c); 
      if (c === 'CP') { // la classe change : le conseil suit ; puis l'enfant choisit : on n'y touche plus
        await p.context().addCookies([{ name: 'wg_classe', value: 'CE1', url: U }]); await p.reload(); await p.goto(U + 'jeu.html'); assert.deepStrictEqual(await lu(p), ['[2,3,4,5,10]', '50']);
        await p.click('#chips button:text-is("7")'); await p.context().addCookies([{ name: 'wg_classe', value: 'CE2', url: U }]); await p.reload(); assert.strictEqual((await lu(p))[0], '[2,3,4,5,10,7]'); }
      await p.context().close();
    }
    const prog = '{"g":0,"g0":{"n":12}}', p = await page('CE1', { 'te-tables': '[2,3,4,5,6,7,8,9,10]', 'ca-max': '20', 'te-prog': prog }); await p.goto(U + 'jeu.html'); await p.goto(U + 'additions.html');
    assert.deepStrictEqual(await lu(p), ['[2,3,4,5,6,7,8,9,10]', '20'], 'un enfant qui joue déjà garde ses réglages'); await p.context().close();
  })(),
  ...[['jeu.html', '?mode=diviser', /÷/], ['additions.html', '?mode=cache', /\?/]].map(async ([f, q, forme]) => { // réseau coupé, page relancée
    const p = await page('', { 'te-unlock': 'true' }, 'allow'); await p.goto(U + f + q); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(async x => !!(await caches.match('/' + x)) && !!(await caches.match('/progression.js', { ignoreSearch: true })), f); await p.waitForTimeout(1500);
    await p.context().setOffline(true); await p.reload(); await jouer(p, forme, 3); await p.context().close();
  })
]);
await b.close();
assert.deepStrictEqual(errs, []);
console.log('programme OK');
