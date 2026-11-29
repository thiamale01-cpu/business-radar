/* =====================================================================
   BUSINESS RADAR – Stockage local (phase 1)
   Les données restent sur ce téléphone (localStorage).
   En phase 3, elles seront synchronisées dans Firestore (accès privé).
   ===================================================================== */
window.Store = (function () {
  const KEY = 'business_radar_v1'; // même clé : les données V1 sont conservées et migrées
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
      domainesMasques: []      // domaines dont on ne veut pas de notification
    }
  };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  let state = clone(DEFAULTS);
  let persistent = true;

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      const saved = raw ? JSON.parse(raw) : {};
      state = Object.assign(clone(DEFAULTS), saved);
      state.settings = Object.assign(clone(DEFAULTS.settings), saved.settings || {});
      if (typeof state.settings.notif !== 'object') state.settings.notif = clone(DEFAULTS.settings.notif);
      if (!Array.isArray(state.settings.domainesMasques)) state.settings.domainesMasques = [];
      /* Migration V1 → V2 des statuts de projets */
      const MAP = { 'Idée': 'Nouvelle idée', 'Test de marché': 'Étude en cours', 'En pause': 'En préparation' };
      state.projets = (state.projets || []).map((p) => (MAP[p.statut] ? Object.assign(p, { statut: MAP[p.statut] }) : p));
    } catch (e) {
      persistent = false;
      state = clone(DEFAULTS);
    }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { persistent = false; }
  }

  /* --- Validation simple des données saisies --- */
  const STATUTS = ['Nouvelle idée', 'À analyser', 'Étude en cours', 'Validé', 'En préparation', 'Lancé', 'Abandonné'];
  function cleanText(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max); }
  function cleanNum(v, max) { const n = Math.round(Number(String(v).replace(/[^\d.-]/g, ''))); return Number.isFinite(n) ? Math.min(Math.max(n, 0), max) : 0; }
  function validateProjet(p) {
    const out = {
      id: cleanText(p.id, 40) || ('p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
      nom: cleanText(p.nom, 120),
      oppId: cleanText(p.oppId, 60),
      statut: STATUTS.includes(p.statut) ? p.statut : 'Nouvelle idée',
      budget: cleanNum(p.budget, 100000000),
      prochaineAction: cleanText(p.prochaineAction, 300),
      notes: cleanText(p.notes, 3000),
      cree: p.cree || new Date().toISOString(),
      maj: new Date().toISOString()
    };
    if (!out.nom) throw new Error('Le nom du projet est obligatoire.');
    return out;
  }

  load();

  /* Demande au navigateur de ne pas effacer les données (stockage persistant) */
  let persistGranted = null;
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persisted().then((ok) => ok ? true : navigator.storage.persist())
      .then((ok) => { persistGranted = !!ok; }).catch(() => { persistGranted = false; });
  }

  return {
    STATUTS,
    isPersistent: () => persistent,
    persistGranted: () => persistGranted,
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
      save(); return v;
    },
    deleteProjet(id) { state.projets = state.projets.filter((x) => x.id !== id); save(); },

    setSelection(id) { state.selection = id; save(); },

    logs: () => state.logs,
    log(level, message) {
      state.logs.unshift({ date: new Date().toISOString(), level: level === 'error' ? 'error' : 'info', message: cleanText(message, 500) });
      state.logs = state.logs.slice(0, 100);
      save();
    },
    clearLogs() { state.logs = []; save(); },

    exportAll() { return { app: 'Business Radar', version: 1, exporte: new Date().toISOString(), donnees: clone(state) }; },
    importAll(obj) {
      if (!obj || obj.app !== 'Business Radar' || !obj.donnees) throw new Error('Fichier non reconnu.');
      const d = obj.donnees;
      const next = clone(DEFAULTS);
      next.favoris = Array.isArray(d.favoris) ? d.favoris.map((x) => cleanText(x, 60)).slice(0, 500) : [];
      const MAP = { 'Idée': 'Nouvelle idée', 'Test de marché': 'Étude en cours', 'En pause': 'En préparation' };
      next.projets = Array.isArray(d.projets) ? d.projets.slice(0, 500).map((p) => validateProjet(Object.assign({}, p, { statut: MAP[p.statut] || p.statut }))) : [];
      next.logs = Array.isArray(d.logs) ? d.logs.slice(0, 100) : [];
      const ds = d.settings || {};
      next.settings = Object.assign(clone(DEFAULTS.settings), {
        seuilExceptionnel: Math.min(cleanNum(ds.seuilExceptionnel, 100) || 85, 100),
        notif: { rapports: ds.notif ? !!ds.notif.rapports : true, exceptionnelles: ds.notif ? !!ds.notif.exceptionnelles : true, tendances: ds.notif ? !!ds.notif.tendances : true },
        domainesMasques: Array.isArray(ds.domainesMasques) ? ds.domainesMasques.map((x) => cleanText(x, 80)).slice(0, 20) : [],
        budgetMax: cleanNum(d.settings && d.settings.budgetMax, 1e9) || DEFAULTS.settings.budgetMax,
        testMin: cleanNum(d.settings && d.settings.testMin, 1e9) || DEFAULTS.settings.testMin,
        testMax: cleanNum(d.settings && d.settings.testMax, 1e9) || DEFAULTS.settings.testMax
      });
      state = next; save();
    },
    reset() { state = clone(DEFAULTS); save(); }
  };
})();
