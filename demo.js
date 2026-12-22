/* Démo jouable (accueil et nos-jeux.html) : 3 calculs, le train avance à chaque bonne réponse.
   Usage : <div data-demo></div> puis <script src="/demo.js" defer></script>. Sans dépendance, rien n'est enregistré.
   Ce n'est pas une partie : elle ne compte pas dans les 3 parties gratuites. */
(function () {
  var box = document.querySelector('[data-demo]'); if (!box) return;
  var Q = [['5 × 3', 15, [15, 12, 20]], ['9 + 8', 17, [16, 18, 17]], ['7 × 8', 56, [54, 56, 48]]];
  var DIRE = ['Bravo !', 'Et de deux !', 'Champion !'];
  var css = '.dx{background:#fff;color:#1b2150;border-radius:28px;overflow:hidden;box-shadow:0 8px 0 rgba(20,10,80,.28);width:100%;max-width:440px;margin:0 auto;position:relative;text-align:center}' +
    '.dx *{box-sizing:border-box}.dx-hud{position:absolute;z-index:2;top:12px;left:14px;right:14px;display:flex;justify-content:space-between;align-items:flex-start;pointer-events:none}' +
    '.dx-pill{background:#fff;border-radius:99px;padding:5px 13px;font:800 15px/1.3 var(--body);box-shadow:0 3px 0 rgba(20,10,80,.18)}' +
    '.dx-score{font:800 26px/1.1 var(--display);background:#ffc83d}.dx-score.pop{animation:dxpop .45s}' +
    '.dx svg{display:block;width:100%;height:auto}.dx-train{transition:transform .9s cubic-bezier(.3,1.3,.6,1)}.dx-roue{transform-box:fill-box;transform-origin:center;transition:transform .9s}' +
    '.dx-et{opacity:.25;transform-box:fill-box;transform-origin:center;transition:opacity .2s}.dx-et.on{opacity:1;animation:dxpop .5s}' +
    '.dx-fum{animation:dxfum 2.4s infinite ease-out;transform-box:fill-box;transform-origin:center}.dx-fum:nth-child(2){animation-delay:.8s}.dx-fum:nth-child(3){animation-delay:1.6s}' +
    '.dx-bas{padding:8px 14px 16px;min-height:158px}.dx-q{font:800 44px/1.15 var(--display);margin:0}.dx-q b{color:#e8434a}' +
    '.dx-dit{font:800 15px/1.3 var(--body);color:#565e92;min-height:20px;margin:0 0 8px}.dx-dit.ok{color:#087a57}.dx-dit.non{color:#c4262e}' +
    '.dx-rep{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.dx-rep button{font:800 30px/1 var(--display);height:62px;border:0;border-radius:18px;color:#fff;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.24);touch-action:manipulation}' +
    '.dx-rep button:nth-child(1){background:#6c4dff}.dx-rep button:nth-child(2){background:#d83a78}.dx-rep button:nth-child(3){background:#0c7f9e}' +
    '.dx-rep button:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.24)}.dx-rep button:focus-visible,.dx-go:focus-visible{outline:4px solid #ffc83d;outline-offset:2px}' +
    '.dx-rep button.juste{background:#087a57}.dx-rep button.faux{animation:dxnon .4s;opacity:.4}' +
    '.dx-fin{font:800 32px/1.1 var(--display);margin:0}.dx-stars{font-size:46px;line-height:1.05;color:#f0a800;margin:0}.dx-stars span{display:inline-block;animation:dxpop .5s both}.dx-stars span:nth-child(2){animation-delay:.18s}.dx-stars span:nth-child(3){animation-delay:.36s}' +
    '.dx-go{display:block;margin-top:10px;background:#e8434a;color:#fff;border-radius:16px;padding:13px;text-decoration:none;font:800 22px/1.15 var(--display);box-shadow:0 5px 0 rgba(0,0,0,.22)}' +
    '.dx-conf{position:absolute;top:38%;left:50%;width:10px;height:14px;border-radius:3px;pointer-events:none;z-index:3;animation:dxconf 1.3s ease-out both}' +
    '@keyframes dxpop{0%{transform:scale(.3)}60%{transform:scale(1.3)}100%{transform:scale(1)}}@keyframes dxnon{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}' +
    '@keyframes dxfum{0%{transform:translate(0,0) scale(.4);opacity:.95}100%{transform:translate(-26px,-34px) scale(1.5);opacity:0}}' +
    '@keyframes dxconf{0%{transform:translate(0,0)}100%{transform:translate(var(--x),var(--y)) rotate(var(--r));opacity:0}}' +
    '@media (prefers-reduced-motion:reduce){.dx *,.dx-conf{animation:none!important;transition:none!important}.dx-conf,.dx-fum{display:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  function roue(x, r) { return '<g class="dx-roue"><circle cx="' + x + '" cy="172" r="' + r + '" fill="#1b2150"/><circle cx="' + x + '" cy="172" r="' + (r * .45) + '" fill="#ffc83d"/><path d="M' + (x - r + 2) + ' 172H' + (x + r - 2) + '" stroke="#ffc83d" stroke-width="2"/></g>'; }
  function wagon(x, c) {
    return '<path d="M' + (x + 36) + ' 163h10" stroke="#1b2150" stroke-width="4"/><rect x="' + x + '" y="132" width="38" height="33" rx="7" fill="' + c + '"/><rect x="' + x + '" y="157" width="38" height="8" rx="4" fill="#1b2150" opacity=".25"/>' +
      '<path class="dx-et" transform="translate(' + (x + 19) + ' 146)" d="M0-11 3.2-3.8 11-3 5.2 2.3 6.9 10 0 6-6.9 10-5.2 2.3-11-3-3.2-3.8Z" fill="#ffd84d" stroke="#fff" stroke-width="1.5"/>' + roue(x + 9, 8) + roue(x + 29, 8);
  }
  var svg = '<svg viewBox="0 0 400 196" aria-hidden="true"><defs><linearGradient id="dxc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#58c4ff"/><stop offset="1" stop-color="#d9f4ff"/></linearGradient></defs>' +
    '<rect width="400" height="196" fill="url(#dxc)"/><circle cx="205" cy="42" r="22" fill="#ffd84d"/><circle cx="198" cy="39" r="2.4" fill="#7a4b00"/><circle cx="212" cy="39" r="2.4" fill="#7a4b00"/><path d="M197 47q8 7 16 0" fill="none" stroke="#7a4b00" stroke-width="2.4" stroke-linecap="round"/>' +
    '<g fill="#fff"><path d="M92 74a11 11 0 0 1 21-5 9 9 0 0 1 13 9H88a6 6 0 0 1 4-4Z"/><path d="M286 82a11 11 0 0 1 21-5 9 9 0 0 1 13 9h-38a6 6 0 0 1 4-4Z"/></g>' +
    '<path d="M0 134q70-56 150-12t130-14 120 12v76H0Z" fill="#8fdc7c"/><path d="M0 158q90-30 200-8t200-8v54H0Z" fill="#55bf62"/>' +
    '<g fill="#2f9a52"><circle cx="38" cy="116" r="14"/><circle cx="268" cy="112" r="12"/></g><path d="M38 126v16M268 122v14" stroke="#7a4b2a" stroke-width="5"/>' +
    '<rect y="180" width="400" height="16" fill="#c9a36b"/><path d="M0 181h400" stroke="#5a4a7a" stroke-width="4"/><path d="M4 189h392" stroke="#8a6a3c" stroke-width="6" stroke-dasharray="9 11"/>' +
    '<g><path d="M378 178v-88" stroke="#5a4a7a" stroke-width="5"/><path d="M376 90h-34l8 11-8 11h34Z" fill="#e8434a"/><path d="M359 95l2 4 4.500.500-3.300 3 .900 4.500-4.100-2.200-4 2.200.8-4.500-3.300-3 4.500-.500Z" fill="#ffd84d"/></g>' +
    '<g class="dx-train"><g>' + '<circle class="dx-fum" cx="197" cy="106" r="7" fill="#fff"/><circle class="dx-fum" cx="197" cy="106" r="7" fill="#fff"/><circle class="dx-fum" cx="197" cy="106" r="7" fill="#fff"/></g>' +
    wagon(6, '#ff8a3c') + wagon(50, '#12b886') + wagon(94, '#e0448a') +
    '<path d="M190 128v-15h-4v-5h22v5h-4v15Z" fill="#1b2150"/><rect x="166" y="126" width="56" height="38" rx="15" fill="#6c4dff"/><rect x="138" y="98" width="40" height="66" rx="8" fill="#5636e0"/><rect x="132" y="92" width="52" height="10" rx="5" fill="#ffc83d"/><rect x="144" y="107" width="28" height="27" rx="6" fill="#d9f4ff"/>' +
    /* le conducteur : un renard */
    '<path d="M148 118l1-9 7 5M168 118l-1-9-7 5" fill="#f07a24"/><path d="M147 121a11 10 0 0 1 22 0q-2 12-11 13-9-1-11-13Z" fill="#f07a24"/><path d="M150 125q8-3 8 1 0-4 8-1-2 8-8 9-6-1-8-9Z" fill="#fff"/><circle cx="154" cy="120" r="1.700" fill="#1b2150"/><circle cx="162" cy="120" r="1.700" fill="#1b2150"/><circle cx="158" cy="127" r="1.900" fill="#1b2150"/>' +
    '<rect x="138" y="152" width="86" height="12" rx="6" fill="#ffc83d"/><circle cx="222" cy="142" r="6" fill="#fff4b8"/><path d="M222 164l15 13h-17Z" fill="#e8434a"/>' + roue(152, 11) + roue(180, 9) + roue(203, 9) + '</g></svg>';
  box.innerHTML = '<div class="dx" role="group" aria-label="Démo : trois calculs pour essayer"><div class="dx-hud"><span class="dx-pill dx-n"></span><span class="dx-pill dx-score">0 pt</span></div>' + svg + '<div class="dx-bas"></div></div>';
  var $ = function (s) { return box.querySelector(s); }, bas = $('.dx-bas'), n = 0, score = 0, rate = false, t0 = false;
  function suivi(e) { try { window.track && window.track(e); } catch (x) {} }
  function joli(q) { return q.replace(/([×+])/, '<b>$1</b>'); }
  function avance() {
    $('.dx-train').style.transform = 'translateX(' + n * 40 + 'px)';
    box.querySelectorAll('.dx-roue').forEach(function (r) { r.style.transform = 'rotate(' + n * 360 + 'deg)'; });
    box.querySelectorAll('.dx-et').forEach(function (e, i) { e.classList.toggle('on', i >= 3 - n); });
  }
  function confettis(k) {
    var c = ['#ffc83d', '#e8434a', '#12b886', '#6c4dff', '#58c4ff'];
    for (var i = 0; i < k; i++) { (function () {
      var s = document.createElement('i'), a = Math.random() * 6.28, d = 70 + Math.random() * 130; s.className = 'dx-conf'; s.style.background = c[i % 5];
      s.style.setProperty('--x', Math.cos(a) * d + 'px'); s.style.setProperty('--y', Math.sin(a) * d + 40 + 'px'); s.style.setProperty('--r', Math.random() * 720 + 'deg');
      box.firstChild.appendChild(s); setTimeout(function () { s.remove(); }, 1400);
    })(); }
  }
  function question(focus) {
    rate = false; var q = Q[n]; $('.dx-n').textContent = 'Calcul ' + (n + 1) + ' sur 3';
    bas.innerHTML = '<p class="dx-q">' + joli(q[0]) + ' = ?</p><p class="dx-dit" aria-live="polite">' + (n ? 'Continue, le train avance !' : 'Touche la bonne réponse') + '</p><div class="dx-rep">' + q[2].map(function (v) { return '<button type="button">' + v + '</button>'; }).join('') + '</div>';
    bas.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { repondre(b, +b.textContent); }); });
    if (focus) bas.querySelector('button').focus({ preventScroll: true });
  }
  function repondre(b, v) {
    var q = Q[n], dit = bas.querySelector('.dx-dit');
    if (!t0) { t0 = true; suivi('demo-commencee'); }
    if (v !== q[1]) { rate = true; b.classList.add('faux'); b.disabled = true; dit.className = 'dx-dit non'; dit.textContent = 'Presque ! Essaie encore.'; return; }
    bas.querySelectorAll('button').forEach(function (x) { x.disabled = true; }); b.classList.add('juste');
    bas.querySelector('.dx-q').innerHTML = joli(q[0]) + ' = ' + q[1];
    dit.className = 'dx-dit ok'; dit.textContent = DIRE[n]; score += rate ? 10 : 20; n++;
    var s = $('.dx-score'); s.textContent = score + ' pts'; s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop');
    avance(); confettis(n === 3 ? 40 : 14);
    var clavier = document.activeElement === b && b.matches(':focus-visible');
    setTimeout(function () { n < 3 ? question(clavier) : fin(clavier); }, 1100);
  }
  function fin(focus) {
    suivi('demo-terminee'); $('.dx-n').textContent = 'Terminus !';
    var but = box.getAttribute('data-demo') || 'jeu.html';
    bas.innerHTML = '<p class="dx-stars" aria-hidden="true"><span>★</span><span>★</span><span>★</span></p><p class="dx-fin" role="status">' + score + ' points !</p><a class="dx-go">Jouer une vraie partie</a>';
    var a = bas.querySelector('a'); a.href = but; a.addEventListener('click', function () { suivi('demo-vers-jeu'); }); if (focus) a.focus({ preventScroll: true });
  }
  question();
})();
