/* =====================================================================
   BUSINESS RADAR – Lancement depuis l'application et crédit API Claude
   « Lancer maintenant » enregistre une demande dans le profil ; GitHub la
   traite au plus tard 15 minutes après (serveur/demandes.js). Les incidents
   (crédit épuisé, clé refusée) s'affichent ici avec la marche à suivre.
   ===================================================================== */
'use strict';
window.Lancer = (function () {
  const CFG = window.BR_CONFIG, DATA = window.BR_DATA;
  const MAX_JOUR = 4, DUREE_H = 3;
  const NOMS = { deals: 'la chasse Deal Hunter', local: 'le rapport Sénégal et Afrique', international: 'le Radar international' };
  let ctx = {};
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const heure = (iso) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: CFG.timezone });
  const lancements = () => DATA.lancements || [];
  const faites = () => new Set(lancements().map((x) => x.demandeId).filter(Boolean));
  const age = (iso) => (Date.now() - new Date(iso)) / 3600e3;

  function enAttente(type) {
    const f = faites();
    return Store.demandes().filter((d) => (!type || d.type === type) && !f.has(d.id) && age(d.date) <= DUREE_H);
  }
  const duJour = () => Store.demandes().filter((d) => new Date(d.date).toDateString() === new Date().toDateString()).length;
  /* Dernier incident de moins de 24 h, s'il n'a pas été suivi d'un rapport réussi */
  function incident(type) {
    const i = (DATA.incidents || []).filter((x) => (!type || x.source === type) && age(x.date) <= 24).sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
    if (!i) return null;
    const reussi = lancements().some((x) => x.type !== 'incident' && String(x.date) > String(i.date) && (!type || (x.type || 'local') === type));
    return reussi ? null : i;
  }
  const coutMois = () => lancements().filter((x) => x.coutUSD && age(x.date) <= 24 * 30).reduce((t, x) => t + Number(x.coutUSD), 0);

  /* Bandeaux à afficher en haut d'un écran */
  function bandeaux(type) {
    let h = '';
    const i = incident(type);
    if (i) h += `<div class="card warn"><b>${i.code === 'credit' ? 'Crédit API épuisé' : 'Dernier lancement non abouti'}</b><p class="small" style="margin:6px 0 10px">${esc(i.message)}</p>
      ${i.code === 'credit' ? '<button class="btn green" data-recharge="1">Recharger mon crédit</button>' : ''}</div>`;
    const a = enAttente(type)[0];
    if (a) h += `<div class="card ok"><b>Demande envoyée à ${esc(heure(a.date))}</b><p class="small" style="margin:6px 0 0">${esc(NOMS[a.type][0].toUpperCase() + NOMS[a.type].slice(1))} démarre au plus tard 15 minutes après la demande, puis arrive ici en 5 à 10 minutes. Vous recevrez une notification.</p></div>`;
    return h;
  }

  async function lancer(type, annonce) {
    if (!Store.isCloud()) { ctx.toast('Connectez-vous pour lancer un rapport.', true); return; }
    if (enAttente(type).length) { ctx.toast('Une demande est déjà en cours pour ' + NOMS[type] + '.', true); return; }
    if (duJour() >= MAX_JOUR) { ctx.toast(`Limite de ${MAX_JOUR} lancements manuels par jour atteinte (protection du crédit).`, true); return; }
    const i = incident();
    const msg = (i && i.code === 'credit' ? 'Attention : le dernier lancement a échoué faute de crédit. Rechargez d’abord, sinon celui-ci échouera aussi.\n\n' : '')
      + `Lancer ${NOMS[type]}${annonce ? ' sur cette annonce' : ''} ? Chaque lancement consomme du crédit API (environ 0,5 à 1 $).`;
    if (!await ctx.ask(msg, 'Lancer')) return;
    try { Store.demander(type, annonce); ctx.toast('Demande envoyée'); ctx.route(); }
    catch (e) { ctx.toast(e.message, true); }
  }

  function ecranCredit() {
    const c = coutMois(), i = incident();
    return `${i && i.code === 'credit' ? bandeaux() : ''}
      <div class="card dark"><h3>Crédit API Claude</h3><p class="small" style="margin:0">Les rapports et Deal Hunter utilisent un crédit prépayé chez Anthropic, distinct de votre abonnement Claude. Quand il est épuisé, plus aucun rapport n’est produit et l’application vous prévient.</p></div>
      <div class="card"><h3>Ce que vous avez consommé</h3>
        <div class="switch"><span>30 derniers jours (rapports reçus)</span><b>${c.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} $</b></div>
        <div class="switch"><span>Rythme automatique</span><b>6 lancements / semaine</b></div>
        <p class="hint">Estimation : 15 à 25 $ par mois avec le rythme automatique, plus vos lancements manuels. Le coût exact de chaque rapport est affiché dans le rapport.</p></div>
      <div class="card"><h3>Recharger en 3 étapes</h3><ol class="small" style="padding-left:18px;margin:0">
        <li>Touchez le bouton ci-dessous : la page de facturation s’ouvre.</li>
        <li>Connectez-vous avec le compte qui a servi à créer votre clé API.</li>
        <li>Touchez « Buy credits », saisissez le montant (20 $ conseillés pour commencer), puis confirmez avec votre carte.</li></ol>
        <button class="btn green" style="margin-top:12px" data-recharge="1">Ouvrir la page de recharge</button>
        <p class="hint">Le crédit est disponible immédiatement : relancez ensuite depuis l’application. Les crédits achetés expirent un an après l’achat et ne sont pas remboursables. Option : la recharge automatique (« auto-reload ») rachète du crédit seule sous un seuil, mais débite votre carte sans vous demander.</p></div>`;
  }

  async function click(t) {
    const ds = t.dataset;
    if (ds.recharge) { if (!window.open(CFG.billingUrl, '_blank', 'noopener')) location.href = CFG.billingUrl; return true; }
    if (ds.lancer) {
      let annonce = null;
      if (ds.lancer === 'annonce') {
        const v = ((document.getElementById('annonceUrl') || {}).value || '').trim();
        try { const u = new URL(v); if (!['https:', 'http:'].includes(u.protocol)) throw 0; annonce = u.href; }
        catch { ctx.toast('Collez l’adresse complète de l’annonce (https://…)', true); return true; }
        if (/facebook\.com|fb\.com/i.test(annonce)) { ctx.toast('Les annonces Facebook ne peuvent pas être lues automatiquement.', true); return true; }
      }
      await lancer(ds.lancer === 'annonce' ? 'deals' : ds.lancer, annonce);
      return true;
    }
    return false;
  }

  return { init(c) { ctx = c; }, bandeaux, ecranCredit, click, enAttente, incident };
})();
