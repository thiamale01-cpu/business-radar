/* BUSINESS RADAR – Traite une demande faite dans l'application (« Lancer maintenant »).
   Lancé toutes les 15 minutes par GitHub Actions ; ne fait rien (et ne coûte rien) sans demande.
   Écrit « lance=oui » dans GITHUB_OUTPUT quand un rapport a été produit, pour l'annoncer ensuite. */
import { readFileSync, appendFileSync } from 'node:fs';
import vm from 'node:vm';
import Anthropic from '@anthropic-ai/sdk';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { generer } from './rapport.js';
import { genererDeals } from './deals.js';
import { demandeEnAttente, signalerIncident } from './incident.js';

function stop(m) { console.error('ERREUR : ' + m); process.exit(1); }
const sortie = (k, v) => { if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`); };
const { FIREBASE_SERVICE_ACCOUNT, ANTHROPIC_API_KEY } = process.env;
if (!FIREBASE_SERVICE_ACCOUNT) stop('le secret FIREBASE_SERVICE_ACCOUNT est absent.');

const ctx = { window: {} };
for (const f of ['config.js', 'data.js']) vm.runInNewContext(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), ctx);
let compte;
try { compte = JSON.parse(FIREBASE_SERVICE_ACCOUNT); } catch { stop('FIREBASE_SERVICE_ACCOUNT doit contenir tout le fichier JSON de Firebase.'); }
if (compte.project_id !== ctx.window.BR_CONFIG.firebase.projectId) stop('la clé Firebase ne correspond pas au projet.');
const db = getFirestore(initializeApp({ credential: cert(compte) }));

const users = (await db.collection('users').get()).docs;
if (users.length !== 1) stop(`${users.length} compte(s) trouvé(s) dans Firestore, un seul attendu.`);
const u = users[0];
const rapports = (await u.ref.collection('reports').orderBy('date', 'desc').limit(40).get()).docs.map((d) => d.data());
const { limite, demande } = demandeEnAttente(u.data().demandes, rapports);
if (limite) { console.log('Limite de lancements manuels du jour atteinte : demande ignorée.'); process.exit(0); }
if (!demande) { console.log('Aucune demande en attente.'); process.exit(0); }
console.log(`Demande ${demande.id} : ${demande.type}${demande.annonce ? ' (annonce transmise)' : ''}.`);

try {
  if (!ANTHROPIC_API_KEY) throw Object.assign(new Error('clé API absente'), { status: 401 });
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.trim(), maxRetries: 3 });
  let annonce = null;
  if (demande.type === 'deals' && demande.annonce) { try { const x = new URL(demande.annonce); if (['https:', 'http:'].includes(x.protocol)) annonce = x.href; } catch { /* adresse illisible : chasse complète */ } }
  const r = demande.type === 'deals'
    ? await genererDeals({ db, client, force: true, annonce, demandeId: demande.id })
    : await generer({ db, client, force: true, type: demande.type,
      domaines: [...ctx.window.BR_DATA.domaines], zones: [...ctx.window.BR_DATA.zones], paysAO: [...(ctx.window.BR_DATA.paysAO || [])],
      quotaIA: ctx.window.BR_CONFIG.quotaIA ?? 3, quotaHorsSenegal: ctx.window.BR_CONFIG.quotaHorsSenegal ?? 4 });
  if (r) await u.ref.collection('reports').doc(r.id).set({ demandeId: demande.id }, { merge: true });
  sortie('lance', 'oui');
} catch (e) {
  const inc = await signalerIncident(db, { source: demande.type, erreur: e, demandeId: demande.id });
  console.error('ERREUR : ' + (inc ? inc.message : e.message));
  sortie('lance', 'oui');      // l'incident est annoncé sur l'iPhone
  process.exit(1);
}
process.exit(0);
