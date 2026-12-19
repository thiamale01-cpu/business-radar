/* =====================================================================
   BUSINESS RADAR – Application V2 (navigation + écrans)
   Modules : Accueil · Opportunités · Simulateur · Projets · Plus
   ===================================================================== */
'use strict';
(function () {
  const CFG = window.BR_CONFIG;
  const DATA = window.BR_DATA;
  const view = document.getElementById('view');

  /* ---------- Référentiels ---------- */
  const SCORES = {
    demande: ['Demande du marché', 25],
    rentabilite: ['Rentabilité', 20],
    facilite: ['Facilité de lancement', 15],
    concurrence: ['Concurrence (15 = faible)', 15],
    croissance: ['Potentiel de croissance', 15],
    adequation: ['Adéquation avec vos moyens', 10]
  };
  const NATURE = {
    fait: ['Fait sourcé', 'g'],
    estimation: ['Estimation', 'b'],
    hypothese: ['Hypothèse', 'o'],
    'a-confirmer': ['À confirmer', '']
  };
  const VERIF = {
    'idee-ia': ["Idée générée par l'IA – non vérifiée", 'o'],
    partielle: ['Partiellement vérifiée', 'b'],
    verifiee: ['Vérifiée sur le terrain', 'g']
  };
  const CONF = { faible: ['Confiance faible', 'o', 1], moyenne: ['Confiance moyenne', 'b', 2], elevee: ['Confiance élevée', 'g', 3] };

  /* ---------- Outils ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const enc = encodeURIComponent;
  const total = (o) => Object.values(o.scores).reduce((a, b) => a + b, 0);
  const current = () => DATA.reports[0];
  const sorted = (r) => r.opportunites.slice().sort((a, b) => total(b) - total(a));
  const allOpps = () => sorted(current());
  const getOpp = (id) => DATA.reports.map((r) => r.opportunites.find((o) => o.id === id)).find(Boolean);
  const getSrc = (id) => DATA.sources.find((s) => s.id === id);
  /* Radar international : même score sur 100, critères du Global Tech Opportunity Radar */
  const reportOf = (o) => DATA.reports.find((r) => r.opportunites.includes(o));
  const estInter = (r) => !!r && r.type === 'international';
  const scoresDe = (o) => estInter(reportOf(o)) && DATA.criteresInternational ? DATA.criteresInternational : SCORES;
  const inspireDe = (o) => o.inspiration && o.inspiration.nom ? `Inspiré de ${o.inspiration.nom}${o.inspiration.pays ? ' (' + o.inspiration.pays + ')' : ''}` : '';
  const tagInter = (r) => estInter(r) ? tag('🌍 Radar international', 'b') : '';
  const detailed = () => allOpps().filter((o) => o.detail);
  const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const fmtDate = (iso, withTime) => new Date(iso).toLocaleString('fr-FR', Object.assign({ timeZone: CFG.timezone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, withTime ? { hour: '2-digit', minute: '2-digit' } : {}));
  const fmtDay = (d) => d ? new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'non datée';
  const tag = (label, cls) => `<span class="tag ${cls || ''}">${esc(label)}</span>`;
  const natureTag = (n) => tag(NATURE[n][0], NATURE[n][1]);
  const srcLink = (id) => id && getSrc(id) ? ` <a class="src" href="#/sources/${enc(id)}">[${esc(id)}]</a>` : '';
  const IA_DOM = 'Intelligence artificielle et automatisation';
  /* Anciens rapports sans le champ « ia » : on se fie au domaine */
  const isIA = (o) => o.ia === true || (o.ia === undefined && (o.domaine === IA_DOM || o.domaine2 === IA_DOM));
  const isExceptionnelle = (o) => total(o) >= Store.settings().seuilExceptionnel && o.confiance !== 'faible' && o.verification !== 'idee-ia';

  function dejaPresentee(opp, reportIndex) {
    const n = norm(opp.titre);
    for (let i = reportIndex + 1; i < DATA.reports.length; i++) {
      if (DATA.reports[i].opportunites.some((o) => norm(o.titre) === n)) return DATA.reports[i];
    }
    return null;
  }
  function prochainRapport(now) {
    now = now || new Date();
    for (let d = 0; d < 8; d++) for (const s of CFG.schedule) {
      const c = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + d, s.hour, s.minute));
      if (c.getUTCDay() === s.day && c > now) return c;
    }
    return null;
  }
  /* Apparence : sombre, clair ou automatique (réglage de cet appareil) */
  const Theme = {
    choix() { try { return localStorage.getItem('br_theme') || 'dark'; } catch (e) { return 'dark'; } },
    appliquer() {
      const c = Theme.choix();
      const t = c === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : c;
      document.documentElement.setAttribute('data-theme', t);
      const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'light' ? '#F7F5F0' : '#0C1220';
    },
    changer(c) { try { localStorage.setItem('br_theme', c); } catch (e) { /* stockage indisponible */ } Theme.appliquer(); }
  };
  Theme.appliquer();
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (Theme.choix() === 'auto') Theme.appliquer(); });

  let toastTimer;
  function toast(msg, isErr) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.className = 'show' + (isErr ? ' err' : '');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = ''; }, 3200);
  }
  /* Boîte de confirmation intégrée (fonctionne partout, contrairement à confirm()) */
  function ask(message, okLabel) {
    return new Promise((resolve) => {
      const m = document.createElement('div'); m.className = 'modal';
      m.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true"><p>${esc(message)}</p><div class="row"><button class="btn sec" data-a="0">Annuler</button><button class="btn orange" data-a="1">${esc(okLabel || 'Confirmer')}</button></div></div>`;
      m.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b || e.target === m) { m.remove(); resolve(!!(b && b.dataset.a === '1')); } });
      document.body.appendChild(m); m.querySelector('[data-a="1"]').focus();
    });
  }
  const isStandalone = () => window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  const demoBanner = () => current().demo ? '<div class="banner"><b>Rapport de démonstration.</b> Les opportunités sont des idées générées par l’IA, non vérifiées. Seuls les éléments marqués « Fait sourcé » s’appuient sur une source.</div>' : '';

  /* ---------- Composants ---------- */
  const scoreBlock = (o) => `<div class="score"><div class="n">${total(o)}</div><div class="d">/ 100</div></div>`;
  function oppCard(o, rank, reportIndex) {
    const r = reportIndex || 0;
    const dp = dejaPresentee(o, r);
    const top = r === 0 && current().top3.includes(o.id);
    const sc = o.detail ? Fin.scenario(o.detail, 'realiste') : null;
    return `<div class="card">
      <div class="opp-head">
        <div class="rank ${top ? 'top' : ''}">${rank}</div>
        <a class="opp grow" href="#/opportunite/${enc(o.id)}">
          <div class="opp-title">${esc(o.titre)}</div>
          ${inspireDe(o) ? `<div class="small muted" style="margin:2px 0 4px">🌍 ${esc(inspireDe(o))}</div>` : ''}<div>${isExceptionnelle(o) ? tag('Exceptionnelle', 'g') : ''}${top ? tag('Top 3', 'g') : ''}${isIA(o) ? tag('IA', 'b') : ''}${o.pays && o.pays !== 'Sénégal' ? tag(o.pays) : ''}${tag(o.domaine)}${dp ? tag('Déjà présentée', 'o') : tag('Nouvelle', 'n')}</div>
        </a>
        ${scoreBlock(o)}
      </div>
      <div class="bar" style="margin-top:10px"><i style="width:${total(o)}%"></i></div>
      <div class="row between wrap" style="margin-top:8px;gap:4px">
        <span>${tag(VERIF[o.verification][0], VERIF[o.verification][1])}${tag(CONF[o.confiance][0], CONF[o.confiance][1])}</span>
        <button class="star ${Store.isFav(o.id) ? 'on' : ''}" data-fav="${esc(o.id)}" aria-label="Favori">★</button>
      </div>
      ${sc ? `<div class="muted small">Résultat mensuel, scénario réaliste : <b class="${sc.resultat >= 0 ? 'pos' : 'neg'}">${Fin.fcfa(sc.resultat)}</b> (hypothèse)</div>` : '<div class="muted small">Fiche courte</div>'}
    </div>`;
  }
  const noDetail = '<div class="card warn"><b>Analyse détaillée non disponible.</b><p class="small" style="margin:6px 0 0">Seules les 3 meilleures opportunités de chaque rapport ont une fiche complète.</p></div>';
  const natureCell = (x) => `${natureTag(x.nature || 'hypothese')}${srcLink(x.source)}`;

  /* ---------- Sections d'une fiche ---------- */
  function secSynthese(o) {
    const d = o.detail;
    let h = `<div class="card ${o.verification === 'idee-ia' ? 'warn' : ''}"><b>${esc(VERIF[o.verification][0])}</b> · ${esc(CONF[o.confiance][0])}
      <p class="small" style="margin:6px 0 0">${o.verification === 'idee-ia' ? 'Cette idée n’a fait l’objet d’aucune vérification. Elle sert de point de départ à une étude, pas de décision d’investissement.' : 'Certains éléments sont appuyés par des sources ; les chiffres financiers restent des hypothèses.'}</p></div>
      <div class="card"><p>${esc(o.resume)}</p><div>${tag(o.domaine)}${o.domaine2 ? tag(o.domaine2) : ''}${tag(o.pays || o.zone)}</div></div>
      ${o.inspiration && o.inspiration.nom ? `<div class="card"><h3>🌍 Innovation d’origine</h3><p style="margin:4px 0"><b>${esc(o.inspiration.nom)}</b>${o.inspiration.entreprise && o.inspiration.entreprise !== o.inspiration.nom ? ' · ' + esc(o.inspiration.entreprise) : ''}${o.inspiration.pays ? ' · ' + esc(o.inspiration.pays) : ''}${srcLink(o.inspiration.source)}</p>${o.inspiration.description ? `<p class="small muted" style="margin:0">${esc(o.inspiration.description)}</p>` : ''}</div>` : ''}
      <div class="card"><h3>Score : ${total(o)} / 100</h3>
      ${Object.entries(scoresDe(o)).map(([k, [lab, max]]) => `<div class="crit"><div class="row between small"><span><b>${lab}</b></span><b>${o.scores[k]} / ${max}</b></div><div class="bar ${o.scores[k] / max < 0.6 ? 'o' : ''}"><i style="width:${o.scores[k] / max * 100}%"></i></div>${o.justifications ? `<div class="small muted">${esc(o.justifications[k])}</div>` : ''}</div>`).join('')}
      ${o.justification ? `<p class="small" style="margin-top:8px"><b>Justification :</b> ${esc(o.justification)}</p>` : ''}
      <p class="muted small" style="margin-top:8px">Le score est une évaluation qualitative. Sa fiabilité dépend du niveau de confiance indiqué ci-dessus.</p></div>`;
    if (!d && o.preuves && o.preuves.length) h += `<div class="card"><h3>Faits sourcés</h3><ul class="small">${o.preuves.map((p) => `<li>${esc(p.texte)}${srcLink(p.source)}</li>`).join('')}</ul></div>`;
    if (!d) return h + noDetail;
    const sc = Fin.scenario(d, 'realiste');
    const groups = ['fait', 'estimation', 'hypothese', 'a-confirmer'];
    h += `<div class="kpis">
      <div class="kpi"><div class="v">${Fin.short(sc.inv)}</div><div class="l">Investissement (FCFA)</div></div>
      <div class="kpi"><div class="v">${Fin.short(sc.charges)}</div><div class="l">Charges / mois</div></div>
      <div class="kpi"><div class="v ${sc.resultat >= 0 ? 'pos' : 'neg'}">${Fin.short(sc.resultat)}</div><div class="l">Résultat / mois (réaliste)</div></div>
      <div class="kpi"><div class="v">${sc.roiMois ? Math.ceil(sc.roiMois) + ' mois' : '—'}</div><div class="l">Retour sur investissement</div></div></div>
      <div class="section-title">Faits, estimations et hypothèses</div><div class="legend">
      ${groups.map((g) => { const items = d.informations.filter((x) => x.nature === g); return `<div class="dstat ${g}"><b>${NATURE[g][0]}</b>${items.length ? '<ul>' + items.map((x) => `<li>${esc(x.texte)}${srcLink(x.source)}</li>`).join('') + '</ul>' : '<span class="small muted">Aucun élément.</span>'}</div>`; }).join('')}
      </div>
      <div class="btns" style="margin-top:12px"><button class="btn green" data-newproj="${esc(o.id)}">＋ Ajouter à mes projets</button></div>`;
    return h;
  }
  function secMarche(o) {
    const d = o.detail; if (!d) return noDetail;
    return `<div class="card"><h3>Le besoin</h3><p>${esc(d.besoin)}</p>${natureTag('hypothese')}</div>
      <div class="card"><h3>Clients potentiels</h3><ul>${d.clients.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div class="card"><h3>Concurrence</h3><ul>${d.concurrence.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p class="small"><b>Positionnement proposé :</b> ${esc(d.positionnement)}</p></div>
      <div class="card"><h3>Prix de vente possibles</h3><div class="scroll-x"><table><tr><th>Offre</th><th class="num">Prix</th><th>Nature</th></tr>
      ${d.prix.map((p) => `<tr><td>${esc(p.offre)}</td><td class="num">${esc(p.prix)}</td><td>${natureCell(p)}</td></tr>`).join('')}</table></div></div>
      <div class="card"><h3>Modèle économique</h3><p>${esc(d.modele)}</p></div>`;
  }
  function secFinance(o) {
    const d = o.detail; if (!d) return noDetail;
    const sc = ['prudent', 'realiste', 'optimiste'].map((k) => Fin.scenario(d, k));
    const row = (lab, f, cls) => `<tr><td>${lab}</td>${sc.map((s) => `<td class="num ${cls ? cls(s) : ''}">${f(s)}</td>`).join('')}</tr>`;
    const tbl = (list, title) => `<div class="card"><h3>${title}</h3><table>${list.map((x) => `<tr><td>${esc(x.poste)}<div>${natureCell(x)}</div></td><td class="num">${Fin.fcfa(x.montant)}</td></tr>`).join('')}<tr class="total"><td>Total</td><td class="num">${Fin.fcfa(Fin.sum(list))}</td></tr></table></div>`;
    return `<div class="banner">Montants = <b>hypothèses</b> et <b>estimations</b>, à valider sur le terrain.</div>
      ${tbl(d.investissement, 'Investissement initial')}
      ${tbl(d.charges, 'Charges mensuelles')}
      <div class="card"><h3>Hypothèses de chiffre d'affaires</h3><p class="small">${esc(d.hypotheses.libellePanier)} : <b>${Fin.fcfa(d.hypotheses.panier)}</b><br>Coût variable : <b>${Math.round(d.hypotheses.coutVariable * 100)} %</b> du CA</p>${natureTag('hypothese')}</div>
      <div class="card"><h3>Trois scénarios (par mois)</h3><div class="scroll-x"><table>
        <tr><th></th><th class="num">Prudent</th><th class="num">Réaliste</th><th class="num">Optimiste</th></tr>
        ${row('Clients actifs', (s) => s.clients)}
        ${row("Chiffre d'affaires", (s) => Fin.short(s.ca))}
        ${row('Marge brute', (s) => Fin.short(s.margeBrute))}
        ${row('Charges fixes', (s) => Fin.short(s.charges))}
        ${row('Résultat', (s) => Fin.short(s.resultat), (s) => s.resultat >= 0 ? 'pos' : 'neg')}
        ${row('Seuil de rentabilité', (s) => s.seuilClients + ' clients')}
        ${row('Retour sur invest.', (s) => s.roiMois ? Math.ceil(s.roiMois) + ' mois' : 'non atteint')}
      </table></div><p class="muted small">FCFA (k = milliers, M = millions).</p>
      <h3 style="margin-top:14px">Résultat mensuel selon le scénario</h3>
      ${Charts.colonnes(sc.map((s, i) => ({ label: ['Prudent', 'Réaliste', 'Optimiste'][i], value: s.resultat })), { format: (v) => Fin.short(v), aria: 'Résultat mensuel par scénario, en FCFA' })}
      <p class="muted small">Hypothèses, en FCFA par mois. Une barre sous la ligne = perte.</p></div>
      <a class="btn sec" href="#/simulateur/${enc(o.id)}">Ajuster dans le simulateur</a>`;
  }
  function secRisques(o) {
    const d = o.detail; if (!d) return noDetail;
    const cells = [];
    for (let i = 3; i >= 1; i--) {
      cells.push(`<div class="mlabel">${['', 'Faible', 'Moyen', 'Fort'][i]}</div>`);
      for (let p = 1; p <= 3; p++) {
        const lvl = p * i >= 6 ? 3 : p * i >= 3 ? 2 : 1;
        cells.push(`<div class="mcell m${lvl}">${d.risques.map((r, k) => (r.p === p && r.i === i) ? `<span class="dot">${k + 1}</span>` : '').join('')}</div>`);
      }
    }
    const niv = (r) => { const s = r.p * r.i; return s >= 6 ? tag('Élevé', 'o') : s >= 3 ? tag('Moyen') : tag('Faible', 'g'); };
    return `<div class="card"><h3>Matrice des risques</h3>
      <div class="matrix">${cells.join('')}<div></div><div class="mlabel">Faible</div><div class="mlabel">Moyenne</div><div class="mlabel">Forte</div></div>
      <p class="muted small" style="margin-top:6px">Vertical : impact · Horizontal : probabilité</p></div>
      ${d.risques.map((r, k) => `<div class="card"><div class="row between"><b>${k + 1}. ${esc(r.type)}</b>${niv(r)}</div><p class="small" style="margin:6px 0">${esc(r.desc)}</p><p class="small" style="margin:0"><b>Parade :</b> ${esc(r.mitigation)}</p></div>`).join('')}`;
  }
  function secPlan(o) {
    const d = o.detail; if (!d) return noDetail;
    return `<div class="card"><h3>Plan de lancement</h3><ul class="timeline">${d.plan.map((s) => `<li><div class="when">${esc(s.quand)}</div>${esc(s.action)}</li>`).join('')}</ul></div>
      <div class="card ok"><h3>Test de marché à petit budget</h3><p class="small" style="margin:0">${esc(d.test)}</p></div>
      <div class="card"><h3>Compétences et ressources</h3><ul>${d.competences.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div class="card"><h3>Gérer en parallèle d'un CDI</h3><p class="small" style="margin:0">${esc(d.cdi)}</p></div>`;
  }

  /* ================= ÉCRANS ================= */
  const screens = {};

  /* ----- 1. Accueil ----- */
  screens.accueil = () => {
    const r = current(); const opps = allOpps();
    const next = prochainRapport();
    const nouvelles = opps.filter((o) => !dejaPresentee(o, 0)).length;
    const excep = opps.filter(isExceptionnelle).length;
    const conf = ['elevee', 'moyenne', 'faible'].map((k) => [k, opps.filter((o) => o.confiance === k).length]);
    const projets = Store.projets();
    const last = Store.lastExport();
    const needBackup = projets.length && (!last || Date.now() - new Date(last) > 14 * 864e5);
    return `${demoBanner()}${window.Lancer.bandeaux()}
      <div class="card dark"><div class="muted">Prochain rapport</div>
        <div style="font-size:18px;font-weight:800;margin:2px 0 4px">${next ? esc(fmtDate(next.toISOString(), true)) : '—'}</div>
        <div class="muted small">Heure de Dakar · génération automatique</div>
        <button class="btn green" style="margin-top:12px" data-lancer="local">Lancer un rapport maintenant</button></div>
      <div class="kpis">
        <div class="kpi"><div class="v">${opps.length}</div><div class="l">Opportunités analysées</div></div>
        <div class="kpi"><div class="v">${nouvelles}</div><div class="l">Nouvelles cette fois</div></div>
        <div class="kpi"><div class="v ${excep ? 'pos' : ''}">${excep}</div><div class="l">Exceptionnelles (≥ ${Store.settings().seuilExceptionnel})</div></div>
        <div class="kpi"><div class="v">${DATA.sources.length}</div><div class="l">Sources datées</div></div></div>
      <div class="card"><h3>Fiabilité du rapport</h3>
        <div class="stack-bar">${conf.map(([k, n]) => n ? `<i class="c-${k}" style="flex:${n}">${n}</i>` : '').join('')}</div>
        <div class="small muted" style="margin-top:6px">${conf.map(([k, n]) => `${CONF[k][0].replace('Confiance ', '')} : ${n}`).join(' · ')}</div>
        ${excep ? '' : '<p class="small" style="margin:8px 0 0">Aucune opportunité exceptionnelle : il faut à la fois un score élevé, une confiance au moins moyenne et une vérification partielle.</p>'}</div>
      <div class="card"><h3>Scores des opportunités</h3><p class="hint" style="margin:-4px 0 10px">Sur 100 · touchez une barre pour ouvrir la fiche</p>
        ${Charts.barres(opps.map((o) => ({ label: o.titre, value: total(o), href: '#/opportunite/' + enc(o.id), note: VERIF[o.verification][0] })), { max: 100, seuil: Store.settings().seuilExceptionnel, seuilLabel: 'Seuil « exceptionnelle » : ' + Store.settings().seuilExceptionnel + '/100', aria: 'Scores des opportunités sur 100' })}</div>
      <div class="grille-2">
        <div class="card"><h3>Par domaine</h3>${Charts.barres(Charts.compter(opps, (o) => o.domaine), { court: 30, format: (v) => v, aria: 'Nombre d’opportunités par domaine' })}</div>
        <div class="card"><h3>Par pays ou zone</h3>${Charts.barres(Charts.compter(opps, (o) => o.pays || o.zone), { court: 30, aria: 'Nombre d’opportunités par pays ou zone' })}</div>
      </div>
      ${needBackup ? '<a class="card warn" href="#/parametres" style="display:block;text-decoration:none;color:inherit"><b>Pensez à sauvegarder vos projets</b><div class="small">Aucune sauvegarde depuis plus de 14 jours. Touchez ici.</div></a>' : ''}
      <div class="section-title">${estInter(r) ? 'Radar des tendances (12 à 36 mois)' : 'Nouvelles tendances'}</div>
      ${(r.tendances || []).slice(0, 3).map((t) => `<div class="card"><div class="row between"><b>${esc(t.titre)}</b></div><p class="small" style="margin:6px 0">${esc(t.texte)}${srcLink(t.source)}</p>${natureTag(t.nature)}</div>`).join('')}
      <a class="btn sec" href="#/tendances">Toutes les tendances</a>
      <div class="section-title">Top 3 – ${esc(r.titre)}</div>${estInter(r) ? `<p class="small muted" style="margin:-4px 0 8px">${tagInter(r)} Innovations étrangères reproductibles au Sénégal. Scores selon la grille du radar (potentiel, reproduction par l’IA, investissement, rapidité, expansion, avantage).</p>` : ''}
      ${r.top3.map(getOpp).map((o, i) => oppCard(o, i + 1)).join('')}
      <button class="btn sec" data-pdf="${esc(r.id)}">Exporter ce rapport en PDF</button>
      ${(() => { const dh = window.DealsUI.resume(), d0 = dh.rapport && dh.rapport.deals[0];
        return `<div class="section-title">Deal Hunter</div><a class="card" href="#/deals" style="display:block;text-decoration:none;color:inherit">
          <div class="small">${dh.rapport ? `${esc(dh.rapport.titre)} · ${dh.rapport.deals.length} affaire(s) retenue(s)` : 'Premier passage lundi, mardi ou vendredi matin.'}</div>
          ${d0 ? `<div style="margin-top:4px"><b>${esc(d0.titre)}</b> · ${d0.evaluation.score}/100 · marge prudente ${Fin.fcfa(d0.evaluation.marge)}</div>` : ''}
          <div class="small muted" style="margin-top:4px">Disponible pour une affaire : ${Fin.fcfa(Math.max(0, dh.capital.disponible))} · stock ${dh.capital.enStock}/${window.DealCalc.nettoyerParams(Store.deals().params).maxStock}</div></a>`; })()}
      <div class="section-title">Mon portefeuille de projets</div>
      <a class="card" href="#/projets" style="display:block;text-decoration:none;color:inherit">${projets.length ? `<div class="pipeline">${Store.STATUTS.map((s) => { const n = projets.filter((p) => p.statut === s).length; return `<div class="${n ? 'on' : ''}"><b>${n}</b><span>${esc(s)}</span></div>`; }).join('')}</div>` : '<span class="muted small">Aucun projet. Ajoutez une opportunité à vos projets pour la suivre.</span>'}</a>
      ${isStandalone() ? '' : `<div class="card warn" style="margin-top:12px"><b>Installer sur l'iPhone</b><p class="small" style="margin:6px 0 0">Dans Safari : <b>Partager</b> › <b>Sur l'écran d'accueil</b> › <b>Ajouter</b>. Disponible une fois l'application en ligne (phase 2).</p></div>`}`;
  };

  /* ----- 2. Opportunités ----- */
  const filt = { vue: 'toutes', domaine: '', zone: '', tri: 'score' };
  screens.opportunites = (vue) => {
    if (vue) filt.vue = vue;
    let list = allOpps();
    if (filt.vue === 'top3') list = list.filter((o) => current().top3.includes(o.id));
    if (filt.vue === 'nouvelles') list = list.filter((o) => !dejaPresentee(o, 0));
    if (filt.vue === 'exceptionnelles') list = list.filter(isExceptionnelle);
    if (filt.vue === 'ia') list = list.filter(isIA);
    if (filt.domaine) list = list.filter((o) => o.domaine === filt.domaine || o.domaine2 === filt.domaine);
    if (filt.zone) list = list.filter((o) => o.zone === filt.zone || o.pays === filt.zone);
    if (filt.tri === 'confiance') list.sort((a, b) => CONF[b.confiance][2] - CONF[a.confiance][2] || total(b) - total(a));
    const ranks = Object.fromEntries(allOpps().map((o, i) => [o.id, i + 1]));
    return `${demoBanner()}
      <div class="chips">${[['toutes', 'Toutes'], ['top3', 'Top 3'], ['nouvelles', 'Nouvelles'], ['exceptionnelles', 'Exceptionnelles'], ['ia', 'IA']].map(([k, l]) => `<a class="chip ${k === filt.vue ? 'active' : ''}" href="#/opportunites/${k}">${l}</a>`).join('')}</div>
      <div class="filters">
        <select data-filt="domaine" aria-label="Domaine"><option value="">Tous les domaines</option>${DATA.domaines.map((d) => `<option ${d === filt.domaine ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select>
        <select data-filt="zone" aria-label="Zone"><option value="">Toutes les zones</option>${DATA.zones.map((z) => `<option ${z === filt.zone ? 'selected' : ''}>${esc(z)}</option>`).join('')}<optgroup label="Par pays">${(DATA.paysAO || []).map((z) => `<option ${z === filt.zone ? 'selected' : ''}>${esc(z)}</option>`).join('')}</optgroup></select>
        <select data-filt="tri" aria-label="Tri"><option value="score" ${filt.tri === 'score' ? 'selected' : ''}>Trier par score</option><option value="confiance" ${filt.tri === 'confiance' ? 'selected' : ''}>Trier par confiance</option></select>
      </div>
      <p class="muted small">${list.length} résultat(s) · ${esc(current().titre)} · ${esc(fmtDate(current().date))}</p>
      ${list.map((o) => oppCard(o, ranks[o.id])).join('') || '<div class="empty">Aucune opportunité pour ces critères.</div>'}`;
  };

  const TABS = [['synthese', 'Synthèse'], ['marche', 'Marché'], ['finance', 'Finance'], ['risques', 'Risques'], ['plan', 'Plan']];
  screens.opportunite = (id, tab) => {
    const o = getOpp(id); if (!o) return '<div class="empty">Opportunité introuvable.</div>';
    tab = tab || 'synthese';
    const body = { synthese: secSynthese, marche: secMarche, finance: secFinance, risques: secRisques, plan: secPlan }[tab] || secSynthese;
    return `<div class="card"><div class="opp-head"><div class="grow"><div class="opp-title" style="font-size:17px">${esc(o.titre)}</div>${tag(VERIF[o.verification][0], VERIF[o.verification][1])}${tag(CONF[o.confiance][0], CONF[o.confiance][1])}</div>${scoreBlock(o)}</div>
      <div class="row between" style="margin-top:4px"><span class="muted small">${esc(o.domaine)} · ${esc(o.zone)}</span><button class="star ${Store.isFav(o.id) ? 'on' : ''}" data-fav="${esc(o.id)}" aria-label="Favori">★</button></div></div>
      <div class="chips">${TABS.map(([k, l]) => `<a class="chip ${k === tab ? 'active' : ''}" href="#/opportunite/${enc(o.id)}/${k}">${l}</a>`).join('')}</div>
      ${body(o)}`;
  };

  function moduleScreen(route, fn, intro) {
    return (id) => {
      const sel = (id && getOpp(id)) || getOpp(Store.get().selection) || detailed()[0];
      if (sel && sel.detail) Store.setSelection(sel.id);
      return `<p class="muted small">${intro}</p><div class="chips">${detailed().map((o, i) => `<a class="chip ${o.id === sel.id ? 'active' : ''}" href="#/${route}/${enc(o.id)}">#${i + 1} ${esc(o.titre.split(' ').slice(0, 4).join(' '))}…</a>`).join('')}</div><div class="section-title">${esc(sel.titre)}</div>${fn(sel)}`;
    };
  }
  screens.marche = moduleScreen('marche', secMarche, 'Besoin, clients, concurrence, prix et modèle économique.');
  screens.finance = moduleScreen('finance', secFinance, 'Investissement, charges et scénarios.');
  screens.risques = moduleScreen('risques', secRisques, 'Risques commerciaux, financiers, opérationnels, réglementaires et concurrentiels.');
  screens.plan = moduleScreen('plan', secPlan, 'Étapes, test de marché et organisation avec un CDI.');

  /* ----- 3. Simulateur (business plan et rentabilité) ----- */
  let sim = null;
  const SCEN = { prudent: [0.6, 'Prudent'], realiste: [1, 'Réaliste'], optimiste: [1.4, 'Optimiste'] };
  function simFrom(o) {
    const d = o.detail;
    return { nom: o.titre, inv: Fin.sum(d.investissement), apport: Math.min(Fin.sum(d.investissement), Store.settings().budgetMax), charges: Fin.sum(d.charges), prix: d.hypotheses.panier, cv: Math.round(d.hypotheses.coutVariable * 100), start: d.hypotheses.clients.prudent, growth: 1, cap: d.hypotheses.clients.optimiste, scen: 'realiste', src: o.id };
  }
  const simParams = () => { const m = SCEN[sim.scen][0]; return Object.assign({}, sim, { start: sim.start * m, growth: sim.growth * m }); };
  screens.simulateur = (id) => {
    const o = id && getOpp(id);
    if (o && o.detail && (!sim || sim.src !== o.id)) sim = simFrom(o);
    if (!sim) sim = { nom: 'Mon projet', inv: 1000000, apport: 1000000, charges: 150000, prix: 50000, cv: 20, start: 2, growth: 1, cap: 15, scen: 'realiste', src: null };
    const f = (k, lab, hint, step) => `<div><label for="s_${k}">${lab}</label><input id="s_${k}" type="number" inputmode="numeric" min="0" step="${step || 1}" value="${sim[k]}" data-sim="${k}">${hint ? `<div class="hint">${hint}</div>` : ''}</div>`;
    return `<p class="muted small">Partir d'une opportunité ou saisir vos propres hypothèses :</p>
      <div class="chips">${detailed().map((x) => `<a class="chip ${sim.src === x.id ? 'active' : ''}" href="#/simulateur/${enc(x.id)}">${esc(x.titre.split(' ').slice(0, 3).join(' '))}…</a>`).join('')}</div>
      <div class="card"><label for="s_nom" style="margin-top:0">Nom du projet</label><input id="s_nom" maxlength="120" value="${esc(sim.nom)}" data-simtxt="nom">
        <div class="sim-grid">
        ${f('inv', 'Investissement initial', 'FCFA', 10000)}
        ${f('apport', 'Apport personnel', 'FCFA', 10000)}
        ${f('charges', 'Charges fixes / mois', 'FCFA', 5000)}
        ${f('prix', 'Revenu par client / mois', 'FCFA', 1000)}
        ${f('cv', 'Coût variable', '% du CA')}
        ${f('start', 'Clients au départ', '')}
        ${f('growth', 'Nouveaux clients / mois', '')}
        ${f('cap', 'Clients maximum', 'Capacité')}
      </div></div>
      <div class="chips">${Object.entries(SCEN).map(([k, [, l]]) => `<button class="chip ${sim.scen === k ? 'active' : ''}" data-scen="${k}">${l}</button>`).join('')}</div>
      <div class="card" id="simOut"></div>`;
  };
  function renderSim() {
    const out = document.getElementById('simOut'); if (!out) return;
    const p = simParams();
    const proj = Fin.projection(p, 12);
    const taux = 1 - p.cv / 100;
    const seuil = taux > 0 && p.prix > 0 ? Math.ceil(p.charges / taux / p.prix) : null;
    const retour = proj.find((x) => x.cumul >= 0);
    const m12 = proj[11];
    const caAn = proj.reduce((s, x) => s + x.ca, 0), resAn = proj.reduce((s, x) => s + x.res, 0);
    const besoin = Math.max(0, p.inv - p.apport) + Math.max(0, -Math.min(0, ...proj.map((x) => x.cumul + p.inv)));
    const maxAbs = Math.max(1, ...proj.map((x) => Math.abs(x.cumul)));
    const W = 320, H = 150, mid = H / 2, bw = W / 12;
    const bars = proj.map((x, i) => { const h = Math.abs(x.cumul) / maxAbs * (mid - 12); const y = x.cumul >= 0 ? mid - h : mid; return `<rect x="${i * bw + 3}" y="${y}" width="${bw - 6}" height="${Math.max(h, 1)}" rx="3" style="fill:${x.cumul >= 0 ? 'var(--innov)' : 'var(--alerte)'}"/><text x="${i * bw + bw / 2}" y="${H - 1}" font-size="9" text-anchor="middle" fill="currentColor">${x.m}</text>`; }).join('');
    sim.bp = `BUSINESS PLAN – ${sim.nom}\nScénario : ${SCEN[sim.scen][1]} (toutes les valeurs sont des hypothèses)\n\nInvestissement initial : ${Fin.fcfa(p.inv)}\nApport personnel : ${Fin.fcfa(p.apport)}\nBesoin de financement complémentaire estimé : ${Fin.fcfa(besoin)}\nCharges fixes mensuelles : ${Fin.fcfa(p.charges)}\nRevenu moyen par client et par mois : ${Fin.fcfa(p.prix)}\nCoût variable : ${p.cv} % du CA\n\nAnnée 1 – Chiffre d'affaires : ${Fin.fcfa(caAn)}\nAnnée 1 – Résultat : ${Fin.fcfa(resAn)}\nSeuil de rentabilité : ${seuil != null ? seuil + ' clients actifs' : '—'}\nRetour sur investissement : ${retour ? 'mois ' + retour.m : 'au-delà de 12 mois'}\n\nGénéré par Business Radar le ${new Date().toLocaleDateString('fr-FR')}.`;
    out.innerHTML = `<h3>Résultats – scénario ${SCEN[sim.scen][1].toLowerCase()}</h3><div class="results">
      <div class="res"><div class="l">Résultat au mois 12</div><div class="v ${m12.res >= 0 ? 'pos' : 'neg'}">${Fin.fcfa(m12.res)}</div></div>
      <div class="res"><div class="l">Seuil de rentabilité</div><div class="v">${seuil != null ? seuil + ' clients' : '—'}</div></div>
      <div class="res"><div class="l">Retour sur investissement</div><div class="v">${retour ? 'Mois ' + retour.m : 'Au-delà de 12 mois'}</div></div>
      <div class="res"><div class="l">Besoin de financement en plus de l'apport</div><div class="v ${besoin > 0 ? 'neg' : 'pos'}">${Fin.fcfa(besoin)}</div></div>
      <div class="res"><div class="l">CA année 1</div><div class="v">${Fin.fcfa(caAn)}</div></div>
      <div class="res"><div class="l">Résultat année 1</div><div class="v ${resAn >= 0 ? 'pos' : 'neg'}">${Fin.fcfa(resAn)}</div></div></div>
      <div class="section-title">Trésorerie cumulée (mois 1 à 12)</div>
      <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Trésorerie cumulée"><line x1="0" x2="${W}" y1="${mid}" y2="${mid}" style="stroke:var(--ligne-forte)"/>${bars}</svg>
      <p class="muted small">Terre cuite : encore en négatif · Vert pétrole : investissement remboursé. Prudent = 60 % des clients prévus, optimiste = 140 %.</p>
      ${p.inv > Store.settings().budgetMax ? '<div class="banner">Investissement supérieur à votre budget maximum (' + Fin.fcfa(Store.settings().budgetMax) + ').</div>' : ''}
      <div class="btns"><button class="btn sec" id="btnCopyBP">Copier le business plan</button>${sim.src ? '' : ''}</div>`;
  }

  /* ----- 4. Projets ----- */
  let editing = null; let projFilter = '';
  screens.projets = () => {
    const all = Store.projets();
    const list = projFilter ? all.filter((p) => p.statut === projFilter) : all;
    const cls = (s) => s === 'Lancé' || s === 'Validé' ? 'g' : s === 'Abandonné' ? 'o' : s === 'Étude en cours' || s === 'En préparation' ? 'b' : 'n';
    return `${editing ? projetForm(editing) : '<button class="btn green" id="btnAddProj">＋ Nouveau projet</button>'}
      <div class="section-title">Portefeuille (${all.length})</div>
      <div class="chips"><button class="chip ${projFilter ? '' : 'active'}" data-pf="">Tous</button>${Store.STATUTS.map((s) => { const n = all.filter((p) => p.statut === s).length; return `<button class="chip ${projFilter === s ? 'active' : ''}" data-pf="${esc(s)}">${esc(s)} · ${n}</button>`; }).join('')}</div>
      ${list.length ? list.map((p) => { const o = p.oppId && getOpp(p.oppId); return `<div class="card"><div class="row between"><b>${esc(p.nom)}</b>${tag(p.statut, cls(p.statut))}</div>
        ${o ? `<div class="small muted" style="margin-top:4px">Opportunité : <a href="#/opportunite/${enc(o.id)}">${esc(o.titre)}</a> · ${total(o)}/100</div>` : ''}
        ${p.budget ? `<div class="small" style="margin-top:4px">Budget : <b>${Fin.fcfa(p.budget)}</b></div>` : ''}
        ${p.prochaineAction ? `<div class="small" style="margin-top:4px">➜ ${esc(p.prochaineAction)}</div>` : ''}
        ${p.notes ? `<p class="small muted" style="margin:6px 0 0;white-space:pre-wrap">${esc(p.notes)}</p>` : ''}
        <div class="row wrap" style="margin-top:10px"><select class="mini" data-status="${esc(p.id)}" aria-label="Changer le statut">${Store.STATUTS.map((s) => `<option ${s === p.statut ? 'selected' : ''}>${s}</option>`).join('')}</select><button class="btn sec sm" data-editproj="${esc(p.id)}">Modifier</button><button class="btn sec sm" data-delproj="${esc(p.id)}">Supprimer</button></div></div>`; }).join('') : '<div class="empty">Aucun projet ici.<br>Ajoutez une opportunité à vos projets ou créez-en un.</div>'}`;
  };
  function projetForm(p) {
    return `<div class="card"><h3>${p.id ? 'Modifier le projet' : 'Nouveau projet'}</h3><form id="projForm" novalidate>
      <input type="hidden" name="pid" value="${esc(p.id || '')}">
      <label>Nom du projet *</label><input name="nom" maxlength="120" required value="${esc(p.nom || '')}">
      <label>Opportunité liée</label><select name="oppId"><option value="">— Aucune —</option>${allOpps().map((o) => `<option value="${esc(o.id)}" ${o.id === p.oppId ? 'selected' : ''}>${esc(o.titre)}</option>`).join('')}</select>
      <label>Statut</label><select name="statut">${Store.STATUTS.map((s) => `<option ${s === p.statut ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <label>Budget prévu (FCFA)</label><input name="budget" type="number" inputmode="numeric" min="0" value="${esc(p.budget || '')}">
      <label>Prochaine action</label><input name="prochaineAction" maxlength="300" value="${esc(p.prochaineAction || '')}">
      <label>Notes</label><textarea name="notes" maxlength="3000">${esc(p.notes || '')}</textarea>
      <div class="btns" style="margin-top:12px"><button class="btn" type="submit">Enregistrer</button><button class="btn sec" type="button" id="btnCancelProj">Annuler</button></div></form></div>`;
  }

  /* ----- 5. Plus ----- */
  /* Icônes au trait du menu « Plus » */
  const ICONES = {
    tendances: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    sources: '<path d="M4 4h10a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M8 8h6M8 12h6"/>',
    notifications: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21h4"/>',
    favoris: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
    historique: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 8v4l3 2"/>',
    marche: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    finance: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    risques: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
    plan: '<path d="M9 4l-6 3v13l6-3 6 3 6-3V4l-6 3z"/><path d="M9 4v13M15 7v13"/>',
    parametres: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
  };
  screens.plus = () => {
    const items = [
      ['tendances', '📈', 'Tendances', 'Résumé des nouveautés'],
      ['sources', '📚', 'Sources', DATA.sources.length + ' sources datées'],
      ['notifications', '🔔', 'Notifications', 'Catégories et domaines'],
      ['favoris', '★', 'Mes favoris', Store.get().favoris.length + ' opportunité(s)'],
      ['historique', '🗂️', 'Historique', DATA.reports.length + ' rapport(s)'],
      ['marche', '🌍', 'Analyse du marché', 'Besoin, clients, prix'],
      ['finance', '💰', 'Analyse financière', 'Investissement, scénarios'],
      ['risques', '⚠️', 'Matrice des risques', '5 familles de risques'],
      ['plan', '🗺️', 'Plan de lancement', 'Étapes, test, CDI'],
      ['credit', '💳', 'Crédit API', 'Consommation et recharge'],
      ['parametres', '⚙️', 'Paramètres', 'Profil, sauvegarde, journal']
    ];
    return `<div class="menu-grid">${items.map(([r, i, t, s]) => `<a class="menu-item" href="#/${r}"><div class="mi">${ICONES[r] ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[r]}</svg>` : i}</div><b>${t}</b><span>${s}</span></a>`).join('')}</div>`;
  };

  screens.tendances = () => {
    const t = current().tendances || [];
    return `<p class="muted small">${esc(current().titre)} · ${esc(fmtDate(current().date))}</p>
      ${t.map((x) => `<div class="card"><b>${esc(x.titre)}</b><p class="small" style="margin:6px 0">${esc(x.texte)}${srcLink(x.source)}</p>${natureTag(x.nature)}${tag(x.domaine)}</div>`).join('') || '<div class="empty">Aucune tendance pour ce rapport.</div>'}`;
  };

  screens.sources = (sid) => {
    const used = (id) => allOpps().filter((o) => (o.preuves || []).some((p) => p.source === id) || o.detail && (o.detail.informations.some((x) => x.source === id) || o.detail.investissement.some((x) => x.source === id)));
    const fiab = { faible: 'o', moyenne: 'b', elevee: 'g' };
    return `<p class="muted small">Chaque source indique sa date de publication et sa date de consultation. Une source commerciale ou de presse n’a pas la valeur d’une source officielle : vérifiez toujours avant de décider.</p>
      ${DATA.sources.map((s) => `<div class="card ${s.id === sid ? 'hl' : ''}" id="src-${esc(s.id)}"><div class="row between"><b>[${esc(s.id)}] ${esc(s.editeur)}</b>${tag('Fiabilité ' + s.fiabilite, fiab[s.fiabilite])}</div>
        <p class="small" style="margin:6px 0">${esc(s.titre)}</p>
        <div class="small muted">${esc(s.type)} · publiée : ${esc(fmtDay(s.datePublication))} · consultée : ${esc(fmtDay(s.dateConsultation))}</div>
        <a class="small" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Ouvrir la source ↗</a>
        ${used(s.id).length ? `<div class="small" style="margin-top:6px">Utilisée dans : ${used(s.id).map((o) => `<a href="#/opportunite/${enc(o.id)}">${esc(o.titre.split(' ').slice(0, 5).join(' '))}…</a>`).join(', ')}</div>` : ''}</div>`).join('')}`;
  };

  /* État des notifications sur cet appareil */
  function carteNotif() {
    const N = window.Notif; const etat = N.etat();
    const carte = (cls, titre, texte, btns) => `<div class="card ${cls}"><h3>${titre}</h3><p class="small" style="margin:0">${texte}</p>${btns ? `<div class="btns" style="margin-top:10px">${btns}</div>` : ''}${N.erreur() ? `<p class="err-msg">${esc(N.erreur())}</p>` : ''}</div>`;
    const off = '<button class="btn sec" id="btnNotifOff">Désactiver sur cet appareil</button>';
    return {
      'a-installer': () => carte('warn', 'Installez d’abord l’application', 'Dans Safari : bouton Partager, puis « Sur l’écran d’accueil ». Ouvrez ensuite Biz Radar depuis son icône et revenez ici. iOS 16.4 ou plus récent est nécessaire.'),
      'non-supporte': () => carte('warn', 'Notifications indisponibles', 'Ce navigateur ne les prend pas en charge. Sur iPhone, iOS 16.4 ou plus récent est nécessaire.'),
      chargement: () => carte('', 'Notifications', 'Vérification de cet appareil…'),
      bloque: () => carte('warn', 'Notifications bloquées', 'Sur iPhone : Réglages › Notifications › Biz Radar, puis autorisez les notifications.'),
      inactif: () => carte('', 'Notifications désactivées', 'Activez-les pour être prévenu sur cet appareil.', '<button class="btn green" id="btnNotifOn">Activer les notifications</button>'),
      incomplet: () => carte('warn', 'Activation incomplète', 'Cet appareil a donné son accord, mais il n’est pas enregistré dans le cloud. Aucune alerte n’arrivera.', '<button class="btn green" id="btnNotifOn">Réessayer</button>' + off),
      actif: () => carte('', 'Notifications activées', 'Cet appareil est enregistré. Les alertes partent après chaque nouveau rapport.', '<button class="btn sec" id="btnNotifTest">Essai d’affichage</button>' + off)
    }[etat]();
  }

  screens.notifications = () => {
    const st = Store.settings();
    const sw = (k, lab, hint) => `<label class="switch"><span><b>${lab}</b><br><span class="hint">${hint}</span></span><input type="checkbox" class="toggle" data-notif="${k}" ${st.notif[k] ? 'checked' : ''}></label>`;
    const opps = allOpps();
    const preview = [];
    if (st.notif.rapports) preview.push(`Nouveau rapport : ${opps.length} opportunités, meilleure note ${total(opps[0])}/100.`);
    if (st.notif.exceptionnelles) opps.filter(isExceptionnelle).filter((o) => !st.domainesMasques.includes(o.domaine)).forEach((o) => preview.push('Opportunité exceptionnelle : ' + o.titre));
    if (st.notif.tendances) (current().tendances || []).filter((t) => !st.domainesMasques.includes(t.domaine)).forEach((t) => preview.push('Tendance : ' + t.titre));
    return `${carteNotif()}
      <div class="card"><h3>Catégories</h3>
        ${sw('rapports', 'Rapports hebdomadaires', 'Mardi et vendredi matin, à partir de 08h00 (Dakar)')}
        ${sw('exceptionnelles', 'Opportunités exceptionnelles', 'Score élevé + confiance au moins moyenne + vérification partielle')}
        ${sw('tendances', 'Résumé des nouvelles tendances', 'Envoyé avec chaque rapport')}
        <label>Seuil « exceptionnelle » (score sur 100)</label><input type="number" inputmode="numeric" min="50" max="100" value="${st.seuilExceptionnel}" id="seuilExc"></div>
      <div class="card"><h3>Domaines suivis</h3><p class="hint">Décochez un domaine pour ne plus recevoir ses alertes et tendances.</p>
        ${DATA.domaines.map((d) => `<label class="switch"><span>${esc(d)}</span><input type="checkbox" class="toggle" data-dom="${esc(d)}" ${st.domainesMasques.includes(d) ? '' : 'checked'}></label>`).join('')}</div>
      <div class="card"><h3>Aperçu pour le dernier rapport</h3>${preview.length ? '<ul class="small">' + preview.map((p) => `<li>${esc(p)}</li>`).join('') + '</ul>' : '<p class="muted small">Aucune notification ne serait envoyée avec ces réglages.</p>'}</div>`;
  };

  screens.favoris = () => {
    const ranks = Object.fromEntries(allOpps().map((o, i) => [o.id, i + 1]));
    const list = Store.get().favoris.map(getOpp).filter(Boolean);
    return list.length ? list.map((o) => oppCard(o, ranks[o.id] || '–')).join('') : '<div class="empty">Aucun favori.<br>Touchez l’étoile ★ sur une opportunité.</div>';
  };

  screens.historique = (rid) => {
    if (rid) {
      const idx = DATA.reports.findIndex((r) => r.id === rid); const r = DATA.reports[idx];
      if (!r) return '<div class="empty">Rapport introuvable.</div>';
      return `<div class="card"><h2>${esc(r.titre)}</h2><div class="muted small">${esc(fmtDate(r.date, true))}</div>${r.demo ? tag('Démonstration', 'o') : ''}${tagInter(r)}${r.edition && r.edition.document ? ` <a class="small" href="${esc(r.edition.document)}" target="_blank" rel="noopener">Document complet de l’édition</a>` : ''}</div>
        ${sorted(r).map((o, i) => oppCard(o, i + 1, idx)).join('')}
        <div class="btns"><button class="btn" data-pdf="${esc(r.id)}">Exporter en PDF</button><button class="btn sec" data-exportreport="${esc(r.id)}">Télécharger ce rapport</button><button class="btn sec" data-copyreport="${esc(r.id)}">Copier ce rapport</button></div>`;
    }
    const chrono = DATA.reports.slice().reverse();
    const evol = chrono.length >= 2 ? `<div class="card"><h3>Évolution des rapports</h3><p class="hint" style="margin:-4px 0 0">Score sur 100</p>
        ${Charts.courbes(chrono.map((r) => new Date(r.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: CFG.timezone })),
          [{ nom: 'Meilleur', valeurs: chrono.map((r) => total(sorted(r)[0])), var: '--serie-1' }, { nom: 'Moyen', valeurs: chrono.map((r) => Math.round(r.opportunites.reduce((t, o) => t + total(o), 0) / r.opportunites.length)), var: '--serie-2' }],
          { aria: 'Meilleur score et score moyen par rapport' })}
        <div class="legende"><span><i style="background:var(--serie-1)"></i>Meilleur score</span><span><i style="background:var(--serie-2)"></i>Score moyen</span></div></div>` : '';
    return `${evol}<p class="muted small">Les opportunités déjà présentées sont détectées automatiquement.</p>
      ${DATA.reports.map((r, idx) => { const s = sorted(r); const dup = r.opportunites.filter((o) => dejaPresentee(o, idx)).length; return `<a class="card opp" href="#/historique/${enc(r.id)}" style="display:block"><div class="row between"><b>${esc(r.titre)}</b>${idx === 0 ? tag('Dernier', 'g') : ''}</div>
        <div class="muted small">${esc(fmtDate(r.date, true))}</div>${tagInter(r)}
        <div class="small" style="margin-top:6px">${r.opportunites.length} opportunités · meilleure note ${total(s[0])}/100${dup ? ' · ' + tag(dup + ' déjà présentée(s)', 'o') : ''}</div></a>`; }).join('')}`;
  };

  screens.parametres = () => {
    const st = Store.settings(); const logs = Store.logs(); const pg = Store.persistGranted(); const last = Store.lastExport();
    const C = window.Cloud; const u = C && C.user && C.user();
    const syncTag = { 'synchronisé': ['Synchronisé', 'g'], 'en attente': ['En attente d’envoi', 'o'], 'hors ligne': ['Hors ligne (cache)', 'o'] }[C && C.syncState ? C.syncState() : ''] || ['—', ''];
    return `${window.Lancer.bandeaux()}${u ? `<div class="card"><h3>Mon compte</h3>
        <div class="switch"><span>Connecté</span><span class="small">${esc(u.email)}</span></div>
        <div class="switch"><span>Synchronisation cloud</span>${tag(syncTag[0], syncTag[1])}</div>
        <button class="btn sec" id="btnLogout" style="margin-top:10px">Se déconnecter</button>
        <p class="hint">Vos projets, favoris et réglages sont enregistrés dans votre espace privé Firebase et sur cet appareil.</p></div>` : ''}
      <div class="card"><h3>Apparence</h3><p class="hint" style="margin:0">Réglage propre à cet appareil.</p>
        <div class="theme-choix" role="group" aria-label="Thème">${[['dark', 'Sombre'], ['light', 'Clair'], ['auto', 'Automatique']].map(([k, l]) => `<button class="chip ${Theme.choix() === k ? 'active' : ''}" data-theme="${k}" aria-pressed="${Theme.choix() === k}">${l}</button>`).join('')}</div></div>
      <div class="card"><h3>Mes moyens disponibles</h3><form id="profForm">
        <label>Budget maximum par projet (FCFA)</label><input name="budgetMax" type="number" inputmode="numeric" value="${st.budgetMax}">
        <div class="sim-grid"><div><label>Test mini (FCFA)</label><input name="testMin" type="number" inputmode="numeric" value="${st.testMin}"></div><div><label>Test maxi (FCFA)</label><input name="testMax" type="number" inputmode="numeric" value="${st.testMax}"></div></div>
        <p class="hint">Zones : toute l'Afrique de l'Ouest (au moins 4 opportunités hors Sénégal par rapport), puis Afrique centrale et international accessible depuis le Sénégal. Au moins 3 opportunités IA par rapport. Activité en parallèle d'un CDI.</p>
        <button class="btn" style="margin-top:10px" type="submit">Enregistrer</button></form></div>
      <div class="card"><h3>Planification des rapports</h3>
        ${CFG.schedule.map((s) => `<div class="switch"><span>${s.label} à ${String(s.hour).padStart(2, '0')}h${String(s.minute).padStart(2, '0')}</span>${tag('Automatique', 'g')}</div>`).join('')}
        <p class="hint">Fuseau horaire : ${esc(CFG.timezone)}</p>
        <div class="btns" style="margin-top:10px"><button class="btn green" data-lancer="local">Lancer un rapport Sénégal et Afrique</button><button class="btn sec" data-lancer="international">Lancer un Radar international</button><button class="btn sec" data-lancer="deals">Lancer une chasse Deal Hunter</button></div>
        <p class="hint">Le lancement démarre au plus tard 15 minutes après, puis le rapport arrive ici avec une notification. 4 lancements manuels par jour au maximum.</p></div>
      <div class="card"><h3>Sauvegarde et stockage</h3>
        <div class="switch"><span>Stockage persistant</span>${pg === true ? tag('Accordé', 'g') : pg === false ? tag('Non garanti', 'o') : tag('Vérification…')}</div>
        <div class="switch"><span>Dernière sauvegarde</span><span class="small">${last ? esc(new Date(last).toLocaleDateString('fr-FR')) : 'Jamais'}</span></div>
        <div class="btns" style="margin-top:10px">
        <button class="btn sec" id="btnExport">Télécharger une sauvegarde</button>
        <button class="btn sec" id="btnCopyExport">Copier la sauvegarde (texte)</button>
        <label class="btn sec" style="margin:0">Importer une sauvegarde<input type="file" accept="application/json,.json" id="fileImport" hidden></label>
        <button class="btn sec" id="btnReset" style="color:var(--orange)">Effacer toutes mes données</button></div>
        <p class="hint">${Store.isCloud() ? 'Copie sur cet appareil + copie privée dans le cloud. L’export reste utile comme sauvegarde personnelle.' : Store.isPersistent() ? 'Données sur cet appareil uniquement.' : 'Stockage indisponible : vos données seront perdues à la fermeture.'}</p></div>
      <div class="card"><div class="row between"><h3 style="margin:0">Journal des erreurs</h3>${logs.length ? '<button class="btn sec sm" id="btnClearLogs">Vider</button>' : ''}</div>
        ${logs.length ? logs.slice(0, 30).map((l) => `<div class="log"><span class="lv ${l.level}">${l.level === 'error' ? 'ERREUR' : 'INFO'}</span> ${esc(new Date(l.date).toLocaleString('fr-FR', { timeZone: CFG.timezone }))}<br>${esc(l.message)}</div>`).join('') : '<p class="muted small" style="margin-top:6px">Aucune entrée.</p>'}</div>
      <div class="card"><h3>À propos</h3><p class="small" style="margin:0">Business Radar ${esc(CFG.version)} · Mode ${Store.isCloud() ? 'cloud privé (Firebase)' : 'local'}<br>Règle : aucune idée générée par l’IA n’est présentée comme vérifiée.</p></div>`;
  };

  /* ----- Deal Hunter (deals-ui.js) ----- */
  screens.deals = (sub, id) => window.DealsUI.ecran(sub, id);
  screens.deal = (id) => window.DealsUI.fiche(id);
  screens.credit = () => window.Lancer.ecranCredit();

  const TITLES = { credit: 'Crédit API Claude', deals: 'Deal Hunter', deal: "Fiche de l'affaire", accueil: 'Accueil', opportunites: 'Opportunités', opportunite: "Fiche de l'opportunité", marche: 'Analyse du marché', finance: 'Analyse financière', simulateur: 'Simulateur · business plan', risques: 'Matrice des risques', plan: 'Plan de lancement', projets: 'Mes projets', favoris: 'Mes favoris', historique: 'Historique des rapports', parametres: 'Paramètres', plus: 'Plus', tendances: 'Tendances', sources: 'Sources', notifications: 'Notifications' };
  const TAB_OF = { opportunite: 'opportunites', deal: 'deals' };

  /* ---------- Routeur ---------- */
  const needLogin = () => window.Cloud && !window.Cloud.error && !window.Cloud.user();
  function route() {
    if (needLogin()) { showLogin(); return; }
    document.body.classList.remove('auth');
    const parts = (location.hash.replace(/^#\/?/, '') || 'accueil').split('/').map(decodeURIComponent);
    const name = screens[parts[0]] ? parts[0] : 'accueil';
    try { view.innerHTML = screens[name](parts[1], parts[2]); }
    catch (e) {
      Store.log('error', 'Affichage « ' + name + ' » : ' + e.message);
      view.innerHTML = '<div class="card warn">Une erreur est survenue. Elle a été enregistrée dans le journal (Paramètres).</div>';
    }
    document.getElementById('pageTitle').textContent = TITLES[name];
    const main = ['accueil', 'opportunites', 'projets', 'plus', 'deals'].includes(name) || (name === 'simulateur' && !parts[1]);
    document.getElementById('btnBack').hidden = main;
    const tab = TAB_OF[name] || (['accueil', 'opportunites', 'simulateur', 'projets', 'deals'].includes(name) ? name : 'plus');
    document.querySelectorAll('.tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.tab === tab));
    if (name === 'simulateur') renderSim();
    if (name === 'accueil' || name === 'historique') window.RapportPDF.charger().catch(() => {});   // prêt avant l'appui (iPhone)
    if (name === 'sources' && parts[1]) { const el = document.getElementById('src-' + parts[1]); if (el) { el.scrollIntoView(); return; } }
    window.scrollTo(0, 0);
  }

  /* ---------- Actions ---------- */
  /* La clé Claude reste chez GitHub : le lancement manuel se fait donc sur la page du dépôt */
  async function genererRapport() {
    if (!await ask('Chaque rapport est payant (API Claude). GitHub va s’ouvrir : touchez « Run workflow » pour lancer. Le rapport arrive ici quelques minutes après.', 'Ouvrir GitHub')) return;
    if (!window.open(CFG.generateUrl, '_blank', 'noopener')) Store.log('info', 'Page de génération : ' + CFG.generateUrl);
  }
  function download(obj, name) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function copy(text, okMsg) {
    if (!navigator.clipboard) { toast('Copie impossible sur cet appareil', true); return Promise.resolve(false); }
    return navigator.clipboard.writeText(text).then(() => { toast(okMsg); return true; }).catch(() => { toast('Copie refusée par le navigateur', true); return false; });
  }

  document.addEventListener('click', async (e) => {
    const t = e.target.closest('button, [data-fav]'); if (!t || t.closest('.modal')) return;
    const ds = t.dataset;
    if (ds.deals) { await window.DealsUI.click(t); return; }
    if (ds.lancer || ds.recharge) { await window.Lancer.click(t); return; }
    if (ds.fav) { e.preventDefault(); const on = Store.toggleFav(ds.fav); t.classList.toggle('on', on); toast(on ? 'Ajouté aux favoris' : 'Retiré des favoris'); return; }
    if (t.id === 'btnGen') return genererRapport();
    if (t.id === 'btnBack') { if (history.length > 1) history.back(); else location.hash = '#/accueil'; return; }
    if (ds.newproj) { const o = getOpp(ds.newproj); editing = { nom: o.titre, oppId: o.id, statut: 'À analyser', prochaineAction: 'Réaliser le test de marché' }; location.hash = '#/projets'; route(); return; }
    if (t.id === 'btnAddProj') { editing = { statut: 'Nouvelle idée' }; route(); return; }
    if (t.id === 'btnCancelProj') { editing = null; route(); return; }
    if (ds.editproj) { editing = Store.projets().find((p) => p.id === ds.editproj); route(); return; }
    if (ds.pf !== undefined) { projFilter = ds.pf; route(); return; }
    if (ds.delproj) { if (await ask('Supprimer ce projet ?', 'Supprimer')) { Store.deleteProjet(ds.delproj); toast('Projet supprimé'); route(); } return; }
    if (ds.scen) { sim.scen = ds.scen; document.querySelectorAll('[data-scen]').forEach((b) => b.classList.toggle('active', b === t)); renderSim(); return; }
    if (t.id === 'btnCopyBP') { copy(sim.bp, 'Business plan copié'); return; }
    if (t.id === 'btnExport') { download(Store.exportAll(), 'business-radar-sauvegarde-' + new Date().toISOString().slice(0, 10) + '.json'); Store.markExport(); Store.log('info', 'Sauvegarde téléchargée.'); return; }
    if (t.id === 'btnCopyExport') { if (await copy(JSON.stringify(Store.exportAll()), 'Sauvegarde copiée : collez-la dans une note ou un e-mail')) { Store.markExport(); route(); } return; }
    if (ds.pdf) {
      const r = DATA.reports.find((x) => x.id === ds.pdf); if (!r) return;
      t.disabled = true;
      try { const res = await window.RapportPDF.exporter(r, DATA.sources); if (res === 'telecharge') toast('PDF créé'); Store.log('info', 'Rapport exporté en PDF : ' + r.titre); }
      catch (err) { Store.log('error', 'Export PDF : ' + err.message); toast('Export PDF impossible : ' + err.message, true); }
      t.disabled = false; return;
    }
    if (ds.exportreport) { const r = DATA.reports.find((x) => x.id === ds.exportreport); download(r, 'rapport-' + r.id + '.json'); return; }
    if (ds.copyreport) { const r = DATA.reports.find((x) => x.id === ds.copyreport); copy(JSON.stringify(r, null, 2), 'Rapport copié'); return; }
    if (t.id === 'btnReset') { if (await ask(Store.isCloud() ? 'Effacer définitivement favoris, projets et réglages, sur cet appareil ET dans le cloud ?' : 'Effacer définitivement favoris, projets et journal sur cet appareil ?', 'Effacer')) { try { await Store.reset(); toast('Données effacées'); } catch (err) { toast('Effacement cloud impossible : ' + err.message, true); } route(); } return; }
    if (t.id === 'btnLogout') { if (await ask('Se déconnecter ? Les données de cet appareil seront effacées ; elles restent dans votre espace cloud.', 'Se déconnecter')) { await window.Notif.desactiver(); await window.Cloud.signOut(); } return; }
    if (ds.theme) { Theme.changer(ds.theme); route(); return; }
    if (t.id === 'btnNotifOn') { t.disabled = true; if (await window.Notif.activer()) toast('Notifications activées'); else toast('Notifications non activées', true); return; }
    if (t.id === 'btnNotifOff') { t.disabled = true; if (await window.Notif.desactiver()) toast('Notifications désactivées'); else toast('Désactivation impossible', true); return; }
    if (t.id === 'btnNotifTest') { try { await window.Notif.essaiLocal(); } catch (err) { toast('Essai impossible : ' + err.message, true); } return; }
    if (t.id === 'btnForgot') { const em = (document.querySelector('#loginForm [name=email]') || {}).value || ''; const box = document.getElementById('loginErr'); if (!em) { box.textContent = 'Saisissez d’abord votre e-mail ci-dessus.'; return; } const err = await window.Cloud.resetPassword(em); box.textContent = err || 'Si ce compte existe, un e-mail de réinitialisation a été envoyé.'; box.className = err ? 'err-msg' : 'ok-msg'; return; }
    if (t.id === 'btnClearLogs') { Store.clearLogs(); route(); }
  });

  document.addEventListener('input', (e) => {
    const k = e.target.dataset && e.target.dataset.sim;
    if (e.target.dataset && e.target.dataset.simtxt) { sim.nom = e.target.value.slice(0, 120); renderSim(); return; }
    if (!k) return;
    const v = Number(e.target.value); sim[k] = Number.isFinite(v) && v >= 0 ? (k === 'cv' ? Math.min(v, 100) : v) : 0;
    renderSim();
  });

  document.addEventListener('change', (e) => {
    const t = e.target, ds = t.dataset || {};
    if (ds.filt) { filt[ds.filt] = t.value; route(); return; }
    if (ds.status) { const p = Store.projets().find((x) => x.id === ds.status); try { Store.saveProjet(Object.assign({}, p, { statut: t.value })); toast('Statut : ' + t.value); route(); } catch (err) { toast(err.message, true); } return; }
    if (ds.notif) { Store.setNotif(ds.notif, t.checked); route(); return; }
    if (ds.dom) { Store.toggleDomaine(ds.dom); route(); return; }
    if (t.id === 'seuilExc') { const n = Math.round(Number(t.value)); if (n >= 50 && n <= 100) { Store.setSetting('seuilExceptionnel', n); toast('Seuil enregistré : ' + n); route(); } else toast('Seuil entre 50 et 100', true); return; }
    if (t.id === 'fileImport' && t.files[0]) {
      const f = t.files[0];
      if (f.size > 2 * 1024 * 1024) { toast('Fichier trop volumineux', true); return; }
      f.text().then(async (txt) => { await Store.importAll(JSON.parse(txt)); toast('Sauvegarde importée'); route(); })
        .catch((err) => { Store.log('error', 'Import : ' + err.message); toast('Import impossible : ' + err.message, true); });
    }
  });

  document.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (e.target.id === 'loginForm') {
      const f = e.target, btn = f.querySelector('button[type=submit]'), box = document.getElementById('loginErr');
      btn.disabled = true; btn.textContent = 'Connexion…'; box.textContent = '';
      const err = await window.Cloud.signIn(f.email.value, f.password.value);
      if (err) { box.className = 'err-msg'; box.textContent = err; btn.disabled = false; btn.textContent = 'Se connecter'; }
      return;
    }
    if (window.DealsUI.submit(e.target)) return;
    const fd = Object.fromEntries(new FormData(e.target).entries());
    if (e.target.id === 'projForm') {
      try { fd.id = fd.pid; delete fd.pid; Store.saveProjet(fd); editing = null; toast('Projet enregistré'); route(); }
      catch (err) { toast(err.message, true); }
    }
    if (e.target.id === 'profForm') {
      ['budgetMax', 'testMin', 'testMax'].forEach((k) => { const n = Math.round(Number(fd[k])); if (Number.isFinite(n) && n >= 0 && n <= 1e9) Store.setSetting(k, n); });
      toast('Profil enregistré');
    }
  });

  window.DealsUI.init({ toast, ask, copy, route });
  window.Lancer.init({ toast, ask, route });

  window.addEventListener('error', (e) => Store.log('error', 'Erreur : ' + (e.message || 'inconnue')));

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch((e) => Store.log('error', 'Service worker : ' + e.message));
    /* Appui sur une notification quand l'app est déjà ouverte */
    navigator.serviceWorker.addEventListener('message', (e) => {
      if (e.data && e.data.type === 'ouvrir' && /^#\//.test(e.data.hash)) location.hash = e.data.hash;
    });
  }

  /* ---------- Écran de connexion (authentification obligatoire) ---------- */
  function showLogin() {
    document.body.classList.add('auth');
    document.getElementById('pageTitle').textContent = 'Connexion';
    document.getElementById('btnBack').hidden = true;
    if (document.getElementById('loginForm')) return;
    view.innerHTML = `<div class="login">
      <svg viewBox="0 0 40 40" class="login-logo" aria-hidden="true"><circle cx="20" cy="20" r="18.5" fill="#111827" stroke="#C69B51" stroke-width="1.2"/><circle cx="20" cy="20" r="12" fill="none" stroke="#C69B51" stroke-width="1" stroke-dasharray="2 3" opacity=".6"/><path d="M20 20 L20 5.5 A14.5 14.5 0 0 1 33.6 15.2 Z" fill="#176B68" opacity=".85"/><path d="M20 20 L33.6 15.2" stroke="#C69B51" stroke-width="1.6" stroke-linecap="round"/><path d="M14 28 L20 17 L26 28 Z" fill="none" stroke="#F7F5F0" stroke-width="1.3" stroke-linejoin="round"/><circle cx="29.5" cy="11.5" r="1.8" fill="#C69B51"/></svg>
      <h2>Accès privé</h2><p class="muted small">Connectez-vous avec le compte autorisé.</p>
      <form id="loginForm" class="card" novalidate>
        <label for="lg_email" style="margin-top:0">E-mail</label><input id="lg_email" name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="off" required>
        <label for="lg_pwd">Mot de passe</label><input id="lg_pwd" name="password" type="password" autocomplete="current-password" required>
        <div id="loginErr" class="err-msg" role="alert"></div>
        <button class="btn" type="submit" style="margin-top:12px">Se connecter</button>
        <button class="btn sec" type="button" id="btnForgot" style="margin-top:8px">Mot de passe oublié ?</button>
      </form>
      <p class="hint" style="text-align:center">Aucune inscription possible : seul le compte du propriétaire est autorisé.</p></div>`;
  }

  let started = false;
  function boot() {
    const C = window.Cloud;
    if (!C) { window.addEventListener('hashchange', route); route(); return; }          // pas de configuration : mode local
    if (C.error) {
      Store.log('error', C.error);
      view.innerHTML = '<div class="card warn"><b>Connexion impossible.</b><p class="small" style="margin:6px 0 0">' + esc(C.error) + ' Vérifiez votre connexion Internet puis rouvrez l’application.</p></div>';
      return;
    }
    view.innerHTML = '<div class="empty">Connexion…</div>';
    C.onRemoteChange(() => {
      const a = document.activeElement;
      if (needLogin() || editing || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
      route();
    });
    C.onAuth((user, err) => {
      if (!user) { showLogin(); return; }
      if (err) toast('Données cloud : ' + err, true);
      if (!started) { started = true; window.addEventListener('hashchange', route); }
      route();
      window.Notif.init();
    });
  }
  window.Notif.onChange(() => { if (!needLogin() && location.hash.startsWith('#/notifications')) route(); });
  boot();
})();
