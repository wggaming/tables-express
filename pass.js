/* Achat du Pass famille sur sa page centrale (26/12/2026) : paiement en un seul écran, code affiché au retour, commande retrouvée sur l'appareil.
   Même service de paiement et mêmes codes que tous les autres jeux (Worker dictee-ia, dépôt dictee, action acheter_jeu / retour). */
(function () {
  'use strict';
  var SERVICE = 'https://dictee-ia.wagramconseil15.workers.dev', CONTACT = 'matthieu@wagramconseil.fr';
  var $ = function (i) { return document.getElementById(i); };
  var suivre = function (n) { try { if (window.track) window.track(n); } catch (e) {} };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var lire = function (k) { try { return JSON.parse(localStorage.getItem('wg-' + k)); } catch (e) { return null; } };
  var ecrire = function (k, v) { try { if (v === null) localStorage.removeItem('wg-' + k); else localStorage.setItem('wg-' + k, JSON.stringify(v)); } catch (e) {} };
  function lireCookie(n) { try { var m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; } }
  function poserCookie(n, v) {
    try { document.cookie = n + '=' + encodeURIComponent(v) + (/(^|\.)wagramconseil\.fr$/.test(location.hostname) ? '; domain=.wagramconseil.fr' : '') + '; path=/; max-age=31536000; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : ''); } catch (e) {}
  }

  /* ---------- prix et dates : les mêmes que le service de paiement ---------- */
  var noel = Date.now() < Date.parse('2027-01-04T00:00:00+01:00'), six = Date.now() < Date.parse('2027-01-01T00:00:00+01:00');
  [].forEach.call(document.querySelectorAll('[data-hors-noel]'), function (e) { e.hidden = noel; });
  [].forEach.call(document.querySelectorAll('[data-six]'), function (e) { e.hidden = !six; });
  if (noel) [].forEach.call(document.querySelectorAll('[data-noel]'), function (e) { e.textContent = e.getAttribute('data-noel'); });

  /* ---------- d'où vient le parent ----------
     Déduit de la page précédente (nos sites ne transmettent que leur nom) : ni cookie, ni identifiant. Suit le paiement pour savoir quel site vend. */
  var de = (function () {
    var m = document.referrer.match(/^https?:\/\/([^/:]+)/), h = m ? m[1] : '';
    var s = (h.match(/^(jeux|dictee|geographie|histoire|maths|francais|anglais|sciences)\.wagramconseil\.fr$/) || [])[1];
    return s || (h || /[?&]utm_/.test(location.search) ? 'externe' : 'direct');
  })();

  /* ---------- Pass déjà sur l'appareil ---------- */
  function codePass() { return lireCookie('wg_codes').split('.').concat(lire('codes') || [], lire('code') || []).filter(function (c) { return /^PA-/i.test(String(c)); })[0] || ''; }
  function montrerActif(code) {
    var c = lire('commande') || {};
    $('actif').innerHTML = '<h2>Votre Pass famille est actif</h2><p>Votre code, à garder pour vos autres appareils (3 au plus) :</p><p class="code">' + esc(code) + '</p>' +
      (c.ref && c.code === code ? '<p class="petit">Commande du ' + esc(c.date) + ', référence ' + esc(c.ref) + '</p>' : '') +
      '<p>Tous les jeux sont ouverts sur cet appareil. Choisissez une matière ci-dessous, ou <a href="nos-jeux.html">une classe</a>.</p>';
    $('actif').hidden = false; $('achat').hidden = true;
    [].forEach.call(document.querySelectorAll('[data-acheter]'), function (a) { a.textContent = 'Votre Pass est actif : jouer'; a.href = 'nos-jeux.html'; });
  }

  /* ---------- achat ---------- */
  function appeler(d) {
    return fetch(SERVICE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
      .then(function (r) { return r.json(); }, function () { throw new Error('reseau'); })
      .then(function (r) { if (!r || r.erreur) throw new Error(r && r.erreur || 'serveur'); return r; });
  }
  var MSG = { reseau: 'Pas de connexion. Réessayez dans un instant.' };
  function erreur(t) { $('p-err').textContent = t; $('p-err').hidden = !t; }
  $('p-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var b = $('acheter'), t = b.innerHTML, mail = $('p-mail').value.trim(), d = { action: 'acheter_jeu', produit: 'pass', page: '/pass-famille.html', de: de };
    if (b.disabled) return;
    if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) { erreur('Cette adresse mail ne semble pas valide. Corrigez-la ou laissez la case vide.'); $('p-mail').focus(); return; }
    if (mail) d.mail = mail;
    erreur(''); b.disabled = true; b.textContent = 'Ouverture du paiement…';
    suivre('clic-achat-pass'); suivre('pass-clic-achat-de-' + de);
    appeler(d).then(function (r) {
      /* le service doit ramener ici ; sinon (version précédente du service), on passe par l'écran d'achat du site de maths */
      if (!r.retour || r.retour.indexOf(location.origin + '/pass-famille.html') !== 0) { location.href = 'https://maths.wagramconseil.fr/?offre=pass'; return; }
      ecrire('paiement', r.paiement); ecrire('paiement-de', de); location.href = r.url;
    }).catch(function (x) { b.disabled = false; b.innerHTML = t; erreur(MSG[x && x.message] || 'Le service ne répond pas. Réessayez dans une minute.'); });
  });
  /* retour arrière depuis la page de paiement : le bouton doit de nouveau répondre */
  window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });

  /* ---------- retour de la page de paiement ---------- */
  function etat(h) { $('actif').innerHTML = h; $('actif').hidden = false; }
  function retour(essai, visible) {
    var id = lire('paiement'); if (!id) return;
    if (visible && !essai) { etat('<h2>Merci !</h2><p role="status">Nous vérifions le paiement…</p>'); $('actif').scrollIntoView({ block: 'center' }); }
    appeler({ action: 'retour', paiement: id }).then(function (r) {
      if (r.attente) {
        if (!visible) return;
        if (essai < 8) return setTimeout(function () { retour(essai + 1, true); }, 4000);
        suivre('achat-attente-longue'); return etat('<h2>Paiement en cours</h2><p>La banque n\'a pas encore répondu. Rechargez cette page dans une minute : votre code s\'affichera ici.</p><p class="petit">Référence : ' + esc(id) + '</p>');
      }
      var l = lireCookie('wg_codes').split('.').filter(Boolean); if (l.indexOf(r.code) < 0) l.push(r.code);
      poserCookie('wg_codes', l.join('.')); ecrire('codes', l); ecrire('code', r.code);
      if (r.produit === 'PA' && r.six !== undefined && lireCookie('wg_six') !== '1') poserCookie('wg_six', r.six ? '1' : '0');
      ecrire('commande', { ref: id, code: r.code, date: new Date().toLocaleDateString('fr-FR') });
      suivre('achat-ok-' + r.produit); suivre('achat-ok-de-' + (lire('paiement-de') || 'direct'));
      ecrire('paiement', null); ecrire('paiement-de', null);
      history.replaceState(null, '', location.pathname);
      montrerActif(r.code);
      $('actif').firstChild.textContent = 'Merci ! Votre Pass famille est actif';
      $('actif').scrollIntoView({ block: 'center' });
      document.documentElement.classList.add('wg-pass-actif');
    }).catch(function (x) {
      if (x && x.message === 'non_paye') {
        ecrire('paiement', null); ecrire('paiement-de', null); $('actif').hidden = true;
        if (visible) { suivre('achat-echec'); history.replaceState(null, '', location.pathname); erreur('Le paiement n\'est pas allé au bout : rien n\'a été débité. Vous pouvez réessayer.'); $('p-err').scrollIntoView({ block: 'center' }); }
      } else if (visible) etat('<h2>Un instant</h2><p>Nous n\'arrivons pas à vérifier le paiement. Rechargez la page, ou écrivez à <a href="mailto:' + CONTACT + '">' + CONTACT + '</a> avec cette référence : vous recevrez votre code.</p><p class="petit">Référence : ' + esc(id) + '</p>');
    });
  }

  var code = codePass();
  if (code) montrerActif(code);
  if (lire('paiement')) retour(0, /[?&]achat=1/.test(location.search));
  window.addEventListener('load', function () { suivre('pass-vue-de-' + de); });
})();
