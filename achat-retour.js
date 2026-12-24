/* Déblocage automatique après paiement (24/12/2026, brief de Matthieu). Utilisé par acheter.html, merci.html, jeu.html et additions.html.
   1. acheter.html crée le paiement : le script Google (automatisation/envoi-code.gs) rend son numéro et un jeton secret de 64 caractères, gardés ici.
   2. merci.html (ou le jeu, si la page a été fermée) demande au script : « ce paiement est-il payé ? ». Le script interroge Mollie, vérifie le jeton,
      et ne rend le code que si l'argent est bien arrivé. Le navigateur ne décide de rien et ne connaît aucune clé.
   3. Le code passe ensuite par la vérification habituelle (codes.js, 3 appareils au plus). Le mail avec le code part toujours : il sert aux autres appareils.
   Tant que le script Google en ligne ne rend pas de jeton, rien n'est gardé et le parcours reste celui d'avant.
   La clé « te-paiement » n'est pas envoyée dans la sauvegarde en ligne (règle EXCLU de sauvegarde.js). */
(function () {
  'use strict';
  var URL_SCRIPT = 'https://script.google.com/macros/s/AKfycbzhXyh__fb8u1AZ0g0B1362XseuyOm6aDYrBoh9mmRgH03n1vYSqt8z45d8Ad5KK7nZrw/exec';
  var CLE = 'te-paiement', DUREE = 2 * 864e5;
  function fini() { try { localStorage.removeItem(CLE); } catch (e) {} }
  function lire() {
    try { var a = JSON.parse(localStorage.getItem(CLE)); if (a && a.id && a.jeton && Date.now() - a.t < DUREE) return a; if (a) fini(); } catch (e) {}
    return null;
  }
  function garder(id, jeton) { if (!id || !jeton) return; try { localStorage.setItem(CLE, JSON.stringify({ id: id, jeton: jeton, t: Date.now() })); } catch (e) {} }
  /* Rend { etat: 'paid' | 'open' | 'failed'…, code } ou null si le service ne répond pas */
  function etat() {
    var a = lire(); if (!a) return Promise.resolve(null);
    return fetch(URL_SCRIPT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'etat', id: a.id, jeton: a.jeton }) })
      .then(function (r) { return r.json(); }).then(function (d) { return d && d.ok ? d : null; }).catch(function () { return null; });
  }
  function verifier() { return etat().then(function (d) { return d && d.code || ''; }); }
  window.WGAchat = { garder: garder, lire: lire, etat: etat, verifier: verifier, fini: fini };
})();
