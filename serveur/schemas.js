/* BUSINESS RADAR – Format imposé à Claude (sorties JSON structurées). */
export const MAX = { demande: 25, rentabilite: 20, facilite: 15, concurrence: 15, croissance: 15, adequation: 10 };

const B = { type: 'boolean' }, T = { type: 'string' }, N = { type: 'number' }, I = { type: 'integer' };
const choix = (l) => ({ type: 'string', enum: l });
const liste = (items) => ({ type: 'array', items });
const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const parCritere = (t) => obj(Object.fromEntries(Object.keys(MAX).map((k) => [k, t])));
const nature = choix(['fait', 'estimation', 'hypothese', 'a-confirmer']);
const info = obj({ texte: T, nature, source: T });
const poste = obj({ poste: T, montant: I, nature, source: T });

/* Étape 2 : la liste des 10 opportunités */
export const schemaListe = (domaines, zones, pays) => obj({
  tendances: liste(obj({ titre: T, texte: T, nature, source: T, domaine: choix(domaines) })),
  opportunites: liste(obj({
    titre: T, ia: B, domaine: choix(domaines), zone: choix(zones), pays: choix(pays), resume: T,
    scores: parCritere(I), justifications: parCritere(T),
    preuves: liste(obj({ texte: T, source: T }))
  }))
});

/* Radar international : même liste, chaque opportunité indique l'innovation étrangère qui l'inspire */
export const schemaListeInternational = (domaines, zones, pays) => {
  const s = schemaListe(domaines, zones, pays);
  const item = s.properties.opportunites.items;
  item.properties.inspiration = obj({ nom: T, entreprise: T, pays: T, description: T, source: T });
  item.required = Object.keys(item.properties);
  return s;
};

/* Étape 3 : la fiche complète des 3 meilleures */
export const schemaFiches = obj({
  fiches: liste(obj({
    numero: I, besoin: T, clients: liste(T), concurrence: liste(T), positionnement: T,
    prix: liste(obj({ offre: T, prix: T, nature, source: T })), modele: T,
    investissement: liste(poste), charges: liste(poste),
    hypotheses: obj({ panier: I, coutVariable: N, clients: obj({ prudent: I, realiste: I, optimiste: I }), libellePanier: T }),
    informations: liste(info),
    risques: liste(obj({ type: choix(['Commercial', 'Financier', 'Opérationnel', 'Réglementaire', 'Concurrentiel']), desc: T, p: I, i: I, mitigation: T })),
    plan: liste(obj({ quand: T, action: T })), test: T, competences: liste(T), cdi: T
  }))
});
