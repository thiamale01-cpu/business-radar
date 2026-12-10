/* =====================================================================
   BUSINESS RADAR – Export d'un rapport en PDF (jsPDF, sur l'appareil)
   Rien n'est envoyé sur Internet : le fichier est créé dans le téléphone.
   ===================================================================== */
window.RapportPDF = (function () {
  const VERIF = { 'idee-ia': "Idée générée par l'IA – non vérifiée", partielle: 'Partiellement vérifiée', verifiee: 'Vérifiée sur le terrain' };
  const CONF = { faible: 'Confiance faible', moyenne: 'Confiance moyenne', elevee: 'Confiance élevée' };
  const NATURE = { fait: 'Fait sourcé', estimation: 'Estimation', hypothese: 'Hypothèse', 'a-confirmer': 'À confirmer' };
  const SCORES = { demande: ['Demande du marché', 25], rentabilite: ['Rentabilité', 20], facilite: ['Facilité de lancement', 15], concurrence: ['Concurrence (15 = faible)', 15], croissance: ['Potentiel de croissance', 15], adequation: ['Adéquation avec vos moyens', 10] };
  const IA_DOM = 'Intelligence artificielle et automatisation';
  const C = { bleu: [11, 31, 58], vert: [46, 158, 107], orange: [200, 110, 30], gris: [100, 110, 125], texte: [25, 30, 40], filet: [220, 225, 232] };

  const total = (o) => Object.values(o.scores || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const isIA = (o) => o.ia === true || (o.ia === undefined && (o.domaine === IA_DOM || o.domaine2 === IA_DOM));
  const lieu = (o) => o.pays && o.pays !== 'Sénégal' ? o.pays : o.zone;
  /* Les polices intégrées au PDF ne connaissent pas tous les caractères : on remplace les autres */
  const REMPL = { ' ': ' ', ' ': ' ', '≤': '<=', '≥': '>=', '→': '->', '×': 'x', '−': '-', '‑': '-' };
  const OK = /[ -~ -ÿ’‘“”–—…•€‰ŒœŸ]/;
  const net = (s) => [...String(s == null ? '' : s).normalize('NFC')].map((c) => REMPL[c] ?? (OK.test(c) ? c : (c === '\n' ? '\n' : ''))).join('').replace(/[ \t]+/g, ' ').trim();
  const fcfa = (n) => Number.isFinite(n) ? Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' FCFA' : '—';
  const dateFr = (iso, h) => new Date(iso).toLocaleString('fr-FR', Object.assign({ timeZone: 'Africa/Dakar', day: 'numeric', month: 'long', year: 'numeric' }, h ? { hour: '2-digit', minute: '2-digit' } : {}));

  function construire(r, toutesSources) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const L = 15, W = 180, BAS = 282;
    let y = 15;

    const couleur = (c) => doc.setTextColor(...c);
    const place = (h) => { if (y + h > BAS) { doc.addPage(); y = 15; } };
    function texte(s, o = {}) {
      const taille = o.taille || 10, x = L + (o.retrait || 0), larg = W - (o.retrait || 0);
      doc.setFont('helvetica', o.gras ? 'bold' : o.italique ? 'italic' : 'normal'); doc.setFontSize(taille); couleur(o.couleur || C.texte);
      const lignes = doc.splitTextToSize(net(s), larg), h = taille * 0.42;
      for (const l of lignes) { place(h); doc.text(l, x, y + h * 0.8); y += h; }
      y += o.apres ?? 1.2;
    }
    const titre = (s) => { place(14); y += 3; texte(s, { gras: true, taille: 13, couleur: C.bleu, apres: 0.5 }); doc.setDrawColor(...C.filet); doc.line(L, y, L + W, y); y += 3; };
    const sousTitre = (s) => { place(10); y += 1; texte(s, { gras: true, taille: 10.5, couleur: C.bleu, apres: 0.8 }); };
    const puce = (s, o = {}) => texte('• ' + s, Object.assign({ retrait: 3 }, o));
    const nat = (x) => x && x.nature ? ` (${NATURE[x.nature] || x.nature}${x.source ? ', ' + x.source : ''})` : '';

    /* ---------- En-tête ---------- */
    doc.setFillColor(...C.bleu); doc.rect(0, 0, 210, 24, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(255, 255, 255); doc.text('BUSINESS RADAR', L, 11);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text(net(r.titre || 'Rapport'), L, 18);
    y = 30;
    texte(`Rapport du ${dateFr(r.date, true)} (heure de Dakar) · exporté le ${dateFr(new Date().toISOString(), true)}`, { taille: 9, couleur: C.gris });
    const opps = (r.opportunites || []).slice().sort((a, b) => total(b) - total(a));
    const nIA = opps.filter(isIA).length, nAO = opps.filter((o) => o.zone && o.zone !== 'Sénégal' && /Ouest/.test(o.zone)).length;
    texte(`${opps.length} opportunités · ${nIA} opportunité(s) IA · ${nAO} en Afrique de l'Ouest hors Sénégal${r.modele ? ' · produit par ' + r.modele : ''}`, { taille: 9, couleur: C.gris, apres: 3 });
    texte(r.demo ? 'Rapport de démonstration : les opportunités sont des idées non vérifiées.'
      : "Règle : une idée générée par l'IA n'est jamais présentée comme vérifiée. Seuls les éléments marqués « Fait sourcé » s'appuient sur une source listée en fin de document. Les montants sont des hypothèses à confirmer sur le terrain.",
    { taille: 9, italique: true, couleur: C.orange, apres: 2 });

    /* ---------- Classement ---------- */
    titre('Classement des opportunités');
    opps.forEach((o, i) => {
      place(16);
      const top = (r.top3 || []).includes(o.id);
      texte(`${i + 1}. ${o.titre}  —  ${total(o)}/100${top ? '  ·  Top 3' : ''}`, { gras: true, apres: 0.4 });
      texte([isIA(o) ? 'IA' : '', o.domaine, lieu(o), VERIF[o.verification] || '', CONF[o.confiance] || ''].filter(Boolean).join(' · '), { taille: 8.5, couleur: isIA(o) ? C.vert : C.gris, retrait: 4, apres: 0.4 });
      if (o.resume) texte(o.resume, { taille: 9, retrait: 4, apres: 2 });
    });

    /* ---------- Tendances ---------- */
    if ((r.tendances || []).length) {
      titre('Tendances');
      r.tendances.forEach((t) => { texte(t.titre, { gras: true, apres: 0.3 }); texte(t.texte + nat(t), { taille: 9, retrait: 3, apres: 2 }); });
    }

    /* ---------- Fiches détaillées ---------- */
    opps.filter((o) => o.detail).forEach((o) => {
      const d = o.detail;
      doc.addPage(); y = 15;
      titre(`${o.titre} (${total(o)}/100)`);
      texte([isIA(o) ? 'Opportunité IA' : '', o.domaine, lieu(o), VERIF[o.verification], CONF[o.confiance]].filter(Boolean).join(' · '), { taille: 9, couleur: C.gris, apres: 2 });
      if (o.resume) texte(o.resume, { apres: 2 });
      sousTitre('Score détaillé');
      Object.entries(SCORES).forEach(([k, [lib, max]]) => {
        texte(`${lib} : ${o.scores?.[k] ?? 0}/${max}`, { gras: true, taille: 9, retrait: 3, apres: 0.2 });
        if (o.justifications?.[k]) texte(o.justifications[k], { taille: 8.5, retrait: 6, apres: 1 });
      });
      if (d.besoin) { sousTitre('Besoin'); texte(d.besoin, { taille: 9.5 }); }
      if ((d.clients || []).length) { sousTitre('Clients cibles'); d.clients.forEach((c) => puce(c, { taille: 9.5 })); }
      if ((d.concurrence || []).length) { sousTitre('Concurrence'); d.concurrence.forEach((c) => puce(c, { taille: 9.5 })); }
      if (d.positionnement) { sousTitre('Positionnement'); texte(d.positionnement, { taille: 9.5 }); }
      if ((d.prix || []).length) { sousTitre('Offre et prix'); d.prix.forEach((p) => puce(`${p.offre} : ${p.prix}${nat(p)}`, { taille: 9.5 })); }
      if (d.modele) texte(d.modele, { taille: 9, italique: true });

      if (d.hypotheses && window.Fin) {
        sousTitre('Chiffres clés (hypothèses mensuelles)');
        texte(`Investissement de départ : ${fcfa(Fin.sum(d.investissement))} · charges fixes : ${fcfa(Fin.sum(d.charges))} par mois · ${d.hypotheses.libellePanier || 'revenu moyen par client'} : ${fcfa(d.hypotheses.panier)}`, { taille: 9.5 });
        [['prudent', 'Prudent'], ['realiste', 'Réaliste'], ['optimiste', 'Optimiste']].forEach(([k, lib]) => {
          const s = Fin.scenario(d, k);
          puce(`${lib} : ${s.clients} client(s), CA ${fcfa(s.ca)}, résultat ${fcfa(s.resultat)}${s.roiMois ? ', retour sur investissement en ' + Math.ceil(s.roiMois) + ' mois' : ', pas de retour sur investissement'}`, { taille: 9.5 });
        });
        const s = Fin.scenario(d, 'realiste');
        if (s.seuilClients) texte(`Seuil de rentabilité : environ ${s.seuilClients} client(s) actif(s) par mois.`, { taille: 9.5 });
        texte('Détail de l’investissement :', { taille: 9, gras: true, apres: 0.3 });
        (d.investissement || []).forEach((p) => puce(`${p.poste} : ${fcfa(p.montant)}${nat(p)}`, { taille: 9 }));
        texte('Charges fixes mensuelles :', { taille: 9, gras: true, apres: 0.3 });
        (d.charges || []).forEach((p) => puce(`${p.poste} : ${fcfa(p.montant)}${nat(p)}`, { taille: 9 }));
      }
      if ((d.informations || []).length) { sousTitre('Ce qui est établi et ce qui reste à confirmer'); d.informations.forEach((x) => puce(x.texte + nat(x), { taille: 9.5 })); }
      if ((d.risques || []).length) { sousTitre('Risques'); d.risques.forEach((x) => puce(`${x.type} (probabilité ${x.p}/3, impact ${x.i}/3) : ${x.desc} Parade : ${x.mitigation}`, { taille: 9.5 })); }
      if ((d.plan || []).length) { sousTitre('Plan de lancement'); d.plan.forEach((x) => puce(`${x.quand} : ${x.action}`, { taille: 9.5 })); }
      if (d.test) { sousTitre('Test de marché'); texte(d.test, { taille: 9.5 }); }
      if ((d.competences || []).length) { sousTitre('Compétences à mobiliser'); texte(d.competences.join(' · '), { taille: 9.5 }); }
      if (d.cdi) { sousTitre('Organisation en gardant votre emploi'); texte(d.cdi, { taille: 9.5 }); }
      if ((o.preuves || []).length) { sousTitre('Preuves citées'); o.preuves.forEach((p) => puce(`${p.texte} (${p.source})`, { taille: 9 })); }
    });

    /* ---------- Sources ---------- */
    const utilisees = new Set(JSON.stringify(r).match(/"source":"([^"]+)"/g)?.map((m) => m.slice(10, -1)) || []);
    (r.opportunites || []).forEach((o) => (o.preuves || []).forEach((p) => utilisees.add(p.source)));
    const sources = (r.sources && r.sources.length ? r.sources : (toutesSources || []).filter((s) => utilisees.has(s.id)));
    if (sources.length) {
      doc.addPage(); y = 15;
      titre('Sources');
      sources.forEach((s) => {
        texte(`[${s.id}] ${s.editeur || ''} — ${s.titre || ''}`, { gras: true, taille: 9, apres: 0.3 });
        texte(`Publiée : ${s.datePublication || 'non datée'} · consultée : ${s.dateConsultation || '—'}${s.fiabilite ? ' · fiabilité ' + s.fiabilite : ''}`, { taille: 8.5, couleur: C.gris, retrait: 3, apres: 0.3 });
        if (s.url) {
          place(5); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); couleur([30, 90, 200]);
          const u = doc.splitTextToSize(net(s.url), W - 3)[0];
          doc.textWithLink(u, L + 3, y + 3, { url: s.url }); y += 5.5;
        }
      });
    }

    /* ---------- Pied de page ---------- */
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); couleur(C.gris);
      doc.text(net(`Business Radar · ${r.titre || ''} · document personnel, hypothèses à vérifier`), L, 291);
      doc.text(`${i} / ${n}`, L + W, 291, { align: 'right' });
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
