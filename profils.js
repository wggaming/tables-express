/* Profils par enfant (Tables Express et Calcul Express) : sur un même téléphone (parent, baby-sitter, nounou),
   chaque enfant garde ses propres erreurs (« Mes erreurs ») et ses records. Les parties gratuites restent comptées par appareil.
   Le premier profil garde les anciennes clés : rien n'est perdu pour ceux qui jouaient déjà. Jusqu'à 4 profils. */
(function () {
  var MAX = 4;
  function lire(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function liste() { var l = lire('te-profils', null); return Array.isArray(l) && l.length ? l : [{ id: 'p1', nom: '' }]; }
  function actif() { var l = liste(), a = lire('te-profil', 'p1'); return l.filter(function (p) { return p.id === a; })[0] || l[0]; }
  function cle(k) { var id = actif().id; return id === 'p1' ? k : k + '@' + id; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function libelle() { var p = actif(); return p.nom ? p.nom : 'Qui joue ?'; }

  function ouvrir() {
    var l = liste(), a = actif().id;
    var d = document.createElement('dialog'); d.className = 'tep';
    d.innerHTML = '<h2>Qui joue ?</h2><p class="tep-sub">Chaque enfant garde ses erreurs et ses records.</p><div class="tep-l">' +
      l.map(function (p, i) { return '<button type="button" class="tep-b' + (p.id === a ? ' on' : '') + '" data-id="' + p.id + '">' + (p.nom ? esc(p.nom) : (l.length > 1 ? 'Enfant ' + (i + 1) : 'Sans prénom')) + '</button>'; }).join('') + '</div>' +
      (l.length < MAX ? '<form class="tep-f"><input id="tep-nom" maxlength="16" placeholder="Prénom" autocomplete="off" aria-label="Prénom de l\'enfant"><button type="submit" class="tep-b">Ajouter</button></form>' : '') +
      (l.length === 1 && !l[0].nom ? '<p class="tep-sub">Écris le prénom de l\'enfant qui joue, puis celui des autres.</p>' : '') +
      '<button type="button" class="tep-x">Fermer</button>';
    document.body.appendChild(d);
    function fin(id) { ecrire('te-profil', id); if (window.track) track('profil-' + (location.pathname.indexOf('additions') > -1 ? 'calcul' : 'tables')); d.close(); location.reload(); }
    d.querySelectorAll('[data-id]').forEach(function (b) { b.addEventListener('click', function () { var id = b.getAttribute('data-id'); if (id === a) d.close(); else fin(id); }); });
    var f = d.querySelector('form');
    if (f) f.addEventListener('submit', function (e) {
      e.preventDefault(); var n = d.querySelector('#tep-nom').value.trim().slice(0, 16); if (!n) return;
      var l2 = liste();
      if (l2.length === 1 && !l2[0].nom) { l2[0].nom = n; ecrire('te-profils', l2); fin(l2[0].id); return; }
      var id = 'p' + Date.now().toString(36); l2.push({ id: id, nom: n }); ecrire('te-profils', l2); fin(id);
    });
    d.querySelector('.tep-x').addEventListener('click', function () { d.close(); });
    d.addEventListener('close', function () { d.remove(); });
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }

  function bouton(parent, avant) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'tep-btn'; b.id = 'profilBtn';
    b.textContent = '👤 ' + libelle(); b.setAttribute('aria-label', 'Choisir l\'enfant qui joue');
    b.addEventListener('click', ouvrir);
    parent.insertBefore(b, avant || null);
  }

  var css = document.createElement('style');
  css.textContent = '.tep-btn{display:block;margin:6px auto 0;font:800 16px/1 var(--body,system-ui);border:0;cursor:pointer;border-radius:999px;padding:9px 16px;background:var(--key,#eef);color:inherit;box-shadow:0 3px 0 var(--line,#ccd)}' +
    'dialog.tep{border:0;border-radius:24px;padding:22px;max-width:340px;width:calc(100% - 32px);background:var(--card,#fff);color:var(--ink,#1b2150);box-shadow:0 20px 60px #0005}dialog.tep::backdrop{background:#0006}' +
    '.tep h2{margin:0 0 4px;font-family:var(--display,system-ui);font-size:26px}.tep-sub{margin:0 0 12px;color:var(--muted,#667);font-size:15px}' +
    '.tep-l{display:grid;gap:8px;margin-bottom:12px}.tep-b{font:800 19px/1.1 var(--display,system-ui);border:0;cursor:pointer;border-radius:16px;padding:13px;background:var(--key,#eef);color:inherit;box-shadow:0 4px 0 var(--line,#ccd)}.tep-b.on{background:var(--sun,#ffc83d);color:#1b2150}' +
    '.tep-f{display:flex;gap:8px;margin-bottom:12px}.tep-f input{flex:1;min-width:0;font:700 18px var(--body,system-ui);padding:10px 12px;border-radius:14px;border:2px solid var(--line,#ccd);background:transparent;color:inherit}' +
    '.tep-x{display:block;margin:0 auto;background:none;border:0;color:var(--muted,#667);text-decoration:underline;font:700 16px var(--body,system-ui);cursor:pointer;padding:8px}';
  document.head.appendChild(css);

  window.TEP = { cle: cle, bouton: bouton, actif: actif };
})();
