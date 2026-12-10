/* =====================================================================
   BUSINESS RADAR – Graphiques (SVG et HTML, sans bibliothèque)
   Couleurs : jetons --serie-1 (vert pétrole), --serie-2 (or), validés
   pour le daltonisme en mode clair et sombre ; négatif = --alerte.
   Chaque valeur est écrite à côté de sa marque : la couleur ne porte
   jamais seule l'information. Survol / appui : info-bulle native.
   ===================================================================== */
window.Charts = (function () {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const court = (t, n) => { t = String(t); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };

  /* Barres horizontales classées : [{ label, value, href?, note? }] */
  function barres(items, o = {}) {
    if (!items.length) return '<p class="muted small">Aucune donnée.</p>';
    const max = o.max || Math.max(...items.map((x) => x.value), 1);
    const fmt = o.format || ((v) => String(v));
    const seuil = o.seuil != null ? `<i class="hb-seuil" style="left:${(o.seuil / max) * 100}%" title="${esc(o.seuilLabel || '')}"></i>` : '';
    return `<div class="hbars" role="list" aria-label="${esc(o.aria || '')}">${items.map((x) => {
      const tag = x.href ? 'a' : 'div';
      const titre = `${x.label} : ${fmt(x.value)}${x.note ? ' · ' + x.note : ''}`;
      return `<${tag} class="hb-row" role="listitem" title="${esc(titre)}" aria-label="${esc(titre)}"${x.href ? ` href="${esc(x.href)}"` : ''}>
        <span class="hb-label">${esc(court(x.label, o.court || 42))}</span>
        <span class="hb-track">${seuil}<i class="hb-bar" style="width:${Math.max((x.value / max) * 100, 1.5)}%"></i></span>
        <span class="hb-val">${esc(fmt(x.value))}</span></${tag}>`;
    }).join('')}</div>${o.seuilLabel ? `<p class="hint hb-legende"><i class="hb-seuil-leg"></i>${esc(o.seuilLabel)}</p>` : ''}`;
  }

  /* Colonnes avec ligne zéro (valeurs positives ou négatives) : [{ label, value }] */
  function colonnes(items, o = {}) {
    const W = 320, H = 180, haut = 24, bas = 42, utile = H - haut - bas;
    const vals = items.map((x) => x.value);
    const maxV = Math.max(0, ...vals), minV = Math.min(0, ...vals), amp = (maxV - minV) || 1;
    const y = (v) => haut + ((maxV - v) / amp) * utile, y0 = y(0);
    const bw = Math.min(64, (W / items.length) * 0.5), pas = W / items.length;
    const fmt = o.format || ((v) => String(v));
    const marques = items.map((x, i) => {
      const cx = pas * i + pas / 2, yv = y(x.value), neg = x.value < 0;
      const h = Math.max(Math.abs(y0 - yv), 1.5), top = neg ? y0 : yv, r = Math.min(4, h / 2);
      const ly = neg ? y0 + h + 13 : yv - 7;
      return `<g><title>${esc(x.label + ' : ' + fmt(x.value))}</title>
        <path d="${neg ? `M${cx - bw / 2} ${top} h${bw} v${h - r} q0 ${r} ${-r} ${r} h${-(bw - 2 * r)} q${-r} 0 ${-r} ${-r} Z` : `M${cx - bw / 2} ${top + h} v${-(h - r)} q0 ${-r} ${r} ${-r} h${bw - 2 * r} q${r} 0 ${r} ${r} v${h - r} Z`}" style="fill:var(${neg ? '--alerte' : '--serie-1'})"/>
        <text x="${cx}" y="${ly}" text-anchor="middle" class="ch-val">${esc(fmt(x.value))}</text>
        <text x="${cx}" y="${H - 6}" text-anchor="middle" class="ch-lab">${esc(x.label)}</text></g>`;
    }).join('');
    return `<svg class="chart ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || '')}"><line x1="0" x2="${W}" y1="${y0}" y2="${y0}" class="ch-zero"/>${marques}</svg>`;
  }

  /* Courbes sur une même échelle : labels[], series [{ nom, valeurs[], var }] */
  function courbes(labels, series, o = {}) {
    const W = 320, H = 180, g = 8, d = 78, haut = 14, bas = 24, n = labels.length;
    const tout = series.flatMap((s) => s.valeurs);
    const min = o.min ?? Math.floor(Math.min(...tout) / 10) * 10, max = o.max ?? Math.ceil(Math.max(...tout) / 10) * 10;
    const x = (i) => g + (n === 1 ? (W - g - d) / 2 : (i / (n - 1)) * (W - g - d)), y = (v) => haut + (1 - (v - min) / ((max - min) || 1)) * (H - haut - bas);
    const grille = [min, (min + max) / 2, max].map((v) => `<line x1="${g}" x2="${W - d}" y1="${y(v)}" y2="${y(v)}" class="ch-grille"/><text x="${W - d + 4}" y="${y(v) + 3}" class="ch-lab">${Math.round(v)}</text>`).join('');
    const lignes = series.map((s) => {
      const pts = s.valeurs.map((v, i) => `${x(i)},${y(v)}`).join(' ');
      const der = s.valeurs.length - 1;
      return `<polyline points="${pts}" fill="none" style="stroke:var(${s.var})" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
        ${s.valeurs.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="4" style="fill:var(${s.var});stroke:var(--surface)" stroke-width="2"><title>${esc(labels[i] + ' · ' + s.nom + ' : ' + v)}</title></circle>`).join('')}
        <text x="${x(der) + 8}" y="${y(s.valeurs[der]) + 4}" class="ch-nom">${esc(s.nom)} ${esc(s.valeurs[der])}</text>`;
    }).join('');
    const axes = labels.map((l, i) => (n <= 6 || i === 0 || i === n - 1) ? `<text x="${x(i)}" y="${H - 6}" text-anchor="${n > 1 && i === 0 ? 'start' : n > 1 && i === n - 1 ? 'end' : 'middle'}" class="ch-lab">${esc(l)}</text>` : '').join('');
    return `<svg class="chart ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || '')}">${grille}${lignes}${axes}</svg>`;
  }

  /* Comptage d'une liste par clé, trié décroissant */
  function compter(list, cle) {
    const m = new Map(); list.forEach((x) => { const k = cle(x); if (k) m.set(k, (m.get(k) || 0) + 1); });
    return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
  }

  return { barres, colonnes, courbes, compter };
})();
