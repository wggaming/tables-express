/* Profils par enfant (Tables Express et Calcul Express) : sur un même téléphone (parent, baby-sitter, nounou),
   chaque enfant garde ses propres erreurs (« Mes erreurs ») et ses records. Les parties gratuites restent comptées par appareil.
   Le premier profil garde les anciennes clés : rien n'est perdu pour ceux qui jouaient déjà. Jusqu'à 4 profils.
   09/12/2026 (Matthieu : « quand on change de matière, il faut remettre son nom ») : les prénoms et l'enfant qui joue sont partagés avec les jeux
   maths, français, anglais et sciences par les cookies de domaine wg_enfants (id~prénom~niveaux|…) et wg_enfant (id), mêmes identifiants (p1 = le premier enfant).
   Le format est décrit dans js/commun.js des dépôts matières ; ici on ne touche pas aux niveaux. */
(function () {
  var MAX = 4;
  function lire(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  /* profils supprimés (11/12/2026) : cookie wg_enfants_x = identifiants séparés par des points (même règle que js/commun.js des matières) */
  function supprimes() { return lireCookie('wg_enfants_x').split('.').filter(function (x) { return /^p[a-z0-9]{1,15}$/.test(x) && x !== 'p1'; }); }
  function liste() { var x = supprimes(), l = lire('te-profils', null); l = Array.isArray(l) ? l.filter(function (p) { return x.indexOf(p.id) < 0; }) : []; return l.length ? l : [{ id: 'p1', nom: '' }]; }
  function actif() { var l = liste(), a = lire('te-profil', 'p1'); return l.filter(function (p) { return p.id === a; })[0] || l[0]; }
  function cle(k, id) { id = id || actif().id; return id === 'p1' ? k : k + '@' + id; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* ---------- partage avec les autres jeux *.wagramconseil.fr ---------- */
  function lireCookie(n) { try { var m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; } }
  function poserCookie(n, v) {
    try { var dom = /(^|\.)wagramconseil\.fr$/.test(location.hostname) ? '; domain=.wagramconseil.fr' : '';
      document.cookie = n + '=' + encodeURIComponent(v) + dom + '; path=/; max-age=31536000; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : ''); } catch (e) {}
  }
  function nomPropre(n) { n = String(n || '').replace(/[~|]/g, ' ').trim().replace(/\s+/g, ' '); return n === 'Moi' ? '' : n.slice(0, 20); }
  function lireEnfants() {
    var x = supprimes();
    return lireCookie('wg_enfants').split('|').map(function (x) { var p = x.split('~'); return /^p[a-z0-9]{0,15}$/.test(p[0]) ? { id: p[0], nom: nomPropre(p[1]), h: (p[2] || '').replace(/[^0-5]/g, '').slice(-12) } : null; }).filter(function (e) { return e && x.indexOf(e.id) < 0; });
  }
  function publier() { /* ce jeu vient de changer un prénom ou l'enfant qui joue : il l'emporte */
    var c = lireEnfants();
    liste().forEach(function (p) { var e = c.filter(function (x) { return x.id === p.id; })[0]; if (e) { if (p.nom) e.nom = nomPropre(p.nom); } else c.push({ id: p.id, nom: nomPropre(p.nom), h: '' }); });
    poserCookie('wg_enfants', c.slice(0, MAX).map(function (e) { return e.id + '~' + e.nom + '~' + e.h; }).join('|'));
    poserCookie('wg_enfant', actif().id);
  }
  (function () { /* à l'ouverture : prénoms et enfant choisis dans un autre jeu */
    var c = lireEnfants(), l = liste(), modif = false;
    c.forEach(function (e) {
      var p = l.filter(function (x) { return x.id === e.id; })[0];
      if (!p && l.length < MAX) { l.push({ id: e.id, nom: e.nom }); modif = true; }
      else if (p && e.nom && e.nom !== p.nom) { p.nom = e.nom; modif = true; }
    });
    if (modif) ecrire('te-profils', l);
    var a = lireCookie('wg_enfant');
    if (a && l.some(function (p) { return p.id === a; })) ecrire('te-profil', a);
    publier();
  })();

  function libelle() { var p = actif(); return p.nom ? p.nom : 'Qui joue ?'; }

  function ouvrir() {
    var l = liste(), a = actif().id;
    var d = document.createElement('dialog'); d.className = 'tep';
    d.innerHTML = '<h2>Qui joue ?</h2><p class="tep-sub">Chaque enfant garde ses erreurs et ses records.</p><div class="tep-l">' +
      l.map(function (p, i) { return '<button type="button" class="tep-b' + (p.id === a ? ' on' : '') + '" data-id="' + p.id + '">' + (p.nom ? esc(p.nom) : (l.length > 1 ? 'Enfant ' + (i + 1) : 'Sans prénom')) + '</button>'; }).join('') + '</div>' +
      (l.length < MAX ? '<form class="tep-f"><input id="tep-nom" maxlength="16" placeholder="Prénom" autocomplete="off" aria-label="Prénom de l\'enfant"><button type="submit" class="tep-b">Ajouter</button></form>' : '') +
      (l.length === 1 && !l[0].nom ? '<p class="tep-sub">Écris le prénom de l\'enfant qui joue, puis celui des autres.</p>' : '') +
      (window.WGSauve ? '<button type="button" class="tep-x" id="tep-sauve">👤 Mon compte (code)</button>' : '') +
      '<button type="button" class="tep-x">Fermer</button>';
    document.body.appendChild(d);
    function fin(id) { ecrire('te-profil', id); publier(); if (window.track) track('profil-' + (location.pathname.indexOf('additions') > -1 ? 'calcul' : 'tables')); d.close(); location.reload(); }
    d.querySelectorAll('[data-id]').forEach(function (b) { b.addEventListener('click', function () { var id = b.getAttribute('data-id'); if (id === a) d.close(); else fin(id); }); });
    var f = d.querySelector('form');
    if (f) f.addEventListener('submit', function (e) {
      e.preventDefault(); var n = d.querySelector('#tep-nom').value.trim().slice(0, 16); if (!n) return;
      var l2 = liste();
      if (l2.length === 1 && !l2[0].nom) { l2[0].nom = n; ecrire('te-profils', l2); fin(l2[0].id); return; }
      var id = 'p' + Date.now().toString(36); l2.push({ id: id, nom: n }); ecrire('te-profils', l2); fin(id);
    });
    d.querySelector('.tep-x:not(#tep-sauve)').addEventListener('click', function () { d.close(); });
    var bs = d.querySelector('#tep-sauve'); if (bs) bs.addEventListener('click', function () { d.close(); window.WGSauve.ouvrir(); });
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

  window.TEP = { cle: cle, bouton: bouton, actif: actif, liste: liste };
})();
