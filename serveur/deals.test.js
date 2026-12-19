import test from 'node:test';
import assert from 'node:assert/strict';
import { DC, controlerDeals, produireDeals, cleUrl } from './deals.js';
import { estAnnoncable, messagesPour } from './messages.js';
import { courrielDeals } from './courriel-contenu.js';
import { traiter } from './envoi.js';

const P = DC.nettoyerParams({});
const vide = DC.etatCapital(P, []);
const annonce = (x = {}) => ({
  prixDemande: 150000, categorie: 'informatique', comparables: [{ prix: 250000 }, { prix: 260000 }, { prix: 240000 }],
  scenarios: { prudent: 220000, central: 240000, optimiste: 260000 }, cibleProposee: 140000,
  couts: { transport: 5000, inspection: 0, reparation: 0, nettoyage: 2000, administratif: 0, stockage: 0, autres: 3000 },
  liquidite: { classe: '0-7' }, fraude: { niveau: 'LOW' }, inspectionPossible: true, notes: { etat: 12, vendeur: 10, demande: 8, logistique: 9 }, ...x
});

test('paramètres par défaut : capital 4,9 M, achat maximum 4 M, réserve jamais engagée', () => {
  assert.equal(P.capital, 4900000); assert.equal(P.plafondAchat, 4000000);
  assert.equal(vide.disponible, 4900000 - 400000 - 200000);
});

test('finance : prudent = min(médiane × décote, estimation IA), prix maximum respecte seuil et plancher', () => {
  const e = DC.evaluer(annonce(), P, vide);
  assert.equal(e.prudent, 210000);                    // médiane 250 000 × 0,85 = 212 500 → 210 000
  assert.equal(e.frais, 10000);
  assert.equal(e.prixMax, 150000);                    // min(210 000 / 1,2 ; 210 000 − 50 000) − 10 000 de frais
  assert.ok(e.marge >= P.margeMin && e.rendement >= 20);
  assert.equal(e.cible, Math.min(140000, e.prixMax));
});

test('marge à prix demandé suffisante : 25 points ; baisse de 25 % nécessaire : 0 point', () => {
  assert.equal(DC.evaluer(annonce({ prixDemande: 100000, cibleProposee: 95000 }), P, vide).notes.marge, 25);
  const e = DC.evaluer(annonce({ prixDemande: 400000 }), P, vide);
  assert.equal(e.notes.marge, 0);
});

test('test 3 du cahier des charges : transport et réparation absorbent la marge → rejet', () => {
  const e = DC.evaluer(annonce({ couts: { transport: 50000, reparation: 150000 } }), P, vide);
  assert.equal(e.niveau, 'rejet'); assert.match(e.blocages.join(), /Marge insuffisante/);
});

test('test 8 : capital insuffisant → rejet ; fraude critique → rejet', () => {
  const pauvre = DC.etatCapital({ capital: 700000 }, []);
  assert.equal(DC.evaluer(annonce(), P, pauvre).niveau, 'rejet');
  assert.match(DC.evaluer(annonce(), P, pauvre).blocages.join(), /Capital insuffisant/);
  assert.equal(DC.evaluer(annonce({ fraude: { niveau: 'CRITICAL' } }), P, vide).niveau, 'rejet');
});

test('test 4 : revente au-delà de 30 jours, stock plein ou risque élevé → au mieux surveillance', () => {
  assert.ok(DC.evaluer(annonce({ liquidite: { classe: 'plus-30' } }), P, vide).score <= 64);
  assert.ok(DC.evaluer(annonce({ fraude: { niveau: 'HIGH' } }), P, vide).score <= 64);
  const stock = [1, 2, 3].map((i) => ({ statut: 'en-stock', prixAchat: 10000, frais: [] }));
  assert.ok(DC.evaluer(annonce(), P, DC.etatCapital(P, stock)).score <= 64);
  assert.ok(DC.evaluer(annonce({ comparables: [] }), P, vide).score <= 64);
});

test('une bonne affaire documentée est prioritaire', () => {
  const e = DC.evaluer(annonce({ prixDemande: 100000, cibleProposee: 90000 }), P, vide);
  assert.equal(e.niveau, 'prioritaire'); assert.ok(e.score >= 80);
});

test('capital : stock engagé, résultat réel des ventes, alertes J+15/J+21/J+30', () => {
  const stock = [
    { statut: 'en-stock', prixAchat: 300000, frais: [{ montant: 20000 }], dateAchat: '2026-12-01' },
    { statut: 'vendu', prixAchat: 100000, frais: [{ montant: 10000 }], prixVente: 150000, dateAchat: '2026-11-01', dateVente: '2026-11-10' }
  ];
  const c = DC.etatCapital(P, stock);
  assert.equal(c.engage, 320000); assert.equal(c.realise, 40000);
  assert.equal(c.disponible, 4300000 - 320000 + 40000);
  assert.equal(DC.alerteStock(stock[0], new Date('2026-12-17T12:00:00Z')).niveau, 'reevaluer');
  assert.equal(DC.alerteStock(stock[0], new Date('2026-12-23T12:00:00Z')).niveau, 'baisse');
  assert.equal(DC.alerteStock(stock[0], new Date('2026-12-31T12:00:00Z')).niveau, 'sortie');
  assert.equal(DC.alerteStock(stock[1]), null);
});

/* ---------- Contrôles ---------- */
const urls = new Set(['https://www.expat-dakar.com/annonce/pc-1', 'https://www.expat-dakar.com/annonce/pc-2', 'https://sn.coinafrique.com/annonce/pc-3', 'https://sn.coinafrique.com/annonce/pc-4']);
const brutAnnonce = (x = {}) => ({
  titre: 'PC Dell', categorie: 'informatique', marque: 'Dell', modele: '7410', annee: '', etat: 'bon', ville: 'Dakar', quartier: 'Plateau',
  url: 'https://expat-dakar.com/annonce/pc-1/', source: 'S1', datePublication: '', prixDemande: 100000,
  vendeur: { nom: 'X', type: 'particulier', remarques: '' },
  comparables: [{ titre: 'a', url: 'https://www.expat-dakar.com/annonce/pc-2', prix: 250000, etat: '', comparabilite: 0.9, source: '' },
    { titre: 'b', url: 'https://sn.coinafrique.com/annonce/pc-3', prix: 240000, etat: '', comparabilite: 0.8, source: '' },
    { titre: 'inventé', url: 'https://faux.sn/annonce', prix: 900000, etat: '', comparabilite: 1, source: '' },
    { titre: 'trop différent', url: 'https://sn.coinafrique.com/annonce/pc-4', prix: 900000, etat: '', comparabilite: 0.2, source: '' }],
  prixNeuf: { prix: 0, source: '' }, scenarios: { prudent: 220000, central: 240000, optimiste: 260000 }, cibleProposee: 90000,
  couts: { transport: 5000, inspection: 0, reparation: 0, nettoyage: 2000, administratif: 0, stockage: 0, autres: 3000 }, hypothesesCouts: '',
  liquidite: { classe: '0-7', raisons: '' }, fraude: { niveau: 'LOW', signaux: [] }, inspectionPossible: true,
  notes: { etat: 12, vendeur: 10, demande: 8, logistique: 9 }, justifications: { etat: '', vendeur: '', demande: '', logistique: '' },
  aVerifier: ['État de la batterie'], messageVendeur: 'Bonjour, est-il disponible ? Pas d’acompte.', ...x
});

test('aucune annonce inventée : une adresse absente des pages trouvées est écartée', () => {
  const r = controlerDeals({ annonces: [brutAnnonce({ url: 'https://www.expat-dakar.com/annonce/inventee' }), brutAnnonce()] }, { sources: [{ id: 'S1', url: 'x' }], urlsVues: urls, params: P, capital: vide, idRapport: 'd1' });
  assert.equal(r.deals.length, 1);
  assert.equal(r.deals[0].url, 'https://www.expat-dakar.com/annonce/pc-1');   // adresse réelle, pas celle réécrite par l'IA
  assert.match(r.rejets.find((x) => x.titre === 'PC Dell').raison, /absente des pages trouvées/);
});

test('comparables : inventés ou trop différents retirés ; le mot acompte ne sort jamais dans le message', () => {
  const r = controlerDeals({ annonces: [brutAnnonce()] }, { sources: [], urlsVues: urls, params: P, capital: vide, idRapport: 'd1' });
  assert.deepEqual(r.deals[0].comparables.map((c) => c.titre), ['a', 'b']);
  assert.doesNotMatch(r.deals[0].messageVendeur, /acompte/i);
  assert.equal(r.deals[0].id, 'd1-1');
});

test('annonce transmise par l’utilisateur : son adresse est acceptée ; annonces déjà vues signalées', () => {
  const a = 'https://www.expat-dakar.com/annonce/ma-voiture';
  const r = controlerDeals({ annonces: [brutAnnonce({ url: a })] }, { sources: [], urlsVues: urls, params: P, capital: vide, annonce: a, idRapport: 'd1', dejaVues: [{ url: a + '?x=1', prix: 120000, date: '2026-12-15' }] });
  assert.equal(r.deals.length, 1);
  assert.equal(r.deals[0].dejaSignalee.prix, 120000);
  assert.equal(cleUrl('https://www.a.sn/x/'), cleUrl('https://a.sn/x?utm=1'));
});

test('production : recherche puis analyse, publiée même sans affaire', async () => {
  const appels = [];
  const client = { messages: { stream: (p) => { appels.push(p); const n = appels.length; return { finalMessage: async () => n === 1
    ? { stop_reason: 'end_turn', usage: { server_tool_use: { web_search_requests: 3 } }, content: [
      { type: 'web_search_tool_result', content: [...urls].map((url) => ({ url, page_age: 'December 18, 2026' })) },
      { type: 'text', text: 'PC Dell à 100 000 FCFA.', citations: [{ type: 'web_search_result_location', url: 'https://www.expat-dakar.com/annonce/pc-1', title: 'PC' }] }] }
    : { stop_reason: 'end_turn', usage: {}, content: [{ type: 'text', text: JSON.stringify({ synthese: 's', nonTrouve: '', annonces: [brutAnnonce({ prixDemande: 900000 })] }) }] } }; } } };
  const r = await produireDeals({ client, params: {}, now: new Date('2026-12-19T06:43:00Z'), log() {} });
  assert.equal(appels.length, 2);
  assert.equal(r.type, 'deals'); assert.equal(r.id, 'd202612190643');
  assert.equal(r.deals.length, 0); assert.equal(r.rejets.length, 1);           // trop cher : rejeté, rapport publié quand même
  assert.match(appels[0].messages[0].content, /4 000 000 FCFA/);
  assert.equal(r.capital.disponible, 4300000);
});

/* ---------- Notifications et e-mail ---------- */
const now = new Date('2026-12-19T08:10:00Z');
const rapportDeals = () => {
  const r = controlerDeals({ annonces: [brutAnnonce()] }, { sources: [], urlsVues: urls, params: P, capital: vide, idRapport: 'd1' });
  return { id: 'd1', type: 'deals', date: '2026-12-19T06:50:00Z', titre: 'Deal Hunter du 19 décembre 2026', capital: vide, ...r };
};

test('Deal Hunter : notification du rapport et alerte « prioritaire »', () => {
  const r = rapportDeals();
  assert.ok(estAnnoncable(r, now));
  const m = messagesPour(r);
  assert.equal(m[0].title, 'Deal Hunter'); assert.match(m[0].body, /1 affaire retenue/);
  assert.equal(m[1].title, 'Affaire prioritaire');
  assert.match(messagesPour({ ...r, deals: [] })[0].body, /Aucune affaire sérieuse/);
});

test('deux rapports le même jour : chacun est annoncé une fois', async () => {
  const opp = { id: 'a', titre: 'Opp', domaine: 'D', confiance: 'moyenne', verification: 'partielle', scores: { a: 70 } };
  const d = { 'users/u': {}, 'users/u/appareils/i': { endpoint: 'https://web.push.apple.com/i', keys: { p256dh: 'x', auth: 'y' } },
    'users/u/reports/r1': { id: 'r1', date: '2026-12-19T06:20:00Z', opportunites: [opp], tendances: [] }, 'users/u/reports/d1': rapportDeals() };
  const ref = (p) => ({ id: p.split('/').pop(), collection: (c) => col(p + '/' + c), get: async () => ({ exists: p in d, data: () => d[p] }), set: async (v) => { d[p] = v; }, delete: async () => { delete d[p]; } });
  const col = (c, tri, lim) => ({ doc: (id) => ref(c + '/' + id), orderBy: (k) => col(c, k, lim), limit: (n) => col(c, tri, n), get: async () => {
    let k = Object.keys(d).filter((p) => p.startsWith(c + '/') && !p.slice(c.length + 1).includes('/'));
    if (tri) k.sort((x, y) => String(d[y][tri]).localeCompare(String(d[x][tri]))); if (lim) k = k.slice(0, lim);
    return { empty: !k.length, docs: k.map((p) => ({ id: p.split('/').pop(), ref: ref(p), data: () => d[p] })) }; } });
  const envois = [];
  await traiter({ db: { collection: (c) => col(c) }, now, log() {}, envoyer: async (s, t) => envois.push(JSON.parse(t).title) });
  assert.deepEqual(envois, ['Nouveau rapport Business Radar', 'Deal Hunter', 'Affaire prioritaire']);
  envois.length = 0;
  await traiter({ db: { collection: (c) => col(c) }, now, log() {}, envoyer: async (s, t) => envois.push(JSON.parse(t).title) });
  assert.equal(envois.length, 0);
});

test('e-mail Deal Hunter : lien de l’annonce, prix affichés ≠ ventes, échappement', () => {
  const r = rapportDeals(); r.deals[0].titre = 'PC <Dell>';
  const m = courrielDeals(r, 'https://x.github.io/business-radar/');
  assert.match(m.sujet, /^Deal Hunter – Deal Hunter du 19 décembre 2026 : PC <Dell>/);
  assert.match(m.html, /PC &lt;Dell&gt;/); assert.doesNotMatch(m.html, /<Dell>/);
  assert.match(m.html, /expat-dakar\.com\/annonce\/pc-1/);
  assert.match(m.html, /pas de ventes réalisées/);
  assert.match(courrielDeals({ ...r, deals: [] }, 'https://x/').sujet, /aucune affaire sérieuse/);
});
