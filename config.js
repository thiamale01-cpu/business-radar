/* =====================================================================
   BUSINESS RADAR – Configuration publique
   ---------------------------------------------------------------------
   ⚠️ NE JAMAIS écrire de clé API, de mot de passe ou de secret dans ce
   fichier : il est visible par tout le monde sur Internet.
   La clé Claude API est un secret GitHub (phase 5).
   La configuration Firebase (phase 3) est publique par conception :
   la sécurité vient des règles Firestore + de l'authentification.
   ===================================================================== */
window.BR_CONFIG = {
  version: '3.3.0 – Deal Hunter',
  mode: 'cloud',            // connexion obligatoire + données privées dans Firestore
  timezone: 'Africa/Dakar',
  schedule: [               // Affichage ; les vrais horaires sont dans .github/workflows
    { day: 1, label: 'Lundi – Radar international', hour: 8, minute: 0 },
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
  // Notifications : clé publique (la clé privée est un secret GitHub, jamais ici)
  vapidPublicKey: 'BG_yvtsemTaMymlG9u4a-1KzbV5xrehLpDJd9n7ee4j1R00oVN1amhtfFXaM3KhsvSIC7rRpgwdrWjDS5kWmSjs',
  quotaIA: 3,
  quotaHorsSenegal: 4,      // minimum d'opportunités dans d'autres pays d'Afrique de l'Ouest               // minimum d'opportunités IA (IA au cœur de l'offre) sur 10 par rapport
  siteUrl: 'https://thiamale01-cpu.github.io/business-radar/',
  generateUrl: 'https://github.com/thiamale01-cpu/business-radar/actions/workflows/rapport.yml',
  billingUrl: 'https://platform.claude.com/settings/billing',
  dealsUrl: 'https://github.com/thiamale01-cpu/business-radar/actions/workflows/deals.yml'
};
