/* BUSINESS RADAR – Rédaction de l'e-mail d'un rapport (sans accès réseau). */
import { total } from './messages.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* Règle fondamentale : le statut de vérification est toujours affiché. */
const STATUT = { verifiee: 'vérifiée sur le terrain', partielle: 'partiellement vérifiée' };
const statut = (o) => STATUT[o.verification] || 'idée IA non vérifiée';
const lieu = (o) => o.pays && o.pays !== 'Sénégal' ? o.pays : o.zone;
const inspire = (o) => o.inspiration?.nom ? `Inspiré de ${o.inspiration.nom}${o.inspiration.pays ? ' (' + o.inspiration.pays + ')' : ''}` : '';
const etiquettes = (o) => [inspire(o), o.ia ? 'IA' : '', o.domaine, lieu(o), statut(o)].filter(Boolean).join(' · ');

export function courrielPour(r, siteUrl) {
  const lien = (h) => siteUrl.replace(/\/?$/, '/') + h;
  const opps = r.opportunites.slice().sort((a, b) => total(b) - total(a));
  const top = (r.top3 || []).map((id) => opps.find((o) => o.id === id)).filter(Boolean);
  const autres = opps.filter((o) => !top.includes(o));
  const tendances = r.tendances || [];
  const sujet = `${r.type === 'international' ? 'Business Radar 🌍' : 'Business Radar'} – ${r.titre} : ${opps[0].titre} (${total(opps[0])}/100)`;

  const carte = (o, i) => `<div style="border:1px solid #e2d6c3;border-radius:10px;padding:14px;margin:0 0 12px">
  <div style="font-size:12px;color:#8a5a2b;font-weight:bold">N° ${i + 1} · ${total(o)}/100</div>
  <div style="font-size:16px;font-weight:bold;margin:4px 0"><a href="${esc(lien('#/opportunite/' + encodeURIComponent(o.id)))}" style="color:#1d1d1b">${esc(o.titre)}</a></div>
  <div style="font-size:12px;color:#6b6b6b;margin-bottom:6px">${esc(etiquettes(o))}</div>
  <div style="font-size:14px;line-height:1.5">${esc(o.resume)}</div></div>`;

  const html = `<div style="font-family:Arial,sans-serif;color:#1d1d1b;max-width:640px;margin:auto">
<h1 style="font-size:20px;margin:0 0 4px">Business Radar</h1>
<p style="margin:0 0 18px;color:#6b6b6b">${esc(r.titre)} · ${opps.length} opportunités${r.type === 'international' ? ' inspirées d’innovations étrangères, adaptées au Sénégal' : ''}</p>
<h2 style="font-size:17px">Top 3</h2>
${top.map(carte).join('')}
${autres.length ? `<h2 style="font-size:17px">Les autres opportunités</h2>
<table style="width:100%;border-collapse:collapse;font-size:14px">${autres.map((o) => `<tr><td style="padding:6px 0;border-bottom:1px solid #eee"><a href="${esc(lien('#/opportunite/' + encodeURIComponent(o.id)))}" style="color:#1d1d1b">${esc(o.titre)}</a><br><span style="font-size:12px;color:#6b6b6b">${esc(etiquettes(o))}</span></td><td style="padding:6px 0 6px 10px;border-bottom:1px solid #eee;text-align:right;white-space:nowrap;font-weight:bold">${total(o)}/100</td></tr>`).join('')}</table>` : ''}
${tendances.length ? `<h2 style="font-size:17px">${r.type === 'international' ? 'Radar des tendances (12 à 36 mois)' : 'Tendances'}</h2><ul style="padding-left:18px;font-size:14px;line-height:1.5">${tendances.map((t) => `<li><b>${esc(t.titre)}</b> : ${esc(t.texte)}</li>`).join('')}</ul>` : ''}
<p style="margin:22px 0"><a href="${esc(lien('#/historique/' + encodeURIComponent(r.id)))}" style="background:#8a5a2b;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Ouvrir le rapport complet</a></p>
<p style="font-size:12px;color:#6b6b6b">Les fiches détaillées (marché, finances, risques, plan) et l'export PDF sont dans l'application. Les idées non vérifiées sont des points de départ d'étude, pas des décisions d'investissement.</p></div>`;

  const texte = [`Business Radar – ${r.titre}`, '', 'TOP 3',
    ...top.map((o, i) => `${i + 1}. ${o.titre} (${total(o)}/100) – ${etiquettes(o)}\n   ${o.resume}`), '',
    autres.length ? 'AUTRES OPPORTUNITÉS' : '', ...autres.map((o) => `- ${o.titre} (${total(o)}/100) – ${etiquettes(o)}`), '',
    tendances.length ? 'TENDANCES' : '', ...tendances.map((t) => `- ${t.titre} : ${t.texte}`), '',
    'Rapport complet : ' + lien('#/historique/' + encodeURIComponent(r.id))].join('\n');
  return { sujet, html, texte };
}

/* Deal Hunter : affaires retenues, écartées, rappel des règles de prudence */
const fcfa = (n) => Math.round(Number(n) || 0).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ') + ' FCFA';
const RISQUE = { LOW: 'faible', MEDIUM: 'moyen', HIGH: 'élevé', CRITICAL: 'critique' };
export function courrielDeals(r, siteUrl) {
  const lien = (h) => siteUrl.replace(/\/?$/, '/') + h;
  const d = r.deals || [], rej = r.rejets || [];
  const sujet = d.length ? `Deal Hunter – ${r.titre} : ${d[0].titre} (${d[0].evaluation.score}/100)` : `Deal Hunter – ${r.titre} : aucune affaire sérieuse`;
  const ligne = (x) => `${x.evaluation.niveauLabel} · ${x.ville || 'lieu non précisé'} · risque ${RISQUE[x.evaluation.fraude]}`;
  const chiffres = (x) => `Demandé ${fcfa(x.prixDemande)} · cible ${fcfa(x.evaluation.cible)} · revente prudente ${fcfa(x.evaluation.prudent)} · frais ${fcfa(x.evaluation.frais)} · marge ${fcfa(x.evaluation.marge)} (${String(x.evaluation.rendement).replace('.', ',')} %)`;
  const carte = (x, i) => `<div style="border:1px solid #e2d6c3;border-radius:10px;padding:14px;margin:0 0 12px">
  <div style="font-size:12px;color:#8a5a2b;font-weight:bold">N° ${i + 1} · ${x.evaluation.score}/100</div>
  <div style="font-size:16px;font-weight:bold;margin:4px 0"><a href="${esc(lien('#/deal/' + encodeURIComponent(x.id)))}" style="color:#1d1d1b">${esc(x.titre)}</a></div>
  <div style="font-size:12px;color:#6b6b6b;margin-bottom:6px">${esc(ligne(x))}</div>
  <div style="font-size:14px;line-height:1.5">${esc(chiffres(x))}</div>
  <div style="font-size:12px;margin-top:6px"><a href="${esc(x.url)}" style="color:#8a5a2b">Annonce originale</a></div></div>`;
  const html = `<div style="font-family:Arial,sans-serif;color:#1d1d1b;max-width:640px;margin:auto">
<h1 style="font-size:20px;margin:0 0 4px">Deal Hunter</h1>
<p style="margin:0 0 18px;color:#6b6b6b">${esc(r.titre)} · ${r.analysees || 0} annonce(s) analysée(s) · capital disponible ${esc(fcfa(r.capital?.disponible))}</p>
${r.synthese ? `<p style="font-size:14px;line-height:1.5">${esc(r.synthese)}</p>` : ''}
${d.length ? `<h2 style="font-size:17px">Affaires retenues</h2>${d.map(carte).join('')}` : '<p style="font-size:15px"><b>Aucune opportunité sérieuse trouvée.</b></p>'}
${rej.length ? `<h2 style="font-size:17px">Écartées</h2><ul style="padding-left:18px;font-size:13px;line-height:1.5">${rej.slice(0, 8).map((x) => `<li>${esc(x.titre)} : ${esc(x.raison)}</li>`).join('')}</ul>` : ''}
<p style="margin:22px 0"><a href="${esc(lien('#/deals/radar/' + encodeURIComponent(r.id)))}" style="background:#8a5a2b;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Ouvrir dans l'application</a></p>
<p style="font-size:12px;color:#6b6b6b">Les prix de revente sont estimés à partir de prix affichés, pas de ventes réalisées. Aucun achat sans inspection ni sans votre validation ; aucun acompte avant vérification.</p></div>`;
  const texte = [`Deal Hunter – ${r.titre}`, r.synthese || '', '', d.length ? 'AFFAIRES RETENUES' : 'AUCUNE OPPORTUNITÉ SÉRIEUSE TROUVÉE',
    ...d.map((x, i) => `${i + 1}. ${x.titre} (${x.evaluation.score}/100) – ${ligne(x)}\n   ${chiffres(x)}\n   ${x.url}`), '',
    rej.length ? 'ÉCARTÉES' : '', ...rej.slice(0, 8).map((x) => `- ${x.titre} : ${x.raison}`), '',
    'Application : ' + lien('#/deals/radar/' + encodeURIComponent(r.id))].join('\n');
  return { sujet, html, texte };
}
