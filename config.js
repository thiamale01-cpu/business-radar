/* =====================================================================
   BUSINESS RADAR – Configuration publique
   ---------------------------------------------------------------------
   ⚠️ NE JAMAIS écrire de clé API, de mot de passe ou de secret dans ce
   fichier : il est visible par tout le monde sur Internet.
   La clé Claude API sera stockée côté serveur (phase 5).
   La configuration Firebase (phase 3) est publique par conception :
   la sécurité vient des règles Firestore + de l'authentification.
   ===================================================================== */
window.BR_CONFIG = {
  version: '2.0.0 – Phase 1 (V2)',
  mode: 'local',            // 'local' = données sur ce téléphone uniquement (phase 1)
  timezone: 'Africa/Dakar',
  schedule: [               // Publications prévues (activées en phase 5)
    { day: 2, label: 'Mardi',    hour: 8, minute: 0 },
    { day: 5, label: 'Vendredi', hour: 8, minute: 0 }
  ],
  firebase: null,           // Phase 3 : collez ici la configuration Firebase
  generateEndpoint: ''      // Phase 5 : adresse du service de génération (côté serveur)
};
