/* =====================================================================
   BUSINESS RADAR – Calculs financiers
   Formules (toutes mensuelles) :
   • Chiffre d'affaires (CA) = clients × revenu moyen par client
   • Marge brute = CA × (1 − coût variable %)
   • Résultat = marge brute − charges fixes
   • Seuil de rentabilité = charges fixes ÷ taux de marge
   • Retour sur investissement (mois) = investissement ÷ résultat
   ===================================================================== */
window.Fin = {
  fcfa(n) {
    if (n == null || !Number.isFinite(n)) return '—';
    const s = Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return s + ' FCFA';
  },
  short(n) {
    if (!Number.isFinite(n)) return '—';
    const a = Math.abs(n);
    if (a >= 1e6) return (n / 1e6).toFixed(1).replace('.', ',') + ' M';
    if (a >= 1e3) return Math.round(n / 1e3) + ' k';
    return String(Math.round(n));
  },
  sum(list) { return (list || []).reduce((s, x) => s + (Number(x.montant) || 0), 0); },

  scenario(detail, key) {
    const h = detail.hypotheses;
    const clients = h.clients[key];
    const taux = 1 - h.coutVariable;
    const ca = clients * h.panier;
    const margeBrute = ca * taux;
    const charges = this.sum(detail.charges);
    const resultat = margeBrute - charges;
    const inv = this.sum(detail.investissement);
    const seuilCA = taux > 0 ? charges / taux : null;
    const seuilClients = seuilCA != null ? Math.ceil(seuilCA / h.panier) : null;
    const roiMois = resultat > 0 ? inv / resultat : null;
    const rentaAn = inv > 0 ? (resultat * 12) / inv * 100 : null;
    return { clients, ca, margeBrute, tauxMarge: taux, charges, resultat, inv, seuilCA, seuilClients, roiMois, rentaAn };
  },

  /* Projection sur N mois pour le simulateur */
  projection(p, mois) {
    const out = []; let cumul = -p.inv;
    const taux = 1 - p.cv / 100;
    for (let m = 1; m <= mois; m++) {
      const clients = Math.min(p.start + p.growth * (m - 1), p.cap || Infinity);
      const ca = clients * p.prix;
      const res = ca * taux - p.charges;
      cumul += res;
      out.push({ m, clients, ca, res, cumul });
    }
    return out;
  }
};
