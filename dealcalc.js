/* =====================================================================
   BUSINESS RADAR – Deal Hunter : calculs financiers et note sur 100.
   Code déterministe, partagé par l'application (navigateur) et le serveur
   (chargé avec node:vm). Aucune décision financière n'est laissée à l'IA :
   l'IA fournit des constats et des estimations, ce fichier calcule.
   ===================================================================== */
(function (root) {
  'use strict';

  const CATEGORIES = [
    { id: 'electromenager', label: 'Électroménager', seuil: 20 },
    { id: 'informatique', label: 'Informatique et électronique', seuil: 20 },
    { id: 'automobile', label: 'Automobile', seuil: 10 },
    { id: 'motos', label: 'Motos et scooters', seuil: 15 },
    { id: 'materiel-pro', label: 'Matériel professionnel et de chantier', seuil: 20 },
    { id: 'mobilier', label: 'Mobilier', seuil: 20 },
    { id: 'autre', label: 'Autres biens', seuil: 20 }
  ];
  const LIQUIDITE = {               // délai de revente estimé → points sur 25
    '0-7': { label: '0 à 7 jours', points: 25 },
    '8-15': { label: '8 à 15 jours', points: 19 },
    '16-30': { label: '16 à 30 jours', points: 12 },
    'plus-30': { label: 'Plus de 30 jours', points: 0 },
    'inconnu': { label: 'Données insuffisantes', points: 5 }
  };
  const FRAUDE = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
  const NOTES_IA = { etat: 15, vendeur: 15, demande: 10, logistique: 10 };   // + marge 25 et liquidité 25 calculées ici
  const COUTS = ['transport', 'inspection', 'reparation', 'nettoyage', 'administratif', 'stockage', 'autres'];
  const NIVEAUX = [
    { min: 80, id: 'prioritaire', label: 'Opportunité prioritaire' },
    { min: 65, id: 'negocier', label: 'À négocier' },
    { min: 50, id: 'surveillance', label: 'Surveillance' },
    { min: 0, id: 'rejet', label: 'Rejet' }
  ];

  /* Paramètres de départ (Alé, 19/12/2026) : capital 4,9 M ; achat maximum 4 M par bien */
  const PARAMS_DEFAUT = {
    capital: 4900000, plafondAchat: 4000000, plafondRecherche: 5000000,
    budgetFrais: 300000, infra: 200000, reserve: 400000,
    maxStock: 3, margeMin: 50000, delaiMax: 30, decoteAffiche: 0.85,
    seuils: Object.fromEntries(CATEGORIES.map((c) => [c.id, c.seuil]))
  };

  const num = (v, min, max, def) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : def; };
  const arrondi = (n, pas = 5000) => Math.floor(n / pas) * pas;
  const categorie = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
  const niveauDe = (score) => NIVEAUX.find((n) => score >= n.min);

  function nettoyerParams(p) {
    p = p || {};
    const d = PARAMS_DEFAUT;
    const decote = Number(p.decoteAffiche);
    const out = {
      capital: num(p.capital, 0, 1e10, d.capital), plafondAchat: num(p.plafondAchat, 0, 1e10, d.plafondAchat),
      plafondRecherche: num(p.plafondRecherche, 0, 1e10, d.plafondRecherche),
      budgetFrais: num(p.budgetFrais, 0, 1e10, d.budgetFrais), infra: num(p.infra, 0, 1e10, d.infra), reserve: num(p.reserve, 0, 1e10, d.reserve),
      maxStock: num(p.maxStock, 1, 50, d.maxStock), margeMin: num(p.margeMin, 0, 1e9, d.margeMin), delaiMax: num(p.delaiMax, 7, 365, d.delaiMax),
      decoteAffiche: Number.isFinite(decote) && decote >= 0.5 && decote <= 1 ? decote : d.decoteAffiche,
      seuils: Object.fromEntries(CATEGORIES.map((c) => [c.id, num(p.seuils && p.seuils[c.id], 0, 200, c.seuil)]))
    };
    if (out.plafondRecherche < out.plafondAchat) out.plafondRecherche = out.plafondAchat;
    return out;
  }

  /* ---------- Stock et capital ---------- */
  const STATUTS_STOCK = ['en-stock', 'en-vente', 'vendu', 'abandonne'];
  const actif = (b) => b.statut === 'en-stock' || b.statut === 'en-vente';
  const totalFrais = (b) => (b.frais || []).reduce((s, f) => s + (Number(f.montant) || 0), 0);
  const coutBien = (b) => (Number(b.prixAchat) || 0) + totalFrais(b);
  const resultatBien = (b) => b.statut === 'vendu' ? (Number(b.prixVente) || 0) - coutBien(b)
    : b.statut === 'abandonne' ? (Number(b.prixVente) || 0) - coutBien(b) : 0;   // abandon : valeur récupérée éventuelle − coût

  function etatCapital(params, stock) {
    const p = nettoyerParams(params);
    const biens = Array.isArray(stock) ? stock : [];
    const engage = biens.filter(actif).reduce((s, b) => s + coutBien(b), 0);
    const realise = biens.filter((b) => !actif(b)).reduce((s, b) => s + resultatBien(b), 0);
    const enStock = biens.filter(actif).length;
    /* Disponible pour une nouvelle affaire (achat + frais) : la réserve et le budget logiciels ne sont jamais engagés */
    const disponible = p.capital - p.reserve - p.infra - engage + realise;
    return { engage, realise, enStock, disponible, stockPlein: enStock >= p.maxStock, capitalTotal: p.capital + realise };
  }

  function joursDetention(b, now) {
    if (!b.dateAchat) return 0;
    const fin = b.statut === 'vendu' && b.dateVente ? new Date(b.dateVente + 'T12:00:00Z') : now || new Date();
    return Math.max(0, Math.floor((fin - new Date(b.dateAchat + 'T12:00:00Z')) / 864e5));
  }
  /* Règles de sortie du cahier des charges : J+15, J+21, J+30 */
  function alerteStock(b, now) {
    if (!actif(b)) return null;
    const j = joursDetention(b, now);
    if (j >= 30) return { jours: j, niveau: 'sortie', texte: 'J+30 : procédure de sortie du stock' };
    if (j >= 21) return { jours: j, niveau: 'baisse', texte: 'J+21 : étudier une baisse de prix' };
    if (j >= 15) return { jours: j, niveau: 'reevaluer', texte: 'J+15 : réévaluer le prix de revente' };
    return { jours: j, niveau: null, texte: '' };
  }

  /* ---------- Évaluation d'une annonce ---------- */
  const mediane = (l) => { const s = l.slice().sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  /* d : annonce contrôlée (prixDemande, categorie, comparables[{prix}], scenarios, cibleProposee, couts, liquidite, fraude, inspectionPossible, notes)
     capital : résultat de etatCapital() au moment de l'analyse */
  function evaluer(d, params, capital) {
    const p = nettoyerParams(params);
    const cat = categorie(d.categorie);
    const s = (p.seuils[cat.id] ?? cat.seuil) / 100;
    const frais = COUTS.reduce((t, k) => t + Math.max(0, Number(d.couts && d.couts[k]) || 0), 0);
    const demande = Math.max(0, Number(d.prixDemande) || 0);
    const prixComp = (d.comparables || []).map((c) => Number(c.prix)).filter((x) => x > 0);
    const blocages = [], plafonds = [];

    /* Prix de revente prudent : un prix affiché n'est pas une vente. Médiane des comparables × décote,
       et jamais plus que l'estimation prudente de l'IA. */
    const sc = d.scenarios || {};
    const iaPrudent = Number(sc.prudent) > 0 ? Number(sc.prudent) : Infinity;
    let prudent, base = null;
    if (prixComp.length >= 2) { base = mediane(prixComp); prudent = Math.min(base * p.decoteAffiche, iaPrudent); }
    else { prudent = Number.isFinite(iaPrudent) ? iaPrudent : 0; plafonds.push('Valeur de marché insuffisamment documentée (moins de 2 comparables)'); }
    prudent = arrondi(prudent);
    const central = arrondi(Math.max(prudent, Number(sc.central) || 0, base ? base * Math.min(1, p.decoteAffiche + 0.05) : 0));
    const optimiste = arrondi(Math.max(central, Number(sc.optimiste) || 0));

    /* Prix d'achat maximum : marge ≥ plancher absolu ET rendement ≥ seuil de la catégorie */
    let prixMax = arrondi(Math.min(prudent / (1 + s), prudent - p.margeMin) - frais);
    prixMax = Math.min(prixMax, p.plafondAchat);
    const iaCible = Number(d.cibleProposee) > 0 ? Number(d.cibleProposee) : demande;
    const cible = prixMax > 0 ? arrondi(Math.min(iaCible, prixMax, demande || prixMax)) : 0;
    const cout = cible + frais;
    const marge = prudent - cout;
    const rendement = cout > 0 ? Math.round((marge / cout) * 1000) / 10 : 0;
    const coutDemande = demande + frais;
    const margeDemande = prudent - coutDemande;

    /* Conditions bloquantes : aucune note ne les compense */
    const fraude = FRAUDE.includes(d.fraude && d.fraude.niveau) ? d.fraude.niveau : 'MEDIUM';
    if (fraude === 'CRITICAL') blocages.push('Suspicion sérieuse de fraude, de vol ou de falsification');
    if (d.inspectionPossible === false) blocages.push('Pas de possibilité d’inspection');
    if (demande <= 0) blocages.push('Prix demandé inconnu');
    else if (demande > p.plafondRecherche) blocages.push('Prix demandé au-dessus du plafond de recherche');
    if (prudent <= 0 || prixMax <= 0) blocages.push('Marge insuffisante : les coûts absorbent la marge, même à prix négocié');
    if (capital && cible > 0 && cout > capital.disponible) blocages.push(`Capital insuffisant : ${Math.round(cout).toLocaleString('fr-FR')} FCFA nécessaires, ${Math.max(0, Math.round(capital.disponible)).toLocaleString('fr-FR')} disponibles`);
    /* Conditions qui empêchent une recommandation (note limitée à « surveillance ») */
    if (fraude === 'HIGH') plafonds.push('Risque de fraude élevé : aucune négociation');
    if (capital && capital.stockPlein) plafonds.push('Stock plein : vendre avant d’acheter');
    const liq = LIQUIDITE[d.liquidite && d.liquidite.classe] ? d.liquidite.classe : 'inconnu';
    if (liq === 'plus-30' || liq === 'inconnu') plafonds.push(liq === 'plus-30' ? 'Revente probable au-delà de 30 jours' : 'Délai de revente impossible à estimer');

    /* Note sur 100 : marge 25 + liquidité 25 calculées ici ; état 15, vendeur 15, demande 10, logistique 10 estimés par l'IA */
    const effort = demande > 0 && prixMax > 0 ? Math.max(0, (demande - prixMax) / demande) : 1;   // baisse de prix à obtenir
    if (effort > 0.3 && demande > 0 && prixMax > 0) blocages.push(`Il faudrait obtenir ${Math.round(effort * 100)} % de baisse : négociation irréaliste`);
    const notes = {
      marge: Math.round(25 * Math.max(0, 1 - effort / 0.25)),
      liquidite: LIQUIDITE[liq].points,
      ...Object.fromEntries(Object.entries(NOTES_IA).map(([k, m]) => [k, num(d.notes && d.notes[k], 0, m, 0)]))
    };
    let score = Object.values(notes).reduce((a, b) => a + b, 0);
    if (plafonds.length) score = Math.min(score, 64);
    if (blocages.length) score = Math.min(score, 49);
    const niveau = niveauDe(score);
    return {
      frais, prudent, central, optimiste, baseComparables: base, prixMax: Math.max(prixMax, 0), cible, cout, marge, rendement,
      margeAuPrixDemande: margeDemande, baisseNecessaire: Math.round(effort * 1000) / 10, seuil: s * 100,
      notes, score, niveau: niveau.id, niveauLabel: niveau.label, fraude, liquidite: liq, blocages, plafonds
    };
  }

  const api = { CATEGORIES, LIQUIDITE, FRAUDE, NOTES_IA, COUTS, NIVEAUX, PARAMS_DEFAUT, STATUTS_STOCK,
    nettoyerParams, etatCapital, evaluer, joursDetention, alerteStock, coutBien, totalFrais, resultatBien, actif, categorie, niveauDe, mediane };
  root.DealCalc = api;
})(typeof window !== 'undefined' ? window : globalThis);
