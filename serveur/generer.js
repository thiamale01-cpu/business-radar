/* BUSINESS RADAR – Génération du rapport, lancée par GitHub Actions.
   Les secrets viennent de l'environnement ; aucun n'est écrit ici ni affiché. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import Anthropic from '@anthropic-ai/sdk';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { generer } from './rapport.js';

function stop(m) { console.error('ERREUR : ' + m); process.exit(1); }
const { FIREBASE_SERVICE_ACCOUNT, ANTHROPIC_API_KEY, FORCE, TYPE } = process.env;
/* « auto » : le lundi, Radar international ; les autres jours, rapport Sénégal et Afrique. */
const type = !TYPE || TYPE === 'auto' ? (new Date().getUTCDay() === 1 ? 'international' : 'local') : TYPE;
if (!['local', 'international'].includes(type)) stop('TYPE doit valoir auto, local ou international.');
console.log('Type de rapport : ' + type);
if (!ANTHROPIC_API_KEY) stop('le secret ANTHROPIC_API_KEY est absent.');
if (!FIREBASE_SERVICE_ACCOUNT) stop('le secret FIREBASE_SERVICE_ACCOUNT est absent.');

const ctx = { window: {} };
for (const f of ['config.js', 'data.js']) vm.runInNewContext(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), ctx);
let compte;
try { compte = JSON.parse(FIREBASE_SERVICE_ACCOUNT); } catch { stop('FIREBASE_SERVICE_ACCOUNT doit contenir tout le fichier JSON de Firebase.'); }
if (compte.project_id !== ctx.window.BR_CONFIG.firebase.projectId) stop('la clé Firebase ne correspond pas au projet.');

try {
  await generer({
    db: getFirestore(initializeApp({ credential: cert(compte) })),
    client: new Anthropic({ apiKey: ANTHROPIC_API_KEY.trim(), maxRetries: 3 }),
    domaines: [...ctx.window.BR_DATA.domaines], zones: [...ctx.window.BR_DATA.zones], quotaIA: ctx.window.BR_CONFIG.quotaIA ?? 3, quotaHorsSenegal: ctx.window.BR_CONFIG.quotaHorsSenegal ?? 4,
    paysAO: [...(ctx.window.BR_DATA.paysAO || [])], force: FORCE === 'oui', type
  });
} catch (e) {
  stop(e.status === 401 ? 'clé API Claude refusée : vérifiez ANTHROPIC_API_KEY.' : e.message);
}
process.exit(0);
