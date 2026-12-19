/* =====================================================================
   BUSINESS RADAR – Connexion et synchronisation Firestore (phase 3)
   Structure des données (toutes privées, protégées par firestore.rules) :
     users/{uid}                   → profil : favoris, réglages
     users/{uid}/projets/{id}      → projets
     users/{uid}/reports/{id}      → rapports (écrits par le serveur en phase 5), dont Deal Hunter (type « deals »)
     users/{uid}/appareils/{id}    → appareils abonnés aux notifications
     users/{uid}/envois/{id}       → notifications déjà parties (serveur uniquement)
   ===================================================================== */
window.Cloud = (function () {
  const cfg = window.BR_CONFIG && window.BR_CONFIG.firebase;
  if (!cfg) return null;
  if (!window.FB) return { error: 'Le module Firebase n’a pas pu être chargé.' };
  const F = window.FB;

  const app = F.initializeApp(cfg);
  const auth = F.getAuth(app);
  let db;
  try {
    /* Cache local IndexedDB : lecture hors ligne et écritures mises en file d'attente */
    db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentSingleTabManager() }) });
  } catch (e) {
    db = F.getFirestore(app);
  }

  let uid = null;
  let unsubs = [];
  let onRemote = () => {};
  let syncState = 'inconnu';

  const userDoc = () => F.doc(db, 'users', uid);
  const projetsCol = () => F.collection(db, 'users', uid, 'projets');
  const reportsCol = () => F.collection(db, 'users', uid, 'reports');

  /* Messages d'erreur en français */
  const ERR = {
    'auth/invalid-credential': 'E-mail ou mot de passe incorrect.',
    'auth/wrong-password': 'E-mail ou mot de passe incorrect.',
    'auth/user-not-found': 'E-mail ou mot de passe incorrect.',
    'auth/invalid-email': 'Adresse e-mail invalide.',
    'auth/too-many-requests': 'Trop de tentatives. Réessayez dans quelques minutes.',
    'auth/network-request-failed': 'Pas de connexion Internet.',
    'auth/user-disabled': 'Ce compte est désactivé.',
    'auth/missing-password': 'Saisissez votre mot de passe.',
    'permission-denied': 'Accès refusé par les règles de sécurité.',
    'unavailable': 'Serveur injoignable (hors ligne ?).'
  };
  const msg = (e) => ERR[e && e.code] || (e && e.message) || 'Erreur inconnue';

  /* Adaptateur utilisé par Store pour envoyer les modifications */
  const adapter = {
    saveProfile: (p) => F.setDoc(userDoc(), Object.assign({}, p, { maj: F.serverTimestamp() })),
    saveProjet: (p) => F.setDoc(F.doc(db, 'users', uid, 'projets', p.id), p),
    deleteProjet: (id) => F.deleteDoc(F.doc(db, 'users', uid, 'projets', id)),
    async replaceAll(profile, projets) {
      const existing = await F.getDocs(projetsCol());
      const b = F.writeBatch(db);
      existing.forEach((d) => b.delete(d.ref));
      projets.forEach((p) => b.set(F.doc(db, 'users', uid, 'projets', p.id), p));
      b.set(userDoc(), Object.assign({}, profile, { maj: F.serverTimestamp() }));
      await b.commit();
    }
  };

  /* Première connexion : charge le cloud, ou y envoie les données locales existantes */
  async function loadUser() {
    const profSnap = await F.getDoc(userDoc());
    const projSnap = await F.getDocs(projetsCol());
    const local = Store.get();
    if (profSnap.exists()) {
      Store.applyRemoteProfile(profSnap.data());
    } else {
      await F.setDoc(userDoc(), Object.assign({}, Store.profileOf(local), { maj: F.serverTimestamp() }));
      Store.log('info', 'Profil local envoyé dans le cloud (première connexion).');
    }
    if (!projSnap.empty) {
      Store.applyRemoteProjets(projSnap.docs.map((d) => d.data()));
    } else if (local.projets.length) {
      const b = F.writeBatch(db);
      local.projets.forEach((p) => b.set(F.doc(db, 'users', uid, 'projets', p.id), p));
      await b.commit();
      Store.log('info', local.projets.length + ' projet(s) local(aux) envoyé(s) dans le cloud.');
    }
    Store.attachCloud(adapter);

    /* Mises à jour en temps réel (autre appareil, rapports du serveur) */
    unsubs.push(F.onSnapshot(userDoc(), { includeMetadataChanges: true }, (s) => {
      syncState = s.metadata.hasPendingWrites ? 'en attente' : (s.metadata.fromCache ? 'hors ligne' : 'synchronisé');
      if (!s.metadata.hasPendingWrites && s.exists()) { Store.applyRemoteProfile(s.data()); onRemote('profil'); }
    }, (e) => Store.log('error', 'Écoute du profil : ' + msg(e))));
    unsubs.push(F.onSnapshot(projetsCol(), (s) => {
      if (!s.metadata.hasPendingWrites) { Store.applyRemoteProjets(s.docs.map((d) => d.data())); onRemote('projets'); }
    }, (e) => Store.log('error', 'Écoute des projets : ' + msg(e))));
    unsubs.push(F.onSnapshot(F.query(reportsCol(), F.orderBy('date', 'desc'), F.limit(40)), (s) => {
      if (!s.empty) { applyReports(s.docs.map((d) => d.data())); onRemote('rapports'); }
    }, (e) => Store.log('error', 'Lecture des rapports : ' + msg(e))));
  }

  /* Rapports réels (phase 5) : remplacent les rapports de démonstration */
  function applyReports(list) {
    const D = window.BR_DATA;
    /* Deal Hunter : rapports à part, jamais mêlés aux opportunités d'activité */
    D.incidents = list.filter((r) => r && r.id && r.type === 'incident');
    D.dealReports = list.filter((r) => r && r.id && r.date && r.type === 'deals' && Array.isArray(r.deals));
    const valid = list.filter((r) => r && r.id && r.date && r.type !== 'deals' && r.type !== 'incident' && Array.isArray(r.opportunites) && r.opportunites.length);
    D.lancements = list.map((r) => ({ demandeId: r && r.demandeId, date: r && r.date, type: r && r.type, coutUSD: r && r.coutUSD })).filter((x) => x.date);
    if (!valid.length) return;
    D.reports = valid.map((r) => Object.assign({ top3: [], tendances: [], demo: false }, r));
    const seen = new Set();
    D.sources = [].concat(...valid.map((r) => r.sources || [])).filter((s) => s && s.id && !seen.has(s.id) && seen.add(s.id));
  }

  return {
    error: null,
    user: () => auth.currentUser,
    syncState: () => syncState,
    /* callback(user|null) appelé au démarrage et à chaque changement */
    onAuth(callback) {
      F.onAuthStateChanged(auth, async (user) => {
        unsubs.forEach((u) => { try { u(); } catch (e) { /* rien */ } }); unsubs = [];
        Store.detachCloud();
        uid = user ? user.uid : null;
        if (!user) return callback(null);
        try { await loadUser(); }
        catch (e) { Store.log('error', 'Chargement des données : ' + msg(e)); callback(user, msg(e)); return; }
        callback(user);
      });
    },
    onRemoteChange(fn) { onRemote = fn; },
    async signIn(email, password) {
      try { await F.signInWithEmailAndPassword(auth, email.trim(), password); return null; }
      catch (e) { return msg(e); }
    },
    async resetPassword(email) {
      try { await F.sendPasswordResetEmail(auth, email.trim()); return null; }
      catch (e) { return msg(e); }
    },
    /* Appareils abonnés aux notifications : retournent null ou un message d'erreur */
    async saveAppareil(id, a) {
      try { await F.setDoc(F.doc(db, 'users', uid, 'appareils', id), a); return null; } catch (e) { return msg(e); }
    },
    async deleteAppareil(id) {
      try { await F.deleteDoc(F.doc(db, 'users', uid, 'appareils', id)); return null; } catch (e) { return msg(e); }
    },
    async signOut() {
      Store.detachCloud();
      await F.signOut(auth);
      Store.clearLocal();
    }
  };
})();
