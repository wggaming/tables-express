/* L'écran ne se met pas en veille pendant qu'on joue (09/12/2026, Matthieu : « que l'iPad ou l'iPhone ne se mette pas en veille quand on joue »).
   API Screen Wake Lock (Safari iPhone et iPad depuis iOS 16.4, Chrome, Edge). Le verrou est pris au toucher (Safari le veut dans un geste),
   repris au retour sur l'onglet, et lâché après 5 minutes sans toucher l'écran : une tablette oubliée peut encore se mettre en veille. */
(function () {
  if (!('wakeLock' in navigator)) return;
  var verrou = null, demande = false, dernier = 0, INACTIF = 5 * 60 * 1000;
  function prendre() {
    if (verrou || demande || document.visibilityState !== 'visible') return;
    demande = true;
    navigator.wakeLock.request('screen').then(function (v) {
      demande = false; verrou = v;
      v.addEventListener('release', function () { if (verrou === v) verrou = null; });
    }).catch(function () { demande = false; });
  }
  function lacher() { if (verrou) { var v = verrou; verrou = null; v.release().catch(function () {}); } }
  function actif() { dernier = Date.now(); prendre(); }
  ['pointerdown', 'keydown'].forEach(function (t) { document.addEventListener(t, actif, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && Date.now() - dernier < INACTIF) prendre(); });
  setInterval(function () { if (verrou && Date.now() - dernier > INACTIF) lacher(); }, 30000);
})();
