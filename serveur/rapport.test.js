import test from 'node:test';
import assert from 'node:assert/strict';
import { classer, controlerListe, dossier, jour, total } from './controle.js';
import { generer } from './rapport.js';
import { estAnnoncable, messagesPour } from './messages.js';
import { MAX } from './schemas.js';

const now = new Date('2026-12-11T06:13:00Z');
const domaines = ['D1', 'D2'], zones = ['Sénégal'];
const P = 'S26121106-';
const cite = (url) => ({ type: 'web_search_result_location', url, title: 'Titre ' + url, cited_text: 'x' });
export const recherche = [
  { type: 'web_search_tool_result', content: [{ url: 'https://www.ansd.sn/a', page_age: 'November 30, 2026' }, { url: 'https://aps.sn/b', page_age: '3 days ago' }] },
  { type: 'web_search_tool_result', content: { type: 'web_search_tool_result_error', error_code: 'unavailable' } },
  { type: 'text', text: 'Constat A', citations: [cite('https://www.ansd.sn/a')] },
  { type: 'text', text: 'Constat B', citations: [cite('https://aps.sn/b'), cite('https://www.ansd.sn/a')] },
  { type: 'text', text: 'Constat C', citations: [cite('https://blog.example/c'), cite('javascript:alert(1)')] }
];
const crit = (v) => Object.fromEntries(Object.keys(MAX).map((k) => [k, v]));
const opp = (n, x = {}) => ({ titre: 'Idée ' + n, domaine: 'D1', zone: 'Sénégal', resume: 'r', scores: crit(5 + n % 5), justifications: crit('j'), preuves: [], ...x });
const fiche = (numero, x = {}) => ({
  numero, besoin: 'b', clients: ['c'], concurrence: ['c'], positionnement: 'p', prix: [{ offre: 'o', prix: '1', nature: 'fait', source: 'inconnue' }], modele: 'm',
  investissement: [{ poste: 'i', montant: 4000000, nature: 'hypothese', source: '' }], charges: [{ poste: 'c', montant: 50000, nature: 'hypothese', source: '' }],
  hypotheses: { panier: 50000, coutVariable: 20, clients: { prudent: 3, realiste: 2, optimiste: 9 }, libellePanier: 'l' },
  informations: [], risques: [{ type: 'Commercial', desc: 'd', p: 7, i: 0, mitigation: 'm' }], plan: [{ quand: 'q', action: 'a' }], test: 't', competences: ['c'], cdi: 'c', ...x
});
const listeBrute = () => ({
  tendances: [{ titre: 'T', texte: 't', nature: 'fait', source: 'S999', domaine: 'D1' }],
  opportunites: [...Array(10)].map((_, i) => opp(i, i === 4 ? { scores: crit(99), preuves: [{ texte: 'A', source: P + '1' }, { texte: 'B', source: P + '2' }] } : {}))
});
function faux(reponses) {
  const appels = [];
  return { appels, messages: { stream: (p) => { appels.push(structuredClone(p)); const r = reponses.shift(); return { finalMessage: async () => { if (r instanceof Error) throw r; return { stop_reason: 'end_turn', usage: { input_tokens: 1e5, output_tokens: 1e4, server_tool_use: { web_search_requests: r.n || 0 } }, ...r }; } }; } } };
}
const txt = (o) => ({ content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(o) }] });
function base(reports = [], nb = 1) {
  const ecrits = [];
  const col = { orderBy: () => col, limit: () => col, get: async () => ({ docs: reports.map((r) => ({ data: () => r })) }), doc: (id) => ({ set: async (v) => ecrits.push([id, v]) }) };
  return { ecrits, collection: () => ({ get: async () => ({ docs: Array(nb).fill({ ref: { collection: () => col }, data: () => ({ settings: { budgetMax: 3000000, domainesMasques: ['D2'] } }) }) }) }) };
}
const lancer = (db, client, x = {}) => generer({ db, client, domaines, zones, now, log() {}, ...x });
const complet = () => [{ content: recherche.slice(0, 3), stop_reason: 'pause_turn', n: 4 }, { content: recherche.slice(3), n: 2 }, txt(listeBrute()), txt({ fiches: [fiche(1), fiche(2), fiche(3, { charges: [] })] })];

test('sources : seulement les pages citées, dates et fiabilité', () => {
  const d = dossier(recherche, now);
  assert.deepEqual(d.sources.map((s) => [s.id, s.datePublication, s.fiabilite]), [[P + '1', '2026-11-30', 'elevee'], [P + '2', null, 'moyenne'], [P + '3', null, 'faible']]);
  assert.match(d.notes, /Constat B \[S26121106-2\] \[S26121106-1\]/);
  assert.equal(jour('2026-12-01T10:00:00Z'), '2026-12-01');
  assert.equal(classer('https://faux-ansd.sn/').fiabilite, 'faible');
});
test('rapport complet : règles appliquées, enregistré, annonçable', async () => {
  const db = base(), c = faux(complet());
  const r = await lancer(db, c);
  assert.equal(db.ecrits.length, 1);
  assert.equal(c.appels[1].tools[0].max_uses, 6);
  assert.equal(c.appels[1].messages.length, 2);
  const [un, deux] = r.opportunites;
  assert.equal(total(un), 100); assert.equal(un.verification, 'partielle'); assert.equal(un.confiance, 'moyenne');
  assert.equal(deux.verification, 'idee-ia'); assert.equal(deux.confiance, 'faible');
  assert.equal(r.tendances[0].nature, 'hypothese'); assert.equal(r.tendances[0].source, null);
  assert.equal(un.detail.prix[0].nature, 'hypothese');
  assert.equal(un.detail.hypotheses.coutVariable, 0.2);
  assert.deepEqual(un.detail.hypotheses.clients, { prudent: 3, realiste: 3, optimiste: 9 });
  assert.deepEqual([un.detail.risques[0].p, un.detail.risques[0].i], [3, 1]);
  assert.ok(un.detail.informations.some((x) => /supérieur à votre budget/.test(x.texte)));
  assert.equal(r.opportunites[2].detail, undefined);
  assert.ok(un.id.length <= 60);
  assert.equal(JSON.stringify(r), JSON.stringify(structuredClone(r)));
  const visiter = (v) => { assert.notEqual(v, undefined); if (v && typeof v === 'object') Object.values(v).forEach(visiter); };
  visiter(r);   // Firestore refuse « undefined »
  assert.ok(estAnnoncable(r, new Date('2026-12-11T08:07:00Z')));
  assert.equal(messagesPour(r)[0].title, 'Nouveau rapport Business Radar');
});
test('déjà publié aujourd’hui : aucun appel payant, sauf demande manuelle', async () => {
  const c = faux(complet()), db = base([{ date: '2026-12-11T06:20:00Z', opportunites: [{ titre: 'idee 0' }] }]);
  assert.equal(await lancer(db, c), null); assert.equal(c.appels.length, 0);
  const r = await lancer(db, c, { force: true });
  assert.ok(!r.opportunites.some((o) => o.titre === 'Idée 0'));
});
test('en cas de problème, rien n’est publié', async () => {
  for (const rep of [[new Error('réseau')], [{ content: [{ type: 'text', text: 'rien' }] }], [{ content: recherche }, { content: [], stop_reason: 'max_tokens' }], [{ content: recherche }, { content: [], stop_reason: 'refusal' }], [{ content: recherche }, txt({ opportunites: [opp(1)], tendances: [] })]]) {
    const db = base(); await assert.rejects(lancer(db, faux(rep))); assert.equal(db.ecrits.length, 0);
  }
  await assert.rejects(lancer(base([], 2), faux([])), /2 compte/);
});
test('doublons retirés dans un même rapport', () => {
  const l = listeBrute(); l.opportunites[1].titre = 'IDEE 0 !';
  assert.equal(controlerListe(l, { sources: [], domaines, zones, dejaVus: [], idRapport: 'r' }).opportunites.length, 9);
});
