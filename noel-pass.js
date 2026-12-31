/* Encart Pass famille des pages d'accueil et textes data-noel. Un seul fichier, chargé aussi par les 7 autres sites.
   Jusqu'au 3 janvier 2027 au soir (Paris) : l'offre de Noël à 9,99 € (22/12/2026, Matthieu : « la mettre en avant sur la page d'accueil »).
   Ensuite (26/12/2026, refonte autour du Pass famille) : le même encart, sans prix.
   Ne s'affiche pas si un Pass est déjà sur l'appareil, ni pendant une partie (body.en-jeu).
   Mesure : noel-encart-vue-<site> et noel-encart-clic-<site>, puis pass-encart-vue-<site> et pass-encart-clic-<site>. */
(function () {
  if (document.getElementById('noel-pass')) return;
  var noel = Date.now() < Date.parse('2027-01-04T00:00:00+01:00');
  if (noel) {
    [].forEach.call(document.querySelectorAll('[data-noel]'), function (e) { e.textContent = e.getAttribute('data-noel'); });
    [].forEach.call(document.querySelectorAll('[data-hors-noel]'), function (e) { e.hidden = true; e.style.display = 'none'; });
  }
  try {
    var m = document.cookie.match(/(?:^|; )wg_codes=([^;]*)/), l = m ? decodeURIComponent(m[1]).split('.') : [];
    var lit = function (k) { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } };
    l = l.concat(lit('wg-codes'), lit('wg-code'), lit('te-code'));
    if (l.some(function (c) { return /^(PA|CP|C1|C2|M1|M2|S6|D[A-L])-/i.test(String(c)); })) { var vide = document.getElementById('np-place'); if (vide) vide.hidden = true; return; }
  } catch (e) {}
  var suivi = function (nom) { try { if (window.track) { window.track(nom); return true; } } catch (e) {} return false; };
  var voir = function (nom) { var essais = 0; (function vue() { if (!suivi(nom) && ++essais < 20) setTimeout(vue, 500); })(); };
  /* Pages de révision et de vacances (29/12) : pas d'encart en haut, l'offre est dite dans l'invitation de fin de page, pendant Noël seulement. */
  if (/^\/(programme-revisions-noel-|vacances-)/.test(location.pathname)) {
    var inv = noel && document.querySelector('.wg-invite');
    if (!inv) return;
    var offre = document.createElement('span'), lien = inv.querySelector('a');
    offre.id = 'noel-pass';
    offre.innerHTML = ' <strong>🎄 Offre de Noël jusqu’au 3 janvier : 9,99 € au lieu de 19,99 €.</strong>';
    inv.querySelector('p').appendChild(offre);
    lien.addEventListener('click', function () { suivi('noel-encart-clic-revisions'); });
    voir('noel-encart-vue-revisions');
    return;
  }
  var h = location.hostname.split('.')[0], matiere = /^(maths|francais|anglais|sciences)$/.test(h);
  var dictee = h === 'dictee', jeu = /^(geographie|histoire)$/.test(h);
  var site = matiere || dictee || jeu ? h : /nos-jeux/.test(location.pathname) ? 'nos-jeux' : 'tables';
  if ((dictee || jeu || site === 'tables') && !/^\/(index\.html)?$/.test(location.pathname)) return;
  var cible = document.querySelector(matiere || dictee ? '#niveaux' : jeu ? 'main.game' : site === 'nos-jeux' ? 'header.hero' : 'section.hero2');
  if (!cible) return;
  var evt = noel ? 'noel-encart-' : 'pass-encart-';
  var st = document.createElement('style');
  st.textContent = '#noel-pass{display:flex;align-items:center;gap:12px;box-sizing:border-box;max-width:640px;margin:10px auto 12px;padding:10px 14px;border-radius:18px;' +
    'background:' + (noel ? 'linear-gradient(135deg,#0d5c3d,#12784f)' : 'linear-gradient(135deg,#4a2ee0,#6b3fe8)') + ';border:2px solid #f5b32b;color:#fff;text-align:left;text-decoration:none;font-size:14px;line-height:1.35;box-shadow:0 4px 0 rgba(0,0,0,.18)}' +
    '#noel-pass b{display:block;font-size:16px;color:#ffe08a}#noel-pass .np-go{flex:none;margin-left:auto;background:#f5b32b;color:#1b2150;font-weight:800;border-radius:999px;padding:8px 12px;white-space:nowrap;text-align:center}' +
    'body.en-jeu #noel-pass{display:none}';
  var a = document.createElement('a');
  a.id = 'noel-pass';
  a.href = 'https://jeux.wagramconseil.fr/pass-famille.html';
  /* Le 31/12 seulement : le Pass famille acheté avant minuit (Paris) ouvre aussi la 6e à vie (FIN_6E du service de paiement). */
  var six = Date.now() >= Date.parse('2026-12-31T00:00:00+01:00') && Date.now() < Date.parse('2027-01-01T00:00:00+01:00');
  a.innerHTML = noel ? '<span><b>🎄 Offre de Noël : Pass famille</b>' + (six ? 'Acheté aujourd’hui : du CP à la 6e, à vie. 19,99 € dès le 4 janvier.' : 'Tous les jeux, du CP au CM2. Jusqu’au 3 janvier, puis 19,99 €.') + '</span><span class="np-go">9,99 €</span>'
    : '<span><b>Parents : un seul Pass pour toutes les matières</b>Tous les jeux, du CP au CM2, pour toute la famille.</span><span class="np-go">Découvrir</span>';
  a.addEventListener('click', function () { suivi(evt + 'clic-' + site); });
  document.head.appendChild(st);
  /* Carte et frise : la page d'accueil est le jeu lui-même, l'encart va donc dessous (prix discret pendant le jeu). */
  if (jeu) a.style.width = 'calc(100% - 24px)';
  var place = document.getElementById('np-place'); /* place déjà réservée dans la page (wagram.css) : rien ne saute */
  if (place) { place.hidden = false; place.appendChild(a); } else cible.parentNode.insertBefore(a, jeu ? cible.nextSibling : cible);
  voir(evt + 'vue-' + site);
})();
