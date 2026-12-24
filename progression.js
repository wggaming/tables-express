/* « Ma progression » et badges de Tables Express et Calcul Express (24/12/2026, brief de Matthieu).
   Tout reste dans le navigateur, sous la clé te-prog (une par enfant, voir profils.js). Si l'enfant a un prénom, sauvegarde.js l'enregistre avec le reste.

   DONNÉES : { g: 0, g0: { f, c, n, e, j, m, b } }
     g  = numéro de la progression. « Tout remettre à zéro » passe à la suivante (g1, g2…) au lieu d'effacer : la sauvegarde en ligne FUSIONNE les appareils
          en gardant le plus haut de chaque nombre, une progression effacée reviendrait donc à la synchronisation suivante.
     f  = calculs de tables : { '6x7': { n: réponses, h: '1101' } }, h = les 5 dernières réponses (1 juste, 0 fausse). 6 × 7 et 7 × 6 sont le même calcul.
     c  = niveaux de Calcul Express : { '+20': { n, h } }, h = les 20 dernières réponses du niveau « additions jusqu'à 20 ».
     n  = calculs réussis, e = erreurs corrigées, j = jours d'entraînement { 20261224: 1 }, m = missions réussies,
          b = badges { id: date }.

   MAÎTRISE D'UNE TABLE (10 calculs, de × 1 à × 10). Un calcul est « su » quand ses 2 dernières réponses sont justes.
     maîtrisée     : 20 réponses ou plus, 8 calculs sus ou plus, 90 % de réussite ou plus, aucun calcul raté 2 fois dans ses 5 dernières réponses
     à retravailler : 5 réponses ou plus, et moins de 70 % de réussite ou au moins 2 calculs ratés 2 fois
     en progression : 5 réponses ou plus, le reste ; à découvrir : moins de 5 réponses
   MAÎTRISE D'UN NIVEAU de Calcul Express, sur les 20 dernières réponses : maîtrisé à 90 % (20 réponses au moins), à retravailler sous 70 %.
   Les modes Comparer et « Réviser mes erreurs » de Calcul Express ne comptent pas dans la maîtrise. Aucun temps de réponse n'est regardé.

   MISSION (24/12, idée de Matthieu) : un seul objectif concret à la fois, écrit sous le bouton Jouer. Trois sortes, à tour de rôle : réussir 10 calculs,
     5 bonnes réponses de suite, maîtriser une table (ou un niveau) parmi celles choisies. Les nombres montent à chaque tour. Une mission ratée reste, sans pénalité.

   BADGES : ils récompensent l'apprentissage. Pas de hasard, pas de compte à rebours, aucun badge ne se perd en ne jouant pas. */
(function () {
  'use strict';
  var CLE = 'te-prog';
  var ETATS = {
    su: { i: '★', t: ['maîtrisée', 'maîtrisé'] },
    mieux: { i: '↗', t: ['en progression', 'en progression'] },
    revoir: { i: '!', t: ['à retravailler', 'à retravailler'] },
    neuf: { i: '·', t: ['à découvrir', 'à découvrir'] }
  };
  var BADGES = [
    { id: 'serie10', i: '🎯', t: '10 d\'affilée', d: '10 bonnes réponses de suite dans une partie', ok: function (p, m) { return m.combo >= 10; } },
    { id: 'cent', i: '💯', t: '100 calculs', d: '100 calculs réussis en tout', ok: function (p) { return p.n >= 100; } },
    { id: 'erreurs', i: '🔁', t: 'Erreurs vaincues', d: '5 erreurs revues et corrigées', ok: function (p) { return p.e >= 5; } },
    { id: 'jours5', i: '📅', t: '5 jours', d: '5 jours d\'entraînement, même espacés', ok: function (p) { return Object.keys(p.j).length >= 5; } },
    { id: 'table1', i: '⭐', t: '1re table', d: 'Une première table maîtrisée', ok: function (p) { return nbTables(p) >= 1; } },
    { id: 'table5', i: '🚂', t: '5 tables', d: '5 tables maîtrisées', ok: function (p) { return nbTables(p) >= 5; } },
    { id: 'table10', i: '🏆', t: 'Toutes les tables', d: 'Les 10 tables maîtrisées', ok: function (p) { return nbTables(p) >= 10; } },
    { id: 'calcul', i: '➕', t: 'Calcul mental', d: 'Un niveau d\'additions ou de soustractions maîtrisé', ok: function (p) { return Object.keys(p.c).some(function (k) { return etatNiveau(p, k).e === 'su'; }); } }
  ];

  /* ---------- stockage ---------- */
  function objet(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }
  function cle() { return window.TEP ? TEP.cle(CLE) : CLE; }
  function lireTout() { var d; try { d = JSON.parse(localStorage.getItem(cle())); } catch (e) {} if (!objet(d)) d = {}; d.g = +d.g || 0; return d; }
  function partie(d) {
    var p = objet(d['g' + d.g]) ? d['g' + d.g] : (d['g' + d.g] = {});
    ['f', 'c', 'j', 'b'].forEach(function (k) { if (!objet(p[k])) p[k] = {}; });
    p.n = +p.n || 0; p.e = +p.e || 0; p.m = +p.m || 0;
    return p;
  }
  function ecrire(d) { try { localStorage.setItem(cle(), JSON.stringify(d)); } catch (e) {} }
  function modifier(fn) { var d = lireTout(), r = fn(partie(d)); ecrire(d); return r; }
  function suivi(n) { try { if (window.track) window.track(n); } catch (e) {} }
  function jour() { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  function justes(h) { return h.split('1').length - 1; }
  function fautes(h) { return h.length - justes(h); }

  /* ---------- pendant la partie ---------- */
  function ajoute(groupe, k, ok, garde) {
    var x = objet(groupe[k]) ? groupe[k] : (groupe[k] = { n: 0, h: '' });
    x.n = (+x.n || 0) + 1; x.h = (String(x.h || '') + (ok ? '1' : '0')).slice(-garde);
  }
  function table(q, ok) { modifier(function (p) { ajoute(p.f, Math.min(q.a, q.b) + 'x' + Math.max(q.a, q.b), ok, 5); if (ok) p.n++; }); }
  /* niveau = false : la réponse compte dans les calculs réussis, pas dans la maîtrise (révision d'erreurs) */
  function calcul(q, ok, max, niveau) { modifier(function (p) { if (niveau !== false) ajoute(p.c, (q.op === '+' ? '+' : '-') + max, ok, 20); if (ok) p.n++; }); }
  function corrigee() { modifier(function (p) { p.e++; }); }

  /* ---------- maîtrise ---------- */
  /* ce que l'enfant sait d'un calcul, pour choisir le suivant : -1 dernière réponse fausse, 0 jamais vu, 1 dernière juste, 2 su */
  function sait(p, a, b) {
    var x = p.f[Math.min(a, b) + 'x' + Math.max(a, b)], h = objet(x) ? String(x.h || '') : '';
    return !h ? 0 : /11$/.test(h) ? 2 : /1$/.test(h) ? 1 : -1;
  }
  function etatTable(p, t) {
    var n = 0, bon = 0, vues = 0, sus = 0, rates = [];
    for (var i = 1; i <= 10; i++) {
      var x = p.f[Math.min(t, i) + 'x' + Math.max(t, i)]; if (!objet(x)) continue;
      var h = String(x.h || ''); n += +x.n || 0; bon += justes(h); vues += h.length;
      if (/11$/.test(h)) sus++;
      if (fautes(h) >= 2) rates.push(t + ' × ' + i);
    }
    var taux = vues ? bon / vues : 0;
    var e = n < 5 ? 'neuf' : n >= 20 && sus >= 8 && taux >= .9 && !rates.length ? 'su' : taux < .7 || rates.length >= 2 ? 'revoir' : 'mieux';
    return { e: e, n: n, sus: sus, part: sus / 10, rates: rates };
  }
  function etatNiveau(p, k) {
    var x = objet(p.c[k]) ? p.c[k] : { n: 0, h: '' }, h = String(x.h || ''), taux = h.length ? justes(h) / h.length : 0;
    return { e: h.length < 5 ? 'neuf' : h.length >= 20 && taux >= .9 ? 'su' : taux < .7 ? 'revoir' : 'mieux', n: +x.n || 0, bon: justes(h), vus: h.length, part: justes(h) / 20 };
  }
  function nbTables(p) { var n = 0; for (var t = 1; t <= 10; t++) if (etatTable(p, t).e === 'su') n++; return n; }

  function nomNiveau(k) { return (k.charAt(0) === '+' ? 'les additions' : 'les soustractions') + ' jusqu\'à ' + k.slice(1); }

  /* ---------- mission ----------
     ctx = { tables: [7, 8] } ou { niveaux: ['+20'] } ; vide en mode Comparer, où rien ne compte dans la maîtrise. */
  function mission(p, ctx) {
    var sorte = p.m % 3, tour = Math.floor(p.m / 3), i, s;
    if (sorte === 2) {
      var ts = (ctx.tables || []).slice().sort(function (a, b) { return a - b; }), ns = ctx.niveaux || [];
      for (i = 0; i < ts.length; i++) { s = etatTable(p, ts[i]); if (s.e !== 'su') return { sorte: 'table', cible: ts[i], t: 'Maîtrise la table de ' + ts[i] + ' (' + s.sus + ' sur 10)' }; }
      for (i = 0; i < ns.length; i++) { s = etatNiveau(p, ns[i]); if (s.e !== 'su') return { sorte: 'niveau', cible: ns[i], t: 'Maîtrise ' + nomNiveau(ns[i]) }; }
      sorte = 0;
    }
    if (sorte === 1) { var c = [5, 8, 10][Math.min(tour, 2)]; return { sorte: 'combo', but: c, t: 'Donne ' + c + ' bonnes réponses de suite' }; }
    var b = [10, 12, 15][Math.min(tour, 2)]; return { sorte: 'ok', but: b, t: 'Réussis ' + b + ' calculs dans une partie' };
  }
  function bilanMission(p, mi, m) {
    var fait = mi.sorte === 'table' ? etatTable(p, mi.cible).e === 'su' : mi.sorte === 'niveau' ? etatNiveau(p, mi.cible).e === 'su' : m[mi.sorte] >= mi.but;
    if (fait) { p.m++; return '<p class="wgp-gagne"><span aria-hidden="true">🎯</span><b>Mission réussie !</b><small>' + (mi.sorte === 'table' ? 'La table de ' + mi.cible + ' est maîtrisée' : mi.sorte === 'niveau' ? 'Tu maîtrises ' + nomNiveau(mi.cible) : mi.sorte === 'combo' ? m.combo + ' bonnes réponses de suite' : m.ok + ' calculs réussis') + '</small></p>'; }
    var ou = mi.sorte === 'combo' ? ' (' + m.combo + ' sur ' + mi.but + ')' : mi.sorte === 'ok' ? ' (' + m.ok + ' sur ' + mi.but + ')' : '';
    if (mi.sorte === 'table') mi = { t: 'Maîtrise la table de ' + mi.cible + ' (' + etatTable(p, mi.cible).sus + ' sur 10)' };
    return '<p class="wgp-encours">🎯 Mission en cours : ' + mi.t.charAt(0).toLowerCase() + mi.t.slice(1) + ou + '</p>';
  }

  /* ---------- fin de partie : mission et badges gagnés ----------
     m = { reponses, ok, combo, mission } ; mission = celle affichée au début de la partie */
  function fin(el, m) {
    if (!m || !m.reponses) { if (el) el.innerHTML = ''; return []; }
    var mi = '';
    var gagnes = modifier(function (p) {
      if (m.mission) mi = bilanMission(p, m.mission, m);
      if (Object.keys(p.j).length < 5) p.j[jour()] = 1;
      return BADGES.filter(function (b) { if (p.b[b.id] || !b.ok(p, m)) return false; p.b[b.id] = jour(); return true; });
    });
    gagnes.forEach(function (b) { suivi('badge-' + b.id); });
    if (/Mission réussie/.test(mi)) suivi('mission-reussie');
    if (el) el.innerHTML = mi + gagnes.map(function (b) { return '<p class="wgp-gagne"><span aria-hidden="true">' + b.i + '</span><b>Nouveau badge : ' + b.t + '</b><small>' + b.d + '</small></p>'; }).join('');
    return gagnes;
  }
  function resume() { var p = partie(lireTout()); return { reussis: p.n, badges: Object.keys(p.b).length }; }

  /* ---------- l'écran « Ma progression » ---------- */
  function ligne(nom, s, genre, detail, attr) {
    var E = ETATS[s.e];
    return '<button type="button" class="wgp-l ' + s.e + '" ' + attr + '><span class="wgp-n">' + nom + '</span><span class="wgp-e"><i aria-hidden="true">' + E.i + '</i> ' + E.t[genre] + '</span>' +
      '<span class="wgp-b" aria-hidden="true"><i style="width:' + Math.round(Math.min(1, s.part) * 100) + '%"></i></span>' + (detail ? '<small>' + detail + '</small>' : '') + '</button>';
  }
  function corpsTables(p) {
    var h = '<p class="wgp-s">Touche une table pour la réviser.</p><div class="wgp-g">';
    for (var t = 1; t <= 10; t++) {
      var s = etatTable(p, t);
      h += ligne('Table de ' + t, s, 0, s.e === 'neuf' ? '' : s.sus + (s.sus > 1 ? ' calculs sus' : ' calcul su') + ' sur 10' + (s.rates.length ? '. À revoir : ' + s.rates.slice(0, 3).join(', ') : ''), 'data-t="' + t + '"');
    }
    return h + '</div>';
  }
  function corpsCalcul(p) {
    var h = '<p class="wgp-s">Touche un niveau pour le réviser.</p>';
    [['+', 'Additions', 'add'], ['-', 'Soustractions', 'sub']].forEach(function (o) {
      var l = '';
      for (var m = 10; m <= 100; m += 10) { var k = o[0] + m; if (!p.c[k]) continue;
        var s = etatNiveau(p, k); l += ligne('Jusqu\'à ' + m, s, 1, s.bon + ' sur les ' + s.vus + (s.vus > 1 ? ' dernières réponses' : ' dernière réponse'), 'data-op="' + o[2] + '" data-m="' + m + '"'); }
      h += '<h3>' + o[1] + '</h3>' + (l ? '<div class="wgp-g">' + l + '</div>' : '<p class="wgp-s">Pas encore de partie : tes niveaux s\'afficheront ici.</p>');
    });
    return h;
  }
  /* jeu = 'tables' ou 'calcul' ; choisir(choix) : le jeu se règle sur la table ou le niveau touché */
  function ouvrir(jeu, choisir) {
    var p = partie(lireTout()), nom = window.TEP && TEP.actif().nom, d = document.createElement('dialog');
    d.className = 'wgp'; d.setAttribute('aria-labelledby', 'wgp-t');
    d.innerHTML = '<div class="wgp-h"><h2 id="wgp-t" tabindex="-1">Ma progression</h2><button type="button" class="wgp-x" aria-label="Fermer">✕</button></div><p class="wgp-s wgp-qui"></p>' +
      (jeu === 'tables' ? corpsTables(p) : corpsCalcul(p)) +
      '<h3>Mes badges</h3><ul class="wgp-bs">' + BADGES.map(function (b) { var a = !!p.b[b.id];
        return '<li class="' + (a ? 'on' : '') + '"><span aria-hidden="true">' + (a ? b.i : '🔒') + '</span><b>' + b.t + '</b><small>' + b.d + (a ? '. Gagné !' : '') + '</small></li>'; }).join('') + '</ul>' +
      '<details class="wgp-p"><summary>Pour les parents</summary><p>' + (jeu === 'tables'
        ? 'Une table est « maîtrisée » après au moins 20 réponses, quand au moins 8 calculs sur 10 sont sus (justes les 2 dernières fois), avec 90 % de réussite et aucune erreur qui revient. 6 × 7 et 7 × 6 comptent pour les deux tables.'
        : 'Un niveau est « maîtrisé » quand au moins 18 des 20 dernières réponses sont justes.') +
        ' La vitesse ne compte pas.</p><button type="button" class="wgp-r">Remettre la progression à zéro</button><p class="wgp-s">Les records et la liste des erreurs à réviser sont gardés.</p></details>';
    d.querySelector('.wgp-qui').textContent = (nom ? nom + ' : ' : '') + p.n + (p.n > 1 ? ' calculs réussis' : ' calcul réussi');
    function fermer() { if (d.close && d.open) d.close(); else d.remove(); }
    d.querySelector('.wgp-x').addEventListener('click', fermer);
    d.addEventListener('click', function (e) { if (e.target === d) fermer(); });
    d.addEventListener('close', function () { d.remove(); });
    [].forEach.call(d.querySelectorAll('.wgp-l'), function (b) { b.addEventListener('click', function () {
      suivi('progression-reviser-' + jeu); fermer();
      choisir(jeu === 'tables' ? { table: +b.getAttribute('data-t') } : { op: b.getAttribute('data-op'), max: +b.getAttribute('data-m') });
    }); });
    var r = d.querySelector('.wgp-r'), sur = false;
    r.addEventListener('click', function () {
      if (!sur) { sur = true; r.classList.add('sur'); r.textContent = 'Toucher encore pour confirmer : tables, niveaux et badges repartent de zéro'; return; }
      var t = lireTout(); t.g++; t['g' + t.g] = {}; ecrire(t); suivi('progression-zero'); fermer(); ouvrir(jeu, choisir);
    });
    document.body.appendChild(d);
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    d.querySelector('h2').focus({ preventScroll: true }); d.scrollTop = 0;
    suivi('progression-vue-' + jeu);
  }

  var css = document.createElement('style');
  css.textContent = 'dialog.wgp{border:0;border-radius:24px;padding:18px;box-sizing:border-box;width:calc(100% - 20px);max-width:520px;max-height:calc(100dvh - 24px);overflow:auto;overscroll-behavior:contain;background:var(--card,#fff);color:var(--ink,#1b2150);font-family:var(--body,system-ui)}dialog.wgp::backdrop{background:#0008}' +
    '.wgp *{box-sizing:border-box}.wgp h2,.wgp h3{font-family:var(--display,system-ui);margin:0;line-height:1.15}.wgp h2{font-size:28px;outline:none}.wgp h3{font-size:21px;margin:18px 0 8px}.wgp-h{display:flex;justify-content:space-between;align-items:center}' +
    '.wgp button{font:inherit;color:inherit;border:0;cursor:pointer}.wgp-x{width:44px;height:44px;border-radius:14px;background:var(--key,#eef);font-size:18px}.wgp-s{margin:0 0 10px;font-size:15px;color:var(--muted,#565e92)}' +
    '.wgp-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px}.wgp-l{display:grid;grid-template-columns:auto 1fr;gap:4px 8px;align-content:start;text-align:left;background:var(--key,#eef);border-radius:14px;padding:10px 12px;min-height:56px}' +
    '.wgp-n{font:800 18px/1.2 var(--display,system-ui)}.wgp-e{justify-self:end;font-weight:800;font-size:14px;line-height:1.5}.wgp-e i{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#5d6598;color:#fff;font-style:normal;font-size:13px;line-height:1}' +
    '.wgp-l.su .wgp-e i{background:#0b7a57}.wgp-l.mieux .wgp-e i{background:#5a3cf0}.wgp-l.revoir .wgp-e i{background:#c4262e}' +
    '.wgp-b{grid-column:1/-1;height:8px;border-radius:9px;background:var(--line,#ccd);overflow:hidden}.wgp-b i{display:block;height:100%;border-radius:9px;background:var(--violet,#6c4dff)}.wgp-l.su .wgp-b i{background:var(--mint,#12b886)}.wgp-l small{grid-column:1/-1;font-size:13px;color:var(--muted,#565e92)}' +
    '.wgp-bs{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}.wgp-bs li{background:var(--key,#eef);border-radius:14px;padding:10px 8px;text-align:center}.wgp-bs li.on{box-shadow:inset 0 0 0 3px var(--sun,#ffc83d)}.wgp-bs span{display:block;font-size:28px;line-height:1.2}.wgp-bs li:not(.on) span{font-size:20px;line-height:34px;opacity:.6}.wgp-bs b{display:block;font-size:15px}.wgp-bs small{display:block;font-size:13px;color:var(--muted,#565e92)}' +
    '.wgp-p{margin-top:16px;font-size:15px}.wgp-p summary{cursor:pointer;font-weight:800;padding:8px 0}.wgp-p p{margin:0 0 10px}.wgp .wgp-r{background:var(--key,#eef);border-radius:12px;padding:12px 14px;font-weight:800;margin-bottom:8px;text-align:left}.wgp .wgp-r.sur{background:#c4262e;color:#fff}' +
    '.wgp button:focus-visible,.wgp summary:focus-visible{outline:3px solid var(--violet,#6c4dff);outline-offset:2px}' +
    '.wgp-gagne{display:grid;grid-template-columns:auto 1fr;gap:0 12px;align-items:center;margin:12px 0 0;padding:10px 14px;border-radius:16px;background:#fff3c9;color:#1b2150;text-align:left}.wgp-gagne span{grid-row:1/3;font-size:34px;line-height:1.1}.wgp-gagne b{font:800 18px/1.2 var(--display,system-ui)}.wgp-gagne small{font-size:14px}' +
    '.wgp-encours{margin:12px 0 0;text-align:center;font-size:15px;color:var(--muted,#565e92)}' +
    '@media (prefers-reduced-motion:no-preference){.wgp-gagne span{animation:wgpop .5s .3s both}@keyframes wgpop{0%{transform:scale(.3)}60%{transform:scale(1.25)}100%{transform:scale(1)}}}';
  document.head.appendChild(css);

  window.WGProg = { sait: function (a, b) { return sait(partie(lireTout()), a, b); }, table: table, calcul: calcul, mission: function (ctx) { return mission(partie(lireTout()), ctx || {}); }, corrigee: corrigee, fin: fin, resume: resume, ouvrir: ouvrir, etatTable: function (t) { return etatTable(partie(lireTout()), t); }, etatNiveau: function (k) { return etatNiveau(partie(lireTout()), k); } };
})();
