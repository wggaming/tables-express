// Codes : l'ancien modèle est refusé avec un message, un appareil déjà débloqué le reste, un code actuel ouvre le jeu.
// Le code valide est fictif : son empreinte est ajoutée à la volée. Usage : python3 -m http.server 8090 puis node test/codes.mjs
import { createRequire } from 'module';
import assert from 'assert'; import fs from 'fs'; import { pbkdf2Sync } from 'crypto';
const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = process.env.PORT || 8090, U = `http://localhost:${PORT}/`, b = await chromium.launch(), errs = [];
const CODE = 'TEABCDEFGHJK', H = pbkdf2Sync(CODE, 'codes-v2:tables-express', 100000, 8, 'sha256').toString('hex');
const src = fs.readFileSync(new URL('../codes.js', import.meta.url), 'utf8').replace('var H = [', `var H = ["${H}",`);
for (const page of ['jeu.html', 'additions.html']) {
  const ctx = await b.newContext(), p = await ctx.newPage(); p.on('pageerror', e => errs.push(page + ' ' + e));
  await p.route(u => !u.toString().startsWith('http://localhost'), r => r.abort());
  await p.route('**/codes.js*', r => r.fulfill({ body: src, contentType: 'text/javascript' }));
  await p.goto(U + page);
  const essaie = c => p.evaluate(c => { document.getElementById('code').value = c; document.getElementById('codeOk').click(); }, c);
  await essaie('TE-0001-ABCDE'); await p.waitForFunction(() => /ancien modèle/.test(document.getElementById('codemsg').textContent));
  await essaie('TE-ZZZZZ-ZZZZZ'); await p.waitForFunction(() => /ne fonctionne pas/.test(document.getElementById('codemsg').textContent));
  assert.notStrictEqual(await p.evaluate(() => localStorage.getItem('te-unlock')), 'true');
  await essaie(CODE); await p.waitForFunction(() => localStorage.getItem('te-unlock') === 'true');
  await p.evaluate(() => localStorage.setItem('te-code', '"TE-0001-ABCDE"')); await p.reload(); // ancien client déjà débloqué
  assert.strictEqual(await p.evaluate(() => localStorage.getItem('te-unlock')), 'true'); assert.ok(!(await p.isVisible('#lock')));
  await ctx.close();
}
assert.deepStrictEqual(errs, []); await b.close(); console.log('codes OK');
