# BUSINESS RADAR – Version 3.3 (Deal Hunter)

Application web mobile (PWA) de veille d'opportunités business, Sénégal et Afrique.

## Fichiers (tous au même niveau, prêts pour GitHub Pages)

| Fichier | Rôle |
|---|---|
| index.html | Page principale |
| style.css | Apparence |
| config.js | Réglages publics (jamais de clé API) |
| data.js | Rapports et sources (démonstration) |
| store.js | Stockage des favoris, projets, journal |
| finance.js | Calculs financiers |
| app.js | Écrans et navigation |
| dealcalc.js | Deal Hunter : calculs financiers, note sur 100, capital et stock (partagé avec le serveur) |
| deals-ui.js | Onglet Deals : radar, fiche d'annonce, stock et capital, historique, paramètres |
| charts.js | Graphiques de l'application (SVG, sans bibliothèque) |
| pdf.js | Export d'un rapport en PDF, créé sur l'appareil |
| jspdf.min.js | Bibliothèque jsPDF 4.2.1 (licence MIT, voir jspdf-LICENSE.txt) |
| fonts/ | Polices Inter et Manrope (licence OFL, voir fonts/OFL-*.txt) |
| notif.js | Activation des notifications sur l'appareil |
| sw.js | Fonctionnement hors ligne, réception des notifications |
| serveur/ | Génération des rapports et envoi des notifications (lancés par GitHub, pas par l'app) |
| .github/workflows/ | Horaires d'envoi : mardi et vendredi matin |
| manifest.webmanifest | Installation sur iPhone |
| *.png | Icônes |

## Les 5 modules (V2)

| Onglet | Contenu |
|---|---|
| **Accueil** | Prochain rapport, indicateurs, fiabilité du rapport, tendances, Top 3, portefeuille de projets |
| **Opportunités** | Détection, classement sur 100, filtres par domaine (11) et zone (4), fiche détaillée : synthèse, marché, finance, risques, plan |
| **Simulateur** | Business plan et rentabilité, 3 scénarios, besoin de financement, copie du business plan |
| **Projets** | Portefeuille à 7 statuts : Nouvelle idée → À analyser → Étude en cours → Validé → En préparation → Lancé / Abandonné |
| **Plus** | Tendances, sources, notifications, favoris, historique, analyses, paramètres |

## Score sur 100

Demande 25 · Rentabilité 20 · Facilité de lancement 15 · Concurrence 15 (15 = faible concurrence) · Croissance 15 · Adéquation avec les moyens 10.
Chaque critère a une justification. Chaque opportunité a un **niveau de confiance** (faible, moyenne, élevée) et un **statut de vérification**.

## Règle fondamentale

Une idée générée par l'IA n'est jamais présentée comme vérifiée :
- `idee-ia` : aucune vérification → bandeau orange « Idée générée par l'IA – non vérifiée »
- `partielle` : certains faits sourcés
- `verifiee` : besoin et prix confirmés sur le terrain

Chaque information porte une nature : **Fait sourcé** (avec lien vers une source datée), **Estimation**, **Hypothèse**, **À confirmer**.
Une opportunité n'est « exceptionnelle » que si score ≥ seuil (85 par défaut), confiance au moins moyenne ET vérification au moins partielle.


## Contenu de chaque rapport (depuis le 10/12/2026)

- **Au moins 3 opportunités IA sur 10** : l'IA est au cœur de l'offre vendue (champ `ia`, badge 🤖 IA, filtre « 🤖 IA »). Si Claude en propose trop peu, les meilleures idées IA hors du top 10 remplacent les plus faibles ; sinon le manque est signalé dans le journal GitHub.
- **Toute l'Afrique de l'Ouest** : au moins 4 opportunités hors Sénégal (Côte d'Ivoire, Mali, Burkina Faso, Guinée, Bénin, Togo, Niger, Ghana, Nigeria, Mauritanie, etc.), avec le pays indiqué (champ `pays`, badge 📍, filtre par pays).
- Réglages : `quotaIA` et `quotaHorsSenegal` dans config.js ; liste des pays dans data.js (`paysAO`).

## Radar international (le lundi, depuis le 11/12/2026)

Chaque lundi vers 06h13 (Dakar), un troisième rapport suit la méthode du « Global Tech Opportunity Radar » : innovations déjà commercialisées en Amérique et en Asie (États-Unis, Canada, Mexique, Brésil, Chine, Inde, Japon, Corée du Sud, Singapour, Indonésie, Vietnam), peu connues en Afrique francophone, et reproductibles au Sénégal avec l'IA pour moins que le « test maxi » des paramètres (500 000 FCFA par défaut).

- 10 opportunités à lancer au Sénégal, chacune liée à son **innovation d'origine** (nom, entreprise, pays, page qui prouve que le produit existe). Sans cette page, l'opportunité est écartée par le code.
- Grille de score propre au radar, dans les mêmes champs : potentiel commercial au Sénégal 25 · facilité de reproduction avec l'IA 20 · faible investissement 15 · rapidité de lancement 15 · expansion africaine 15 · avantage concurrentiel 10.
- Tendances = radar des technologies à 12-36 mois. Les innovations déjà présentées ne sont pas reprises.
- Mardi et vendredi : rapport Sénégal et Afrique, inchangé.
- Lancement manuel : Actions › Rapport › Run workflow › type `international` (ou `auto` : international le lundi seulement).

## Deal Hunter (achat-revente, depuis le 19/12/2026)

Onglet **Deals**. Chaque lundi, mardi et vendredi vers 06h43 (Dakar), Deal Hunter cherche sur les sites d'annonces sénégalais (Expat-Dakar, CoinAfrique…) des biens sous-évalués revendables en moins de 30 jours, puis classe jusqu'à 10 affaires. Notification et e-mail avec les rapports du matin.

- **Ce que fait l'IA** (recherche web + analyse) : repère les annonces et leurs comparables, estime l'état, la fiabilité du vendeur, la demande, la logistique, les frais, le délai de revente et le risque de fraude, et rédige un premier message au vendeur.
- **Ce que fait le code** (`dealcalc.js`, `serveur/deals.js`) : une annonce ou un comparable dont l'adresse n'a pas été renvoyée par la recherche web est écarté ; revente prudente = médiane des comparables × 0,85 (un prix affiché n'est pas une vente), jamais plus que l'estimation prudente de l'IA ; prix d'achat maximum = marge nette ≥ 50 000 FCFA ET rendement ≥ seuil de la catégorie ; note sur 100 (marge 25 et liquidité 25 calculées ; état 15, vendeur 15, demande 10, logistique 10 estimés).
- **Rejet automatique** : fraude critique, pas d'inspection possible, marge absorbée par les coûts, plus de 30 % de baisse à obtenir, capital insuffisant. **Au mieux « surveillance »** : risque élevé, moins de 2 comparables, revente au-delà de 30 jours, stock plein.
- **Capital** (Paramètres de l'onglet) : 4 900 000 FCFA, achat maximum 4 000 000 par bien, réserve 400 000 et logiciels 200 000 jamais engagés, 3 biens en stock au maximum. Le stock, les dépenses et les ventes sont saisis dans l'app ; le capital disponible est recalculé à chaque passage. Alertes J+15, J+21, J+30.
- **Revente** : dans Stock et capital, « Préparer l’annonce » donne un brouillon (titre, texte, prix à afficher, prix plancher à ne pas annoncer, photos conseillées) à copier sur Expat-Dakar ou CoinAfrique. Prix baissé de 5 % à J+21, prix de sortie à J+30.
- **Jamais** : aucun contact vendeur, aucun achat, aucun paiement. Les messages sont à envoyer vous-même ; « J'ai acheté ce bien » ne sert qu'après inspection.
- **Lancement manuel** : Actions › **Deal Hunter** › Run workflow ; champ « annonce » vide = chasse complète, ou adresse d'une annonce à analyser. Pas de Facebook (lecture automatique non autorisée).
- Stock et paramètres sont dans le profil Firestore (`users/{uid}`, champ `deals`) ; rapports dans `reports` avec `type: "deals"`. Aucune règle Firestore à ajouter.

## Lancer depuis l'application (depuis le 19/12/2026)

Plus besoin d'ouvrir GitHub : boutons « Lancer… » dans Accueil, Deals (chasse complète ou lien d'une annonce) et Paramètres. La demande est enregistrée dans le profil (`demandes`) ; le workflow **Lancements depuis l'app** regarde toutes les 15 minutes s'il y en a une (sans demande, il s'arrête aussitôt et ne consomme aucun crédit). 4 lancements manuels par jour au maximum.

Si un rapport échoue (crédit API épuisé, clé refusée), un incident est enregistré (`reports`, type `incident`) : l'app affiche « Crédit API épuisé » avec un bouton de recharge et une notification part. Écran **Plus › Crédit API** : consommation des 30 derniers jours et recharge en 3 étapes.

## Importer une édition rédigée à la main

Le dossier `serveur/editions/` contient des rapports rédigés hors du générateur, par exemple `radar-international-2026-12-11.json` (édition n°1 : Kayit, Wooté, Pointal). Pour l'ajouter dans l'app : Actions › **Importer une édition** › Run workflow (le nom du fichier est prérempli). Le code vérifie les sources, les notes et l'absence de « vérifiée » avant d'écrire ; l'édition est ensuite annoncée sur l'iPhone et envoyée par e-mail.

## Sources

Registre dans `js/data.js` → `sources` : éditeur, titre, lien, date de publication, date de consultation, type, fiabilité.

## Architecture évolutive

- `data.js` = format des rapports et exemples. Le service de génération produit ce format et l'enregistre dans Firestore.
- `store.js` = couche de stockage. En phase 3, on y branche Firestore sans toucher aux écrans.
- Les données V1 déjà enregistrées sont migrées automatiquement (statuts de projets, réglages).

## Tester sur ordinateur

1. Décompresser le fichier ZIP (clic droit › Extraire tout).
2. Ouvrir le dossier `business-radar`.
3. Double-cliquer sur `index.html` : l'application s'ouvre dans le navigateur.
4. Pour voir le format iPhone dans Chrome : touche **F12**, puis l'icône téléphone/tablette en haut à gauche du panneau.

## Notifications (phase 4)

Mise en service, une seule fois :

1. **Clé Firebase** : console Firebase › Paramètres du projet › Comptes de service › « Générer une nouvelle clé privée ». Un fichier JSON est téléchargé.
2. **Secrets GitHub** : dépôt › Settings › Secrets and variables › Actions › New repository secret.
   - `FIREBASE_SERVICE_ACCOUNT` : tout le contenu du fichier JSON
   - `VAPID_PRIVATE_KEY` : la clé du fichier VAPID_PRIVATE_KEY.txt
3. **iPhone** : ouvrir l'app depuis l'écran d'accueil › Plus › Notifications › Activer.
4. **Test** : GitHub › Actions › Notifications › Run workflow › mode `test`.

Ces deux clés ne doivent jamais être mises dans le dépôt, qui est public.

Si l'app affiche « Accès refusé par les règles de sécurité », ajouter dans les règles Firestore, en reprenant la même condition que pour `projets` :

    match /users/{userId}/appareils/{id} {
      allow read, write: if <même condition que pour projets>;
    }

À savoir : GitHub peut retarder un envoi programmé, et suspend les horaires après 60 jours sans activité dans un dépôt public (bouton « Enable workflow » dans Actions).

## Rapports par IA (phase 5)

Mise en service, une seule fois :

1. **Clé API Claude** : sur platform.claude.com, ajouter un petit crédit prépayé, fixer une limite de dépense, créer une clé.
2. **Secret GitHub** : Settings › Secrets and variables › Actions › `ANTHROPIC_API_KEY`. Jamais dans un fichier du dépôt.
3. **Premier rapport** : Actions › Rapport › Run workflow.

Ensuite, un rapport est généré chaque mardi et vendredi vers 06h13 (Dakar), puis annoncé à partir de 08h07. Le coût estimé de chaque rapport est affiché dans le journal GitHub.

Contrôles faits par le code (`serveur/controle.js`), pas par l'IA :
- une source n'est gardée que si la recherche web l'a réellement citée ;
- un « fait » sans source valable devient une hypothèse ;
- le statut est « partielle » s'il y a au moins un fait sourcé, sinon « idée IA » ; « vérifiée » est réservé au terrain ;
- en cas d'erreur, rien n'est publié.

Une source citée n'est pas une garantie : ouvrez-la avant toute décision.

## Formules financières

- Chiffre d'affaires = clients × revenu moyen par client
- Marge brute = CA × (1 − coût variable)
- Résultat = marge brute − charges fixes
- Seuil de rentabilité = charges fixes ÷ taux de marge
- Retour sur investissement (mois) = investissement ÷ résultat mensuel

## Identité visuelle « African Future Business — Dakar 2050 »

Afrofuturisme corporate premium. Tous les réglages visuels sont des jetons en tête de `style.css` :
palette (noir profond #111827, or africain #C69B51, beige sable #D9D1C1, vert pétrole #176B68, terre cuite #A94D36, blanc cassé #F7F5F0, gris technique #64748B),
polices (Manrope pour les titres, Inter pour le texte), espaces, rayons, ombres, transitions.

- Mode sombre (par défaut), clair ou automatique : Plus › Paramètres › Apparence (réglage par appareil).
- Mobile : barre d'onglets en bas. Ordinateur (≥ 1024 px) : menu latéral sombre, état actif souligné d'or.
- Motifs discrets : treillis géométrique inspiré des façades de Diamniadio, frise de triangles dorés sous l'en-tête.

## Graphiques

- Accueil : scores des opportunités (avec le seuil « exceptionnelle »), répartition par domaine et par pays ou zone.
- Fiche › Finance : résultat mensuel par scénario (barre sous la ligne = perte).
- Historique : évolution du meilleur score et du score moyen d'un rapport à l'autre.
- PDF : page « Vue d'ensemble » et graphique des scénarios dans chaque fiche.
Couleurs des séries : jetons `--serie-1` et `--serie-2`, vérifiés pour le daltonisme en mode clair et sombre.

## Envoi des rapports par e-mail

Chaque rapport est aussi envoyé par e-mail (top 3, autres opportunités, tendances, lien vers le rapport complet), une seule fois par rapport.

1. **Mot de passe d'application Gmail** : compte Google › Sécurité › Validation en deux étapes (à activer si besoin) › Mots de passe des applications › créer « Business Radar ». Google affiche 16 lettres.
2. **Secrets GitHub** : Settings › Secrets and variables › Actions › New repository secret :
   - `GMAIL_ADRESSE` : l'adresse Gmail qui envoie ;
   - `GMAIL_MOT_DE_PASSE_APPLI` : les 16 lettres ;
   - `MAIL_DESTINATAIRE` (facultatif) : une autre adresse de réception. Sans lui, l'e-mail arrive sur `GMAIL_ADRESSE`.
3. **Essai** : Actions › **E-mail** › Run workflow renvoie le dernier rapport, même ancien.

Sans ces secrets, l'étape e-mail ne fait rien et le rapport est publié normalement.
