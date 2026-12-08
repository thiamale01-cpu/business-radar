import test from 'node:test';
import assert from 'node:assert/strict';
import { traiter } from './envoi.js';
import { adresseAutorisee, estAnnoncable, messagesPour } from './messages.js';

const now = new Date('2026-12-11T08:10:00Z');
const opp = (id, pts, x = {}) => ({ id, titre: 'Opp ' + id, domaine: 'D1', confiance: 'moyenne', verification: 'partielle', scores: { a: pts }, ...x });
const rapport = (x = {}) => ({ id: 'r1', date: '2026-12-11T08:00:00Z', opportunites: [opp('a', 70, { verification: 'idee-ia' }), opp('b', 60)], tendances: [{ titre: 'T1', domaine: 'D1' }], ...x });

/* Petite base en mémoire, même interface que Firestore */
function base(data) {
  const ref = (p) => ({
    id: p.split('/').pop(), collection: (c) => col(p + '/' + c), doc: undefined,
    get: async () => ({ exists: p in data, data: () => data[p] }),
    set: async (v) => { data[p] = v; }, delete: async () => { delete data[p]; }
  });
  const snap = (p) => ({ id: p.split('/').pop(), ref: ref(p), data: () => data[p] });
  const col = (c, tri, lim) => ({
    doc: (id) => ref(c + '/' + id), orderBy: (k) => col(c, k, lim), limit: (n) => col(c, tri, n),
    get: async () => {
      let k = Object.keys(data).filter((p) => p.startsWith(c + '/') && !p.slice(c.length + 1).includes('/'));
      if (tri) k.sort((x, y) => String(data[y][tri]).localeCompare(String(data[x][tri])));
      if (lim) k = k.slice(0, lim);
      return { empty: !k.length, docs: k.map(snap) };
    }
  });
  return { collection: (c) => col(c) };
}
const dev = (n) => ({ endpoint: 'https://web.push.apple.com/' + n, keys: { p256dh: 'x', auth: 'y' } });
const run = async (data, o = {}) => { const envois = []; const b = await traiter({ db: base(data), now, log() {}, envoyer: async (s, t) => { if (o.err) { const e = o.err(s, envois.length); if (e) throw Object.assign(new Error(), { statusCode: e }); } envois.push({ ...JSON.parse(t), to: s.endpoint }); }, ...o }); return { b, envois }; };

test('rapport de démonstration, ancien ou vide : rien à annoncer', () => {
  assert.equal(estAnnoncable(rapport(), now), true);
  assert.equal(estAnnoncable(rapport({ demo: true }), now), false);
  assert.equal(estAnnoncable(rapport({ date: '2026-12-01T08:00:00Z' }), now), false);
  assert.equal(estAnnoncable(rapport({ opportunites: [] }), now), false);
});
test('une idée IA est annoncée comme non vérifiée', () => assert.match(messagesPour(rapport())[0].body, /idée IA non vérifiée/));
test('exceptionnelle : score, confiance, vérification et domaine respectés', () => {
  const r = rapport({ opportunites: [opp('ok', 90), opp('ia', 95, { verification: 'idee-ia' }), opp('faible', 95, { confiance: 'faible' }), opp('masque', 95, { domaine: 'D2' }), opp('bas', 84)] });
  assert.deepEqual(messagesPour(r, { domainesMasques: ['D2'] }).filter((m) => m.cle.startsWith('exc')).map((m) => m.cle), ['exc-ok']);
});
test('catégories désactivées respectées', () => assert.equal(messagesPour(rapport(), { notif: { rapports: false, exceptionnelles: false, tendances: false } }).length, 0));
test('pas de doublon au deuxième passage', async () => {
  const d = { 'users/u': {}, 'users/u/appareils/i': dev('i'), 'users/u/reports/r1': rapport() };
  assert.equal((await run(d)).envois.length, 2);
  assert.equal((await run(d)).envois.length, 0);
});
test('un échec temporaire est réessayé, sans renvoyer le reste', async () => {
  const d = { 'users/u': {}, 'users/u/appareils/i': dev('i'), 'users/u/reports/r1': rapport() };
  const un = await run(d, { err: (s, n) => (n === 1 ? 500 : 0) });
  assert.equal(un.b.echecs, 1);
  assert.deepEqual((await run(d)).envois.map((e) => e.title), ['Nouvelles tendances']);
});
test('abonnement expiré supprimé, les autres appareils reçoivent', async () => {
  const d = { 'users/u': {}, 'users/u/appareils/i': dev('i'), 'users/u/appareils/j': dev('j'), 'users/u/reports/r1': rapport() };
  const { b, envois } = await run(d, { err: (s) => (s.endpoint.endsWith('/i') ? 410 : 0) });
  assert.equal(b.expires, 1); assert.equal(envois.length, 2); assert.ok(!('users/u/appareils/i' in d));
});
test('mode test : un message par appareil, sans rapport', async () => assert.equal((await run({ 'users/u': {}, 'users/u/appareils/i': dev('i') }, { mode: 'test' })).envois.length, 1));
test('adresses inconnues refusées', () => {
  assert.ok(adresseAutorisee('https://web.push.apple.com/abc'));
  for (const u of ['http://web.push.apple.com/a', 'https://evil.com/a', 'https://web.push.apple.com.evil.com/a', 'https://localhost/', 'x']) assert.equal(adresseAutorisee(u), false);
});
