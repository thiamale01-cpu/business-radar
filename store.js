/* =====================================================================
   BUSINESS RADAR – Stockage (phase 3)
   • Copie locale sur l'appareil (localStorage) : démarrage rapide, hors ligne.
   • Synchronisation dans Firestore (cloud.js) quand l'utilisateur est connecté :
     profil (favoris, réglages) + projets. Le journal reste local.
   ===================================================================== */
window.Store = (function () {
  const KEY = 'business_radar_v1'; // même clé : les données V1/V2 sont conservées et migrées
  const DEFAULTS = {
    favoris: [],
    projets: [],
    logs: [],
    selection: null,
    lastExport: null,
    settings: {
      budgetMax: 3000000, testMin: 200000, testMax: 500000,
      seuilExceptionnel: 85,
      notif: { rapports: true, exceptionnelles: true, tendances: true },
      domainesMasques: []
    },
    demandes: [],                         // « Lancer maintenant » : lues par le serveur toutes les 15 minutes
    deals: { params: {}, stock: [] }      // Deal Hunter : paramètres financiers et stock (calculs dans dealcalc.js)
  };
  const STATUTS = ['Nouvelle idée', 'À analyser', 'Étude en cours', 'Validé', 'En préparation', 'Lancé', 'Abandonné'];
  const MAP_V1 = { 'Idée': 'Nouvelle idée', 'Test de marché': 'Étude en cours', 'En pause': 'En préparation' };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  let state = clone(DEFAULTS);
  let persistent = true;
  let cloud = null;          // adaptateur Firestore (fourni par cloud.js)
  let profileTimer = null;

  /* --- Validation --- */
  function cleanText(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max); }
  function cleanNum(v, max) { const n = Math.round(Number(String(v).replace(/[^\d.-]/g, ''))); return Number.isFinite(n) ? Math.min(Math.max(n, 0), max) : 0; }
  function validateProjet(p) {
    const out = {
      id: cleanText(p.id, 40).replace(/[^A-Za-z0-9_-]/g, '') || ('p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
      nom: cleanText(p.nom, 120),
      oppId: cleanText(p.oppId, 60),
      statut: STATUTS.includes(MAP_V1[p.statut] || p.statut) ? (MAP_V1[p.statut] || p.statut) : 'Nouvelle idée',
      budget: cleanNum(p.budget, 100000000),
      prochaineAction: cleanText(p.prochaineAction, 300),
      notes: cleanText(p.notes, 3000),
      cree: cleanText(p.cree, 40) || new Date().toISOString(),
      maj: new Date().toISOString()
    };
    if (!out.nom) throw new Error('Le nom du projet est obligatoire.');
    return out;
  }
  function cleanSettings(ds) {
    ds = ds || {};
    return {
      budgetMax: cleanNum(ds.budgetMax, 1e9) || DEFAULTS.settings.budgetMax,
      testMin: cleanNum(ds.testMin, 1e9) || DEFAULTS.settings.testMin,
      testMax: cleanNum(ds.testMax, 1e9) || DEFAULTS.settings.testMax,
      seuilExceptionnel: Math.min(cleanNum(ds.seuilExceptionnel, 100) || 85, 100),
      notif: {
        rapports: ds.notif && typeof ds.notif === 'object' ? !!ds.notif.rapports : true,
        exceptionnelles: ds.notif && typeof ds.notif === 'object' ? !!ds.notif.exceptionnelles : true,
        tendances: ds.notif && typeof ds.notif === 'object' ? !!ds.notif.tendances : true
      },
      domainesMasques: Array.isArray(ds.domainesMasques) ? ds.domainesMasques.map((x) => cleanText(x, 80)).slice(0, 20) : []
    };
  }
  /* ----- Deal Hunter : biens achetés, dépenses, reventes ----- */
  const STATUTS_STOCK = ['en-stock', 'en-vente', 'vendu', 'abandonne'];
  const cleanDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '';
  function validateBien(b) {
    b = b || {};
    const out = {
      id: cleanText(b.id, 40).replace(/[^A-Za-z0-9_-]/g, '') || ('b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
      titre: cleanText(b.titre, 140), categorie: cleanText(b.categorie, 40), dealId: cleanText(b.dealId, 60),
      lien: /^https?:\/\//.test(String(b.lien || '')) ? cleanText(b.lien, 500) : '',
      prixAchat: cleanNum(b.prixAchat, 1e10), dateAchat: cleanDate(b.dateAchat) || new Date().toISOString().slice(0, 10),
      estimation: { prudent: cleanNum(b.estimation && b.estimation.prudent, 1e10), marge: Math.round(Number(b.estimation && b.estimation.marge) || 0) },
      inspection: cleanText(b.inspection, 1000),
      frais: (Array.isArray(b.frais) ? b.frais : []).slice(0, 50).map((f) => ({ type: cleanText(f.type, 40) || 'autres', montant: cleanNum(f.montant, 1e9), date: cleanDate(f.date), note: cleanText(f.note, 200) })).filter((f) => f.montant > 0),
      statut: STATUTS_STOCK.includes(b.statut) ? b.statut : 'en-stock',
      prixMiseEnVente: cleanNum(b.prixMiseEnVente, 1e10), lienRevente: /^https?:\/\//.test(String(b.lienRevente || '')) ? cleanText(b.lienRevente, 500) : '',
      prixVente: cleanNum(b.prixVente, 1e10), dateVente: cleanDate(b.dateVente), notes: cleanText(b.notes, 2000)
    };
    if (!out.titre) throw new Error('Le nom du bien est obligatoire.');
    if (!out.prixAchat) throw new Error('Le prix d’achat réellement payé est obligatoire.');
    if (out.statut === 'vendu' && (!out.prixVente || !out.dateVente)) throw new Error('Indiquez le prix et la date de vente.');
    return out;
  }
  function cleanDeals(d) {
    d = d || {};
    const stock = (Array.isArray(d.stock) ? d.stock : []).slice(0, 300).map((b) => { try { return validateBien(b); } catch (e) { return null; } }).filter(Boolean);
    return { params: window.DealCalc ? window.DealCalc.nettoyerParams(d.params) : (d.params || {}), stock };
  }
  const TYPES_DEMANDE = ['deals', 'local', 'international'];
  function cleanDemandes(l) {
    return (Array.isArray(l) ? l : []).slice(0, 20).map((d) => ({
      id: cleanText(d && d.id, 40).replace(/[^A-Za-z0-9_-]/g, ''), type: TYPES_DEMANDE.includes(d && d.type) ? d.type : '',
      date: cleanText(d && d.date, 40), annonce: /^https?:\/\//.test(String(d && d.annonce || '')) ? cleanText(d.annonce, 500) : null
    })).filter((d) => d.id && d.type && !isNaN(new Date(d.date)));
  }
  /* Données du profil envoyées dans le cloud (pas le journal) */
  function profileOf(s) {
    return {
      favoris: s.favoris.map((x) => cleanText(x, 60)).slice(0, 500),
      settings: cleanSettings(s.settings),
      selection: s.selection ? cleanText(s.selection, 60) : null,
      lastExport: s.lastExport || null,
      deals: cleanDeals(s.deals),
      demandes: cleanDemandes(s.demandes)
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      const saved = raw ? JSON.parse(raw) : {};
      state = Object.assign(clone(DEFAULTS), saved);
      state.settings = cleanSettings(saved.settings);
      state.deals = cleanDeals(saved.deals);
      state.demandes = cleanDemandes(saved.demandes);
      state.projets = (state.projets || []).map((p) => { try { return validateProjet(Object.assign({}, p, { maj: p.maj })); } catch (e) { return null; } }).filter(Boolean);
    } catch (e) {
      persistent = false;
      state = clone(DEFAULTS);
    }
  }
  function saveLocal() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { persistent = false; }
  }
  /* Sauvegarde locale + envoi du profil au cloud (regroupé toutes les 0,6 s) */
  function save() {
    saveLocal();
    if (cloud) {
      clearTimeout(profileTimer);
      profileTimer = setTimeout(() => cloud.saveProfile(profileOf(state)).catch((e) => logLocal('error', 'Synchronisation du profil : ' + e.message)), 600);
    }
  }
  function logLocal(level, message) {
    state.logs.unshift({ date: new Date().toISOString(), level: level === 'error' ? 'error' : 'info', message: cleanText(message, 500) });
    state.logs = state.logs.slice(0, 100);
    saveLocal();
  }

  load();

  let persistGranted = null;
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persisted().then((ok) => ok ? true : navigator.storage.persist())
      .then((ok) => { persistGranted = !!ok; }).catch(() => { persistGranted = false; });
  }

  return {
    STATUTS,
    validateProjet, profileOf,
    isPersistent: () => persistent,
    persistGranted: () => persistGranted,
    isCloud: () => !!cloud,
    lastExport: () => state.lastExport,
    markExport() { state.lastExport = new Date().toISOString(); save(); },
    setNotif(k, v) { state.settings.notif[k] = !!v; save(); },
    toggleDomaine(d) {
      const a = state.settings.domainesMasques; const i = a.indexOf(d);
      if (i >= 0) a.splice(i, 1); else a.push(d); save();
    },
    get: () => state,
    settings: () => state.settings,
    setSetting(k, v) { state.settings[k] = v; save(); },

    isFav: (id) => state.favoris.includes(id),
    toggleFav(id) {
      const i = state.favoris.indexOf(id);
      if (i >= 0) state.favoris.splice(i, 1); else state.favoris.push(id);
      save(); return i < 0;
    },

    projets: () => state.projets,
    saveProjet(p) {
      const v = validateProjet(p);
      const i = state.projets.findIndex((x) => x.id === v.id);
      if (i >= 0) { v.cree = state.projets[i].cree; state.projets[i] = v; } else state.projets.unshift(v);
      saveLocal();
      if (cloud) cloud.saveProjet(v).catch((e) => logLocal('error', 'Synchronisation du projet : ' + e.message));
      return v;
    },
    deleteProjet(id) {
      state.projets = state.projets.filter((x) => x.id !== id); saveLocal();
      if (cloud) cloud.deleteProjet(id).catch((e) => logLocal('error', 'Suppression dans le cloud : ' + e.message));
    },

    /* ----- Deal Hunter ----- */
    deals: () => state.deals,
    setDealsParams(p) { state.deals.params = window.DealCalc.nettoyerParams(Object.assign({}, state.deals.params, p)); save(); return state.deals.params; },
    saveBien(b) {
      const v = validateBien(b);
      const i = state.deals.stock.findIndex((x) => x.id === v.id);
      if (i >= 0) state.deals.stock[i] = v; else state.deals.stock.unshift(v);
      save(); return v;
    },
    demandes: () => state.demandes,
    /* Enregistre une demande de lancement ; le serveur la traite au plus tard 15 minutes après */
    demander(type, annonce) {
      if (!cloud) throw new Error('Connectez-vous pour lancer un rapport.');
      const d = { id: 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), type, date: new Date().toISOString(), annonce: annonce || null };
      state.demandes = cleanDemandes([d].concat(state.demandes));
      save(); return d;
    },
    deleteBien(id) { state.deals.stock = state.deals.stock.filter((x) => x.id !== id); save(); },

    setSelection(id) { if (state.selection !== id) { state.selection = id; save(); } },

    logs: () => state.logs,
    log: logLocal,
    clearLogs() { state.logs = []; saveLocal(); },

    /* ----- Liaison avec le cloud (appelé par cloud.js) ----- */
    attachCloud(adapter) { cloud = adapter; },
    detachCloud() { cloud = null; clearTimeout(profileTimer); },
    /* Données reçues de Firestore : remplacent la copie locale */
    applyRemoteProfile(p) {
      if (!p) return;
      state.favoris = Array.isArray(p.favoris) ? p.favoris.map((x) => cleanText(x, 60)) : [];
      state.settings = cleanSettings(p.settings);
      state.selection = p.selection || null;
      state.lastExport = p.lastExport || null;
      if (p.deals) state.deals = cleanDeals(p.deals);
      state.demandes = cleanDemandes(p.demandes);
      saveLocal();
    },
    applyRemoteProjets(list) {
      state.projets = (list || []).map((p) => { try { const v = validateProjet(p); v.maj = p.maj || v.maj; return v; } catch (e) { return null; } })
        .filter(Boolean).sort((a, b) => String(b.cree).localeCompare(String(a.cree)));
      saveLocal();
    },
    /* Efface la copie locale (déconnexion) sans toucher au cloud */
    clearLocal() { state = clone(DEFAULTS); try { localStorage.removeItem(KEY); } catch (e) { /* rien */ } },

    exportAll() { return { app: 'Business Radar', version: 1, exporte: new Date().toISOString(), donnees: clone(state) }; },
    async importAll(obj) {
      if (!obj || obj.app !== 'Business Radar' || !obj.donnees) throw new Error('Fichier non reconnu.');
      const d = obj.donnees;
      const next = clone(DEFAULTS);
      next.favoris = Array.isArray(d.favoris) ? d.favoris.map((x) => cleanText(x, 60)).slice(0, 500) : [];
      next.projets = Array.isArray(d.projets) ? d.projets.slice(0, 500).map(validateProjet) : [];
      next.logs = Array.isArray(d.logs) ? d.logs.slice(0, 100) : [];
      next.settings = cleanSettings(d.settings);
      next.lastExport = d.lastExport || null;
      next.deals = cleanDeals(d.deals);
      state = next; saveLocal();
      if (cloud) await cloud.replaceAll(profileOf(state), state.projets);
    },
    async reset() {
      state = clone(DEFAULTS); saveLocal();
      if (cloud) await cloud.replaceAll(profileOf(state), []);
    }
  };
})();
