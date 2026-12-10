/* BUSINESS RADAR – Contrôles appliqués à tout ce que Claude écrit (sans accès réseau).
   Le statut de vérification et la confiance sont calculés ici, jamais choisis par l'IA. */
import { MAX } from './schemas.js';

const txt = (v, n) => String(v ?? '').replace(/[\u0000-\u001F\u007F]+/g, ' ').trim().slice(0, n);
const entier = (v, min, max) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : min; };
const tab = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
export const total = (o) => Object.values(o.scores).reduce((a, b) => a + b, 0);
export const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/* ---------- Sources : uniquement des pages réellement citées par la recherche web ---------- */
const OFFICIELS = ['gouv.sn', 'ansd.sn', 'apix.sn', 'bceao.int', 'uemoa.int', 'ecowas.int', 'worldbank.org', 'banquemondiale.org', 'afdb.org', 'imf.org', 'ilo.org', 'fao.org', 'un.org', 'undp.org', 'unesco.org', 'ifc.org', 'afd.fr', 'brvm.org'];
const PRESSE = ['aps.sn', 'lesoleil.sn', 'allafrica.com', 'jeuneafrique.com', 'agenceecofin.com', 'financialafrica.com', 'sikafinance.com', 'reuters.com', 'rfi.fr', 'lemonde.fr', 'bbc.com', 'seneweb.com', 'dakaractu.com'];
export function classer(url) {
  const h = new URL(url).hostname;
  const dans = (l) => l.some((d) => h === d || h.endsWith('.' + d));
  if (dans(OFFICIELS)) return { type: 'Institutionnel', fiabilite: 'elevee' };
  if (dans(PRESSE)) return { type: 'Presse', fiabilite: 'moyenne' };
  return { type: 'Site web', fiabilite: 'faible' };
}
function urlSure(u) { try { const x = new URL(u); return x.protocol === 'https:' || x.protocol === 'http:'; } catch { return false; } }
/* Les dates relatives (« 3 days ago ») sont ignorées : mieux vaut « non datée » qu'une date fausse */
export function jour(v) {
  if (!v || !/\b(19|20)\d{2}\b/.test(v)) return null;
  const d = new Date(/^\d{4}-\d{2}-\d{2}/.test(v) ? v : v + ' UTC');
  return isNaN(d) ? null : d.toISOString().slice(0, 10);
}

/* Transforme la réponse de recherche en dossier annoté [S…] + registre des sources */
export function dossier(blocs, now) {
  const jourISO = now.toISOString().slice(0, 10);
  const prefixe = 'S' + jourISO.slice(2).replaceAll('-', '') + String(now.getUTCHours()).padStart(2, '0') + '-';   // unique d'un rapport à l'autre
  const ages = new Map(), sources = new Map();
  for (const b of blocs) if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const r of b.content) ages.set(r.url, r.page_age);
  let notes = '';
  for (const b of blocs) {
    if (b.type !== 'text') continue;
    const ids = new Set();
    for (const c of b.citations || []) {
      if (c.type !== 'web_search_result_location' || !urlSure(c.url)) continue;
      if (!sources.has(c.url)) sources.set(c.url, {
        id: prefixe + (sources.size + 1), titre: txt(c.title, 200) || c.url, editeur: new URL(c.url).hostname.replace(/^www\./, ''), url: c.url,
        datePublication: jour(ages.get(c.url)), dateConsultation: jourISO, ...classer(c.url)
      });
      ids.add(sources.get(c.url).id);
    }
    notes += b.text + [...ids].map((i) => ` [${i}]`).join('');
  }
  return { notes, sources: [...sources.values()] };
}

/* Un « fait » ou une « estimation » citant une source inconnue perd sa source ; un fait sans source devient une hypothèse */
function sourcer(x, ids) {
  const s = ids.has(x.source) ? x.source : null;
  let n = ['fait', 'estimation', 'hypothese', 'a-confirmer'].includes(x.nature) ? x.nature : 'hypothese';
  if (n === 'fait' && !s) n = 'hypothese';
  return { nature: n, source: n === 'fait' || n === 'estimation' ? s : null };
}

export const PLUSIEURS = 'Plusieurs pays', AILLEURS = 'Hors Afrique de l’Ouest';
/* Le pays fait foi : la zone est recalculée pour rester cohérente */
function placer(o, paysAO, zones) {
  const pays = paysAO.includes(o.pays) || o.pays === PLUSIEURS ? o.pays : AILLEURS;
  if (pays === 'Sénégal') return { pays, zone: 'Sénégal' };
  if (pays !== AILLEURS) return { pays, zone: zones[1] };
  return { pays, zone: zones.slice(2).includes(o.zone) ? o.zone : zones[zones.length - 1] };
}

export function controlerListe(brut, { sources, domaines, zones, paysAO = [], dejaVus, idRapport, quotaIA = 0 }) {
  const ids = new Map(sources.map((s) => [s.id, s]));
  const vus = new Set(dejaVus.map(norm));
  const opportunites = [];
  for (const o of tab(brut.opportunites, 20)) {
    const titre = txt(o.titre, 140);
    if (!titre || vus.has(norm(titre)) || !domaines.includes(o.domaine) || !zones.includes(o.zone)) continue;
    vus.add(norm(titre));
    const preuves = tab(o.preuves, 5).filter((p) => ids.has(p.source) && p.texte).map((p) => ({ texte: txt(p.texte, 400), source: p.source }));
    const citees = [...new Set(preuves.map((p) => p.source))].map((i) => ids.get(i));
    const editeurs = new Set(citees.map((s) => s.editeur));
    opportunites.push({
      titre, ia: o.ia === true, domaine: o.domaine, ...(paysAO.length ? placer(o, paysAO, zones) : { zone: o.zone }), resume: txt(o.resume, 600),
      verification: preuves.length ? 'partielle' : 'idee-ia',                    // « verifiee » est réservé au terrain
      confiance: editeurs.size >= 2 && citees.some((s) => s.fiabilite !== 'faible') ? 'moyenne' : 'faible',
      scores: Object.fromEntries(Object.entries(MAX).map(([k, m]) => [k, entier(o.scores?.[k], 0, m)])),
      justifications: Object.fromEntries(Object.keys(MAX).map((k) => [k, txt(o.justifications?.[k], 400)])),
      preuves
    });
  }
  if (opportunites.length < 5) throw new Error(`seulement ${opportunites.length} opportunité(s) exploitable(s) : rapport non publié.`);
  opportunites.sort((a, b) => total(b) - total(a));
  /* Quota IA : si besoin, les meilleures idées IA hors du top 10 remplacent les plus faibles des autres */
  const retenues = opportunites.slice(0, 10), reserve = opportunites.slice(10).filter((o) => o.ia);
  for (let i = retenues.length - 1; i >= 0 && reserve.length && retenues.filter((o) => o.ia).length < quotaIA; i--) {
    if (!retenues[i].ia) retenues[i] = reserve.shift();
  }
  opportunites.splice(0, opportunites.length, ...retenues.sort((a, b) => total(b) - total(a)));
  const quota = { demande: quotaIA, obtenu: opportunites.filter((o) => o.ia).length };
  opportunites.forEach((o, i) => { o.id = `${idRapport}-${i + 1}`; });
  const tendances = tab(brut.tendances, 6).filter((t) => t.titre && domaines.includes(t.domaine))
    .map((t) => ({ titre: txt(t.titre, 140), texte: txt(t.texte, 600), domaine: t.domaine, ...sourcer(t, ids) }));
  const horsSenegal = opportunites.filter((o) => o.zone === zones[1]).length;
  return { opportunites, tendances, quotaIA: quota, horsSenegal };
}

export function controlerFiche(f, o, { sources, budgetMax }) {
  const ids = new Set(sources.map((s) => s.id));
  const textes = (l, n) => tab(l, n).map((x) => txt(x, 300)).filter(Boolean);
  const postes = (l) => tab(l, 12).map((x) => ({ poste: txt(x.poste, 120), montant: entier(x.montant, 0, 1e9), ...sourcer(x, ids) })).filter((x) => x.poste);
  const h = f.hypotheses || {}, c = h.clients || {};
  const prudent = entier(c.prudent, 0, 1e5), realiste = Math.max(prudent, entier(c.realiste, 0, 1e5)), optimiste = Math.max(realiste, entier(c.optimiste, 0, 1e5));
  const cv = Number(h.coutVariable);
  const d = {
    besoin: txt(f.besoin, 800), clients: textes(f.clients, 8), concurrence: textes(f.concurrence, 8), positionnement: txt(f.positionnement, 500),
    prix: tab(f.prix, 6).map((p) => ({ offre: txt(p.offre, 140), prix: txt(p.prix, 80), ...sourcer(p, ids) })), modele: txt(f.modele, 600),
    investissement: postes(f.investissement), charges: postes(f.charges),
    hypotheses: {
      panier: entier(h.panier, 0, 1e9), coutVariable: Number.isFinite(cv) ? Math.min(Math.max(cv > 1 ? cv / 100 : cv, 0), 0.95) : 0,
      clients: { prudent, realiste, optimiste }, libellePanier: txt(h.libellePanier, 140) || 'Revenu moyen par client et par mois'
    },
    informations: [...o.preuves.map((p) => ({ ...p, nature: 'fait' })), ...tab(f.informations, 12).map((x) => ({ texte: txt(x.texte, 400), ...sourcer(x, ids) })).filter((x) => x.texte && !o.preuves.some((p) => norm(p.texte) === norm(x.texte)))],
    risques: tab(f.risques, 8).map((r) => ({ type: txt(r.type, 40), desc: txt(r.desc, 300), p: entier(r.p, 1, 3), i: entier(r.i, 1, 3), mitigation: txt(r.mitigation, 300) })),
    plan: tab(f.plan, 8).map((x) => ({ quand: txt(x.quand, 60), action: txt(x.action, 300) })),
    test: txt(f.test, 600), competences: textes(f.competences, 8), cdi: txt(f.cdi, 500)
  };
  if (!d.besoin || !d.investissement.length || !d.charges.length || !d.hypotheses.panier) return null;   // fiche inutilisable : on garde la fiche courte
  const inv = d.investissement.reduce((s, x) => s + x.montant, 0);
  if (inv > budgetMax) d.informations.push({ texte: `Investissement estimé (${inv} FCFA) supérieur à votre budget maximum (${budgetMax} FCFA) : à réduire ou à phaser.`, nature: 'a-confirmer', source: null });
  return d;
}
