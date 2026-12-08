/* BUSINESS RADAR – Point d'entrée lancé par GitHub Actions.
   Les secrets viennent de l'environnement ; aucun n'est écrit ici ni affiché. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as webpush from 'web-push';
import { traiter } from './envoi.js';

function stop(m) { console.error('ERREUR : ' + m); process.exit(1); }

const { FIREBASE_SERVICE_ACCOUNT, VAPID_PRIVATE_KEY, MODE } = process.env;
if (!FIREBASE_SERVICE_ACCOUNT) stop('le secret FIREBASE_SERVICE_ACCOUNT est absent.');
if (!VAPID_PRIVATE_KEY) stop('le secret VAPID_PRIVATE_KEY est absent.');

/* La clé publique est lue dans config.js : une seule source pour l'app et l'envoi */
const ctx = { window: {} };
vm.runInNewContext(readFileSync(new URL('../config.js', import.meta.url), 'utf8'), ctx);
const CFG = ctx.window.BR_CONFIG;

let compte;
try { compte = JSON.parse(FIREBASE_SERVICE_ACCOUNT); } catch { stop('FIREBASE_SERVICE_ACCOUNT doit contenir tout le fichier JSON de Firebase.'); }
if (compte.project_id !== CFG.firebase.projectId) stop('la clé Firebase ne correspond pas au projet ' + CFG.firebase.projectId + '.');

try { webpush.setVapidDetails(CFG.siteUrl, CFG.vapidPublicKey, VAPID_PRIVATE_KEY.trim()); }
catch { stop('VAPID_PRIVATE_KEY est invalide : recopiez la clé entière.'); }

const db = getFirestore(initializeApp({ credential: cert(compte) }));
const mode = MODE === 'test' ? 'test' : 'rapport';
const bilan = await traiter({ db, mode, envoyer: (sub, texte) => webpush.sendNotification(sub, texte, { TTL: 86400, urgency: 'high', timeout: 15000 }) });
console.log(`Appareils : ${bilan.appareils} · envoyées : ${bilan.envoyes} · échecs : ${bilan.echecs} · abonnements expirés : ${bilan.expires}`);
if (bilan.echecs) process.exit(1);
if (mode === 'test' && !bilan.envoyes) stop("aucun appareil n'a reçu le test. Activez d'abord les notifications dans l'application.");
process.exit(0);
