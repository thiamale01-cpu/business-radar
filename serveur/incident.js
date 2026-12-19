/* BUSINESS RADAR – Incidents visibles dans l'application (crédit API épuisé, clé refusée…).
   Enregistrés dans « reports » avec type « incident » : jamais affichés comme un rapport. */
export const TYPES_DEMANDE = ['deals', 'local', 'international'];
export const MAX_DEMANDES_JOUR = 4;          // protège le crédit API
export const DUREE_DEMANDE_H = 3;            // au-delà, une demande non traitée est abandonnée

/* Message simple, en français, à partir d'une erreur de l'API Claude ou du code */
export function messageErreur(e) {
  const t = String((e && (e.error?.error?.message || e.message)) || '');
  if (/credit balance|billing|insufficient.*credit/i.test(t)) return { code: 'credit', message: 'Crédit API Claude épuisé : rechargez votre crédit, puis relancez.' };
  if (e && e.status === 401) return { code: 'cle', message: 'Clé API Claude refusée : elle a peut-être été supprimée ou a expiré.' };
  if (e && (e.status === 429 || e.status === 529 || e.status >= 500)) return { code: 'indisponible', message: 'Service Claude momentanément surchargé : relancez dans quelques minutes.' };
  return { code: 'autre', message: 'Le rapport n’a pas pu être produit : ' + t.slice(0, 200) };
}

export async function signalerIncident(db, { source, erreur, demandeId = null, now = new Date() }) {
  const users = (await db.collection('users').get()).docs;
  if (users.length !== 1) return null;
  const { code, message } = messageErreur(erreur);
  const id = 'x' + now.toISOString().slice(0, 10).replace(/-/g, '') + '-' + source + (demandeId ? '-' + String(demandeId).replace(/[^A-Za-z0-9_-]/g, '') : '');   // un seul incident par jour et par type (une alerte)
  const doc = { id, type: 'incident', date: now.toISOString(), source, code, message, demandeId };
  await users[0].ref.collection('reports').doc(id).set(doc);
  return doc;
}

/* Choisit la plus ancienne demande en attente (non traitée, récente, sous la limite du jour) */
export function demandeEnAttente(demandes, rapports, now = new Date()) {
  const faites = new Set(rapports.map((r) => r.demandeId).filter(Boolean));
  const jour = now.toISOString().slice(0, 10);
  const duJour = rapports.filter((r) => r.demandeId && String(r.date).slice(0, 10) === jour).length;
  if (duJour >= MAX_DEMANDES_JOUR) return { limite: true, demande: null };
  const d = (Array.isArray(demandes) ? demandes : [])
    .filter((x) => x && x.id && TYPES_DEMANDE.includes(x.type) && !faites.has(x.id))
    .filter((x) => { const age = (now - new Date(x.date)) / 3600e3; return age >= -0.1 && age <= DUREE_DEMANDE_H; })
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))[0];
  return { limite: false, demande: d || null };
}
