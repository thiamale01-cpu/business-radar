import test from 'node:test';
import assert from 'node:assert/strict';
import { demandeEnAttente, messageErreur, MAX_DEMANDES_JOUR } from './incident.js';
import { estAnnoncable, messagesPour } from './messages.js';

const now = new Date('2026-12-19T18:00:00Z');
const dem = (id, min, x = {}) => ({ id, type: 'deals', date: new Date(now - min * 60e3).toISOString(), annonce: null, ...x });

test('la plus ancienne demande non traitée est choisie', () => {
  const r = demandeEnAttente([dem('b', 5), dem('a', 20), dem('c', 2)], [{ demandeId: 'a', date: now.toISOString() }], now);
  assert.equal(r.demande.id, 'b');
});
test('demande trop ancienne, type inconnu : ignorées', () => {
  assert.equal(demandeEnAttente([dem('a', 4 * 60), dem('b', 1, { type: 'pirate' })], [], now).demande, null);
});
test(`au-delà de ${MAX_DEMANDES_JOUR} lancements par jour : refus (protection du crédit)`, () => {
  const faits = [1, 2, 3, 4].map((i) => ({ demandeId: 'f' + i, date: now.toISOString() }));
  assert.equal(demandeEnAttente([dem('z', 1)], faits, now).limite, true);
});
test('erreurs de l’API traduites simplement', () => {
  assert.equal(messageErreur({ status: 400, message: '400 {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API."}}' }).code, 'credit');
  assert.equal(messageErreur({ status: 401, message: 'x' }).code, 'cle');
  assert.equal(messageErreur({ status: 529, message: 'Overloaded' }).code, 'indisponible');
});
test('incident : annoncé sur l’iPhone pendant 24 h, avec lien vers la recharge', () => {
  const i = { id: 'x1', type: 'incident', date: now.toISOString(), code: 'credit', message: 'Crédit API Claude épuisé' };
  assert.ok(estAnnoncable(i, now));
  assert.ok(!estAnnoncable(i, new Date(+now + 25 * 3600e3)));
  const m = messagesPour(i);
  assert.equal(m.length, 1); assert.equal(m[0].title, 'Crédit API épuisé'); assert.equal(m[0].url, '#/credit');
});
