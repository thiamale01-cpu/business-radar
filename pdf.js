/* =====================================================================
   BUSINESS RADAR – Export d'un rapport en PDF (jsPDF, sur l'appareil)
   Rien n'est envoyé sur Internet : le fichier est créé dans le téléphone.
   ===================================================================== */
window.RapportPDF = (function () {
  const VERIF = { 'idee-ia': "Idée générée par l'IA – non vérifiée", partielle: 'Partiellement vérifiée', verifiee: 'Vérifiée sur le terrain' };
  const CONF = { faible: 'Confiance faible', moyenne: 'Confiance moyenne', elevee: 'Confiance élevée' };
  const NATURE = { fait: 'Fait sourcé', estimation: 'Estimation', hypothese: 'Hypothèse', 'a-confirmer': 'À confirmer' };
  const SCORES_INT = { demande: ['Potentiel commercial au Sénégal', 25], rentabilite: ['Facilité de reproduction avec l’IA', 20], facilite: ['Faible investissement initial', 15], concurrence: ['Rapidité de lancement', 15], croissance: ['Expansion africaine', 15], adequation: ['Avantage concurrentiel', 10] };
  const SCORES = { demande: ['Demande du marché', 25], rentabilite: ['Rentabilité', 20], facilite: ['Facilité de lancement', 15], concurrence: ['Concurrence (15 = faible)', 15], croissance: ['Potentiel de croissance', 15], adequation: ['Adéquation avec vos moyens', 10] };
  const IA_DOM = 'Intelligence artificielle et automatisation';

  const total = (o) => Object.values(o.scores || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const isIA = (o) => o.ia === true || (o.ia === undefined && (o.domaine === IA_DOM || o.domaine2 === IA_DOM));
  const lieu = (o) => o.pays && o.pays !== 'Sénégal' ? o.pays : o.zone;
  /* Les polices intégrées au PDF ne connaissent pas tous les caractères : on remplace les autres */
  const REMPL = { ' ': ' ', ' ': ' ', '≤': '<=', '≥': '>=', '→': '->', '×': 'x', '−': '-', '‑': '-' };
  const OK = /[ -~ -ÿ’‘“”–—…•€‰ŒœŸ]/;
  const net = (s) => [...String(s == null ? '' : s).normalize('NFC')].map((c) => REMPL[c] ?? (OK.test(c) ? c : (c === '\n' ? '\n' : ''))).join('').replace(/[ \t]+/g, ' ').trim();
  const fcfa = (n) => Number.isFinite(n) ? Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' FCFA' : '—';
  const dateFr = (iso, h) => new Date(iso).toLocaleString('fr-FR', Object.assign({ timeZone: 'Africa/Dakar', day: 'numeric', month: 'long', year: 'numeric' }, h ? { hour: '2-digit', minute: '2-digit' } : {}));

  /* Palette « afrofuturiste » : nuit indigo, bleu électrique, terre cuite, ocre, sable */
  /* Palette « Dakar 2050 » : noir profond, or africain, vert pétrole, terre cuite, sable, blanc cassé, gris technique */
  const P = { nuit: [17, 24, 39], indigo: [17, 24, 39], bleu: [23, 107, 104], terre: [169, 77, 54], ocre: [198, 155, 81],
    sable: [247, 245, 240], carte: [255, 255, 255], vert: [23, 107, 104], texte: [17, 24, 39], gris: [100, 116, 139], filet: [227, 220, 206] };
  const tonScore = (n) => n >= 75 ? P.vert : n >= 60 ? P.ocre : P.terre;

  function construire(r, toutesSources) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const L = 15, W = 180, BAS = 278;
    let y = 15;
    const fill = (c) => doc.setFillColor(...c), draw = (c) => doc.setDrawColor(...c), ink = (c) => doc.setTextColor(...c);
    const police = (t, g) => { doc.setFont('helvetica', g === true ? 'bold' : g || 'normal'); doc.setFontSize(t); };
    const hLigne = (t) => t * 0.42;
    const lignes = (s, t, larg, g) => { police(t, g); return doc.splitTextToSize(net(s), larg); };

    /* Frise : filet d'or rythmé de petits triangles (motif géométrique discret) */
    function tissage(x, yy, larg, h) {
      fill(P.ocre); doc.rect(x, yy + h - Math.max(h * 0.18, 0.3), larg, Math.max(h * 0.18, 0.3), 'F');
      const pas = Math.max(h * 3, 3), t = Math.max(h * 0.75, 0.9);
      for (let xx = x + pas / 2; xx < x + larg - t; xx += pas) doc.triangle(xx - t / 2, yy + h - h * 0.18, xx, yy + h - h * 0.18 - t, xx + t / 2, yy + h - h * 0.18, 'F');
    }
    function fond() { fill(P.sable); doc.rect(0, 0, 210, 297, 'F'); }
    function nouvellePage(titreBande) {
      doc.addPage(); fond();
      fill(P.nuit); doc.rect(0, 0, 210, 12, 'F'); tissage(0, 12, 210, 2.2);
      police(8.5, true); ink([255, 255, 255]); doc.text('BUSINESS RADAR', L, 7.8);
      police(8.5); ink([200, 205, 235]); if (titreBande) doc.text(net(titreBande).slice(0, 90), L + W, 7.8, { align: 'right' });
      y = 24;
    }
    const place = (h) => { if (y + h > BAS) nouvellePage(r.titre); };
    function texte(s, o = {}) {
      const t = o.taille || 10, x = L + (o.retrait || 0), larg = W - (o.retrait || 0);
      const ls = lignes(s, t, larg, o.gras ? true : o.italique ? 'italic' : 'normal'); ink(o.couleur || P.texte);
      for (const l of ls) { place(hLigne(t)); doc.text(l, x, y + hLigne(t) * 0.8); y += hLigne(t); }
      y += o.apres ?? 1.2;
    }
    function pastille(lib, x, yy, c, clair) {
      police(7, true); const w = doc.getTextWidth(net(lib)) + 4;
      fill(c); doc.roundedRect(x, yy, w, 4.6, 2.3, 2.3, 'F'); ink(clair ? P.texte : [255, 255, 255]); doc.text(net(lib), x + 2, yy + 3.2);
      return w + 1.5;
    }
    function titre(s) {
      place(16); y += 3;
      fill(P.terre); doc.triangle(L, y + 2.6, L + 2.6, y, L + 5.2, y + 2.6, 'F'); doc.triangle(L, y + 2.6, L + 2.6, y + 5.2, L + 5.2, y + 2.6, 'F');
      police(13.5, true); ink(P.nuit); doc.text(net(s), L + 8, y + 4.3);
      y += 7; tissage(L, y, 34, 1.4, [P.terre, P.ocre, P.bleu]); y += 5;
    }
    function sousTitre(s) { place(10); y += 1.5; fill(P.ocre); doc.rect(L, y + 0.6, 1.2, 3.6, 'F'); police(10.5, true); ink(P.indigo); doc.text(net(s), L + 3.5, y + 3.7); y += 6.5; }
    const puce = (s, o = {}) => texte('• ' + s, Object.assign({ retrait: 3 }, o));
    const nat = (x) => x && x.nature ? ` (${NATURE[x.nature] || x.nature}${x.source ? ', ' + x.source : ''})` : '';
    function radar(cx, cy, rr) {
      draw(P.ocre); doc.setLineWidth(0.5); doc.circle(cx, cy, rr, 'S');
      doc.setLineDashPattern([0.6, 0.9], 0); doc.circle(cx, cy, rr * 0.65, 'S'); doc.setLineDashPattern([], 0);
      fill(P.bleu); doc.triangle(cx, cy, cx, cy - rr * 0.92, cx + rr * 0.72, cy - rr * 0.5, 'F');
      draw(P.ocre); doc.setLineWidth(0.8); doc.line(cx, cy, cx + rr * 0.72, cy - rr * 0.5);
      draw([247, 245, 240]); doc.setLineWidth(0.5); doc.triangle(cx - rr * 0.42, cy + rr * 0.55, cx, cy - rr * 0.1, cx + rr * 0.42, cy + rr * 0.55, 'S');
      fill(P.ocre); doc.circle(cx + rr * 0.5, cy - rr * 0.6, 0.9, 'F');
      doc.setLineWidth(0.2);
    }

    /* ---------- Graphiques (mêmes règles que dans l'application) ---------- */
    const SERIE1 = [0, 143, 132], SERIE2 = [168, 112, 26];
    function barresH(items, x0, larg, o = {}) {
      const max = o.max || Math.max(...items.map((i) => i.value), 1), lw = o.labelW || larg * 0.42, vw = 10, tw = larg - lw - vw - 4, pas = 5.6;
      items.forEach((it) => {
        place(pas);
        police(8); ink(P.texte); doc.text(lignes(it.label, 8, lw - 2)[0] + (lignes(it.label, 8, lw - 2).length > 1 ? '…' : ''), x0, y + 3.6);
        fill(P.filet); doc.roundedRect(x0 + lw, y + 1.4, tw, 2.6, 1.3, 1.3, 'F');
        fill(SERIE1); doc.roundedRect(x0 + lw, y + 1.4, Math.max(tw * it.value / max, 1.2), 2.6, 1.3, 1.3, 'F');
        if (o.seuil != null) { draw(SERIE2); doc.setLineWidth(0.4); doc.setLineDashPattern([0.8, 0.6], 0); const xs = x0 + lw + tw * o.seuil / max; doc.line(xs, y + 0.4, xs, y + 5); doc.setLineDashPattern([], 0); doc.setLineWidth(0.2); }
        police(8, true); ink(P.texte); doc.text(String(o.fmt ? o.fmt(it.value) : it.value), x0 + larg, y + 3.6, { align: 'right' });
        y += pas;
      });
      if (o.seuilLabel) { place(5); draw(SERIE2); doc.setLineWidth(0.4); doc.setLineDashPattern([0.8, 0.6], 0); doc.line(x0, y + 2.6, x0 + 5, y + 2.6); doc.setLineDashPattern([], 0); doc.setLineWidth(0.2); police(7.5); ink(P.gris); doc.text(net(o.seuilLabel), x0 + 7, y + 3.4); y += 5; }
    }
    function colonnes(items, x0, larg, h, fmt) {
      place(h + 4);
      const maxV = Math.max(0, ...items.map((i) => i.value)), minV = Math.min(0, ...items.map((i) => i.value)), amp = (maxV - minV) || 1;
      const haut = 6, bas = 12, utile = h - haut - bas, Y = (v) => y + haut + (maxV - v) / amp * utile, y0 = Y(0), pas = larg / items.length, bw = Math.min(22, pas * 0.45);
      draw(P.filet); doc.setLineWidth(0.3); doc.line(x0, y0, x0 + larg, y0); doc.setLineWidth(0.2);
      items.forEach((it, i) => {
        const cx = x0 + pas * i + pas / 2, yv = Y(it.value), neg = it.value < 0, hh = Math.max(Math.abs(y0 - yv), 0.6);
        fill(neg ? P.terre : SERIE1); doc.roundedRect(cx - bw / 2, neg ? y0 : yv, bw, hh, 1, 1, 'F');
        police(8.5, true); ink(P.texte); doc.text(net(fmt(it.value)), cx, neg ? y0 + hh + 4 : yv - 1.5, { align: 'center' });
        police(7.5); ink(P.gris); doc.text(net(it.label), cx, y + h - 1, { align: 'center' });
      });
      y += h + 2;
    }

    /* ---------- Couverture ---------- */
    fond();
    fill(P.nuit); doc.rect(0, 0, 210, 70, 'F');
    draw(P.ocre); doc.setLineWidth(0.3);                                   // cercles de radar en filigrane
    [46, 32, 18].forEach((r) => doc.circle(188, 14, r, 'S')); doc.line(142, 14, 210, 14); doc.line(188, 0, 188, 60); doc.setLineWidth(0.2);
    tissage(0, 70, 210, 3.2);
    radar(L + 9, 22, 9);
    police(22, true); ink([255, 255, 255]); doc.text('BUSINESS RADAR', L + 23, 24.5);
    police(9.5); ink(P.ocre); doc.text(net('African Future Business · Dakar · Afrique de l’Ouest'), L + 23, 31);
    police(16, true); ink([255, 255, 255]); doc.text(lignes(r.titre || 'Rapport', 16, 150, true).slice(0, 2), L, 47);
    police(9); ink([200, 205, 235]); doc.text(net(`${dateFr(r.date, true)} (heure de Dakar) · exporté le ${dateFr(new Date().toISOString())}`), L, 63);
    y = 84;

    const opps = (r.opportunites || []).slice().sort((a, b) => total(b) - total(a));
    const nIA = opps.filter(isIA).length, nAO = opps.filter((o) => o.zone && o.zone !== 'Sénégal' && /Ouest/.test(o.zone)).length;
    const kpis = [[opps.length, 'opportunités', P.nuit], [nIA, 'opportunités IA', P.bleu], [nAO, 'hors Sénégal (Afrique de l’Ouest)', P.terre], [opps[0] ? total(opps[0]) + '/100' : '—', 'meilleur score', P.vert]];
    const tw = (W - 9) / 4;
    kpis.forEach(([v, lib, c], i) => {
      const x = L + i * (tw + 3);
      fill(P.carte); draw(P.filet); doc.roundedRect(x, y, tw, 21, 3, 3, 'FD');
      fill(c); doc.roundedRect(x, y, tw, 2.2, 1, 1, 'F');
      police(17, true); ink(c); doc.text(String(v), x + 4, y + 11.5);
      police(7.5); ink(P.gris); doc.text(lignes(lib, 7.5, tw - 7).slice(0, 2), x + 4, y + 16);
    });
    y += 27;
    const avert = r.demo ? 'Rapport de démonstration : les opportunités sont des idées non vérifiées.'
      : "Une idée générée par l'IA n'est jamais présentée comme vérifiée. Seuls les éléments marqués « Fait sourcé » s'appuient sur une source listée en fin de document. Les montants sont des hypothèses à confirmer sur le terrain.";
    const la = lignes(avert, 8.8, W - 12, 'italic'), ha = la.length * hLigne(8.8) + 6;
    fill([253, 236, 214]); doc.roundedRect(L, y, W, ha, 2.5, 2.5, 'F'); fill(P.terre); doc.rect(L, y, 1.6, ha, 'F');
    police(8.8, 'italic'); ink([150, 70, 20]); doc.text(la, L + 6, y + 4.6); y += ha + 4;

    /* ---------- Classement : une carte par opportunité ---------- */
    /* ---------- Vue d'ensemble en graphiques ---------- */
    titre('Vue d’ensemble');
    sousTitre('Scores des opportunités (sur 100)');
    barresH(opps.map((o) => ({ label: o.titre, value: total(o) })), L, W, { max: 100, seuil: 85, seuilLabel: 'Seuil « exceptionnelle » : 85/100', labelW: 92 });
    const compter = (f) => { const m = new Map(); opps.forEach((o) => { const k = f(o); if (k) m.set(k, (m.get(k) || 0) + 1); }); return [...m].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value); };
    const parDom = compter((o) => o.domaine), parPays = compter((o) => o.pays || o.zone);
    place(Math.max(parDom.length, parPays.length) * 5.6 + 16); const yCols = y + 2; y = yCols;
    sousTitre('Par domaine'); const yD0 = y; barresH(parDom, L, W / 2 - 6, { labelW: 50 }); const yD = y;
    y = yCols; police(10.5, true); ink(P.indigo); fill(P.ocre); doc.rect(L + W / 2 + 4, y + 2.1, 1.2, 3.6, 'F'); doc.text(net('Par pays ou zone'), L + W / 2 + 7.5, y + 5.2); y = yD0;
    barresH(parPays, L + W / 2 + 4, W / 2 - 4, { labelW: 46 }); y = Math.max(y, yD) + 2;

    titre('Classement des opportunités');
    opps.forEach((o, i) => {
      const n = total(o), top = (r.top3 || []).includes(o.id);
      const lt = lignes(o.titre, 10.5, W - 40, true), lr = o.resume ? lignes(o.resume, 8.8, W - 22) : [];
      const h = 6 + lt.length * hLigne(10.5) + 7 + lr.length * hLigne(8.8) + 3;
      place(h + 3);
      fill(P.carte); draw(P.filet); doc.roundedRect(L, y, W, h, 3, 3, 'FD');
      fill(tonScore(n)); doc.roundedRect(L, y, 2.2, h, 1, 1, 'F');
      fill(top ? P.terre : P.nuit); doc.circle(L + 9, y + 7, 4, 'F'); police(9.5, true); ink([255, 255, 255]); doc.text(String(i + 1), L + 9, y + 8.3, { align: 'center' });
      police(15, true); ink(tonScore(n)); doc.text(String(n), L + W - 12, y + 9, { align: 'right' }); police(7); ink(P.gris); doc.text('/100', L + W - 11.5, y + 9);
      fill(P.filet); doc.roundedRect(L + W - 26, y + 11.5, 22, 1.6, 0.8, 0.8, 'F'); fill(tonScore(n)); doc.roundedRect(L + W - 26, y + 11.5, 22 * Math.min(n, 100) / 100, 1.6, 0.8, 0.8, 'F');
      police(10.5, true); ink(P.nuit); doc.text(lt, L + 16, y + 6.5);
      let yy = y + 5 + lt.length * hLigne(10.5) + 0.6, x = L + 16;
      if (top) x += pastille('Top 3', x, yy, P.terre);
      if (isIA(o)) x += pastille('IA', x, yy, P.bleu);
      x += pastille(lieu(o) || '', x, yy, P.ocre, true);
      x += pastille(o.domaine, x, yy, P.filet, true);
      x += pastille(o.verification === 'idee-ia' ? 'Non vérifiée' : (VERIF[o.verification] || ''), x, yy, o.verification === 'idee-ia' ? [253, 222, 200] : [210, 236, 224], true);
      if (lr.length) { police(8.8); ink(P.texte); doc.text(lr, L + 16, yy + 9.2); }
      y += h + 3;
    });

    /* ---------- Tendances ---------- */
    if ((r.tendances || []).length) {
      titre('Tendances');
      r.tendances.forEach((t) => { texte(t.titre, { gras: true, couleur: P.indigo, apres: 0.3 }); texte(t.texte + nat(t), { taille: 9, retrait: 3, apres: 2.5 }); });
    }

    /* ---------- Fiches détaillées ---------- */
    opps.filter((o) => o.detail).forEach((o) => {
      const d = o.detail, n = total(o);
      nouvellePage(o.titre);
      const lt = lignes(o.titre, 15, W - 34, true), hh = lt.length * hLigne(15) + 16;
      fill(P.nuit); doc.roundedRect(L, y, W, hh, 4, 4, 'F'); tissage(L + 4, y + hh - 3.5, W - 8, 1.6, [P.terre, P.ocre, P.bleu]);
      police(15, true); ink([255, 255, 255]); doc.text(lt, L + 6, y + 8);
      police(22, true); ink(P.ocre); doc.text(String(n), L + W - 8, y + 12, { align: 'right' });
      police(8); ink([200, 205, 235]); doc.text(net([isIA(o) ? 'Opportunité IA' : '', o.domaine, lieu(o)].filter(Boolean).join(' · ')), L + 6, y + hh - 6.5);
      y += hh + 4;
      let x = L; x += pastille(VERIF[o.verification] || '', x, y, o.verification === 'idee-ia' ? [253, 222, 200] : [210, 236, 224], true); pastille(CONF[o.confiance] || '', x, y, P.filet, true); y += 8;
      if (o.resume) texte(o.resume, { apres: 3 });

      sousTitre('Score détaillé');
      if (o.inspiration && o.inspiration.nom) texte(`Innovation d’origine : ${o.inspiration.nom}${o.inspiration.entreprise && o.inspiration.entreprise !== o.inspiration.nom ? ' (' + o.inspiration.entreprise + ')' : ''}${o.inspiration.pays ? ', ' + o.inspiration.pays : ''}${o.inspiration.description ? '. ' + o.inspiration.description : ''}`, { taille: 9, italique: true, couleur: P.gris, apres: 2 });
      Object.entries(r.type === 'international' ? SCORES_INT : SCORES).forEach(([k, [lib, max]]) => {
        const v = o.scores?.[k] ?? 0; place(12);
        police(8.8, true); ink(P.texte); doc.text(net(lib), L + 3, y + 3); doc.text(`${v}/${max}`, L + W, y + 3, { align: 'right' });
        fill(P.filet); doc.roundedRect(L + 62, y + 0.9, W - 76, 2.4, 1.2, 1.2, 'F'); fill(tonScore(v / max * 100)); doc.roundedRect(L + 62, y + 0.9, (W - 76) * v / max, 2.4, 1.2, 1.2, 'F');
        y += 5; if (o.justifications?.[k]) texte(o.justifications[k], { taille: 8.3, couleur: P.gris, retrait: 3, apres: 1.6 });
      });
      if (d.besoin) { sousTitre('Le besoin'); texte(d.besoin, { taille: 9.5 }); }
      if ((d.clients || []).length) { sousTitre('Clients cibles'); d.clients.forEach((c) => puce(c, { taille: 9.5 })); }
      if ((d.concurrence || []).length) { sousTitre('Concurrence'); d.concurrence.forEach((c) => puce(c, { taille: 9.5 })); }
      if (d.positionnement) { sousTitre('Positionnement'); texte(d.positionnement, { taille: 9.5 }); }
      if ((d.prix || []).length) { sousTitre('Offre et prix'); d.prix.forEach((p) => puce(`${p.offre} : ${p.prix}${nat(p)}`, { taille: 9.5 })); }
      if (d.modele) texte(d.modele, { taille: 9, italique: true, couleur: P.gris });

      if (d.hypotheses && window.Fin) {
        place(48); sousTitre('Chiffres clés (hypothèses mensuelles)');
        texte(`Investissement : ${fcfa(Fin.sum(d.investissement))} · charges fixes : ${fcfa(Fin.sum(d.charges))}/mois · ${d.hypotheses.libellePanier || 'revenu moyen par client'} : ${fcfa(d.hypotheses.panier)}`, { taille: 9 });
        place(30); const cw = (W - 6) / 3;
        [['prudent', 'Prudent', P.terre], ['realiste', 'Réaliste', P.ocre], ['optimiste', 'Optimiste', P.vert]].forEach(([k, lib, c], i) => {
          const s = Fin.scenario(d, k), x0 = L + i * (cw + 3);
          fill(P.carte); draw(P.filet); doc.roundedRect(x0, y, cw, 25, 3, 3, 'FD'); fill(c); doc.roundedRect(x0, y, cw, 2, 1, 1, 'F');
          police(8, true); ink(c); doc.text(lib.toUpperCase(), x0 + 4, y + 7);
          police(12, true); ink(s.resultat >= 0 ? P.nuit : P.terre); doc.text(net(fcfa(s.resultat)), x0 + 4, y + 13.5);
          police(7.3); ink(P.gris);
          doc.text(net(`résultat/mois · ${s.clients} client(s)`), x0 + 4, y + 18);
          doc.text(net(s.roiMois ? `retour en ${Math.ceil(s.roiMois)} mois` : 'pas de retour sur investissement'), x0 + 4, y + 22);
        });
        y += 29;
        texte('Résultat mensuel selon le scénario (FCFA, hypothèses)', { taille: 8.5, gras: true, couleur: P.gris, apres: 0.5 });
        colonnes(['prudent', 'realiste', 'optimiste'].map((k, i) => ({ label: ['Prudent', 'Réaliste', 'Optimiste'][i], value: Fin.scenario(d, k).resultat })), L + 20, W - 40, 42, (v) => fcfa(v));
        const s = Fin.scenario(d, 'realiste');
        if (s.seuilClients) texte(`Seuil de rentabilité : environ ${s.seuilClients} client(s) actif(s) par mois.`, { taille: 9, gras: true, couleur: P.indigo });
        texte('Investissement de départ', { taille: 9, gras: true, apres: 0.3 });
        (d.investissement || []).forEach((p) => puce(`${p.poste} : ${fcfa(p.montant)}${nat(p)}`, { taille: 8.8 }));
        texte('Charges fixes mensuelles', { taille: 9, gras: true, apres: 0.3 });
        (d.charges || []).forEach((p) => puce(`${p.poste} : ${fcfa(p.montant)}${nat(p)}`, { taille: 8.8 }));
      }
      if ((d.informations || []).length) { sousTitre('Établi / à confirmer'); d.informations.forEach((x) => puce(x.texte + nat(x), { taille: 9.3 })); }
      if ((d.risques || []).length) { sousTitre('Risques'); d.risques.forEach((x) => puce(`${x.type} (probabilité ${x.p}/3, impact ${x.i}/3) : ${x.desc} Parade : ${x.mitigation}`, { taille: 9.3 })); }
      if ((d.plan || []).length) {
        sousTitre('Plan de lancement');
        d.plan.forEach((x, i) => {
          const lp = lignes(x.action, 9.3, W - 48), h = Math.max(lp.length * hLigne(9.3), 5) + 2; place(h + 1);
          fill(i % 2 ? P.ocre : P.terre); doc.circle(L + 3, y + 2.4, 1.6, 'F');
          if (i < d.plan.length - 1) { draw(P.filet); doc.setLineWidth(0.6); doc.line(L + 3, y + 4.2, L + 3, y + h + 1); doc.setLineWidth(0.2); }
          police(8.8, true); ink(P.indigo); doc.text(net(x.quand), L + 8, y + 3.4);
          police(9.3); ink(P.texte); doc.text(lp, L + 44, y + 3.4); y += h + 1;
        });
      }
      if (d.test) { sousTitre('Test de marché'); texte(d.test, { taille: 9.5 }); }
      if ((d.competences || []).length) { sousTitre('Compétences à mobiliser'); texte(d.competences.join(' · '), { taille: 9.5 }); }
      if (d.cdi) { sousTitre('En gardant votre emploi'); texte(d.cdi, { taille: 9.5 }); }
      if ((o.preuves || []).length) { sousTitre('Preuves citées'); o.preuves.forEach((p) => puce(`${p.texte} (${p.source})`, { taille: 9 })); }
    });

    /* ---------- Sources ---------- */
    const utilisees = new Set(JSON.stringify(r).match(/"source":"([^"]+)"/g)?.map((m) => m.slice(10, -1)) || []);
    const sources = (r.sources && r.sources.length ? r.sources : (toutesSources || []).filter((s) => utilisees.has(s.id)));
    if (sources.length) {
      nouvellePage('Sources');
      titre('Sources');
      sources.forEach((s) => {
        texte(`[${s.id}] ${s.editeur || ''} — ${s.titre || ''}`, { gras: true, taille: 9, couleur: P.indigo, apres: 0.3 });
        texte(`Publiée : ${s.datePublication || 'non datée'} · consultée : ${s.dateConsultation || '—'}${s.fiabilite ? ' · fiabilité ' + s.fiabilite : ''}`, { taille: 8.3, couleur: P.gris, retrait: 3, apres: 0.3 });
        if (s.url) { place(5); police(8.3); ink(P.bleu); doc.textWithLink(doc.splitTextToSize(net(s.url), W - 3)[0], L + 3, y + 3, { url: s.url }); y += 5.5; }
      });
    }

    /* ---------- Pied de page ---------- */
    const nb = doc.getNumberOfPages();
    for (let i = 1; i <= nb; i++) {
      doc.setPage(i);
      tissage(0, 286, 210, 1.8);
      police(7.3); ink(P.gris); doc.text(net(`Business Radar · ${r.titre || ''} · document personnel, hypothèses à vérifier`), L, 293);
      doc.text(`${i} / ${nb}`, L + W, 293, { align: 'right' });
    }
    return doc;
  }

  /* Charge la bibliothèque une seule fois (au premier affichage d'un rapport) */
  let chargement = null;
  function charger() {
    if (window.jspdf) return Promise.resolve();
    if (!chargement) chargement = new Promise((ok, ko) => {
      const s = document.createElement('script'); s.src = 'jspdf.min.js';
      s.onload = ok; s.onerror = () => { chargement = null; ko(new Error('module PDF introuvable (hors ligne ?)')); };
      document.head.appendChild(s);
    });
    return chargement;
  }

  /* Crée le PDF puis le partage (iPhone : Enregistrer dans Fichiers, WhatsApp, e-mail…) ou le télécharge */
  async function exporter(r, toutesSources) {
    await charger();
    const nom = 'Business-Radar-' + String(r.date || '').slice(0, 10) + '.pdf';
    const blob = construire(r, toutesSources).output('blob');
    const fichier = new File([blob], nom, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
      try { await navigator.share({ files: [fichier], title: r.titre || 'Rapport Business Radar' }); return 'partage'; }
      catch (e) { if (e.name === 'AbortError') return 'annule'; /* sinon : téléchargement */ }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    return 'telecharge';
  }

  return { construire, charger, exporter };
})();
