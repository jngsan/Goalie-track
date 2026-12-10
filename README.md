<p align="center"><img src="assets/logo.png" alt="Logo GoalieTrack" width="200"></p>

# GoalieTrack

Suivi statistique pour gardiens de hockey sur glace : saisie des tirs sur schémas, analyse des points faibles, entraînements, clips vidéo et dossiers du gardien.

Prototype (PoC) en un seul fichier HTML/JavaScript, sans serveur ni installation.

## Démarrer

1. Télécharge le dépôt (bouton **Code › Download ZIP**) ou clone-le.
2. Ouvre `index.html` dans un navigateur récent (Chrome, Edge, Firefox, Safari).
3. Dans **Réglages**, touche **Charger un exemple** pour voir le site rempli de données fictives.

Le site fonctionne aussi sur téléphone. Pour l’héberger gratuitement : **Settings › Pages › Deploy from a branch › main / root**.

## Fonctionnalités

| Onglet | Contenu |
|---|---|
| Sélection | Liste des gardiens, gardien actif, filtre par catégorie |
| Vue d’ensemble | % d’arrêts, buts encaissés par match, derniers matchs, points à travailler |
| Informations | Identité, hockey, saisons de jeu (club et sélection), parents, contact d’urgence |
| Matchs | Saisie des tirs sur la zone défensive et le filet, ou totaux par tiers pour un match sans vidéo |
| Entraînements | Sur glace : fiche de 5 zones à dessiner. Hors glace : programme (séries, répétitions, charge). Répertoire d’exercices et vidéos filmées avec repères |
| Clips vidéo | Clips par séquence, montage par type d’action et par match, liste de montage en CSV |
| Évaluations et objectifs | Objectifs suivis, notes de 1 à 5 par compétence |
| Médical et physique | Disponibilité et historique, réservé à l’admin |
| Documents | Dossiers et sous-dossiers avec niveau d’accès, documents en liens |
| Notes | Notes datées par thème |
| Analyse | Carte du filet, % par zone, par type de tir et par tiers, points faibles sous 88 % |
| Rapports PDF | Version entraîneur ou parents, impression A4 |
| Contacts | Répertoire commun (entraîneurs, préparateurs, cliniques…) |
| Réglages | Rôle, thème clair / sombre, accès par dossier, listes de saisie, sauvegarde JSON |

Les statistiques se filtrent par saison, par club ou sélection, et par catégorie.

## Données

- En local, tout est enregistré dans le navigateur (`localStorage`), sur un seul appareil. Les fichiers vidéo des entraînements vont dans IndexedDB.
- Exporte une sauvegarde régulière : **Réglages › Exporter une sauvegarde (.json)**.
- Les rôles Admin / Édition / Invité sont réels seulement dans la version publiée sur Claude, où les données sont partagées et séparées par niveau d’accès. Ici, le rôle dans Réglages sert à tester l’affichage.
- En ligne, **Réglages › Accès par dossier** décide aussi quelles données sont envoyées à chaque rôle : un dossier réservé n’arrive jamais sur l’appareil d’un invité. Par défaut, les invités ne reçoivent ni les notes, ni les évaluations, ni les objectifs, ni la taille, le poids ou l’âge du gardien. Le médical reste réservé à l’admin.
- Les données enregistrent des codes stables (`glove`, `planned`…) et non les libellés : renommer un élément dans Réglages met à jour tout l’historique. Les données d’une ancienne version sont converties automatiquement au premier chargement.
- Modèle de données : [docs/modele-de-donnees.md](docs/modele-de-donnees.md).
- Le site utilise les polices du système : rien n’est chargé depuis Google ni depuis un autre service au démarrage.

## Limites connues

- Pas de synchronisation entre appareils en local.
- Les vidéos Redplus s’ouvrent dans un nouvel onglet, sans aller automatiquement au bon temps.
- Pas de fabrication de fichier vidéo : le montage produit une liste de séquences.
- L’interface est en français seulement pour l’instant.

## Données de mineurs

Le site traite des données de joueurs mineurs (coordonnées des parents, santé). Avant de saisir de vraies données, il faut une relecture de sécurité et de conformité à la nLPD (loi suisse sur la protection des données), en particulier pour une version en ligne. N’ajoute jamais de données réelles dans ce dépôt.

## Suite prévue

MVP en Next.js/React (PWA), API Node/TypeScript et PostgreSQL (Supabase), hébergé en Europe. Détails : [docs/cahier-des-charges.md](docs/cahier-des-charges.md).
