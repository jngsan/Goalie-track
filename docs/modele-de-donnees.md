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
| `goalietrack.config` | Réglages | `schema` (2), `saveTypes`, `shotTypes`, `exits`, `skills`, `contactCats` (listes de `{id, label, off?}`), `access` (onglet → niveau) |
| `goalietrack.theme` | Thème | `auto`, `light` ou `dark` |

Les fichiers vidéo des séances sont stockés à part, dans la base IndexedDB `goalietrack-files` (magasin `videos`), sous l’identifiant de la vidéo.

## Codes stables (schéma 2)

Les données enregistrent un **code**, jamais le libellé affiché. Renommer un libellé dans Réglages ne touche donc pas l’historique, et une version anglaise n’aura qu’à traduire les libellés.

| Champ | Codes |
|---|---|
| `events.saveType` | `glove`, `blocker`, `butterfly`, `half_butterfly`, `stick`, `pad`, `body`, `vh_rvh`, `scramble`, `freeze` |
| `events.shotType` | `clean`, `screened`, `breakaway`, `one_timer`, `tip`, `rebound`, `rush`, `off_draw` |
| `events.exit` | `behind`, `front`, `pass_left`, `pass_right`, `pass_center`, `freeze`, `clear`, `dump` |
| `events.zone` | `behind`, `point`, `slot_low`, `slot_high`, `tight_l` / `tight_r`, `circle_l` / `circle_r`, `board_l` / `board_r` |
| `evals.scores` | clés : `skating`, `positioning`, `rebounds`, `reading`, `stick`, `mental` |
| `contacts.cat` | `goalie_coach`, `coach`, `strength`, `clinic`, `club`, `gear`, `other` |
| `trainings.status` | `planned`, `done`, `cancelled` |
| `trainings.otype` | `strength`, `mobility`, `reflexes`, `explosive`, `cardio`, `vision`, `recovery` |
| `goals.status` | `active`, `reached`, `dropped` |
| `medstatus.status` | `fit`, `restricted`, `unavailable` |
| `medical.kind` | `injury`, `test`, `checkup`, `other` |
| `notes.tag` | `match`, `training`, `mental`, `gear`, `other` |
| `clips.tag` | `goal`, `key_save`, `review`, `positive` |
| `matches.comp` | `league`, `cup`, `friendly`, `tournament` |

- Un élément ajouté dans Réglages reçoit un code `c_…`. Un élément retiré reste dans la liste avec `off: true` : il n’est plus proposé à la saisie, mais l’historique garde son libellé.
- Migration : au chargement (et après un import), si `config.schema` est absent ou inférieur à 2, les anciens libellés français sont convertis en codes. Une valeur inconnue (élément ajouté à la main dans une ancienne version) devient son propre code. En ligne, seul l’admin lance la migration.

## Version en ligne : niveaux de partage

Les données partagées sont rangées en trois niveaux : `pub` (tous, invités compris), `sens` (Édition et Admin) et `own` (Admin seulement). Chaque collection va dans le niveau choisi pour **son onglet** dans Réglages › Accès par dossier. Un onglet réservé n’est donc jamais envoyé à l’appareil d’un rôle inférieur.

| Onglet | Collections | Par défaut | Minimum |
|---|---|---|---|
| Matchs (et Vue d’ensemble, Analyse, Rapports) | `matches`, `events` | `pub` | – |
| Entraînements | `trainings`, `sheets`, `tvideos` | `pub` | – |
| Clips vidéo | `clips` | `pub` | – |
| Évaluations et objectifs | `goals`, `evals` | `sens` | – |
| Notes | `notes` | `sens` | – |
| Informations du gardien | `infos` (partie privée) | `sens` | `sens` |
| Contacts | `contacts` | `sens` | `sens` |
| Médical et physique | `medical`, `medstatus` | `own` | `own` |
| – | `athletes`, `config`, `exlib`, `infos` (carte publique) | `pub` | – |
| Documents | `folders`, `docs` | selon le niveau de chaque dossier | – |

- La carte publique d’un gardien contient seulement : prénom, nom, catégorie, club, équipe, numéro, main de la mitaine, style, saisons. Taille, poids, date de naissance, statut de mineur et coordonnées restent dans la partie privée.
- Quand l’admin change un niveau d’accès, chaque collection concernée est réécrite dans son nouveau niveau et effacée de l’ancien.
- Ces niveaux ne protègent que si la plateforme refuse vraiment la lecture de `sens` et `own` aux rôles inférieurs : c’est à vérifier côté serveur.

## Coordonnées des schémas

- Zone défensive : repère SVG de 200 × 180, filet en haut (ligne de but à `y = 26`), ligne bleue à `y = 174`.
- Filet vu du tireur : `nx` et `ny` entre 0 et 1, découpés en grille 3 × 3 pour l’analyse. Le côté mitaine dépend du champ `catches` du gardien.

## Événements émis

- `goalietrack:athlete-selected` : changement de gardien actif.
- `goalietrack:saved` : tir enregistré.
- `goalietrack:info-saved` : fiche Informations enregistrée.
