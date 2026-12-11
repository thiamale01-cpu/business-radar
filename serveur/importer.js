/* BUSINESS RADAR – Import d'une édition rédigée à la main (ex. Radar international n°1), lancé par GitHub Actions.
   FICHIER = chemin dans serveur/editions/. Rien n'est écrit si le contrôle échoue. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { verifierEdition } from './edition.js';

function stop(m) { console.error('ERREUR : ' + m); process.exit(1); }
const { FIREBASE_SERVICE_ACCOUNT, FICHIER } = process.env;
if (!FIREBASE_SERVICE_ACCOUNT) stop('le secret FIREBASE_SERVICE_ACCOUNT est absent.');
if (!/^[a-z0-9-]+\.json$/.test(FICHIER || '')) stop('FICHIER doit être un nom de fichier du dossier serveur/editions (ex. radar-international-2026-12-11.json).');

let r;
try { r = JSON.parse(readFileSync(new URL('./editions/' + FICHIER, import.meta.url), 'utf8')); } catch { stop('fichier introuvable ou JSON invalide : ' + FICHIER); }
const erreurs = verifierEdition(r);
if (erreurs.length) stop('édition refusée :\n- ' + erreurs.join('\n- '));

const ctx = { window: {} };
vm.runInNewContext(readFileSync(new URL('../config.js', import.meta.url), 'utf8'), ctx);
let compte;
try { compte = JSON.parse(FIREBASE_SERVICE_ACCOUNT); } catch { stop('FIREBASE_SERVICE_ACCOUNT doit contenir tout le fichier JSON de Firebase.'); }
if (compte.project_id !== ctx.window.BR_CONFIG.firebase.projectId) stop('la clé Firebase ne correspond pas au projet.');

const db = getFirestore(initializeApp({ credential: cert(compte) }));
const users = (await db.collection('users').get()).docs;
if (users.length !== 1) stop(`${users.length} compte(s) trouvé(s) dans Firestore, un seul attendu.`);
await users[0].ref.collection('reports').doc(r.id).set(r);
console.log(`Importé : ${r.titre} (${r.opportunites.length} opportunités, ${r.sources.length} sources).`);
process.exit(0);
