/* BUSINESS RADAR – Choix et rédaction des notifications (sans accès réseau). */
export const MAX_AGE_H = 72;         // un rapport plus ancien n'est plus annoncé
const MAX_EXCEPTIONNELLES = 3;

const couper = (t, n) => { t = String(t ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
export const total = (o) => Object.values(o.scores || {}).reduce((a, b) => a + (Number(b) || 0), 0);
/* Règle fondamentale : le statut de vérification est toujours affiché. */
const STATUT = { verifiee: 'vérifiée sur le terrain', partielle: 'partiellement vérifiée' };
const statut = (o) => STATUT[o.verification] || 'idée IA non vérifiée';

export const estDeals = (r) => !!r && r.type === 'deals';
export const estIncident = (r) => !!r && r.type === 'incident';
export function estAnnoncable(r, now = new Date()) {
  if (!r || !r.id || r.demo) return false;
  if (estIncident(r)) { const age = (now - new Date(r.date)) / 3600e3; return !!r.message && age >= 0 && age <= 24; }
  if (estDeals(r) ? !Array.isArray(r.deals) : !Array.isArray(r.opportunites) || !r.opportunites.length) return false;
  const age = (now - new Date(r.date)) / 3600e3;
  return age >= 0 && age <= MAX_AGE_H;
}

/* Retourne les messages à envoyer pour un rapport, selon les réglages de l'app. */
const fcfa = (n) => Math.round(Number(n) || 0).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ') + ' FCFA';
/* Deal Hunter : le rapport, puis une alerte par affaire prioritaire (note ≥ 80, sans blocage) */
function messagesDeals(r, notif) {
  const out = [], d = r.deals, lien = '#/deals/radar/' + encodeURIComponent(r.id);
  if (notif.rapports) out.push({
    cle: 'rapport', title: r.annonce ? 'Deal Hunter : analyse terminée' : 'Deal Hunter',
    body: d.length ? `${d.length} affaire${d.length > 1 ? 's' : ''} retenue${d.length > 1 ? 's' : ''}. En tête : ${couper(d[0].titre, 70)} (${d[0].evaluation.score}/100, marge prudente ${fcfa(d[0].evaluation.marge)}).`
      : `Aucune affaire sérieuse aujourd'hui (${r.analysees || 0} annonce(s) analysée(s)).`,
    url: lien
  });
  if (notif.exceptionnelles) d.filter((x) => x.evaluation.niveau === 'prioritaire').slice(0, MAX_EXCEPTIONNELLES).forEach((x) => out.push({
    cle: 'prio-' + x.id, title: 'Affaire prioritaire',
    body: `${couper(x.titre, 80)} : ${fcfa(x.evaluation.cible)} visé, marge prudente ${fcfa(x.evaluation.marge)}. À inspecter avant tout achat.`,
    url: '#/deal/' + encodeURIComponent(x.id)
  }));
  return out.map((m) => ({ ...m, tag: r.id + '-' + m.cle }));
}

export function messagesPour(r, settings = {}) {
  if (estIncident(r)) return [{ cle: 'incident', title: r.code === 'credit' ? 'Crédit API épuisé' : 'Rapport non produit', body: couper(r.message, 170), url: '#/credit', tag: r.id + '-incident' }];
  if (estDeals(r)) return messagesDeals(r, Object.assign({ rapports: true, exceptionnelles: true }, settings.notif));
  const notif = Object.assign({ rapports: true, exceptionnelles: true, tendances: true }, settings.notif);
  const masques = settings.domainesMasques || [];
  const seuil = settings.seuilExceptionnel || 85;
  const opps = r.opportunites.slice().sort((a, b) => total(b) - total(a));
  const tendances = (r.tendances || []).filter((t) => !masques.includes(t.domaine));
  const lienRapport = '#/historique/' + encodeURIComponent(r.id);
  const out = [];

  if (notif.rapports) {
    const n = opps.length;
    out.push({
      cle: 'rapport', title: r.type === 'international' ? 'Nouveau Radar international' : 'Nouveau rapport Business Radar',
      body: `${n} opportunité${n > 1 ? 's' : ''}. En tête : ${couper(opps[0].titre, 80)} (${total(opps[0])}/100, ${statut(opps[0])}).`,
      url: lienRapport
    });
  }
  if (notif.exceptionnelles) {
    /* Mêmes critères que isExceptionnelle() dans app.js */
    opps.filter((o) => total(o) >= seuil && ['moyenne', 'elevee'].includes(o.confiance) && ['partielle', 'verifiee'].includes(o.verification) && !masques.includes(o.domaine))
      .slice(0, MAX_EXCEPTIONNELLES)
      .forEach((o) => out.push({
        cle: 'exc-' + o.id, title: 'Opportunité exceptionnelle',
        body: `${couper(o.titre, 100)} : ${total(o)}/100, ${statut(o)}.`,
        url: '#/opportunite/' + encodeURIComponent(o.id)
      }));
  }
  if (notif.tendances && tendances.length) {
    out.push({
      cle: 'tendances', title: 'Nouvelles tendances',
      body: couper(tendances.slice(0, 3).map((t) => t.titre).join(' · '), 170), url: '#/tendances'
    });
  }
  return out.map((m) => ({ ...m, tag: r.id + '-' + m.cle }));
}

/* N'envoie que vers les vrais services de notification des navigateurs. */
export function adresseAutorisee(endpoint) {
  try {
    const u = new URL(endpoint);
    return u.protocol === 'https:' && !u.port && (['web.push.apple.com', 'fcm.googleapis.com', 'updates.push.services.mozilla.com'].includes(u.hostname)
      || u.hostname.endsWith('.push.apple.com') || u.hostname.endsWith('.notify.windows.com'));
  } catch { return false; }
}
