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

/* Déblocage automatique au retour sur le site (24/12/2026) : le navigateur de l'acheteur a gardé le n° du paiement et son jeton secret.
   Le code n'est rendu que si Mollie confirme le paiement ET si le jeton est celui mis dans les métadonnées à la création. */
function etat_(b) {
  var id = String(b.id || ''), jeton = String(b.jeton || '');
  if (!/^tr_[A-Za-z0-9]{5,40}$/.test(id) || !/^[a-f0-9]{64}$/.test(jeton)) return { ok: false, erreur: 'donnees' };
  var pay = mollie_('get', 'payments/' + id), m = pay.metadata || {};
  if (m.app !== 'tables-express' || m.jeton !== jeton) return { ok: false, erreur: 'donnees' };
  if (pay.status !== 'paid' || (pay.amountRefunded && Number(pay.amountRefunded.value) > 0)) return { ok: true, etat: pay.status === 'paid' ? 'refunded' : pay.status };
  traiter_(id);                    // envoie le mail si le webhook n'est pas encore passé (sans effet sinon)
  var fait = JSON.parse(prop_('envoye:' + id) || 'null');
  return { ok: true, etat: 'paid', code: fait && fait.n ? codeNumero_(fait.n) : '' };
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
    if (b.action === 'compte') { try { envoyerCompte_(b.cle); } catch (err) { console.error(err); } return json_({ ok: true }); }
    if (b.action === 'etat') return json_(etat_(b));
    var nom = String(b.nom || '').trim().slice(0, 100);
    var mail = String(b.mail || '').trim().slice(0, 200);
    if (nom.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) return json_({ ok: false, erreur: 'donnees' });
    var jeton = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    var pay = mollie_('post', 'payments', {
      amount: { currency: 'EUR', value: PRIX },
      description: DESCRIPTION,
      redirectUrl: SITE + '/merci.html',
      webhookUrl: ScriptApp.getService().getUrl(),
      locale: 'fr_FR',
      metadata: { app: 'tables-express', nom: nom, mail: mail, jeton: jeton }
    });
    return json_({ ok: true, url: pay._links.checkout.href, id: pay.id, jeton: jeton });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, erreur: 'serveur' });
  }
}

function doGet() { return ContentService.createTextOutput('Tables Express : service d\'envoi des codes actif.'); }

/* ---------- Traitement d'un paiement ---------- */
function traiter_(id) {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('envoye:' + id) || props.getProperty('recu:' + id)) return;
  var pay = mollie_('get', 'payments/' + encodeURIComponent(id));
  if (pay.status === 'paid' && pay.metadata && pay.metadata.recu) return traiterRecu_(pay);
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
    envoyerCode_(pay.metadata.nom, pay.metadata.mail, code, pay);
    props.setProperty('NEXT', String(n + 1));
    props.setProperty('envoye:' + id, JSON.stringify({ n: n, mail: pay.metadata.mail, date: new Date().toISOString() }));
  } finally {
    lock.releaseLock();
  }
}

function envoyerCode_(nom, mail, code, pay) {
  var prenom = String(nom).split(/\s+/)[0];
  var produit = pay && pay.metadata && pay.metadata.produit;
  var autre = (produit === 'pass' || produit === 'pack') ? codeService_(pay.id) : '';
  var texteAutre = !autre ? '' : produit === 'pass'
    ? 'Merci pour ton achat ! Voici ton code Pass famille (tous nos jeux, toutes les classes, et les photos de Ma dictée) :\n\n    ' + autre + '\n\nSur chaque site, touche un jeu de la version complète puis « J\'ai déjà un code ». Liste des jeux : ' + SITE + '/nos-jeux.html\n\n'
    : 'Merci pour ton achat ! Voici ton code Ma dictée (photos de leçon et correction de copie) :\n\n    ' + autre + '\n\nÀ taper sur https://dictee.wagramconseil.fr dans « J\'ai déjà un code ».\n\n';
  var texte =
    'Bonjour ' + prenom + ',\n\n' +
    texteAutre +
    (texteAutre ? 'Et voici ton code Tables Express :\n\n' : 'Merci pour ton achat ! Voici ton code Tables Express :\n\n') +
    '    ' + code + '\n\n' +
    'Ce code est valable à vie : il débloque pour toujours Tables Express et Calcul Express, sans abonnement.\n\n' +
    'Pour l\'utiliser :\n' +
    '1. Sur l\'appareil de ton enfant, touche ce lien, tout se débloque : ' + SITE + '/jeu.html?code=' + code + '\n' +
    '2. Ou ouvre ' + SITE + '/jeu.html et tape le code dans le champ « J\'ai déjà un code ».\n' +
    'Le code marche sur 3 appareils de la famille (par exemple la tablette de ton enfant et ton téléphone).\n\n' +
    'Garde ce mail : si les données du navigateur sont effacées, il suffit de retaper le code.\n\n' +
    'Une question ? Réponds simplement à ce mail.\n\n' +
    'Bon jeu !\nMatthieu, Tables Express' +
    (pay ? '\n\n' + recuTexte_(pay) : '');
  var html = texte
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace('    ' + code, CODE_HTML_(code))
    .replace(/\n/g, '<br>');
  if (autre) html = html.replace('&nbsp;&nbsp;&nbsp;&nbsp;' + autre, CODE_HTML_(autre)).replace('    ' + autre, CODE_HTML_(autre));
  MailApp.sendEmail({
    to: mail,
    bcc: CONTACT,
    replyTo: CONTACT,
    name: 'Tables Express',
    subject: produit === 'pass' ? 'Ton reçu et tes codes Pass famille (valables à vie)' : produit === 'pack' ? 'Ton reçu et tes codes du Pack de Noël (valables à vie)' : 'Ton code Tables Express (valable à vie)',
    body: texte,
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5">' + html + '</div>'
  });
}

/* ---------- Filet de sécurité : toutes les 5 minutes ---------- */
function verifierPaiementsRecents() {
  var d = mollie_('get', 'payments?limit=50');
  (d._embedded && d._embedded.payments || []).forEach(function (p) {
    if (p.status === 'paid' && p.metadata && (p.metadata.app === 'tables-express' || p.metadata.recu)) {
      try { traiter_(p.id); } catch (err) { console.error(err); }
    }
  });
  try { alerteVentes_(d._embedded && d._embedded.payments || []); } catch (err) { console.error(err); }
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

/* ---------- Alerte à chaque vente (tous les sites, tous les paiements Mollie du compte) ----------
 * Ajouté le 05/12/2026. Appelé toutes les 5 minutes par verifierPaiementsRecents.
 * Au 1er passage, les paiements déjà payés sont marqués « vus » sans alerte.
 */
var ALERTE_A = 'matthieu.coleaux@gmail.com';

function alerteVentes_(pays) {
  var props = PropertiesService.getScriptProperties();
  var init = !props.getProperty('ALERTE_INIT');
  pays.forEach(function (p) {
    if (p.status !== 'paid' || props.getProperty('alerte:' + p.id)) return;
    if (!init) { try { envoyerAlerte_(p, ''); } catch (err) { console.error(err); return; } }
    props.setProperty('alerte:' + p.id, '1');
  });
  if (init) props.setProperty('ALERTE_INIT', new Date().toISOString());
}

function siteDe_(p) {
  var m = p.metadata || {};
  var s = m.app || m.site || m.matiere || '';
  try { if (!s && p.redirectUrl) s = p.redirectUrl.split('/')[2]; } catch (e) {}
  if (!s && (p.paymentLinkId || (p._links && p._links.paymentLink))) s = 'lien de paiement Mollie';
  return s || '?';
}

function envoyerAlerte_(p, prefixe) {
  var m = p.metadata || {}, det = p.details || {};
  var nom = m.nom || m.name || det.consumerName || det.cardHolder || '';
  var mail = m.mail || m.email || p.billingEmail || '';
  var montant = String(p.amount.value).replace('.', ',') + ' €';
  var site = siteDe_(p);
  var quand = Utilities.formatDate(new Date(p.paidAt || p.createdAt), 'Europe/Paris', 'dd/MM/yyyy HH:mm');
  var sujet = prefixe + '💰 Vente ' + montant + ' · ' + site + (nom ? ' · ' + nom : '');
  var corps =
    'Nouvelle vente encaissée par Mollie.\n\n' +
    'Montant : ' + montant + '\n' +
    'Produit : ' + (p.description || '?') + '\n' +
    'Site : ' + site + '\n' +
    'Acheteur : ' + (nom || 'nom non transmis par Mollie') + (mail ? ' <' + mail + '>' : '') + '\n' +
    'Moyen : ' + (p.method || '?') + '\n' +
    'Payé le : ' + quand + ' (Paris)\n' +
    'Paiement : ' + p.id + '\n' +
    (p._links && p._links.dashboard ? 'Mollie : ' + p._links.dashboard.href + '\n' : '') +
    (Object.keys(m).length ? 'Métadonnées : ' + JSON.stringify(m, function (k, v) { return k === 'jeton' ? undefined : v; }) + '\n' : '');
  MailApp.sendEmail({ to: ALERTE_A, name: 'Alerte ventes', subject: sujet, body: corps });
}

/* Test : renvoie l'alerte du dernier paiement payé, avec [TEST] dans l'objet. */
function testAlerte() {
  var d = mollie_('get', 'payments?limit=50');
  var p = ((d._embedded && d._embedded.payments) || []).filter(function (x) { return x.status === 'paid'; })[0];
  if (!p) { console.log('Aucun paiement payé'); return; }
  envoyerAlerte_(p, '[TEST] ');
  console.log('Alerte test envoyée pour ' + p.id + ' (' + p.description + ')');
  alerteVentes_(d._embedded.payments);   // initialise le suivi
  console.log('Suivi initialisé : ' + PropertiesService.getScriptProperties().getProperty('ALERTE_INIT'));
}


/* ---------- Reçu par mail (ajouté le 05/12/2026, décision de Matthieu : mail facultatif pour les Pass) ----------
 * Le service de paiement (Worker dictee-ia) met metadata.recu = adresse quand l'acheteur l'a saisie (Pass classe…)
 * et fait appeler ce script par Mollie (webhook). On récupère le code auprès du service (action retour)
 * et on envoie un reçu avec le code. Suivi : propriété recu:<tr_id>.
 */
var SERVICE = 'https://dictee-ia.wagramconseil15.workers.dev';
var VENDEUR = 'WG Conseil, SAS, 45 boulevard Gouvion-Saint-Cyr, 75017 Paris, SIRET 993 059 294 00013, TVA FR16 993 059 294';
var CLASSES_ = { CP: 'CP', C1: 'CE1', C2: 'CE2', M1: 'CM1', M2: 'CM2' };

function CODE_HTML_(c) { return '<span style="display:inline-block;font:700 24px monospace;letter-spacing:2px;background:#f2efff;padding:10px 16px;border-radius:10px">' + c + '</span>'; }

function codeService_(id) {
  try {
    var r = UrlFetchApp.fetch(SERVICE, { method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify({ action: 'retour', paiement: id }) });
    var d = JSON.parse(r.getContentText() || '{}');
    return d.code || '';
  } catch (e) { console.error(e); return ''; }
}

function recuTexte_(p) {
  var quand = Utilities.formatDate(new Date(p.paidAt || p.createdAt), 'Europe/Paris', 'dd/MM/yyyy à HH:mm');
  return 'REÇU\n' +
    'Produit : ' + (p.description || '') + '\n' +
    'Montant payé : ' + String(p.amount.value).replace('.', ',') + ' € TTC\n' +
    'Date : ' + quand + '\n' +
    'Référence du paiement : ' + p.id + '\n' +
    'Vendeur : ' + VENDEUR;
}

function traiterRecu_(pay) {
  var props = PropertiesService.getScriptProperties();
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    if (props.getProperty('recu:' + pay.id)) return;
    var mail = String(pay.metadata.recu || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) return;
    var code = codeService_(pay.id);
    if (!code) {
      MailApp.sendEmail(CONTACT, 'Reçu non envoyé : code introuvable', 'Paiement ' + pay.id + ' (' + pay.description + ') pour ' + mail + ' : le service de paiement n\'a pas rendu de code. Envoie le reçu à la main.');
      props.setProperty('recu:' + pay.id, JSON.stringify({ erreur: 'code', date: new Date().toISOString() }));
      return;
    }
    envoyerRecu_(mail, code, pay);
    props.setProperty('recu:' + pay.id, JSON.stringify({ mail: mail, date: new Date().toISOString() }));
  } finally { lock.releaseLock(); }
}

function envoyerRecu_(mail, code, pay) {
  var pre = code.slice(0, 2), cl = CLASSES_[pre];
  var quoi = cl
    ? 'Il ouvre, pour le ' + cl + ', tous les jeux de maths, français, anglais et sciences, les photos de Ma dictée et le jeu des additions (Calcul Express).\n\n' +
      'Pour l\'utiliser sur un autre appareil : ouvre https://maths.wagramconseil.fr (ou français, anglais, sciences), touche un jeu de la version complète puis « J\'ai déjà un code ». Pour les additions : ' + SITE + '/additions.html'
    : 'Pour l\'utiliser sur un autre appareil : ouvre le jeu, touche un jeu de la version complète puis « J\'ai déjà un code ».';
  var texte =
    'Bonjour,\n\n' +
    'Merci pour ton achat ! Voici ton code, valable à vie :\n\n' +
    '    ' + code + '\n\n' +
    quoi + '\n\n' +
    'Le code marche sur 3 appareils de la famille. Garde ce mail : si les données du navigateur sont effacées, il suffit de retaper le code.\n\n' +
    'Une question ? Réponds simplement à ce mail.\n\n' +
    'Bon jeu !\nMatthieu, Wagram Jeux\n\n' +
    recuTexte_(pay);
  var html = texte
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace('    ' + code, CODE_HTML_(code))
    .replace(/\n/g, '<br>');
  MailApp.sendEmail({
    to: mail,
    bcc: CONTACT,
    replyTo: CONTACT,
    name: 'Wagram Jeux',
    subject: 'Ton reçu et ton code ' + (cl ? 'Pass classe ' + cl : '') + ' (valable à vie)',
    body: texte,
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5">' + html + '</div>'
  });
}

/* Test : envoie à ALERTE_A le reçu qu'aurait reçu l'acheteur du dernier Pass classe payé, sans rien marquer. */
function testRecu() {
  var d = mollie_('get', 'payments?limit=50');
  var p = ((d._embedded && d._embedded.payments) || []).filter(function (x) { return x.status === 'paid' && x.metadata && /^classe_/.test(x.metadata.produit || ''); })[0];
  if (!p) { console.log('Aucun Pass classe payé'); return; }
  var code = codeService_(p.id);
  console.log('Code rendu par le service : ' + (code ? code.slice(0, 3) + '…' : 'AUCUN'));
  if (code) envoyerRecu_(ALERTE_A, code, p);
}


/* ---------- Code du compte des jeux (11/12/2026, Matthieu : « code + mail du parent facultatif ») ----------
   Le Worker dictee-ia envoie { action: 'compte', cle } ; on lui redemande le mail et les prénoms (action compte_info, sans en-tête Origin) :
   ce script n'écrit donc qu'à une adresse enregistrée par le Worker (3 envois par adresse et par jour au plus). */
var SERVICE_JEUX = 'https://dictee-ia.wagramconseil15.workers.dev';
function envoyerCompte_(cle) {
  cle = String(cle || '');
  if (!/^[A-Z0-9]{6,12}$/.test(cle)) return;
  var r = UrlFetchApp.fetch(SERVICE_JEUX, { method: 'post', contentType: 'text/plain', payload: JSON.stringify({ action: 'compte_info', cle: cle }), muteHttpExceptions: true });
  var d = JSON.parse(r.getContentText() || '{}');
  if (!d.ok || !d.mail) return;
  var code = /^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{8}$/.test(cle) ? cle.slice(0, 4) + '-' + cle.slice(4) : cle; // code choisi (ex. ELEONORE) : tel quel
  var noms = (d.prenoms || []).slice(0, 4).map(function (n) { return String(n).slice(0, 20); });
  var liste = noms.length > 1 ? noms.slice(0, -1).join(', ') + ' et ' + noms[noms.length - 1] : (noms[0] || '');
  var de = !liste ? '' : (/^[aeiouyhàâäéèêëîïôöûüAEIOUYHÀÂÉÈÊÎÔÛ]/.test(liste) ? ' d\'' : ' de ') + liste;
  var texte =
    'Bonjour,\n\n' +
    'Voici le code du compte' + de + ' sur nos jeux (Tables Express, Ma dictée, maths, français, anglais, sciences, carte de France et frise d\'histoire) :\n\n' +
    '    ' + code + '\n\n' +
    'Avec ce code, on retrouve le profil et toute la progression sur n\'importe quel téléphone, tablette ou ordinateur : ouvrez un de nos jeux, touchez « 👤 Mon compte », puis « Se connecter » et écrivez ce code.\n' +
    'Tous nos jeux : ' + SITE + '/nos-jeux.html\n\n' +
    'Gardez ce mail. Ce code n\'est pas un code d\'achat : la version complète se débloque toujours avec le code de votre Pass, si vous en avez un.\n' +
    'Pour supprimer le compte : « 👤 Mon compte », puis « Supprimer le compte ».\n\n' +
    'Bon jeu !\nMatthieu, Wagram Jeux';
  MailApp.sendEmail({ to: d.mail, name: 'Wagram Jeux', subject: 'Le code du compte' + de + ' sur nos jeux', body: texte });
}
