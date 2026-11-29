# BUSINESS RADAR – Version 2 (Phase 1)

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
| sw.js | Fonctionnement hors ligne |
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

## Sources

Registre dans `js/data.js` → `sources` : éditeur, titre, lien, date de publication, date de consultation, type, fiabilité.

## Architecture évolutive

- `data.js` = format des rapports. En phase 5, le service serveur produira exactement ce format et l'enregistrera dans Firestore.
- `store.js` = couche de stockage. En phase 3, on y branche Firestore sans toucher aux écrans.
- Les données V1 déjà enregistrées sont migrées automatiquement (statuts de projets, réglages).

## Tester sur ordinateur

1. Décompresser le fichier ZIP (clic droit › Extraire tout).
2. Ouvrir le dossier `business-radar`.
3. Double-cliquer sur `index.html` : l'application s'ouvre dans le navigateur.
4. Pour voir le format iPhone dans Chrome : touche **F12**, puis l'icône téléphone/tablette en haut à gauche du panneau.

## Ce qui est volontairement limité en phase 1

- **Données de démonstration** : chiffres = hypothèses non vérifiées, aucune source.
- **Pas de connexion** : ajoutée en phase 3 (Firebase).
- **Données sur l'appareil uniquement** : pensez à « Exporter » dans Paramètres.
- **Bouton « Générer »** : il enregistre honnêtement une erreur tant que le service IA n'est pas configuré (phase 5). Aucun faux rapport n'est créé.
- **Notifications** : phase 4.

## Formules financières

- Chiffre d'affaires = clients × revenu moyen par client
- Marge brute = CA × (1 − coût variable)
- Résultat = marge brute − charges fixes
- Seuil de rentabilité = charges fixes ÷ taux de marge
- Retour sur investissement (mois) = investissement ÷ résultat mensuel
