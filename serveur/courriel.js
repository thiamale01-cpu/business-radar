/* BUSINESS RADAR – Envoi du dernier rapport par e-mail (Gmail), lancé par GitHub Actions.
   Les secrets viennent de l'environnement ; aucun n'est écrit ici ni affiché.
   MODE=rapport : envoie le dernier rapport s'il est récent et pas encore envoyé.
   MODE=dernier : renvoie le dernier rapport, quel que soit son âge. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import nodemailer from 'nodemailer';
import { estAnnoncable, estDeals, estIncident } from './messages.js';
import { courrielPour, courrielDeals } from './courriel-contenu.js';

function stop(m) { console.error('ERREUR : ' + m); process.exit(1); }

const { FIREBASE_SERVICE_ACCOUNT, GMAIL_ADRESSE, GMAIL_MOT_DE_PASSE_APPLI, MAIL_DESTINATAIRE, MODE, GENRE } = process.env;
if (!GMAIL_ADRESSE || !GMAIL_MOT_DE_PASSE_APPLI) { console.log("E-mail non configuré (secrets GMAIL_ADRESSE et GMAIL_MOT_DE_PASSE_APPLI absents) : rien envoyé."); process.exit(0); }
if (!FIREBASE_SERVICE_ACCOUNT) stop('le secret FIREBASE_SERVICE_ACCOUNT est absent.');

const ctx = { window: {} };
vm.runInNewContext(readFileSync(new URL('../config.js', import.meta.url), 'utf8'), ctx);
const CFG = ctx.window.BR_CONFIG;

let compte;
try { compte = JSON.parse(FIREBASE_SERVICE_ACCOUNT); } catch { stop('FIREBASE_SERVICE_ACCOUNT doit contenir tout le fichier JSON de Firebase.'); }
const db = getFirestore(initializeApp({ credential: cert(compte) }));

const users = (await db.collection('users').get()).docs;
if (users.length !== 1) stop(`${users.length} compte(s) trouvé(s) dans Firestore, un seul attendu.`);
const u = users[0];
/* GENRE=deals : seulement Deal Hunter ; GENRE=rapports : tout sauf Deal Hunter ; absent : tous */
const garder = (r) => !estIncident(r) && (GENRE === 'deals' ? estDeals(r) : GENRE === 'rapports' ? !estDeals(r) : true);
const docs = (await u.ref.collection('reports').orderBy('date', 'desc').limit(6).get()).docs.filter((d) => garder(d.data()));
if (!docs.length) { console.log('Aucun rapport.'); process.exit(0); }

const aEnvoyer = [];
if (MODE === 'dernier') aEnvoyer.push(docs[0]);
else for (const d of docs) {
  if (!estAnnoncable(d.data())) continue;
  const s = await u.ref.collection('envois').doc(d.id).get();
  if (!(s.exists && s.data().courriel)) aEnvoyer.push(d);
}
if (!aEnvoyer.length) { console.log('Aucun nouveau rapport à envoyer.'); process.exit(0); }

const transport = nodemailer.createTransport({ service: 'gmail', auth: { user: GMAIL_ADRESSE.trim(), pass: GMAIL_MOT_DE_PASSE_APPLI.replace(/\s+/g, '') } });
for (const d of aEnvoyer.reverse()) {
  const r = d.data();
  const { sujet, html, texte } = estDeals(r) ? courrielDeals(r, CFG.siteUrl) : courrielPour(r, CFG.siteUrl);
  try {
    await transport.sendMail({ from: `Business Radar <${GMAIL_ADRESSE.trim()}>`, to: (MAIL_DESTINATAIRE || GMAIL_ADRESSE).trim(), subject: sujet, html, text: texte });
  } catch (e) {
    stop(e.responseCode === 535 ? 'Gmail refuse la connexion : vérifiez GMAIL_ADRESSE et le mot de passe d\'application.' : "échec de l'envoi (" + (e.code || e.responseCode || 'inconnu') + ').');
  }
  await u.ref.collection('envois').doc(d.id).set({ courriel: new Date().toISOString() }, { merge: true });
  console.log(`E-mail envoyé : ${r.titre}.`);
}
process.exit(0);
