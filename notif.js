/* =====================================================================
   BUSINESS RADAR – Notifications sur cet appareil (phase 4)
   L'abonnement est enregistré dans users/{uid}/appareils/{id}.
   L'envoi est fait par GitHub Actions (dossier serveur/).
   ===================================================================== */
window.Notif = (function () {
  const KEY = window.BR_CONFIG.vapidPublicKey;
  const supporte = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installee = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  let reg = null, sub = null, enregistre = false, erreur = '', pret = false;
  let onChange = () => {};

  const octets = (b64) => Uint8Array.from(atob((b64 + '==='.slice((b64.length + 3) % 4)).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  async function idDe(s) {
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s.endpoint));
    return [...new Uint8Array(h)].slice(0, 16).map((x) => x.toString(16).padStart(2, '0')).join('');
  }
  function memeCle(s) {
    const k = s.options && s.options.applicationServerKey; if (!k) return true;
    const a = new Uint8Array(k), b = octets(KEY);
    return a.length === b.length && a.every((x, i) => x === b[i]);
  }
  async function enregistrer() {
    const j = sub.toJSON();
    const err = await window.Cloud.saveAppareil(await idDe(sub), {
      endpoint: j.endpoint, keys: { p256dh: j.keys.p256dh, auth: j.keys.auth },
      appareil: ios ? 'iPhone / iPad' : 'Autre appareil', maj: new Date().toISOString()
    });
    enregistre = !err; erreur = err || '';
    if (err) Store.log('error', 'Enregistrement de l’appareil : ' + err);
  }

  return {
    onChange(fn) { onChange = fn; },
    erreur: () => erreur,
    /* 'a-installer' | 'non-supporte' | 'chargement' | 'bloque' | 'inactif' | 'incomplet' | 'actif' */
    etat() {
      if (ios && !installee) return 'a-installer';
      if (!supporte || !KEY) return 'non-supporte';
      if (Notification.permission === 'denied') return 'bloque';
      if (!pret) return 'chargement';
      if (!sub || Notification.permission !== 'granted') return 'inactif';
      return enregistre ? 'actif' : 'incomplet';
    },
    /* Après connexion : retrouve l'abonnement existant et le remet à jour dans le cloud */
    async init() {
      if (!supporte || !KEY) return;
      try {
        reg = await navigator.serviceWorker.ready;
        sub = await reg.pushManager.getSubscription();
        if (sub && !memeCle(sub)) { await sub.unsubscribe(); sub = null; }
        pret = true;
        if (sub && Notification.permission === 'granted') await enregistrer();
      } catch (e) { pret = true; erreur = e.message; Store.log('error', 'Notifications : ' + e.message); }
      onChange();
    },
    /* À appeler directement depuis un appui : iOS l'exige */
    async activer() {
      erreur = '';
      try {
        if (await Notification.requestPermission() !== 'granted') { onChange(); return false; }
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: octets(KEY) });
        await enregistrer();
      } catch (e) { erreur = e.message; Store.log('error', 'Activation des notifications : ' + e.message); }
      onChange();
      return enregistre;
    },
    async desactiver() {
      if (!sub) return true;
      try {
        const err = await window.Cloud.deleteAppareil(await idDe(sub));
        if (err) Store.log('error', 'Retrait de l’appareil : ' + err);
        await sub.unsubscribe(); sub = null; enregistre = false; erreur = '';
      } catch (e) { erreur = e.message; Store.log('error', 'Désactivation des notifications : ' + e.message); }
      onChange();
      return !sub;
    },
    async essaiLocal() {
      await reg.showNotification('Business Radar', { body: 'Essai sur cet appareil : l’affichage fonctionne.', icon: 'icon-192.png', tag: 'essai', data: { url: '#/notifications' } });
    }
  };
})();
