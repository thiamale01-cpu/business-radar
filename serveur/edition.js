/* BUSINESS RADAR – Contrôle d'une édition rédigée hors du générateur automatique (sans accès réseau).
   Mêmes règles que les rapports de Claude : un « fait » doit citer une source du registre. */
import { MAX } from './schemas.js';

export function verifierEdition(r) {
  const err = [];
  if (!r || typeof r !== 'object') return ['fichier vide ou illisible'];
  if (!/^[a-z0-9-]{4,60}$/.test(r.id || '')) err.push('identifiant invalide');
  if (!['local', 'international'].includes(r.type)) err.push('type invalide');
  if (isNaN(new Date(r.date))) err.push('date invalide');
  const ids = new Set((r.sources || []).map((s) => s.id));
  for (const s of r.sources || []) if (!/^https:\/\//.test(s.url || '')) err.push(`source ${s.id} sans lien https`);
  const opps = Array.isArray(r.opportunites) ? r.opportunites : [];
  if (!opps.length) err.push('aucune opportunité');
  for (const o of opps) {
    const nom = o.titre || o.id;
    for (const [k, m] of Object.entries(MAX)) if (!Number.isInteger(o.scores?.[k]) || o.scores[k] < 0 || o.scores[k] > m) err.push(`${nom} : note « ${k} » hors de 0-${m}`);
    if (!['idee-ia', 'partielle', 'verifiee'].includes(o.verification)) err.push(`${nom} : statut de vérification invalide`);
    if (o.verification === 'verifiee') err.push(`${nom} : « vérifiée » est réservé au terrain`);
    for (const p of o.preuves || []) if (!ids.has(p.source)) err.push(`${nom} : preuve sans source du registre`);
    if (o.inspiration && !ids.has(o.inspiration.source)) err.push(`${nom} : innovation d'origine sans source`);
    for (const x of o.detail?.informations || []) if (x.nature === 'fait' && !ids.has(x.source)) err.push(`${nom} : fait sans source (« ${String(x.texte).slice(0, 40)}… »)`);
  }
  for (const t of r.tendances || []) if (t.nature === 'fait' && !ids.has(t.source)) err.push(`tendance « ${t.titre} » : fait sans source`);
  for (const id of r.top3 || []) if (!opps.some((o) => o.id === id && o.detail)) err.push(`top 3 : ${id} sans fiche complète`);
  const vu = (v) => { if (v === undefined) err.push('valeur indéfinie (refusée par Firestore)'); else if (v && typeof v === 'object') Object.values(v).forEach(vu); };
  vu(r);
  return err;
}
