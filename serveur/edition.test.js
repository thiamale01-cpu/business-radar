import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { verifierEdition } from './edition.js';
import { messagesPour, total } from './messages.js';

const dossier = new URL('./editions/', import.meta.url);
for (const f of readdirSync(dossier).filter((x) => x.endsWith('.json'))) {
  test('édition valide : ' + f, () => {
    const r = JSON.parse(readFileSync(new URL(f, dossier), 'utf8'));
    assert.deepEqual(verifierEdition(r), []);
    assert.ok(r.opportunites.every((o) => total(o) <= 100));
    assert.ok(messagesPour(r).length >= 1);
  });
}
test('édition refusée : fait sans source, note hors grille, « vérifiée »', () => {
  const r = { id: 'test-1', type: 'international', date: '2026-12-11T00:00:00Z', sources: [{ id: 'A', url: 'https://a.sn' }], top3: ['x'],
    opportunites: [{ id: 'x', titre: 'X', verification: 'verifiee', scores: { demande: 30, rentabilite: 1, facilite: 1, concurrence: 1, croissance: 1, adequation: 1 }, preuves: [], detail: { informations: [{ texte: 't', nature: 'fait', source: 'B' }] } }] };
  const e = verifierEdition(r).join(' | ');
  assert.match(e, /demande/); assert.match(e, /réservé au terrain/); assert.match(e, /fait sans source/);
});
