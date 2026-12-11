/* BUSINESS RADAR – Envoi du dernier rapport par e-mail (Gmail), lancé par GitHub Actions.
   Les secrets viennent de l'environnement ; aucun n'est écrit ici ni affiché.
   MODE=rapport : envoie le dernier rapport s'il est récent et pas encore envoyé.
   MODE=dernier : renvoie le dernier rapport, quel que soit son âge. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import nodemailer from 'nodemailer';
import { estAnnoncable } from './messages.js';
import { courrielPour } from './courriel-contenu.js';

function stop(m) { console.error('ERREUR : ' + m); process.exit(1); }

const { FIREBASE_SERVICE_ACCOUNT, GMAIL_ADRESSE, GMAIL_MOT_DE_PASSE_APPLI, MAIL_DESTINATAIRE, MODE } = process.env;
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
const snap = await u.ref.collection('reports').orderBy('date', 'desc').limit(1).get();
if (snap.empty) { console.log('Aucun rapport.'); process.exit(0); }
const r = snap.docs[0].data();
const suivi = u.ref.collection('envois').doc(snap.docs[0].id);

if (MODE !== 'dernier') {
  if (!estAnnoncable(r)) { console.log('Aucun nouveau rapport à envoyer.'); process.exit(0); }
  const s = await suivi.get();
  if (s.exists && s.data().courriel) { console.log('Ce rapport a déjà été envoyé par e-mail.'); process.exit(0); }
}

const { sujet, html, texte } = courrielPour(r, CFG.siteUrl);
const transport = nodemailer.createTransport({ service: 'gmail', auth: { user: GMAIL_ADRESSE.trim(), pass: GMAIL_MOT_DE_PASSE_APPLI.replace(/\s+/g, '') } });
try {
  await transport.sendMail({ from: `Business Radar <${GMAIL_ADRESSE.trim()}>`, to: (MAIL_DESTINATAIRE || GMAIL_ADRESSE).trim(), subject: sujet, html, text: texte });
} catch (e) {
  stop(e.responseCode === 535 ? 'Gmail refuse la connexion : vérifiez GMAIL_ADRESSE et le mot de passe d\'application.' : "échec de l'envoi (" + (e.code || e.responseCode || 'inconnu') + ').');
}
await suivi.set({ courriel: new Date().toISOString() }, { merge: true });
console.log(`E-mail envoyé : ${r.titre}.`);
process.exit(0);
