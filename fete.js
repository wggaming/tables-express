/* Fin de partie plus festive (jeu.html, additions.html) : étoiles une par une, score qui rebondit, confettis dès 2 étoiles.
   Affichage seulement : ne lit que les étoiles affichées, ne touche ni au score, ni au chrono, ni aux règles. */
(function () {
  var fin = document.getElementById('end'), et = document.getElementById('stars'); if (!fin || !et || !window.MutationObserver) return;
  var st = document.createElement('style');
  st.textContent = '@media (prefers-reduced-motion:no-preference){#end.fete .stars span{display:inline-block;animation:fpop .5s both}#end.fete .stars span:nth-child(2){animation-delay:.25s}#end.fete .stars span:nth-child(3){animation-delay:.5s}' +
    '#end.fete .final{animation:fpop .6s .7s both}}@keyframes fpop{0%{transform:scale(.2);opacity:0}60%{transform:scale(1.25);opacity:1}100%{transform:scale(1)}}' +
    '#end .stars{font-size:64px}#end .final{font-size:clamp(64px,20vw,92px);line-height:1}' +
    '.fconf{position:fixed;top:-20px;width:11px;height:16px;border-radius:3px;z-index:50;pointer-events:none;animation:ftombe linear both}@keyframes ftombe{to{transform:translate(var(--x),105vh) rotate(var(--r))}}';
  document.head.appendChild(st);
  var calme = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function confettis(k) {
    var c = ['#ffc83d', '#e8434a', '#12b886', '#6c4dff', '#58c4ff'];
    for (var i = 0; i < k; i++) { (function () {
      var s = document.createElement('i'), d = 1.6 + Math.random() * 1.6; s.className = 'fconf'; s.setAttribute('aria-hidden', 'true');
      s.style.cssText = 'left:' + Math.random() * 96 + 'vw;background:' + c[i % 5] + ';animation-duration:' + d + 's;animation-delay:' + Math.random() * .7 + 's';
      s.style.setProperty('--x', (Math.random() * 80 - 40) + 'px'); s.style.setProperty('--r', Math.random() * 900 + 'deg');
      document.body.appendChild(s); setTimeout(function () { s.remove(); }, 4200);
    })(); }
  }
  new MutationObserver(function () {
    if (fin.hidden) { fin.classList.remove('fete'); document.querySelectorAll('.fconf').forEach(function (s) { s.remove(); }); return; }
    if (fin.classList.contains('fete')) return;
    fin.classList.add('fete');
    if (!calme && et.querySelectorAll('.on').length >= 2) confettis(et.querySelectorAll('.on').length === 3 ? 70 : 35);
  }).observe(fin, { attributes: true, attributeFilter: ['hidden'] });
})();
