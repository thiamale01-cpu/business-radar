/* =====================================================================
   BUSINESS RADAR – Onglet « Deals » (Deal Hunter, achat-revente)
   Radar des affaires · fiche d'annonce · stock et capital · historique · paramètres.
   Les calculs viennent de dealcalc.js ; aucun achat ni contact n'est fait ici.
   ===================================================================== */
'use strict';
window.DealsUI = (function () {
  const DC = window.DealCalc;
  const CFG = window.BR_CONFIG;
  const DATA = window.BR_DATA;
  let ctx = {};                 // toast, ask, copy, route (fournis par app.js)
  let edition = null;           // bien en cours de saisie
  let annonceDe = null;         // bien dont on prépare l'annonce de revente

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const enc = encodeURIComponent;
  const tag = (label, cls) => `<span class="tag ${cls || ''}">${esc(label)}</span>`;
  const pct = (n) => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' %';
  const fcfa = (n) => (Number.isFinite(Number(n)) ? Math.round(Number(n)).toLocaleString('fr-FR') : '–') + ' FCFA';
  const jour = (iso) => iso ? new Date(String(iso).length === 10 ? iso + 'T12:00:00Z' : iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: CFG.timezone }) : '–';
  const rapports = () => (DATA.dealReports || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const getDeal = (id) => { for (const r of rapports()) { const d = (r.deals || []).find((x) => x.id === id); if (d) return { d, r }; } return null; };
  const params = () => DC.nettoyerParams(Store.deals().params);
  const stock = () => Store.deals().stock;
  const capital = () => DC.etatCapital(params(), stock());
  const NIV = { prioritaire: 'g', negocier: 'b', surveillance: 'o', rejet: '' };
  const RISQUE = { LOW: ['Risque faible', 'g'], MEDIUM: ['Risque moyen', 'b'], HIGH: ['Risque élevé', 'o'], CRITICAL: ['Risque critique', 'o'] };
  const STATUT = { 'en-stock': ['En stock', 'b'], 'en-vente': ['En vente', 'g'], vendu: ['Vendu', 'n'], abandonne: ['Sorti du stock', 'o'] };
  const COUT_LABEL = { transport: 'Transport', inspection: 'Inspection', reparation: 'Réparation', nettoyage: 'Nettoyage', administratif: 'Frais administratifs', stockage: 'Stockage', autres: 'Autres' };
  const NOTE_LABEL = { marge: ['Potentiel de marge', 25], liquidite: ['Liquidité', 25], etat: ['État du bien', 15], vendeur: ['Fiabilité du vendeur', 15], demande: ['Demande locale', 10], logistique: ['Logistique', 10] };
  const lienExt = (u, t) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t || 'Ouvrir')} ↗</a>` : '';
  const ligne = (l, v, cls) => `<div class="switch"><span>${l}</span><b class="${cls || ''}">${v}</b></div>`;

  /* ---------- En-tête commun ---------- */
  function onglets(actif) {
    return `<div class="chips">${[['radar', 'Radar'], ['stock', 'Stock et capital'], ['historique', 'Historique'], ['parametres', 'Paramètres']]
      .map(([k, l]) => `<a class="chip ${k === actif ? 'active' : ''}" href="#/deals/${k}">${l}</a>`).join('')}</div>`;
  }
  function kpis() {
    const c = capital(), p = params();
    return `<div class="kpis">
      <div class="kpi"><div class="v ${c.disponible > 0 ? 'pos' : ''}">${fcfa(Math.max(0, c.disponible)).replace(' FCFA', '')}</div><div class="l">FCFA disponibles pour une affaire</div></div>
      <div class="kpi"><div class="v">${fcfa(c.engage).replace(' FCFA', '')}</div><div class="l">FCFA immobilisés</div></div>
      <div class="kpi"><div class="v">${c.enStock}/${p.maxStock}</div><div class="l">biens en stock</div></div>
      <div class="kpi"><div class="v ${c.realise > 0 ? 'pos' : ''}">${fcfa(c.realise).replace(' FCFA', '')}</div><div class="l">FCFA de bénéfice réel</div></div></div>`;
  }

  /* ---------- Carte d'une affaire ---------- */
  function carte(d, rang) {
    const e = d.evaluation;
    return `<a class="card opp" href="#/deal/${enc(d.id)}" style="display:block;text-decoration:none;color:inherit">
      <div class="opp-head"><div class="rank ${e.niveau === 'prioritaire' ? 'top' : ''}">${rang}</div>
        <div class="grow"><div class="opp-title">${esc(d.titre)}</div>
          <div>${tag(e.niveauLabel, NIV[e.niveau])}${tag(RISQUE[e.fraude][0], RISQUE[e.fraude][1])}${tag(DC.categorie(d.categorie).label)}${d.ville ? tag('📍 ' + d.ville) : ''}${d.dejaSignalee ? tag('Déjà signalée', 'o') : ''}</div></div>
        <div class="score"><div class="n">${e.score}</div><div class="d">/ 100</div></div></div>
      <div class="bar" style="margin-top:10px"><i style="width:${e.score}%"></i></div>
      <div class="small" style="margin-top:8px">Demandé <b>${fcfa(d.prixDemande)}</b> · cible <b>${fcfa(e.cible)}</b> · revente prudente ${fcfa(e.prudent)}</div>
      <div class="small">Marge nette potentielle <b class="${e.marge >= 0 ? 'pos' : 'neg'}">${fcfa(e.marge)}</b> (${pct(e.rendement)}) · ${esc(DC.LIQUIDITE[e.liquidite].label)}</div></a>`;
  }

  /* ---------- Radar ---------- */
  function radar(rid) {
    const liste = rapports();
    const r = rid ? liste.find((x) => x.id === rid) : liste.find((x) => !x.annonce) || liste[0];
    const actions = `<div class="btns"><button class="btn green" data-lancer="deals">Lancer une chasse maintenant</button></div>
      <div class="card"><h3>Faire analyser une annonce</h3><p class="hint" style="margin:0 0 6px">Copiez le lien d’une annonce (Expat-Dakar, CoinAfrique…) et collez-le ici.</p>
        <input id="annonceUrl" type="url" inputmode="url" placeholder="https://www.expat-dakar.com/annonce/…" autocomplete="off">
        <button class="btn sec" style="margin-top:10px" data-lancer="annonce">Analyser cette annonce</button></div>`;
    const bandeaux = window.Lancer.bandeaux('deals');
    if (!r) return `${onglets('radar')}${bandeaux}${kpis()}<div class="card dark"><h3>Deal Hunter</h3><p class="small">Le premier rapport arrivera lundi, mardi ou vendredi matin. Chaque affaire est notée sur 100 ; la marge, le prix d’achat maximum et le respect du capital sont calculés par le code, jamais par l’IA.</p></div>${actions}`;
    const c = capital();
    return `${onglets('radar')}${bandeaux}${kpis()}
      <div class="card"><div class="row between"><b>${esc(r.titre)}</b>${r.annonce ? tag('Annonce transmise', 'b') : ''}</div>
        <div class="muted small">${esc(new Date(r.date).toLocaleString('fr-FR', { timeZone: CFG.timezone, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))} · ${r.analysees || 0} annonce(s) analysée(s)${r.coutUSD != null ? ' · coût ' + r.coutUSD + ' $' : ''}</div>
        ${r.synthese ? `<p class="small" style="margin:8px 0 0">${esc(r.synthese)}</p>` : ''}
        ${r.annonce ? `<p class="small" style="margin:6px 0 0">Annonce : ${lienExt(r.annonce, r.annonce.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60))}</p>` : ''}</div>
      ${c.stockPlein ? '<div class="card warn"><b>Stock plein.</b><div class="small">Revendez un bien avant d’en acheter un autre.</div></div>' : ''}
      ${(r.deals || []).length ? `<div class="section-title">Affaires retenues</div>${r.deals.map((d, i) => carte(d, i + 1)).join('')}`
        : '<div class="card"><b>Aucune opportunité sérieuse trouvée.</b><p class="small" style="margin:6px 0 0">Mieux vaut ne rien acheter qu’acheter une fausse bonne affaire.</p></div>'}
      ${(r.rejets || []).length ? `<details class="card"><summary><b>Écartées (${r.rejets.length})</b></summary>${r.rejets.map((x) => `<div class="small" style="margin-top:8px"><b>${esc(x.titre)}</b>${x.prixDemande ? ' · ' + fcfa(x.prixDemande) : ''}<br>${esc(x.raison)}${x.url ? ' · ' + lienExt(x.url, 'annonce') : ''}</div>`).join('')}</details>` : ''}
      ${r.nonTrouve ? `<p class="hint">Non vérifié : ${esc(r.nonTrouve)}</p>` : ''}
      ${actions}
      <p class="hint">Les prix de revente partent de prix affichés, pas de ventes réalisées. Aucun achat sans inspection ni sans votre validation ; aucun acompte avant vérification.</p>`;
  }

  /* ---------- Fiche d'une affaire ---------- */
  function fiche(id) {
    const x = getDeal(id);
    if (!x) return '<div class="empty">Affaire introuvable.</div>';
    const { d, r } = x, e = d.evaluation;
    /* Le capital a pu changer depuis l'analyse : contrôle avec le stock d'aujourd'hui */
    const maintenant = DC.evaluer(d, params(), capital());
    const src = (sid) => { const s = (r.sources || []).find((y) => y.id === sid); return s ? ' ' + lienExt(s.url, 'source') : ''; };
    const couts = DC.COUTS.filter((k) => d.couts[k] > 0);
    return `<div class="card"><h2 style="margin:0 0 6px">${esc(d.titre)}</h2>
        <div>${tag(e.niveauLabel, NIV[e.niveau])}${tag(RISQUE[e.fraude][0], RISQUE[e.fraude][1])}${tag(DC.categorie(d.categorie).label)}</div>
        <div class="small" style="margin-top:6px">${[d.marque, d.modele, d.annee].filter(Boolean).map(esc).concat(d.etat ? ['état annoncé : ' + esc(d.etat)] : []).join(' · ')}</div>
        <div class="small">📍 ${esc([d.quartier, d.ville].filter(Boolean).join(', ') || 'lieu non précisé')}${d.datePublication ? ' · publiée : ' + esc(d.datePublication) : ''}</div>
        <div class="small">Vendeur : ${esc(d.vendeur.nom || 'non identifié')} (${esc(d.vendeur.type)})${d.vendeur.remarques ? ' · ' + esc(d.vendeur.remarques) : ''}</div>
        <p style="margin:10px 0 0">${lienExt(d.url, 'Annonce originale')}</p>
        ${d.dejaSignalee ? `<p class="small muted" style="margin:6px 0 0">Déjà signalée le ${esc(jour(d.dejaSignalee.date))} à ${fcfa(d.dejaSignalee.prix)}.</p>` : ''}</div>

      ${maintenant.blocages.length || maintenant.plafonds.length ? `<div class="card warn"><b>${maintenant.blocages.length ? 'Achat impossible aujourd’hui' : 'Pas de recommandation'}</b><ul class="small">${maintenant.blocages.concat(maintenant.plafonds).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}

      <div class="card"><h3>Finance</h3>
        ${ligne('Prix demandé', fcfa(d.prixDemande))}
        ${ligne('Prix d’achat cible', fcfa(e.cible))}
        ${ligne('Prix maximum autorisé', fcfa(e.prixMax))}
        ${ligne('Coûts annexes estimés', fcfa(e.frais))}
        ${ligne('Coût total à la cible', fcfa(e.cout))}
        ${ligne('Revente prudente', fcfa(e.prudent))}
        ${ligne('Marge nette potentielle', fcfa(e.marge), e.marge >= 0 ? 'pos' : 'neg')}
        ${ligne('Rendement', pct(e.rendement) + ' (seuil ' + pct(e.seuil) + ')')}
        <p class="hint">Scénarios de revente : prudent ${fcfa(e.prudent)} · central ${fcfa(e.central)} · optimiste ${fcfa(e.optimiste)}. ${e.baseComparables ? 'Prudent = médiane des comparables (' + fcfa(e.baseComparables) + ') moins ' + Math.round((1 - params().decoteAffiche) * 100) + ' %, car un prix affiché n’est pas une vente.' : 'Moins de 2 comparables : valeur incertaine.'} Au prix demandé, la marge serait de ${fcfa(e.margeAuPrixDemande)}.</p>
        ${couts.length ? `<div class="small"><b>Détail des coûts (estimations)</b> : ${couts.map((k) => COUT_LABEL[k] + ' ' + fcfa(d.couts[k])).join(' · ')}</div>` : ''}
        ${d.hypothesesCouts ? `<p class="hint">${esc(d.hypothesesCouts)}</p>` : ''}</div>

      <div class="card"><h3>Comparables (${d.comparables.length})</h3>
        ${d.comparables.length ? d.comparables.map((c) => `<div class="small" style="margin-bottom:6px"><b>${fcfa(c.prix)}</b> · ${esc(c.titre)}${c.etat ? ' · ' + esc(c.etat) : ''} · ${lienExt(c.url, 'voir')}</div>`).join('') : '<p class="small muted">Aucun comparable fiable trouvé.</p>'}
        ${d.prixNeuf ? `<div class="small">Prix neuf constaté : <b>${fcfa(d.prixNeuf.prix)}</b>${src(d.prixNeuf.source)}</div>` : ''}
        <p class="hint">Prix affichés par d’autres vendeurs, jamais des transactions confirmées.</p></div>

      <div class="card"><h3>Note : ${e.score}/100</h3>
        ${Object.entries(NOTE_LABEL).map(([k, [l, m]]) => `<div class="switch"><span>${l}${d.justifications && d.justifications[k] ? `<br><span class="hint">${esc(d.justifications[k])}</span>` : ''}${k === 'marge' ? `<br><span class="hint">${e.baisseNecessaire > 0 ? 'Baisse de ' + pct(e.baisseNecessaire) + ' à obtenir sur le prix demandé' : 'Marge atteinte au prix demandé'}</span>` : ''}${k === 'liquidite' ? `<br><span class="hint">${esc(DC.LIQUIDITE[e.liquidite].label)}${d.liquidite.raisons ? ' : ' + esc(d.liquidite.raisons) : ''}</span>` : ''}</span><b>${e.notes[k]}/${m}</b></div>`).join('')}
        <p class="hint">Marge et liquidité : calculées par le code. État, vendeur, demande et logistique : estimés par l’IA.</p></div>

      <div class="card"><h3>Sécurité</h3>${tag(RISQUE[e.fraude][0], RISQUE[e.fraude][1])}
        ${d.fraude.signaux.length ? `<ul class="small">${d.fraude.signaux.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="small muted">Aucun signal majeur relevé à distance.</p>'}
        <p class="hint">L’authenticité et la légalité d’un bien ne peuvent pas être certifiées à distance.</p></div>

      ${d.aVerifier.length ? `<div class="card"><h3>À vérifier avant tout achat</h3><ul class="small">${d.aVerifier.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}

      ${d.messageVendeur ? `<div class="card"><h3>Premier message au vendeur</h3><p class="small" style="white-space:pre-wrap">${esc(d.messageVendeur)}</p>
        <button class="btn sec" data-deals="copiermsg" data-id="${esc(d.id)}">Copier le message</button>
        <p class="hint">C’est vous qui l’envoyez. Ne versez aucun acompte avant d’avoir vu le bien et ses papiers. Plafond de négociation : ${fcfa(e.prixMax)}.</p></div>` : ''}

      <div class="btns"><button class="btn" data-deals="acheter" data-id="${esc(d.id)}">J’ai acheté ce bien</button></div>
      <p class="hint">À utiliser seulement après inspection et achat décidé par vous : le bien entre dans votre stock et le capital est mis à jour.</p>`;
  }

  /* ---------- Stock et capital ---------- */
  function formBien(b) {
    const types = Object.keys(COUT_LABEL);
    return `<div class="card"><h3>${b.id ? 'Modifier le bien' : 'Nouveau bien acheté'}</h3><form id="bienForm" novalidate>
      <input type="hidden" name="bid" value="${esc(b.id || '')}"><input type="hidden" name="dealId" value="${esc(b.dealId || '')}">
      <label>Bien *</label><input name="titre" maxlength="140" required value="${esc(b.titre || '')}">
      <label>Catégorie</label><select name="categorie">${DC.CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === b.categorie ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select>
      <div class="sim-grid"><div><label>Prix réellement payé (FCFA) *</label><input name="prixAchat" type="number" inputmode="numeric" min="0" value="${esc(b.prixAchat || '')}"></div>
        <div><label>Date d’achat</label><input name="dateAchat" type="date" value="${esc(b.dateAchat || new Date().toISOString().slice(0, 10))}"></div></div>
      <label>Annonce d’origine</label><input name="lien" type="url" value="${esc(b.lien || '')}" placeholder="https://…">
      <label>Rapport d’inspection</label><textarea name="inspection" maxlength="1000" placeholder="État constaté, papiers, essai…">${esc(b.inspection || '')}</textarea>
      <label>Statut</label><select name="statut">${Object.entries(STATUT).map(([k, [l]]) => `<option value="${k}" ${k === (b.statut || 'en-stock') ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <div class="sim-grid"><div><label>Prix de mise en vente</label><input name="prixMiseEnVente" type="number" inputmode="numeric" min="0" value="${esc(b.prixMiseEnVente || '')}"></div>
        <div><label>Annonce de revente</label><input name="lienRevente" type="url" value="${esc(b.lienRevente || '')}" placeholder="https://…"></div></div>
      <div class="sim-grid"><div><label>Prix de vente final</label><input name="prixVente" type="number" inputmode="numeric" min="0" value="${esc(b.prixVente || '')}"></div>
        <div><label>Date de vente</label><input name="dateVente" type="date" value="${esc(b.dateVente || '')}"></div></div>
      <label>Ajouter une dépense</label>
      <div class="sim-grid"><div><select name="fraisType">${types.map((k) => `<option value="${k}">${COUT_LABEL[k]}</option>`).join('')}</select></div><div><input name="fraisMontant" type="number" inputmode="numeric" min="0" placeholder="Montant FCFA"></div></div>
      ${(b.frais || []).length ? `<div class="small" style="margin-top:6px">Dépenses enregistrées : ${b.frais.map((f) => esc((COUT_LABEL[f.type] || f.type) + ' ' + fcfa(f.montant))).join(' · ')}</div>` : ''}
      <label>Notes</label><textarea name="notes" maxlength="2000">${esc(b.notes || '')}</textarea>
      <div class="btns" style="margin-top:12px"><button class="btn" type="submit">Enregistrer</button><button class="btn sec" type="button" data-deals="annulerbien">Annuler</button></div></form></div>`;
  }
  /* ---------- Annonce de revente (brouillon à copier sur Expat-Dakar ou CoinAfrique) ---------- */
  const PHOTOS = {
    electromenager: 'Vue de face, intérieur, plaque signalétique (marque, modèle), appareil branché qui fonctionne',
    informatique: 'Écran allumé, clavier, informations système (processeur, mémoire), état de la batterie, chargeur',
    automobile: 'Avant, arrière, deux côtés, intérieur, compteur, moteur, pneus',
    motos: 'Deux côtés, compteur, moteur, pneus',
    'materiel-pro': 'Vue d’ensemble, plaque signalétique, appareil en marche',
    mobilier: 'Vue d’ensemble, détails des finitions, dimensions',
    autre: 'Vue d’ensemble, détails, éventuels défauts'
  };
  const r5 = (n) => Math.max(0, Math.round(n / 5000) * 5000);
  function prixRevente(b) {
    const cout = DC.coutBien(b);
    const prudent = b.estimation && b.estimation.prudent || 0;
    const a = DC.alerteStock(b, new Date()) || {};
    let prix = b.prixMiseEnVente || r5((prudent || cout * 1.25) * 1.08);   // un peu au-dessus du prudent : marge de négociation
    let note = prudent ? 'Prix affiché légèrement au-dessus de la revente prudente estimée, pour garder une marge de négociation.' : 'Pas d’estimation Deal Hunter : prix calculé sur votre coût + 25 % (hypothèse).';
    if (a.niveau === 'baisse') { prix = r5(prix * 0.95); note = 'J+21 : baisse de 5 % conseillée pour accélérer la vente.'; }
    if (a.niveau === 'sortie') { prix = r5(Math.max(cout, prudent * 0.9)); note = 'J+30 : prix de sortie, pour récupérer au moins votre mise.'; }
    const plancher = Math.ceil(Math.max(cout + params().margeMin * (a.niveau === 'sortie' ? 0 : 1), a.niveau === 'sortie' ? cout : 0) / 5000) * 5000;
    return { prix, plancher: Math.min(plancher, prix), note };
  }
  function texteAnnonce(b, prix) {
    const x = b.dealId && getDeal(b.dealId), d = x ? x.d : {};
    const ref = [d.marque, d.modele, d.annee].filter(Boolean).join(' ');
    const titre = (b.titre + (ref && !b.titre.toLowerCase().includes(String(d.modele || '~').toLowerCase()) ? ' – ' + ref : '')).slice(0, 90);
    const corps = [
      `${b.titre}${ref ? ' (' + ref + ')' : ''} à vendre.`,
      'État : [à compléter : bon état, fonctionne parfaitement, défauts éventuels].',
      'Contrôlé avant la vente. Visible et testable à Dakar avant l’achat.',
      `Prix : ${fcfa(prix)}, à discuter raisonnablement.`,
      'Contact par appel ou WhatsApp. Paiement à la remise du bien, après essai.'
    ].join('\n');
    return { titre, corps };
  }
  function ecranAnnonce(b) {
    const { prix, plancher, note } = prixRevente(b), t = texteAnnonce(b, prix);
    return `${onglets('stock')}<div class="card"><h3>Annonce de revente</h3><p class="hint" style="margin:0 0 8px">Brouillon à copier, puis à publier vous-même avec vos photos.</p>
      <label>Titre</label><div class="card" style="margin:4px 0 10px;white-space:pre-wrap">${esc(t.titre)}</div>
      <label>Texte</label><div class="card" style="margin:4px 0 10px;white-space:pre-wrap">${esc(t.corps)}</div>
      ${ligne('Prix à afficher', fcfa(prix), 'pos')}
      ${ligne('Ne pas descendre sous (pour vous seul)', fcfa(plancher))}
      <p class="hint">${esc(note)} Pensez à compléter la ligne « État » avant de publier.</p>
      <p class="small"><b>Photos conseillées</b> : ${esc(PHOTOS[DC.categorie(b.categorie).id])}. Lumière du jour, fond dégagé.</p>
      <div class="btns"><button class="btn green" data-deals="copierannonce" data-id="${esc(b.id)}">Copier titre et texte</button>
        <button class="btn sec" data-deals="envente" data-id="${esc(b.id)}" data-prix="${prix}">Marquer « en vente » à ${fcfa(prix)}</button>
        <button class="btn sec" data-deals="fermerannonce">Retour au stock</button></div>
      <p class="hint">Où publier : <a href="https://www.expat-dakar.com" target="_blank" rel="noopener">Expat-Dakar ↗</a> · <a href="https://sn.coinafrique.com" target="_blank" rel="noopener">CoinAfrique ↗</a>. Ne communiquez jamais votre prix plancher.</p></div>`;
  }

  function stockEcran() {
    if (edition) return `${onglets('stock')}${formBien(edition)}`;
    const enCours = annonceDe && stock().find((b) => b.id === annonceDe && DC.actif(b));
    if (enCours) return ecranAnnonce(enCours);
    const now = new Date(), p = params(), c = capital();
    const actifs = stock().filter(DC.actif), sortis = stock().filter((b) => !DC.actif(b));
    const bloc = (b) => {
      const a = DC.alerteStock(b, now), cout = DC.coutBien(b), res = DC.resultatBien(b);
      return `<div class="card"><div class="row between"><b>${esc(b.titre)}</b>${tag(STATUT[b.statut][0], STATUT[b.statut][1])}</div>
        <div class="small muted">Acheté le ${esc(jour(b.dateAchat))} · ${DC.joursDetention(b, now)} jour(s)${b.statut === 'vendu' ? ' de détention' : ' en stock'}</div>
        ${a && a.niveau ? `<div style="margin-top:6px">${tag(a.texte, a.niveau === 'reevaluer' ? 'b' : 'o')}</div>` : ''}
        <div class="small" style="margin-top:6px">Coût total ${fcfa(cout)} (achat ${fcfa(b.prixAchat)} + dépenses ${fcfa(DC.totalFrais(b))})${b.prixMiseEnVente ? ' · en vente à ' + fcfa(b.prixMiseEnVente) : ''}</div>
        ${!DC.actif(b) ? `<div class="small">Résultat réel <b class="${res >= 0 ? 'pos' : 'neg'}">${fcfa(res)}</b>${b.estimation && b.estimation.marge ? ' · estimé ' + fcfa(b.estimation.marge) + ' (écart ' + fcfa(res - b.estimation.marge) + ')' : ''}</div>` : ''}
        <div class="row wrap" style="margin-top:10px">${DC.actif(b) ? `<button class="btn green sm" data-deals="annoncer" data-id="${esc(b.id)}">Préparer l’annonce</button>` : ''}<button class="btn sec sm" data-deals="modifbien" data-id="${esc(b.id)}">Modifier</button><button class="btn sec sm" data-deals="supprbien" data-id="${esc(b.id)}">Supprimer</button></div></div>`;
    };
    const vendus = sortis.filter((b) => b.statut === 'vendu');
    const sous30 = vendus.filter((b) => DC.joursDetention(b) <= p.delaiMax).length;
    return `${onglets('stock')}${kpis()}
      <div class="card"><h3>Capital</h3>
        ${ligne('Capital de départ', fcfa(p.capital))}
        ${ligne('Réserve de sécurité (jamais engagée)', fcfa(p.reserve))}
        ${ligne('Infrastructure et logiciels', fcfa(p.infra))}
        ${ligne('Immobilisé dans le stock', fcfa(c.engage))}
        ${ligne('Bénéfice ou perte réalisés', fcfa(c.realise), c.realise >= 0 ? 'pos' : 'neg')}
        ${ligne('Disponible pour une affaire (achat + frais)', fcfa(Math.max(0, c.disponible)), 'pos')}
        ${vendus.length ? `<p class="hint">${vendus.length} vente(s) · ${sous30} en moins de ${p.delaiMax} jours · détention moyenne ${Math.round(vendus.reduce((t, b) => t + DC.joursDetention(b), 0) / vendus.length)} jours.</p>` : ''}</div>
      <div class="section-title">En stock (${actifs.length}/${p.maxStock})</div>
      ${actifs.map(bloc).join('') || '<div class="empty">Aucun bien en stock.</div>'}
      <button class="btn sec" data-deals="nouveaubien">Ajouter un bien acheté</button>
      ${sortis.length ? `<div class="section-title">Vendus et sortis</div>${sortis.map(bloc).join('')}` : ''}`;
  }

  /* ---------- Historique ---------- */
  function historique() {
    const l = rapports();
    return `${onglets('historique')}${l.length ? l.map((r) => `<a class="card opp" href="#/deals/radar/${enc(r.id)}" style="display:block;text-decoration:none;color:inherit">
      <div class="row between"><b>${esc(r.titre)}</b>${r.annonce ? tag('Annonce', 'b') : ''}</div>
      <div class="small muted">${r.analysees || 0} analysée(s) · ${(r.deals || []).length} retenue(s) · ${(r.rejets || []).length} écartée(s)${r.deals && r.deals[0] ? ' · meilleure note ' + r.deals[0].evaluation.score + '/100' : ''}</div></a>`).join('')
      : '<div class="empty">Aucun rapport Deal Hunter pour l’instant.</div>'}`;
  }

  /* ---------- Paramètres ---------- */
  function parametresEcran() {
    const p = params();
    const champ = (k, l) => `<div><label>${l}</label><input name="${k}" type="number" inputmode="numeric" min="0" value="${p[k]}"></div>`;
    return `${onglets('parametres')}<form id="dealsParams">
      <div class="card"><h3>Capital et limites</h3>
        <div class="sim-grid">${champ('capital', 'Capital total (FCFA)')}${champ('plafondAchat', 'Achat maximum par bien')}</div>
        <div class="sim-grid">${champ('plafondRecherche', 'Plafond de recherche')}${champ('reserve', 'Réserve de sécurité')}</div>
        <div class="sim-grid">${champ('budgetFrais', 'Budget transport, inspections, réparations')}${champ('infra', 'Infrastructure et logiciels')}</div>
        <div class="sim-grid">${champ('maxStock', 'Biens en stock au maximum')}${champ('delaiMax', 'Délai de revente visé (jours)')}</div></div>
      <div class="card"><h3>Marges minimales</h3>
        <div class="sim-grid">${champ('margeMin', 'Marge nette minimale (FCFA)')}<div><label>Décote prix affiché → vente (%)</label><input name="decote" type="number" inputmode="numeric" min="0" max="50" value="${Math.round((1 - p.decoteAffiche) * 100)}"></div></div>
        <label>Rendement net minimal par catégorie (%)</label>
        ${DC.CATEGORIES.map((c) => `<div class="switch"><span>${esc(c.label)}</span><input class="mini" name="seuil_${c.id}" type="number" inputmode="numeric" min="0" max="200" value="${p.seuils[c.id]}" style="max-width:90px"></div>`).join('')}</div>
      <button class="btn" type="submit">Enregistrer</button></form>
      <p class="hint">Ces réglages sont lus par Deal Hunter à chaque passage (lundi, mardi et vendredi matin). Le prix d’achat maximum d’une affaire respecte à la fois la marge minimale et le rendement de sa catégorie.</p>`;
  }

  /* ---------- Actions ---------- */
  async function click(t) {
    const a = t.dataset.deals; if (!a) return false;
    const id = t.dataset.id;
    if (a === 'copiermsg') { const x = getDeal(id); if (x) ctx.copy(x.d.messageVendeur, 'Message copié'); }
    else if (a === 'acheter') {
      const x = getDeal(id); if (!x) return true;
      if (!await ctx.ask('Confirmez-vous avoir inspecté et acheté ce bien ? Saisissez ensuite le prix réellement payé.', 'Oui, saisir l’achat')) return true;
      const d = x.d;
      edition = { titre: d.titre, categorie: d.categorie, dealId: d.id, lien: d.url, prixAchat: d.evaluation.cible, estimation: { prudent: d.evaluation.prudent, marge: d.evaluation.marge }, statut: 'en-stock' };
      location.hash = '#/deals/stock'; ctx.route();
    }
    else if (a === 'nouveaubien') { edition = { statut: 'en-stock', categorie: 'electromenager' }; ctx.route(); }
    else if (a === 'annoncer') { annonceDe = id; ctx.route(); window.scrollTo(0, 0); }
    else if (a === 'fermerannonce') { annonceDe = null; ctx.route(); }
    else if (a === 'copierannonce') { const b = stock().find((x) => x.id === id); if (b) { const t = texteAnnonce(b, prixRevente(b).prix); ctx.copy(t.titre + '\n\n' + t.corps, 'Annonce copiée : collez-la sur Expat-Dakar ou CoinAfrique'); } }
    else if (a === 'envente') {
      const b = stock().find((x) => x.id === id); if (!b) return true;
      try { Store.saveBien(Object.assign({}, b, { statut: 'en-vente', prixMiseEnVente: Number(t.dataset.prix) })); annonceDe = null; ctx.toast('Bien marqué en vente'); ctx.route(); } catch (err) { ctx.toast(err.message, true); }
    }
    else if (a === 'modifbien') { edition = JSON.parse(JSON.stringify(stock().find((b) => b.id === id) || null)); ctx.route(); }
    else if (a === 'annulerbien') { edition = null; ctx.route(); }
    else if (a === 'supprbien') { if (await ctx.ask('Supprimer ce bien et ses dépenses ? Le capital sera recalculé.', 'Supprimer')) { Store.deleteBien(id); ctx.toast('Bien supprimé'); ctx.route(); } }
    return true;
  }
  function submit(form) {
    const fd = Object.fromEntries(new FormData(form).entries());
    if (form.id === 'bienForm') {
      const base = edition || {};
      const frais = (base.frais || []).slice();
      const m = Math.round(Number(fd.fraisMontant));
      if (m > 0) frais.push({ type: fd.fraisType, montant: m, date: new Date().toISOString().slice(0, 10) });
      try {
        Store.saveBien(Object.assign({}, base, fd, { id: fd.bid || base.id, frais, estimation: base.estimation }));
        edition = null; ctx.toast('Bien enregistré'); ctx.route();
      } catch (err) { ctx.toast(err.message, true); }
      return true;
    }
    if (form.id === 'dealsParams') {
      const p = {};
      ['capital', 'plafondAchat', 'plafondRecherche', 'reserve', 'budgetFrais', 'infra', 'maxStock', 'delaiMax', 'margeMin'].forEach((k) => { p[k] = Number(fd[k]); });
      p.decoteAffiche = 1 - Math.min(Math.max(Number(fd.decote) || 0, 0), 50) / 100;
      p.seuils = Object.fromEntries(DC.CATEGORIES.map((c) => [c.id, Number(fd['seuil_' + c.id])]));
      Store.setDealsParams(p); ctx.toast('Paramètres Deal Hunter enregistrés'); ctx.route();
      return true;
    }
    return false;
  }

  return {
    init(c) { ctx = c; },
    ecran(sub, id) {
      if (sub !== 'stock') { edition = null; annonceDe = null; }
      if (sub === 'stock') return stockEcran();
      if (sub === 'historique') return historique();
      if (sub === 'parametres') return parametresEcran();
      return radar(sub === 'radar' ? id : null);
    },
    fiche, click, submit,
    resume() { const r = rapports().find((x) => !x.annonce); const c = capital(); return { rapport: r || null, capital: c }; }
  };
})();
