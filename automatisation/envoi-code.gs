/**
 * Tables Express : envoi automatique du code après paiement Mollie.
 * Google Apps Script (gratuit), à coller dans script.google.com depuis le compte Gmail de Matthieu.
 *
 * Parcours :
 *  1. acheter.html envoie { nom, mail } ici (doPost) ; on crée un paiement Mollie de 4,99 €
 *     avec le nom et le mail en métadonnées, et on renvoie l'adresse de la page de paiement.
 *  2. Mollie prévient ce script quand le paiement change d'état (webhook, doPost avec id=tr_…),
 *     et un déclencheur toutes les 5 minutes repasse sur les paiements récents (filet de sécurité).
 *  3. Paiement « paid » et pas encore traité : on prend le code suivant du lot et on l'envoie par mail.
 *
 * Les codes : code n° i = 'TE' + 10 caractères tirés de HMAC-SHA256(GRAINE, 'TE:' + i).
 * Le site ne connaît que leurs empreintes (codes.js, 1 000 codes, n° 1 à 1000).
 *
 * Propriétés du script (Paramètres du projet > Propriétés du script) :
 *   MOLLIE_KEY = clé API live_… (Mollie > Développeurs > Clés API)
 *   SEED       = la graine secrète (fichier privé SECRET-graine-codes.txt)
 *   NEXT       = (facultatif) n° du prochain code à envoyer, 1 par défaut
 */

var PRIX = '4.99';
var DESCRIPTION = 'Table Express illimité';
var SITE = 'https://jeux.wagramconseil.fr';
var CONTACT = 'matthieu@wagramconseil.fr';
var NB_CODES = 1000;
var ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k); }

/* ---------- Codes ---------- */
function codeNumero_(i) {
  var sig = Utilities.computeHmacSha256Signature('TE:' + i, prop_('SEED'));
  var s = 'TE';
  for (var j = 0; j < 10; j++) s += ALPHA.charAt(sig[j] & 31);
  return s.slice(0, 2) + '-' + s.slice(2, 7) + '-' + s.slice(7);
}

/* ---------- Mollie ---------- */
function mollie_(method, path, body) {
  var opt = { method: method, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + prop_('MOLLIE_KEY') } };
  if (body) { opt.contentType = 'application/json'; opt.payload = JSON.stringify(body); }
  var r = UrlFetchApp.fetch('https://api.mollie.com/v2/' + path, opt);
  var d = JSON.parse(r.getContentText() || '{}');
  if (r.getResponseCode() >= 300) throw new Error('Mollie ' + r.getResponseCode() + ' : ' + (d.detail || r.getContentText()));
  return d;
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* Appelé par le site (création du paiement) et par Mollie (webhook). */
function doPost(e) {
  var p = (e && e.parameter) || {};
  if (p.id) {                      // webhook Mollie : id=tr_xxx
    try { traiter_(p.id); } catch (err) { console.error(err); }
    return ContentService.createTextOutput('ok');
  }
  try {
    var b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var nom = String(b.nom || '').trim().slice(0, 100);
    var mail = String(b.mail || '').trim().slice(0, 200);
    if (nom.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) return json_({ ok: false, erreur: 'donnees' });
    var pay = mollie_('post', 'payments', {
      amount: { currency: 'EUR', value: PRIX },
      description: DESCRIPTION,
      redirectUrl: SITE + '/merci.html',
      webhookUrl: ScriptApp.getService().getUrl(),
      locale: 'fr_FR',
      metadata: { app: 'tables-express', nom: nom, mail: mail }
    });
    return json_({ ok: true, url: pay._links.checkout.href });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, erreur: 'serveur' });
  }
}

function doGet() { return ContentService.createTextOutput('Tables Express : service d\'envoi des codes actif.'); }

/* ---------- Traitement d'un paiement ---------- */
function traiter_(id) {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('envoye:' + id)) return;
  var pay = mollie_('get', 'payments/' + encodeURIComponent(id));
  if (pay.status !== 'paid' || !pay.metadata || pay.metadata.app !== 'tables-express') return;
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (props.getProperty('envoye:' + id)) return;   // déjà traité pendant l'attente
    var n = parseInt(props.getProperty('NEXT') || '1', 10);
    if (n > NB_CODES) {
      MailApp.sendEmail(CONTACT, 'Tables Express : plus de codes disponibles', 'Paiement ' + id + ' de ' + pay.metadata.mail + ' : le lot de codes est épuisé. Envoie un code à la main et demande un nouveau lot.');
      return;
    }
    var code = codeNumero_(n);
    envoyerCode_(pay.metadata.nom, pay.metadata.mail, code);
    props.setProperty('NEXT', String(n + 1));
    props.setProperty('envoye:' + id, JSON.stringify({ n: n, mail: pay.metadata.mail, date: new Date().toISOString() }));
  } finally {
    lock.releaseLock();
  }
}

function envoyerCode_(nom, mail, code) {
  var prenom = String(nom).split(/\s+/)[0];
  var texte =
    'Bonjour ' + prenom + ',\n\n' +
    'Merci pour ton achat ! Voici ton code Tables Express :\n\n' +
    '    ' + code + '\n\n' +
    'Ce code est valable à vie : il débloque pour toujours Tables Express et Calcul Express, sans abonnement.\n\n' +
    'Pour l\'utiliser :\n' +
    '1. Ouvre le jeu : ' + SITE + '/jeu.html\n' +
    '2. Tape le code dans le champ « J\'ai déjà un code ».\n' +
    'L\'accès illimité s\'active tout de suite. Le code marche sur 2 appareils de la famille (par exemple la tablette de ton enfant et ton téléphone).\n\n' +
    'Garde ce mail : si les données du navigateur sont effacées, il suffit de retaper le code.\n\n' +
    'Une question ? Réponds simplement à ce mail.\n\n' +
    'Bon jeu !\nMatthieu, Tables Express';
  var html = texte
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace('    ' + code, '<span style="display:inline-block;font:700 26px monospace;letter-spacing:2px;background:#f2efff;padding:10px 16px;border-radius:10px">' + code + '</span>')
    .replace(/\n/g, '<br>');
  MailApp.sendEmail({
    to: mail,
    bcc: CONTACT,
    replyTo: CONTACT,
    name: 'Tables Express',
    subject: 'Ton code Tables Express (valable à vie)',
    body: texte,
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5">' + html + '</div>'
  });
}

/* ---------- Filet de sécurité : toutes les 5 minutes ---------- */
function verifierPaiementsRecents() {
  var d = mollie_('get', 'payments?limit=50');
  (d._embedded && d._embedded.payments || []).forEach(function (p) {
    if (p.status === 'paid' && p.metadata && p.metadata.app === 'tables-express') {
      try { traiter_(p.id); } catch (err) { console.error(err); }
    }
  });
}

/* ---------- À lancer une fois depuis l'éditeur ---------- */
function installer() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('verifierPaiementsRecents').timeBased().everyMinutes(5).create();
  if (!prop_('SEED') || !prop_('MOLLIE_KEY')) throw new Error('Renseigne SEED et MOLLIE_KEY dans les propriétés du script.');
  mollie_('get', 'payments?limit=1');            // vérifie la clé Mollie
  console.log('OK. Code n° 1 = ' + codeNumero_(1) + ' (prochain envoyé : n° ' + (prop_('NEXT') || '1') + ')');
}

/* Pour envoyer un code à la main (ex. ancien lien de paiement) : renseigne nom et mail, puis Exécuter. */
function envoiManuel() {
  var nom = 'Prénom Nom', mail = 'adresse@exemple.fr';
  var props = PropertiesService.getScriptProperties();
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var n = parseInt(props.getProperty('NEXT') || '1', 10);
    var code = codeNumero_(n);
    envoyerCode_(nom, mail, code);
    props.setProperty('NEXT', String(n + 1));
    console.log('Envoyé ' + code + ' (n° ' + n + ') à ' + mail);
  } finally { lock.releaseLock(); }
}
