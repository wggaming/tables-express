/* Série de jours 🔥 partagée par tous les jeux *.wagramconseil.fr (05/12/2026, demande de Matthieu : donner envie de revenir, interface épurée).
   Même cookie que les jeux par matière (js/fidelite.js) : wg_serie = AAAAMMJJ.serie.record, domaine .wagramconseil.fr ; un jour de repos est pardonné.
   Pas de minuteur, pas de notification, pas de comparaison entre enfants, aucune donnée personnelle.
   Usage : WGSerie.fin(element) à la fin d'une partie → ajoute « 🔥 3 jours d'affilée ! » dans element si la série vient d'augmenter.
   Mesure GoatCounter : serie-<n> ; retour-1j / retour-2-7j / retour-8j-plus (1 fois par jour de visite). */
(function () {
  'use strict';
  function jour(dt) { dt = dt || new Date(); return dt.getFullYear() * 10000 + (dt.getMonth() + 1) * 100 + dt.getDate(); }
  function ecart(a, b) { var d = function (x) { return Date.UTC(Math.floor(x / 10000), Math.floor(x / 100) % 100 - 1, x % 100); }; return Math.round((d(b) - d(a)) / 864e5); }
  function track(n) { try { if (window.track) window.track(n); } catch (e) {} }
  function lire() {
    var m = document.cookie.match(/(?:^|; )wg_serie=([^;]*)/), p = (m ? decodeURIComponent(m[1]) : '').split('.'), j = +p[0] || 0, n = +p[1] || 0, r = +p[2] || 0;
    if (j && ecart(j, jour()) > 2) n = 0;
    return { j: j, n: n, r: Math.max(r, n) };
  }
  function jouer() {
    var s = lire(), t = jour();
    if (s.j === t) return null;
    s.n = s.j && ecart(s.j, t) <= 2 ? s.n + 1 : 1; s.j = t; s.r = Math.max(s.r, s.n);
    var dom = /(^|\.)wagramconseil\.fr$/.test(location.hostname) ? '; domain=.wagramconseil.fr' : '';
    document.cookie = 'wg_serie=' + s.j + '.' + s.n + '.' + s.r + '; path=/; max-age=31536000; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '') + dom;
    if (s.n > 1) track('serie-' + Math.min(s.n, 30));
    return s;
  }
  function fin(el) {
    var s = jouer();
    if (!el || !s || s.n < 2) return s;
    var p = document.createElement('p'); p.className = 'wg-serie'; p.style.cssText = 'margin:8px 0 0;font-weight:600';
    p.textContent = '🔥 ' + s.n + ' jours d\'affilée !'; el.appendChild(p);
    return s;
  }
  /* retours : une fois par jour de visite, selon l'écart avec la visite précédente sur ce site */
  setTimeout(function () {
    try { var t = jour(), v = +localStorage.getItem('wg-vu-serie') || 0;
      if (v && v !== t) { var g = ecart(v, t); track(g <= 1 ? 'retour-1j' : g <= 7 ? 'retour-2-7j' : 'retour-8j-plus'); }
      if (v !== t) localStorage.setItem('wg-vu-serie', t); } catch (e) {}
  }, 0);
  window.WGSerie = { fin: fin, jouer: jouer, lire: lire };
})();
