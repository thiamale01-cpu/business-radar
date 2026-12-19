/* BUSINESS RADAR – Génération du rapport, lancée par GitHub Actions.
   Les secrets viennent de l'environnement ; aucun n'est écrit ici ni affiché. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import Anthropic from '@anthropic-ai/sdk';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { generer } from './rapport.js';
import { genererDeals } from './deals.js';
import { signalerIncident } from './incident.js';

function stop(m) { console.error('ERREUR : ' + m); process.exit(1); }
const { FIREBASE_SERVICE_ACCOUNT, ANTHROPIC_API_KEY, FORCE, TYPE, ANNONCE } = process.env;
/* « auto » : le lundi, Radar international ; les autres jours, rapport Sénégal et Afrique. */
const type = !TYPE || TYPE === 'auto' ? (new Date().getUTCDay() === 1 ? 'international' : 'local') : TYPE;
if (!['local', 'international', 'deals'].includes(type)) stop('TYPE doit valoir auto, local, international ou deals.');
/* Deal Hunter, lancement manuel : adresse d'une annonce à analyser (facultatif) */
let annonce = null;
if (type === 'deals' && ANNONCE && ANNONCE.trim()) {
  try { const x = new URL(ANNONCE.trim()); if (!['https:', 'http:'].includes(x.protocol)) throw 0; annonce = x.href; } catch { stop("ANNONCE doit être l'adresse complète d'une annonce (https://…)."); }
}
console.log('Type de rapport : ' + type);
if (!ANTHROPIC_API_KEY) stop('le secret ANTHROPIC_API_KEY est absent.');
if (!FIREBASE_SERVICE_ACCOUNT) stop('le secret FIREBASE_SERVICE_ACCOUNT est absent.');

const ctx = { window: {} };
for (const f of ['config.js', 'data.js']) vm.runInNewContext(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), ctx);
let compte;
try { compte = JSON.parse(FIREBASE_SERVICE_ACCOUNT); } catch { stop('FIREBASE_SERVICE_ACCOUNT doit contenir tout le fichier JSON de Firebase.'); }
if (compte.project_id !== ctx.window.BR_CONFIG.firebase.projectId) stop('la clé Firebase ne correspond pas au projet.');

try {
  const db = getFirestore(initializeApp({ credential: cert(compte) }));
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.trim(), maxRetries: 3 });
  if (type === 'deals') await genererDeals({ db, client, force: FORCE === 'oui', annonce });
  else await generer({
    db, client,
    domaines: [...ctx.window.BR_DATA.domaines], zones: [...ctx.window.BR_DATA.zones], quotaIA: ctx.window.BR_CONFIG.quotaIA ?? 3, quotaHorsSenegal: ctx.window.BR_CONFIG.quotaHorsSenegal ?? 4,
    paysAO: [...(ctx.window.BR_DATA.paysAO || [])], force: FORCE === 'oui', type
  });
} catch (e) {
  /* Crédit épuisé, clé refusée… : l'application l'affiche (un seul incident par type et par jour suffit) */
  try { await signalerIncident(getFirestore(), { source: type, erreur: e }); } catch { /* rien */ }
  stop(e.status === 401 ? 'clé API Claude refusée : vérifiez ANTHROPIC_API_KEY.' : e.message);
}
process.exit(0);
