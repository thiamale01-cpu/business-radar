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
  version: '2.1.0 – Phase 3',
  mode: 'cloud',            // connexion obligatoire + données privées dans Firestore
  timezone: 'Africa/Dakar',
  schedule: [               // Publications prévues (activées en phase 5)
    { day: 2, label: 'Mardi',    hour: 8, minute: 0 },
    { day: 5, label: 'Vendredi', hour: 8, minute: 0 }
  ],
  // Configuration Firebase (publique par conception : ce n'est PAS un secret).
  // La sécurité repose sur la connexion obligatoire et les règles Firestore.
  firebase: {
    apiKey: 'AIzaSyD7hboHa2Ck19LO33bilQ9V9QNXkT2OOsA',
    authDomain: 'business-radar-46bca.firebaseapp.com',
    projectId: 'business-radar-46bca',
    storageBucket: 'business-radar-46bca.firebasestorage.app',
    messagingSenderId: '704706638079',
    appId: '1:704706638079:web:3cb3e2f076d998124a1cca'
  },
  generateEndpoint: ''      // Phase 5 : adresse du service de génération (côté serveur)
};
