/* Hors connexion : garde les jeux en cache pour jouer sans réseau (train, voiture, appli sur l'écran d'accueil).
   Pages et scripts : réseau d'abord (toujours la dernière version), cache si pas de réseau. Polices : cache d'abord.
   Ne touche ni aux statistiques (stats.js, GoatCounter), ni au paiement ni aux codes (autres domaines, requêtes POST). */
var CACHE = 'tables-express-v21';
var BASE = ["/", "/sauvegarde.js", "/acheter.html", "/additions.html", "/apprendre-tables-de-multiplication.html", "/meilleurs-jeux-tables-de-multiplication.html", "/baby-sitter-en.html", "/baby-sitter.html", "/enseignants.html", "/index.html", "/jeu.html", "/jeux-educatifs-ce1.html", "/jeux-educatifs-ce2.html", "/jeux-educatifs-cm1.html", "/jeux-educatifs-cm2.html", "/jeux-educatifs-cp.html", "/legal.html", "/merci.html", "/nos-jeux.html", "/enfant-expatrie-programme-francais.html", "/table-de-1.html", "/table-de-10.html", "/table-de-2.html", "/table-de-3.html", "/table-de-4.html", "/table-de-5.html", "/table-de-6.html", "/table-de-7.html", "/table-de-8.html", "/table-de-9.html", "/tables-de-multiplication-a-imprimer.html", "/vacances-de-noel.html", "/vacances-noel.html", "/codes.js", "/noel-pass.js", "/ecran-accueil.js", "/veille.js", "/profils.js", "/progression.js", "/trajet.js", "/parents.html", "/achat-retour.js", "/serie.js", "/fete.js", "/demo.js", "/favicon.svg", "/apple-touch-icon.png", "/icon-192.png"];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(BASE.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.origin === location.origin) {
    if (u.pathname.endsWith('stats.js')) return;
    /* 24/12 : toujours redemander au serveur si le fichier a changé. Sinon le navigateur pouvait mélanger une ancienne page et un nouveau script. */
    var net = r.mode === 'navigate' ? new Request(r.url, { cache: 'no-cache', redirect: 'manual', credentials: 'same-origin' }) : new Request(r, { cache: 'no-cache' });
    e.respondWith(fetch(net).then(function (res) {
      if (res.ok && res.type === 'basic') { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, copy); }); }
      return res;
    }).catch(function () {
      return caches.match(r, { ignoreSearch: true }).then(function (m) {
        return m || (r.mode === 'navigate' ? caches.match('/') : Response.error());
      });
    }));
  } else if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(r).then(function (m) {
      return m || fetch(r).then(function (res) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, copy); }); return res; });
    }));
  }
});
