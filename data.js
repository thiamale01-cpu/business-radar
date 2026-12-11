/* =====================================================================
   BUSINESS RADAR – Données V2 (DÉMONSTRATION)
   ---------------------------------------------------------------------
   RÈGLE FONDAMENTALE : une idée générée par l'IA n'est jamais présentée
   comme une opportunité vérifiée. Chaque information porte une nature :
     • fait        → appuyé par une source consultable et datée
     • estimation  → ordre de grandeur issu d'une source ou d'un calcul
     • hypothese   → supposition de travail, à valider sur le terrain
   Statut de vérification d'une opportunité :
     • idee-ia     → idée générée, aucune vérification terrain
     • partielle   → certains faits sourcés, le reste à confirmer
     • verifiee    → besoin et prix confirmés (enquête, clients)
   Les sources ci-dessous sont réelles et ont été consultées le
   29/11/2026. Les chiffres financiers restent des hypothèses.
   ===================================================================== */
window.BR_DATA = {
  domaines: [
    'Intelligence artificielle et automatisation', 'Services aux entreprises', 'Agriculture et agroalimentaire',
    'Énergie et solaire', 'Immobilier et construction', 'Commerce et distribution', 'Formation professionnelle',
    'Logistique et transport', 'Santé et services', 'Industrie et maintenance', 'Import-export'
  ],
  // Pays d'Afrique de l'Ouest couverts (CEDEAO, UEMOA, Mauritanie)
  paysAO: ['Sénégal', 'Côte d’Ivoire', 'Mali', 'Burkina Faso', 'Guinée', 'Bénin', 'Togo', 'Niger', 'Ghana', 'Nigeria', 'Mauritanie', 'Gambie', 'Guinée-Bissau', 'Cap-Vert', 'Liberia', 'Sierra Leone'],
  zones: ['Sénégal', "Afrique de l'Ouest", 'Afrique centrale', 'International (accessible depuis le Sénégal)'],
  /* Radar international (le lundi) : mêmes champs de score, grille du Global Tech Opportunity Radar */
  criteresInternational: {
    demande: ['Potentiel commercial au Sénégal', 25],
    rentabilite: ['Facilité de reproduction avec l’IA', 20],
    facilite: ['Faible investissement initial', 15],
    concurrence: ['Rapidité de lancement', 15],
    croissance: ['Expansion africaine', 15],
    adequation: ['Avantage concurrentiel', 10]
  },

  /* ---------- Registre des sources (consultables et datées) ---------- */
  sources: [
    { id: 'S1', titre: 'Sénégal : des conventions de financement signées entre le 3FPT et des organisations patronales', editeur: 'AllAfrica', url: 'https://fr.allafrica.com/stories/202607160216.html', datePublication: '2026-07-15', dateConsultation: '2026-11-29', type: 'Presse', fiabilite: 'moyenne' },
    { id: 'S2', titre: 'Le 3FPT lance la plateforme « formation catalogue » pour les entreprises', editeur: 'AllAfrica', url: 'https://fr.allafrica.com/stories/202603110416.html', datePublication: '2026-03-11', dateConsultation: '2026-11-29', type: 'Presse', fiabilite: 'moyenne' },
    { id: 'S3', titre: "Créer son entreprise via l'APIX au Sénégal : étapes, coûts, délais (2026)", editeur: 'Kolonell (blog commercial)', url: 'https://kolonell.com/fr/blog/creer-entreprise-apix-senegal-etapes-couts-delais-2026', datePublication: null, dateConsultation: '2026-11-29', type: 'Source commerciale', fiabilite: 'faible' },
    { id: 'S4', titre: 'Fiche du Fonds de financement de la formation professionnelle et technique (3FPT)', editeur: 'UNESCO-UNEVOC', url: 'https://connect.unevoc.unesco.org/home/Explore+the+UNEVOC+Network/lang=en/centre=3066', datePublication: null, dateConsultation: '2026-11-29', type: 'Institutionnel', fiabilite: 'moyenne' }
  ],

  reports: [
    {
      id: 'demo-2',
      titre: 'Rapport de démonstration n°2',
      date: '2026-11-27T08:00:00Z',
      demo: true,
      top3: ['ia-pratique', 'gmao-pme', 'maint-groupes'],
      tendances: [
        { titre: 'Financement de la formation en entreprise', texte: "Le 3FPT a signé en juillet 2026 des conventions avec des organisations patronales pour financer 11 actions de formation (911 professionnels, 36 entreprises), avec une prise en charge annoncée à près de 90 %.", nature: 'fait', source: 'S1', domaine: 'Formation professionnelle' },
        { titre: 'Accès simplifié aux financements de formation', texte: "Le 3FPT a lancé en mars 2026 une offre « formation catalogue » destinée aux entreprises.", nature: 'fait', source: 'S2', domaine: 'Formation professionnelle' },
        { titre: 'Formalisation rapide des petites entreprises', texte: "Selon une source commerciale, la création d'une SUARL via l'APIX prendrait 24 à 72 heures pour 25 000 à 100 000 FCFA de frais. À confirmer auprès de l'APIX.", nature: 'estimation', source: 'S3', domaine: 'Services aux entreprises' },
        { titre: "Adoption de l'IA par les PME", texte: "Intérêt supposé des PME pour des usages concrets de l'IA. Aucune étude sénégalaise trouvée pour l'instant.", nature: 'hypothese', source: null, domaine: 'Intelligence artificielle et automatisation' }
      ],
      opportunites: [
        /* ============================================================ */
        {
          id: 'ia-pratique',
          titre: 'Ateliers « IA pratique » en entreprise + accompagnement mensuel',
          domaine: 'Formation professionnelle', domaine2: 'Intelligence artificielle et automatisation', zone: 'Sénégal',
          verification: 'partielle', confiance: 'moyenne',
          resume: "Former les équipes de PME et d'organisations à utiliser l'IA sur leurs tâches réelles (rédaction, synthèse, tableaux, procédures), puis les accompagner par abonnement.",
          scores: { demande: 18, rentabilite: 14, facilite: 12, concurrence: 9, croissance: 12, adequation: 9 },
          justifications: {
            demande: "Un dispositif public finance la formation continue des entreprises (fait, S1, S2). La demande spécifique pour l'IA n'est pas mesurée (hypothèse).",
            rentabilite: 'Marge élevée car peu de coûts variables, mais revenus limités par votre temps disponible (hypothèse).',
            facilite: 'Investissement faible ; démarrage possible avec un ordinateur et un vidéoprojecteur.',
            concurrence: "Offre facile à copier ; cabinets de formation et freelances déjà présents (hypothèse, non cartographiée).",
            croissance: 'Extension possible par métier et vers l\'Afrique de l\'Ouest francophone.',
            adequation: 'Compatible avec votre budget, votre profil technique et un CDI (ateliers le samedi).'
          },
          detail: {
            besoin: "Beaucoup d'équipes entendent parler de l'IA sans savoir l'appliquer à leurs documents et procédures. Constat à valider par 15 entretiens.",
            clients: ['PME de services (cabinets, agences, transitaires)', 'Directions RH et formation', 'Écoles privées et instituts', 'ONG et projets (suivi-évaluation)'],
            concurrence: ['Formations en ligne internationales, peu contextualisées', 'Cabinets de formation généralistes', 'Freelances proposant des masterclass grand public'],
            positionnement: "Ateliers en intra-entreprise sur les documents réels du client, avec livrables réutilisables et suivi mensuel.",
            prix: [
              { offre: 'Atelier intra 1 jour (≤ 12 personnes)', prix: '350 000 FCFA', nature: 'hypothese' },
              { offre: 'Abonnement accompagnement mensuel', prix: '75 000 FCFA / mois', nature: 'hypothese' },
              { offre: 'Conférence de sensibilisation (2 h)', prix: '150 000 FCFA', nature: 'hypothese' }
            ],
            modele: 'Ateliers ponctuels (trésorerie) + abonnements (revenus récurrents). Le revenu moyen ci-dessous lisse les deux.',
            investissement: [
              { poste: 'Vidéoprojecteur portable', montant: 250000, nature: 'hypothese' },
              { poste: 'Supports pédagogiques et cas pratiques', montant: 150000, nature: 'hypothese' },
              { poste: 'Abonnements outils IA (3 mois)', montant: 100000, nature: 'hypothese' },
              { poste: 'Communication (LinkedIn, plaquette)', montant: 150000, nature: 'hypothese' },
              { poste: 'Création SUARL via APIX (frais)', montant: 100000, nature: 'estimation', source: 'S3' }
            ],
            charges: [
              { poste: 'Outils IA et logiciels', montant: 35000, nature: 'hypothese' },
              { poste: 'Internet et téléphone', montant: 20000, nature: 'hypothese' },
              { poste: 'Communication', montant: 40000, nature: 'hypothese' },
              { poste: 'Déplacements', montant: 25000, nature: 'hypothese' }
            ],
            hypotheses: { panier: 120000, coutVariable: 0.15, clients: { prudent: 1, realiste: 3, optimiste: 5 }, libellePanier: 'Revenu moyen par client actif et par mois' },
            informations: [
              { texte: "Le 3FPT finance la formation des travailleurs des entreprises.", nature: 'fait', source: 'S4' },
              { texte: "Conventions 3FPT – patronat de juillet 2026 : 11 actions, 911 professionnels, 36 entreprises, prise en charge à près de 90 %.", nature: 'fait', source: 'S1' },
              { texte: "Offre « formation catalogue » du 3FPT pour les entreprises, lancée en mars 2026.", nature: 'fait', source: 'S2' },
              { texte: "Frais de création d'une SUARL : 25 000 à 100 000 FCFA (source commerciale, chiffres variables).", nature: 'estimation', source: 'S3' },
              { texte: 'Prix de vente, revenu moyen et nombre de clients.', nature: 'hypothese' },
              { texte: "Conditions pour qu'un prestataire indépendant soit éligible aux financements du 3FPT.", nature: 'a-confirmer' },
              { texte: 'Clauses d’exclusivité de votre contrat de travail.', nature: 'a-confirmer' }
            ],
            risques: [
              { type: 'Commercial', desc: 'Les entreprises reportent la formation.', p: 2, i: 2, mitigation: "Conférence courte à prix réduit pour déclencher l'atelier." },
              { type: 'Financier', desc: 'Paiements tardifs des grandes structures.', p: 2, i: 2, mitigation: 'Acompte de 50 % à la commande.' },
              { type: 'Opérationnel', desc: 'Activité dépendante de votre temps personnel.', p: 3, i: 2, mitigation: 'Ateliers le samedi ; former un co-animateur.' },
              { type: 'Réglementaire', desc: "Clause d'exclusivité possible dans votre contrat de travail.", p: 1, i: 3, mitigation: 'Relire le contrat avant de démarrer.' },
              { type: 'Concurrentiel', desc: 'Offre facile à copier.', p: 2, i: 2, mitigation: 'Spécialiser par métier et accumuler des références.' }
            ],
            plan: [
              { quand: 'Semaines 1-2', action: 'Construire un atelier type sur 3 cas concrets.' },
              { quand: 'Semaines 3-4', action: 'Session pilote à prix réduit dans 1 structure de votre réseau.' },
              { quand: 'Mois 2', action: 'Contacter 20 décideurs ; se renseigner sur la « formation catalogue » du 3FPT.' },
              { quand: 'Mois 3', action: 'Objectif : 2 ateliers payants et 1 abonnement.' }
            ],
            test: 'Budget test : 200 000 FCFA. Une conférence de 2 h dans une structure de votre réseau. Succès si 1 atelier payant est commandé en 6 semaines.',
            competences: ['Usage pratique des outils IA', 'Animation de groupe', 'Prospection B2B'],
            cdi: 'Ateliers le samedi ou sur congés ; prospection le soir ; suivi des abonnements en visio courte.'
          }
        },
        /* ============================================================ */
        {
          id: 'gmao-pme',
          titre: 'GMAO légère et digitalisation de la maintenance pour PME industrielles',
          domaine: 'Industrie et maintenance', domaine2: 'Intelligence artificielle et automatisation', zone: 'Sénégal',
          verification: 'idee-ia', confiance: 'faible',
          resume: "Outil simple de gestion de la maintenance (équipements, interventions, pannes, indicateurs) avec mise en place et formation, facturé par abonnement.",
          scores: { demande: 15, rentabilite: 15, facilite: 9, concurrence: 10, croissance: 13, adequation: 9 },
          justifications: {
            demande: "Besoin supposé : suivi papier ou Excel dans les petites unités. Aucune donnée sur le nombre de PME concernées (hypothèse).",
            rentabilite: 'Abonnement récurrent avec très peu de coûts variables (hypothèse).',
            facilite: "Demande un outil fiable et un support ; cycle de vente B2B long.",
            concurrence: "GMAO internationales existantes, mais en devises et souvent en anglais (à vérifier).",
            croissance: 'Duplicable dans plusieurs secteurs et pays.',
            adequation: 'Correspond directement à votre expertise maintenance et à votre outil SARA.'
          },
          detail: {
            besoin: "Dans beaucoup de petites unités, la maintenance est suivie sur papier ou Excel : historique perdu, pannes répétitives, aucun indicateur. Constat à valider par visites.",
            clients: ['Unités agroalimentaires', 'Imprimeries et plasturgie', 'Cliniques (équipements biomédicaux)', 'Gestionnaires d’immeubles'],
            concurrence: ['GMAO internationales en ligne', 'Fichiers Excel internes', 'Intégrateurs ERP'],
            positionnement: 'Outil en français, utilisable avec une connexion faible, mis en place en 2 semaines par un professionnel de la maintenance.',
            prix: [
              { offre: 'Mise en place (inventaire, paramétrage, formation)', prix: '350 000 FCFA', nature: 'hypothese' },
              { offre: 'Abonnement outil + support', prix: '50 000 FCFA / mois', nature: 'hypothese' }
            ],
            modele: 'Abonnement mensuel + frais de mise en place (lissés sur 12 mois ci-dessous).',
            investissement: [
              { poste: "Finalisation de l'outil", montant: 600000, nature: 'hypothese' },
              { poste: 'Hébergement et nom de domaine (1 an)', montant: 60000, nature: 'hypothese' },
              { poste: 'Démonstrateur et supports', montant: 200000, nature: 'hypothese' },
              { poste: 'Création SUARL via APIX (frais)', montant: 100000, nature: 'estimation', source: 'S3' },
              { poste: 'Trésorerie de démarrage', montant: 300000, nature: 'hypothese' }
            ],
            charges: [
              { poste: 'Hébergement et outils', montant: 25000, nature: 'hypothese' },
              { poste: 'Support technique freelance', montant: 75000, nature: 'hypothese' },
              { poste: 'Communication', montant: 40000, nature: 'hypothese' },
              { poste: 'Internet et téléphone', montant: 20000, nature: 'hypothese' }
            ],
            hypotheses: { panier: 60000, coutVariable: 0.10, clients: { prudent: 2, realiste: 5, optimiste: 10 }, libellePanier: 'Revenu moyen par client et par mois' },
            informations: [
              { texte: "Frais de création d'une SUARL : 25 000 à 100 000 FCFA (source commerciale).", nature: 'estimation', source: 'S3' },
              { texte: 'Prix, nombre de clients, coûts de développement et de support.', nature: 'hypothese' },
              { texte: 'Nombre de PME industrielles cibles à Dakar et Thiès.', nature: 'a-confirmer' },
              { texte: 'Prix des GMAO concurrentes et disposition à payer un abonnement.', nature: 'a-confirmer' }
            ],
            risques: [
              { type: 'Commercial', desc: 'Cycle de décision long.', p: 3, i: 2, mitigation: 'Diagnostic gratuit chiffrant le coût des arrêts.' },
              { type: 'Financier', desc: 'Résiliations après la première année.', p: 2, i: 2, mitigation: 'Rapport mensuel démontrant la valeur.' },
              { type: 'Opérationnel', desc: 'Bugs ou perte de données.', p: 2, i: 3, mitigation: 'Sauvegardes automatiques et support réactif.' },
              { type: 'Réglementaire', desc: 'Protection des données clients.', p: 1, i: 2, mitigation: 'Contrat de service avec clauses de confidentialité.' },
              { type: 'Concurrentiel', desc: 'Offres internationales moins chères.', p: 2, i: 2, mitigation: 'Accompagnement terrain en français.' }
            ],
            plan: [
              { quand: 'Semaines 1-2', action: 'Visiter 5 PME pour observer leur suivi actuel.' },
              { quand: 'Semaines 3-6', action: 'Adapter votre outil à 1 client pilote.' },
              { quand: 'Mois 2-3', action: 'Mesurer avant/après et rédiger une étude de cas.' },
              { quand: 'Mois 4-6', action: 'Objectif : 5 clients abonnés.' }
            ],
            test: 'Budget test : 300 000 FCFA. 1 client pilote équipé pendant 2 mois. Succès si le client paie l’abonnement au 3e mois.',
            competences: ['Expertise maintenance', 'Développement web ou partenaire', 'Vente B2B technique'],
            cdi: 'Mise en place le week-end ; support asynchrone ; visites sur congés.'
          }
        },
        /* ============================================================ */
        {
          id: 'maint-groupes',
          titre: 'Contrats de maintenance préventive des groupes électrogènes et onduleurs',
          domaine: 'Énergie et solaire', domaine2: 'Industrie et maintenance', zone: 'Sénégal',
          verification: 'idee-ia', confiance: 'faible',
          resume: 'Entretien planifié par contrat mensuel des groupes électrogènes et onduleurs des PME, cliniques et écoles, avec rapport numérique après chaque visite.',
          scores: { demande: 20, rentabilite: 13, facilite: 10, concurrence: 8, croissance: 11, adequation: 7 },
          justifications: {
            demande: 'Équipements de secours répandus et souvent entretenus après la panne (hypothèse, non mesurée).',
            rentabilite: 'Marge réduite par la rémunération du technicien et les pièces (hypothèse).',
            facilite: 'Nécessite un technicien qualifié, de l’outillage et un moyen de déplacement.',
            concurrence: 'Nombreux techniciens indépendants à bas prix (hypothèse).',
            croissance: 'Extension possible vers le solaire et la climatisation.',
            adequation: 'Proche de votre formation, mais urgences en journée difficiles avec un CDI.'
          },
          detail: {
            besoin: 'Les équipements de secours sont souvent entretenus seulement après une panne. Constat à valider par enquête.',
            clients: ['Cliniques et cabinets médicaux', 'Écoles privées', 'Boulangeries et commerces alimentaires', 'Hôtels et résidences'],
            concurrence: ['Techniciens indépendants', 'Distributeurs de groupes (SAV)', 'Sociétés de facility management'],
            positionnement: 'Contrat simple pour petits parcs, visites planifiées, rapport photo, délai d’intervention garanti.',
            prix: [
              { offre: 'Contrat 1 groupe ≤ 30 kVA', prix: '35 000 FCFA / mois', nature: 'hypothese' },
              { offre: 'Contrat onduleurs (≤ 5 unités)', prix: '20 000 FCFA / mois', nature: 'hypothese' }
            ],
            modele: 'Abonnement mensuel + marge sur pièces + interventions ponctuelles.',
            investissement: [
              { poste: 'Outillage et appareils de mesure', montant: 450000, nature: 'hypothese' },
              { poste: 'Équipements de protection', montant: 100000, nature: 'hypothese' },
              { poste: 'Stock initial de consommables', montant: 300000, nature: 'hypothese' },
              { poste: 'Moto d’intervention d’occasion', montant: 700000, nature: 'hypothese' },
              { poste: 'Création SUARL via APIX (frais)', montant: 100000, nature: 'estimation', source: 'S3' },
              { poste: 'Trésorerie de démarrage', montant: 500000, nature: 'hypothese' }
            ],
            charges: [
              { poste: 'Rémunération technicien', montant: 200000, nature: 'hypothese' },
              { poste: 'Carburant et déplacements', montant: 60000, nature: 'hypothese' },
              { poste: 'Assurance responsabilité civile', montant: 25000, nature: 'hypothese' },
              { poste: 'Téléphone, internet, divers', montant: 55000, nature: 'hypothese' }
            ],
            hypotheses: { panier: 40000, coutVariable: 0.30, clients: { prudent: 8, realiste: 18, optimiste: 25 }, libellePanier: 'Revenu moyen par client et par mois' },
            informations: [
              { texte: "Frais de création d'une SUARL : 25 000 à 100 000 FCFA (source commerciale).", nature: 'estimation', source: 'S3' },
              { texte: 'Prix des contrats, nombre de clients, coûts.', nature: 'hypothese' },
              { texte: 'Taille du parc de groupes dans les PME ciblées et tarifs des concurrents.', nature: 'a-confirmer' },
              { texte: 'Coût de l’assurance RC pro et exigences d’habilitation électrique.', nature: 'a-confirmer' }
            ],
            risques: [
              { type: 'Commercial', desc: 'Clients habitués à appeler seulement en cas de panne.', p: 2, i: 3, mitigation: 'Diagnostic initial gratuit.' },
              { type: 'Financier', desc: 'Retards de paiement.', p: 3, i: 2, mitigation: 'Paiement trimestriel d’avance ; paiement mobile.' },
              { type: 'Opérationnel', desc: 'Dépendance à un seul technicien.', p: 2, i: 3, mitigation: 'Check-lists, rapport photo, technicien de réserve.' },
              { type: 'Réglementaire', desc: 'Responsabilité en cas d’incident électrique.', p: 1, i: 3, mitigation: 'Assurance RC pro et habilitation.' },
              { type: 'Concurrentiel', desc: 'Techniciens informels moins chers.', p: 3, i: 2, mitigation: 'Vendre la fiabilité et la traçabilité.' }
            ],
            plan: [
              { quand: 'Semaines 1-2', action: 'Interroger 20 cibles sur leurs pannes et dépenses.' },
              { quand: 'Semaines 3-4', action: 'Trouver un technicien payé à la mission ; préparer check-list et rapport.' },
              { quand: 'Mois 2', action: '5 diagnostics ; 2 à 3 contrats pilotes.' },
              { quand: 'Mois 3-6', action: 'Créer la structure, acheter l’outillage, viser 10 contrats.' }
            ],
            test: 'Budget test : 300 000 FCFA. 5 diagnostics à prix réduit. Succès si 2 contrats sont signés en 6 semaines.',
            competences: ['Électrotechnique', 'Technicien groupes électrogènes', 'Vente B2B'],
            cdi: 'Visites faites par le technicien ; vous gérez prospection, validation des rapports et facturation.'
          }
        },
        /* ============ Fiches courtes (analyse détaillée à générer) ============ */
        { id: 'audit-energie', titre: "Audit et réduction de la facture d'électricité des commerces et PME", domaine: 'Énergie et solaire', zone: 'Sénégal', verification: 'idee-ia', confiance: 'faible', resume: "Analyse des factures et des usages, puis plan d'économies, rémunéré au forfait ou au pourcentage des économies.", scores: { demande: 18, rentabilite: 13, facilite: 10, concurrence: 9, croissance: 10, adequation: 7 }, justification: "Besoin supposé fort lié au coût de l'énergie ; aucune donnée tarifaire collectée." },
        { id: 'biomedical', titre: 'Maintenance biomédicale par contrat pour cliniques et cabinets privés', domaine: 'Santé et services', domaine2: 'Industrie et maintenance', zone: 'Sénégal', verification: 'idee-ia', confiance: 'faible', resume: 'Entretien préventif et suivi des équipements médicaux courants (autoclaves, moniteurs, climatisation des blocs) par contrat.', scores: { demande: 17, rentabilite: 13, facilite: 8, concurrence: 10, croissance: 11, adequation: 8 }, justification: 'Proche de votre expertise maintenance ; exigences réglementaires à vérifier.' },
        { id: 'clim-contrats', titre: 'Contrats d’entretien de climatiseurs pour bureaux et cliniques', domaine: 'Industrie et maintenance', zone: 'Sénégal', verification: 'idee-ia', confiance: 'faible', resume: 'Nettoyage, contrôle et dépannage planifiés par contrat annuel, avec suivi numérique de chaque appareil.', scores: { demande: 19, rentabilite: 11, facilite: 11, concurrence: 7, croissance: 9, adequation: 7 }, justification: 'Demande probable mais marché très concurrentiel (hypothèse).' },
        { id: 'appels-offres', titre: "Montage de dossiers d'appels d'offres pour PME", domaine: 'Services aux entreprises', zone: "Afrique de l'Ouest", verification: 'idee-ia', confiance: 'faible', resume: "Veille des appels d'offres et préparation des dossiers pour des PME sans service dédié.", scores: { demande: 16, rentabilite: 11, facilite: 11, concurrence: 9, croissance: 8, adequation: 8 }, justification: 'Travail réalisable à distance, en soirée ; rémunération variable.' },
        { id: 'kpi-pme', titre: 'Tableaux de bord de performance (KPI) pour PME de services', domaine: 'Services aux entreprises', zone: 'Sénégal', verification: 'idee-ia', confiance: 'faible', resume: 'Tableaux de bord mensuels à partir des fichiers existants, avec revue mensuelle.', scores: { demande: 13, rentabilite: 11, facilite: 10, concurrence: 10, croissance: 11, adequation: 8 }, justification: 'Valorise votre expérience des indicateurs ; besoin à démontrer.' },
        { id: 'annotation-ia', titre: 'Préparation et annotation de données pour projets IA, à distance', domaine: 'Intelligence artificielle et automatisation', zone: 'International (accessible depuis le Sénégal)', verification: 'idee-ia', confiance: 'faible', resume: 'Équipe locale qui prépare et annote des données (textes en français et langues locales, documents) pour des clients étrangers.', scores: { demande: 14, rentabilite: 11, facilite: 11, concurrence: 7, croissance: 12, adequation: 8 }, justification: 'Marché mondial très concurrentiel ; avantage possible sur le wolof et le français (hypothèse).' },
        { id: 'btp-metre', titre: 'Métré et devis rapides pour petits chantiers et extensions', domaine: 'Immobilier et construction', zone: 'Sénégal', verification: 'idee-ia', confiance: 'faible', resume: 'Estimation des quantités et du coût des matériaux pour particuliers qui construisent par étapes.', scores: { demande: 15, rentabilite: 11, facilite: 11, concurrence: 9, croissance: 9, adequation: 8 }, justification: 'Autoconstruction supposée répandue ; nécessite un partenaire technicien du bâtiment.' },
        { id: 'sechage-solaire', titre: 'Séchage solaire et conditionnement de fruits pour circuits courts et export', domaine: 'Agriculture et agroalimentaire', domaine2: 'Import-export', zone: 'Sénégal', verification: 'idee-ia', confiance: 'faible', resume: 'Transformer une partie des fruits invendus en produits séchés, vendus localement puis à l’export.', scores: { demande: 15, rentabilite: 12, facilite: 8, concurrence: 10, croissance: 12, adequation: 5 }, justification: 'Saisonnalité, normes sanitaires et logistique à étudier ; présence terrain difficile avec un CDI.' },
        { id: 'flotte-motos', titre: 'Maintenance préventive par abonnement pour flottes de motos de livraison', domaine: 'Logistique et transport', zone: 'Sénégal', verification: 'idee-ia', confiance: 'faible', resume: 'Entretien planifié et suivi des pannes pour sociétés de livraison et de coursiers.', scores: { demande: 16, rentabilite: 11, facilite: 8, concurrence: 9, croissance: 11, adequation: 6 }, justification: 'Nécessite un atelier et un mécanicien ; demande à mesurer.' },
        { id: 'pieces-groupees', titre: 'Approvisionnement groupé en pièces de rechange industrielles pour PME', domaine: 'Commerce et distribution', domaine2: 'Import-export', zone: "Afrique de l'Ouest", verification: 'idee-ia', confiance: 'faible', resume: 'Regrouper les commandes de pièces de plusieurs PME pour réduire les délais et les coûts d’importation.', scores: { demande: 14, rentabilite: 12, facilite: 9, concurrence: 9, croissance: 10, adequation: 7 }, justification: 'Besoin de trésorerie et de fournisseurs fiables ; marges à vérifier.' },
        { id: 'archivage', titre: 'Numérisation et archivage des documents RH et comptables des PME', domaine: 'Services aux entreprises', zone: 'Sénégal', verification: 'idee-ia', confiance: 'faible', resume: 'Numérisation, classement et accès sécurisé aux archives, avec abonnement.', scores: { demande: 14, rentabilite: 9, facilite: 11, concurrence: 10, croissance: 8, adequation: 7 }, justification: 'Facile à lancer ; faible valeur perçue (hypothèse).' }
      ]
    },
    {
      id: 'demo-1',
      titre: 'Rapport de démonstration n°1',
      date: '2026-11-24T08:00:00Z',
      demo: true,
      top3: ['clim-contrats-old', 'audit-energie-old', 'traiteur-b2b'],
      tendances: [],
      opportunites: [
        { id: 'clim-contrats-old', titre: 'Contrats d’entretien de climatiseurs pour bureaux et cliniques', domaine: 'Industrie et maintenance', zone: 'Sénégal', verification: 'idee-ia', confiance: 'faible', resume: 'Version présentée dans le rapport n°1.', scores: { demande: 19, rentabilite: 11, facilite: 11, concurrence: 7, croissance: 9, adequation: 7 }, justification: 'Voir rapport n°2.' },
        { id: 'audit-energie-old', titre: "Audit et réduction de la facture d'électricité des commerces et PME", domaine: 'Énergie et solaire', zone: 'Sénégal', verification: 'idee-ia', confiance: 'faible', resume: 'Version présentée dans le rapport n°1.', scores: { demande: 18, rentabilite: 12, facilite: 10, concurrence: 9, croissance: 10, adequation: 7 }, justification: 'Voir rapport n°2.' },
        { id: 'traiteur-b2b', titre: 'Repas livrés en entreprise par abonnement', domaine: 'Commerce et distribution', zone: 'Sénégal', verification: 'idee-ia', confiance: 'faible', resume: 'Abonnement de repas pour les employés de bureaux sans cantine.', scores: { demande: 17, rentabilite: 10, facilite: 9, concurrence: 7, croissance: 9, adequation: 5 }, justification: 'Logistique quotidienne lourde, peu compatible avec un CDI.' }
      ]
    }
  ]
};
