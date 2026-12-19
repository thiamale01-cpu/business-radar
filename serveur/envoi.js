/* BUSINESS RADAR – Envoi : lit Firestore, envoie, mémorise ce qui est parti. */
import { adresseAutorisee, estAnnoncable, messagesPour } from './messages.js';

export async function traiter({ db, envoyer, mode, now = new Date(), log = console.log }) {
  const bilan = { envoyes: 0, echecs: 0, expires: 0, appareils: 0 };

  /* Retourne true si le message est parti */
  async function pousser(appareil, message) {
    const a = appareil.data();
    const { cle, ...contenu } = message;
    try {
      await envoyer({ endpoint: a.endpoint, keys: a.keys }, JSON.stringify(contenu));
      bilan.envoyes++; return true;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) {   // abonnement expiré
        await appareil.ref.delete(); bilan.expires++; appareil.mort = true;
      } else { bilan.echecs++; log(`Échec d'envoi (code ${e.statusCode || e.code || 'inconnu'}).`); }
      return false;
    }
  }

  for (const u of (await db.collection('users').get()).docs) {
    const appareils = (await u.ref.collection('appareils').get()).docs
      .filter((d) => { const a = d.data(); return a.keys && a.keys.p256dh && a.keys.auth && adresseAutorisee(a.endpoint); });
    bilan.appareils += appareils.length;
    if (!appareils.length) continue;

    if (mode === 'test') {
      for (const a of appareils) await pousser(a, { cle: 'test', title: 'Business Radar', body: 'Test réussi : les notifications arrivent bien sur cet appareil.', url: '#/notifications', tag: 'test' });
      continue;
    }

    /* Plusieurs rapports peuvent sortir le même jour (rapport, Deal Hunter) : chacun est annoncé une fois */
    const recents = (await u.ref.collection('reports').orderBy('date', 'desc').limit(6).get()).docs.filter((d) => estAnnoncable(d.data(), now));
    if (!recents.length) { log('Aucun nouveau rapport à annoncer.'); continue; }

    for (const doc of recents.reverse()) {
      const r = doc.data();
      const suivi = u.ref.collection('envois').doc(doc.id);
      const s = await suivi.get();
      const faits = new Set(s.exists ? s.data().faits || [] : []);
      for (const m of messagesPour(r, u.data().settings)) {
        for (const a of appareils) {
          const k = a.id + ':' + m.cle;
          if (a.mort || faits.has(k)) continue;
          if (await pousser(a, m)) {
            faits.add(k);
            await suivi.set({ faits: [...faits], maj: now.toISOString() }, { merge: true });  // aussitôt, pour éviter les doublons
          }
        }
      }
    }
  }
  return bilan;
}
