import test from 'node:test';
import assert from 'node:assert/strict';
import { courrielPour } from './courriel-contenu.js';

const sc = (v) => ({ demande: v, rentabilite: v, facilite: v, concurrence: v, croissance: v, adequation: v });
const r = {
  id: 'r1', titre: 'Rapport du 11 décembre 2026', top3: ['a', 'b', 'c'],
  opportunites: [
    { id: 'a', titre: 'Maintenance <PME>', resume: 'R & D', domaine: 'Industrie', zone: 'Sénégal', pays: 'Sénégal', ia: false, verification: 'partielle', scores: sc(12) },
    { id: 'b', titre: 'B', resume: 'r', domaine: 'IA', zone: "Afrique de l'Ouest", pays: 'Mali', ia: true, verification: 'idee-ia', scores: sc(11) },
    { id: 'c', titre: 'C', resume: 'r', domaine: 'Agro', zone: 'Sénégal', verification: 'idee-ia', scores: sc(10) },
    { id: 'd', titre: 'D', resume: 'r', domaine: 'Agro', zone: 'Sénégal', verification: 'idee-ia', scores: sc(5) }
  ],
  tendances: [{ titre: 'T1', texte: 'texte' }]
};

test('e-mail : sujet, top 3, autres, tendances, statut et échappement', () => {
  const m = courrielPour(r, 'https://x.github.io/business-radar/');
  assert.equal(m.sujet, 'Business Radar – Rapport du 11 décembre 2026 : Maintenance <PME> (72/100)');
  assert.match(m.html, /Maintenance &lt;PME&gt;/);
  assert.doesNotMatch(m.html, /<PME>/);
  assert.match(m.html, /partiellement vérifiée/);
  assert.match(m.html, /IA · IA · Mali · idée IA non vérifiée/);
  assert.match(m.html, /Les autres opportunités/);
  assert.match(m.html, /https:\/\/x\.github\.io\/business-radar\/#\/historique\/r1/);
  assert.match(m.texte, /TENDANCES\n- T1 : texte/);
  assert.match(m.texte, /- D \(30\/100\)/);
});
