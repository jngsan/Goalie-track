# Cahier des charges

## Contexte

GoalieTrack est un outil de suivi statistique pour gardiens de hockey sur glace. Au départ, un seul administrateur ; ensuite, d’autres entraîneurs ou gardiens peuvent être invités avec des droits différents.

- Cible : PWA (mobile et ordinateur), interface bilingue FR / EN.
- Démarche : maquettes complètes, puis MVP (tracking, dossiers, visuels).

## Architecture visée

- Monolithe modulaire, pas de microservices : une API avec des modules séparés (auth et rôles, athlètes, tracking, vidéos, entraînements, contacts, statistiques).
- Pile : Next.js / React (PWA), API Node / TypeScript, PostgreSQL (Supabase : comptes, droits, stockage).
- Hébergement en Europe.
- Seul candidat à une extraction future en service séparé : le traitement vidéo.

## Saisie d’un tir

- Deux schémas cliquables : zone défensive (origine du tir) et filet vu de face (emplacement de l’arrêt ou du but). Les coordonnées exactes sont conservées ; la zone est détectée d’après le clic.
- Résultat : arrêt ou but.
- Types d’arrêts : Mitaine, Plaque, Papillon, Demi-papillon, Stick, Pad / Jambe, Corps, VH / RVH, Désespéré, Freeze.
- Zones : Ligne bleue / Point, Slot haut, Slot bas / Home plate, Angle serré gauche / droit, Derrière le but, Bande, Circles / Hash marks.
- Types de tir : Direct, Masqué, Breakaway, One-timer, Déviation, Rebound, Rush / Transition, Off the draw.
- Sorties : Derrière le but, Devant le filet, Passe (gauche / droite / centre), Freeze, Clear, Dump.
- Ces listes restent modifiables.
- Vidéo : début et fin (mm:ss) par tir.
- Match sans vidéo : totaux de tirs et de buts par tiers.

## Droits d’accès

- Rôles : Admin, Édition, Lecture seule (invité).
- Accès réglable par dossier. « Médical et physique » : admin seulement. « Informations du gardien » et Contacts : édition et admin.
- Un invité ne doit jamais recevoir les données sensibles (coordonnées, médical, dossiers protégés).

## Vidéos Redplus

- Plateforme de vidéos de matchs (live et replay).
- Intégration directe à confirmer avec Redplus (code d’intégration). Solution actuelle : lien + temps, ouverture dans un nouvel onglet.
- Découpage manuel des séquences (début, fin, description), montage par type d’action.

## Analyse et rapports

- Cartes (zone défensive et filet), % d’arrêts par zone, par type de tir et par tiers, répartition des types d’arrêts, points faibles automatiques.
- Seuil de fiabilité : 8 tirs par catégorie (3 pour un match). Alerte sous 88 % d’arrêts.
- Rapport PDF A4 : version entraîneur (détaillée) et version parents (points forts, axes de travail). Jamais de données médicales ni de coordonnées. Partage par lien privé valable 30 jours (à faire). Accord des parents avant envoi pour un mineur.

## Plan du MVP (1 développeur full-stack à plein temps)

| Phase | Durée |
|---|---|
| Design final | 2 semaines |
| Fondations et gardiens | 4 semaines |
| Matchs et tracking | 4,5 semaines |
| Vidéos Redplus | 1,5 semaine |
| Dossiers | 3 semaines |
| Statistiques de base | 2 semaines |
| Finition et bêta | 3 semaines |

Total d’environ 20 semaines (fourchette de 17 à 28). Options : saisie hors ligne (+2,5 semaines), lecteur Redplus intégré (+1,5 semaine).

## Questions ouvertes

- Qui développera le MVP (moi, freelance, agence) ?
- Réponse de Redplus sur l’intégration vidéo.
- Besoin de saisie hors ligne en patinoire ?
- Relecture sécurité et nLPD avant de saisir de vraies données de mineurs.
