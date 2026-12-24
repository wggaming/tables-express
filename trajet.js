/* « Défi Trajet » (24/12/2026, idée retenue par Matthieu) : une partie qui dure le temps du trajet, 5, 10 ou 20 minutes.
   Utilisé par jeu.html et additions.html. Règles : pas de compte à rebours stressant, aucun point ni temps perdu, une étape tous les 10 calculs
   (l'étape change la sorte de calcul), les erreurs reviennent comme d'habitude. Le temps s'arrête quand l'écran est éteint ou la page cachée,
   et on termine toujours le calcul commencé. Une partie gratuite sert pour un trajet, comme pour toute autre partie. */
(function () {
  'use strict';
  var DUREES = [[5, '🚗', 'Petit trajet'], [10, '🚆', 'Trajet moyen'], [20, '✈️', 'Grand trajet']];
  function suivi(n) { try { if (window.track) window.track(n); } catch (e) {} }

  function choisir(partir) {
    var d = document.createElement('dialog'); d.className = 'wgt'; d.setAttribute('aria-labelledby', 'wgt-t');
    d.innerHTML = '<h2 id="wgt-t">Combien de temps dure le trajet ?</h2>' +
      DUREES.map(function (x) { return '<button type="button" class="wgt-b" data-min="' + x[0] + '"><span aria-hidden="true">' + x[1] + '</span><b>' + x[0] + ' minutes</b><small>' + x[2] + '</small></button>'; }).join('') +
      '<p>Tu joues à ton rythme. Si l\'écran s\'éteint, le jeu t\'attend. Il marche aussi sans réseau.</p><button type="button" class="wgt-x">Fermer</button>';
    function fermer() { if (d.close && d.open) d.close(); else d.remove(); }
    d.querySelector('.wgt-x').addEventListener('click', fermer);
    d.addEventListener('click', function (e) { if (e.target === d) fermer(); });
    d.addEventListener('close', function () { d.remove(); });
    [].forEach.call(d.querySelectorAll('[data-min]'), function (b) { b.addEventListener('click', function () { fermer(); partir(+b.getAttribute('data-min')); }); });
    document.body.appendChild(d);
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    suivi('trajet-choix');
  }

  /* lien direct (?trajet=1) : si « Qui joue ? » (sauvegarde.js) s'affiche, l'enfant répond d'abord, puis choisit la durée */
  function parLien(partir) {
    choisir(partir);
    var n = 0, attend = false, t = setInterval(function () {
      var d = document.querySelector('dialog.wgt'), qui = document.querySelector('.wgs-fond');
      if (qui && d) { attend = true; d.close(); }
      else if (attend && !qui) { attend = false; choisir(partir); }
      if (++n > 300 || (!d && !attend && !qui)) clearInterval(t);
    }, 200);
  }

  /* temps = secondes restantes ; total = secondes du trajet */
  function afficher(horloge, barre, G) {
    var total = G.trajet * 60, fait = Math.min(1, 1 - G.time / total), txt = G.time > 0 ? Math.ceil(G.time / 60) + ' min' : '🏁';
    if (horloge.firstChild && horloge.firstChild.nodeType === 3) { if (horloge.firstChild.nodeValue !== txt) horloge.firstChild.nodeValue = txt; }
    else horloge.insertBefore(document.createTextNode(txt), horloge.firstChild);
    barre.style.transform = 'scaleX(' + fait + ')';
    var v = barre.parentNode.querySelector('.wgt-v');
    if (!v) { v = document.createElement('span'); v.className = 'wgt-v'; barre.parentNode.appendChild(v); }
    if (v.dataset.min !== String(G.trajet)) { v.dataset.min = G.trajet; v.textContent = DUREES.filter(function (x) { return x[0] === G.trajet; })[0][1]; }
    v.style.left = fait * 100 + '%';
  }
  function ranger(barre) { var v = barre.parentNode.querySelector('.wgt-v'); if (v) v.remove(); barre.parentNode.classList.remove('route'); }

  /* écran de fin ; appris = calculs devenus sus pendant le trajet (tables seulement) */
  function bilan($, G, appris) {
    var n = G.ok, pc = G.asked ? n / G.asked : 0, st = !G.asked ? 0 : pc >= .9 ? 3 : pc >= .7 ? 2 : 1, h = '';
    for (var i = 0; i < 3; i++) h += '<span class="' + (i < st ? 'on' : '') + '">★</span>';
    $('stars').innerHTML = h;
    $('rank').textContent = G.time > 0 ? 'Trajet arrêté en route' : '🏁 Trajet terminé, bravo !';
    $('final').textContent = n;
    $('final').setAttribute('data-partage', 'J\'ai réussi ' + n + (n > 1 ? ' calculs' : ' calcul') + ' pendant mon trajet. Tu me bats ?');
    $('newbest').textContent = (n > 1 ? 'calculs réussis' : 'calcul réussi') + ' pendant ton trajet';
    if (appris && appris.length) $('gains').insertAdjacentHTML('beforeend', '<p class="wgp-gagne"><span aria-hidden="true">🧠</span><b>' + appris.length + (appris.length > 1 ? ' nouveaux calculs sus' : ' nouveau calcul su') + '</b><small>' + appris.slice(0, 6).join(', ') + (appris.length > 6 ? '…' : '') + '</small></p>');
  }

  var css = document.createElement('style');
  css.textContent = 'dialog.wgt{border:0;border-radius:24px;padding:20px;box-sizing:border-box;width:calc(100% - 24px);max-width:380px;max-height:calc(100dvh - 24px);overflow:auto;background:var(--card,#fff);color:var(--ink,#1b2150);font-family:var(--body,system-ui);text-align:center}dialog.wgt::backdrop{background:#0008}' +
    '.wgt h2{font-size:26px;line-height:1.15;margin:0 0 14px}.wgt p{margin:12px 0 4px;font-size:15px;color:var(--muted,#565e92)}' +
    '.wgt-b{display:grid;grid-template-columns:auto 1fr;gap:0 14px;align-items:center;text-align:left;width:100%;margin:0 0 10px;padding:10px 16px;border-radius:18px;background:var(--key,#eef);color:inherit;box-shadow:0 4px 0 var(--line,#ccd)}.wgt-b span{grid-row:1/3;font-size:36px;line-height:1.1}.wgt-b b{font:800 22px/1.2 var(--display,system-ui)}.wgt-b small{font-size:14px;color:var(--muted,#565e92)}' +
    '.wgt-x{background:none;color:var(--muted,#565e92);text-decoration:underline;font-weight:800;min-height:44px;padding:6px 14px}.wgt button:focus-visible{outline:3px solid var(--violet,#6c4dff);outline-offset:2px}' +
    '.bar.route{position:relative;overflow:visible;margin-top:12px}.wgt-v{position:absolute;top:50%;font-size:24px;line-height:1;transform:translate(-50%,-60%) scaleX(-1);pointer-events:none}.wgt-v[data-min="20"]{transform:translate(-50%,-60%) rotate(45deg)}';
  document.head.appendChild(css);
  window.WGTrajet = { choisir: choisir, parLien: parLien, afficher: afficher, ranger: ranger, bilan: bilan, suivi: suivi };
})();
