/* BUSINESS RADAR – Service worker : permet d'ouvrir l'app sans réseau.
   Changer CACHE à chaque mise à jour pour forcer le rafraîchissement. */
const CACHE = 'business-radar-v18';
const FILES = ['./', './index.html', './style.css', './config.js', './data.js', './dealcalc.js', './lancer.js', './deals-ui.js', './store.js',
  './finance.js', './firebase-bundle.js', './cloud.js', './notif.js', './charts.js', './pdf.js', './jspdf.min.js', './fonts/inter-latin-400-normal.woff2', './fonts/inter-latin-500-normal.woff2', './fonts/inter-latin-600-normal.woff2', './fonts/inter-latin-700-normal.woff2', './fonts/manrope-latin-600-normal.woff2', './fonts/manrope-latin-700-normal.woff2', './fonts/manrope-latin-800-normal.woff2', './app.js', './manifest.webmanifest', './icon-192.png', './apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
/* Réseau d'abord (contenu à jour), cache en secours (hors ligne). */
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html')))
  );
});

/* ---------- Notifications (phase 4) ---------- */
self.addEventListener('push', (e) => {
  let m = {};
  try { m = e.data.json(); } catch (err) { /* message illisible : texte par défaut */ }
  e.waitUntil(self.registration.showNotification(m.title || 'Business Radar', {
    body: m.body || 'Du nouveau dans votre radar.', icon: './icon-192.png', badge: './icon-192.png',
    tag: m.tag, lang: 'fr', data: { url: m.url }
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const u = e.notification.data && e.notification.data.url;
  const hash = typeof u === 'string' && u.startsWith('#/') ? u : '#/accueil';   // uniquement des écrans de l'app
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const c = list.find((x) => x.url.startsWith(self.registration.scope));
    if (c) { c.postMessage({ type: 'ouvrir', hash }); return c.focus(); }
    return self.clients.openWindow(self.registration.scope + 'index.html' + hash);
  }));
});
