# Modèle de données (version locale)

Chaque collection est un tableau JSON stocké dans `localStorage` sous la clé indiquée. Les éléments propres à un gardien portent un champ `athleteId`. Les identifiants sont des chaînes générées par le navigateur.

| Clé | Contenu | Champs principaux |
|---|---|---|
| `goalietrack.athletes` | Gardiens | `id`, `name`, `cat`, `createdAt` |
| `goalietrack.active` | Identifiant du gardien actif | chaîne |
| `goalietrack.role` | Rôle de test en local | `admin`, `edit` ou `read` |
| `goalietrack.infos` | Fiche « Informations du gardien » | `athleteId`, identité, hockey (`number`, `catches`, `style`…), `seasons[]` (`season`, `club`, `team`, `selection`), `guardians[]`, `emergency`, `parentConsent`, `minor`, `updatedAt` |
| `goalietrack.matches` | Matchs | `id`, `athleteId`, `date`, `opp`, `cat`, `side` (`club` / `selection`), `season`, `comp`, `score`, `res`, `video`, `tally` (totaux par tiers), `detail` |
| `goalietrack.events` | Tirs détaillés | `id`, `athleteId`, `matchId`, `x`, `y`, `zone`, `nx`, `ny`, `result` (`save` / `goal`), `saveType`, `shotType`, `exit`, `period`, `vStart`, `vEnd`, `createdAt` |
| `goalietrack.trainings` | Séances | `id`, `athleteId`, `date`, `time`, `kind` (`glace` / `hors`), `status`, `theme`, `place`, `duration`, `coach`, `otype`, `intensity` |
| `goalietrack.sheets` | Contenu d’une séance (même `id` que la séance) | `zones[5]` (`title`, `notes`, `strokes`), `rows[]` (programme hors glace), `notes` |
| `goalietrack.tvideos` | Vidéos de séance | `id`, `trainingId`, `kind` (`file` / `link`), `title`, `url`, `fileName`, `size`, `marks[]` (`t`, `text`, `strokes`) |
| `goalietrack.exlib` | Exercices ajoutés au répertoire | `id`, `kind`, `name`, `cat`, `desc`, `url` |
| `goalietrack.clips` | Clips vidéo | `id`, `athleteId`, `matchId`, `start`, `end`, `tag`, `desc`, `createdAt` |
| `goalietrack.goals` | Objectifs | `id`, `athleteId`, `title`, `detail`, `due`, `status` |
| `goalietrack.evals` | Évaluations | `id`, `athleteId`, `date`, `scores` (compétence → 1 à 5), `comment` |
| `goalietrack.medical` | Historique médical et physique | `id`, `athleteId`, `date`, `kind`, `text` |
| `goalietrack.medstatus` | Disponibilité par gardien | objet `athleteId` → `status`, `since`, `note` |
| `goalietrack.folders` | Dossiers de documents | `id`, `athleteId`, `parentId`, `name`, `minRole` |
| `goalietrack.docs` | Documents (liens) | `id`, `athleteId`, `folderId`, `name`, `url`, `date`, `note` |
| `goalietrack.notes` | Notes | `id`, `athleteId`, `date`, `tag`, `text`, `createdAt` |
| `goalietrack.contacts` | Répertoire commun | `id`, `name`, `cat`, `org`, `phone`, `email`, `note` |
| `goalietrack.config` | Réglages | `saveTypes`, `shotTypes`, `exits`, `skills`, `contactCats`, `access` (onglet → niveau) |
| `goalietrack.theme` | Thème | `auto`, `light` ou `dark` |

Les fichiers vidéo des séances sont stockés à part, dans la base IndexedDB `goalietrack-files` (magasin `videos`), sous l’identifiant de la vidéo.

## Coordonnées des schémas

- Zone défensive : repère SVG de 200 × 180, filet en haut (ligne de but à `y = 26`), ligne bleue à `y = 174`.
- Filet vu du tireur : `nx` et `ny` entre 0 et 1, découpés en grille 3 × 3 pour l’analyse. Le côté mitaine dépend du champ `catches` du gardien.

## Événements émis

- `goalietrack:athlete-selected` : changement de gardien actif.
- `goalietrack:saved` : tir enregistré.
- `goalietrack:info-saved` : fiche Informations enregistrée.
