/* Radar international : innovations étrangères reproductibles au Sénégal (lundi). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { generer } from './rapport.js';
import { messagesPour } from './messages.js';
import { courrielPour } from './courriel-contenu.js';
import { MAX } from './schemas.js';
const cite = (url) => ({ type: 'web_search_result_location', url, title: 'Titre ' + url, cited_text: 'x' });
const recherche = [
  { type: 'web_search_tool_result', content: [{ url: 'https://www.ansd.sn/a', page_age: 'November 30, 2026' }] },
  { type: 'text', text: 'Constat A', citations: [cite('https://www.ansd.sn/a')] },
  { type: 'text', text: 'Constat B', citations: [cite('https://aps.sn/b'), cite('https://blog.example/c')] }
];

const now = new Date('2026-12-14T06:13:00Z');   // un lundi
const P = 'S26121406-';
const crit = (v) => Object.fromEntries(Object.keys(MAX).map((k) => [k, v]));
const insp = (n, source = P + '1') => ({ nom: 'Produit ' + n, entreprise: 'Société ' + n, pays: 'Japon', description: 'd', source });
const opp = (n, x = {}) => ({ titre: 'Activité ' + n, domaine: 'D1', zone: 'Sénégal', pays: 'Sénégal', resume: 'r', ia: true, scores: crit(5 + n % 5), justifications: crit('j'), preuves: [], inspiration: insp(n), ...x });
const fiche = (numero) => ({
  numero, besoin: 'b', clients: ['c'], concurrence: ['c'], positionnement: 'p', prix: [], modele: 'm',
  investissement: [{ poste: 'i', montant: 200000, nature: 'hypothese', source: '' }], charges: [{ poste: 'c', montant: 30000, nature: 'hypothese', source: '' }],
  hypotheses: { panier: 40000, coutVariable: 0.1, clients: { prudent: 2, realiste: 5, optimiste: 10 }, libellePanier: 'l' },
  informations: [], risques: [], plan: [{ quand: 'Semaine 1', action: 'a' }], test: 't', competences: [], cdi: 'c'
});
const liste = () => ({ tendances: [], opportunites: [...Array(10)].map((_, i) => opp(i, i === 2 ? { inspiration: insp(2, 'S-inventee') } : i === 3 ? { inspiration: insp(3, '') } : {})) });
function faux(reponses) {
  const appels = [];
  return { appels, messages: { stream: (p) => { appels.push(structuredClone(p)); const r = reponses.shift(); return { finalMessage: async () => ({ stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1, server_tool_use: { web_search_requests: r.n || 0 } }, ...r }) }; } } };
}
const txt = (o) => ({ content: [{ type: 'text', text: JSON.stringify(o) }] });
function base(reports = []) {
  const ecrits = [];
  const col = { orderBy: () => col, limit: () => col, get: async () => ({ docs: reports.map((r) => ({ data: () => r })) }), doc: (id) => ({ set: async (v) => ecrits.push([id, v]) }) };
  return { ecrits, collection: () => ({ get: async () => ({ docs: [{ ref: { collection: () => col }, data: () => ({ settings: { testMax: 500000, domainesMasques: [] } }) }] }) }) };
}
const reponses = () => [{ content: recherche, n: 6 }, txt(liste()), txt({ fiches: [fiche(1), fiche(2), fiche(3)] })];
const lancer = (db, c, x = {}) => generer({ db, client: c, domaines: ['D1', 'D2'], zones: ['Sénégal'], paysAO: ['Sénégal'], type: 'international', now, log() {}, ...x });

test('radar international : innovations prouvées seulement, type et titre propres', async () => {
  const db = base([{ type: 'international', date: '2026-12-07T06:00:00Z', opportunites: [{ titre: 'x', inspiration: { nom: 'Bakuraku' } }] }]), c = faux(reponses());
  const r = await lancer(db, c);
  assert.equal(r.type, 'international');
  assert.match(r.titre, /^Radar international du 14 décembre 2026/);
  assert.ok(r.id.startsWith('ri'));
  assert.equal(r.opportunites.length, 8);   // 2 écartées : source inventée ou absente
  assert.ok(r.opportunites.every((o) => o.inspiration && o.inspiration.source.startsWith(P)));
  assert.equal(c.appels[0].tools[0].max_uses, 12);
  const consignes = JSON.stringify(c.appels);
  assert.match(consignes, /Amérique \(États-Unis/);
  assert.match(consignes, /Bakuraku/);                    // innovations déjà vues signalées
  assert.match(consignes, /facilité de reproduction avec l'IA/);
  assert.match(consignes, /sous 500000 FCFA/);
  assert.equal(messagesPour(r)[0].title, 'Nouveau Radar international');
  assert.match(courrielPour(r, 'https://x.io/').sujet, /🌍/);
  assert.match(courrielPour(r, 'https://x.io/').texte, /Inspiré de Produit/);
});
test('un rapport local du même jour n’empêche pas le radar international', async () => {
  const c = faux(reponses());
  const r = await lancer(base([{ type: 'local', date: '2026-12-14T06:00:00Z', opportunites: [] }]), c);
  assert.ok(r);
  assert.equal(await lancer(base([{ type: 'international', date: '2026-12-14T06:00:00Z', opportunites: [] }]), faux([])), null);
});
