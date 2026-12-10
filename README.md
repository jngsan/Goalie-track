<p align="center"><img src="assets/logo.png" alt="Logo GoalieTrack" width="200"></p>

# GoalieTrack

Suivi statistique pour gardiens de hockey sur glace : saisie des tirs sur schémas, analyse des points faibles, entraînements, clips vidéo et dossiers du gardien.

Prototype (PoC) en HTML/JavaScript, sans étape de compilation. Deux façons de l’utiliser :

- **Mode démo** (sans `config.js`) : tout reste dans le navigateur, sans compte. Idéal pour essayer.
- **Mode comptes** (avec `config.js`) : comptes Supabase (e-mail et mot de passe), données en base Postgres protégées par la RLS, invitations par e-mail. Mise en place : [Mise en place de Supabase](#mise-en-place-de-supabase).

## Démarrer en mode démo

1. Télécharge le dépôt (bouton **Code › Download ZIP**) ou clone-le.
2. Ouvre `index.html` dans un navigateur récent (Chrome, Edge, Firefox, Safari).
3. Dans **Réglages**, touche **Charger un exemple** pour voir le site rempli de données fictives.

Le site fonctionne aussi sur téléphone. Pour l’héberger gratuitement : **Settings › Pages › Deploy from a branch › main / root**.

## Comptes et rôles

| Rôle | Ce qu’il voit et fait |
|---|---|
| Admin | Tout : clubs et sélections, tous les gardiens, médical, coordonnées des parents, contacts, journal des actions. Invite les entraîneurs. |
| Entraîneur | Seulement les gardiens de son club (ou de sa sélection). Modifie leurs fiches, crée les entraînements, invite des gardiens par e-mail, exclut un gardien de son club. Ne voit ni le médical ni les coordonnées. |
| Joueur | Seulement sa propre fiche, en lecture seule : matchs, carte des tirs, points à travailler, objectifs, prochains entraînements, avec un onglet Club et un onglet Sélection. |

- Pas d’inscription libre : un compte se crée uniquement par une invitation.
- Une invitation est liée à **une** adresse e-mail, valable 48 heures, utilisable une seule fois. Elle peut être annulée ou renvoyée (un renvoi crée un nouveau lien et invalide l’ancien). Limite : 20 invitations par heure et par entraîneur.
- Le lien contient un jeton aléatoire de 32 octets. La base ne garde que son empreinte SHA-256, jamais le jeton lui-même.
- Exclure un gardien retire son accès au club, mais garde son compte et sa fiche. Le journal note qui a exclu qui, et quand.
- Toutes les règles d’accès sont dans la base (RLS et fonctions SQL). L’interface ne fait qu’afficher ce que la base autorise.
- Interface en français et en anglais (bouton FR / EN).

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

- En mode démo, tout est enregistré dans le navigateur (`localStorage`), sur un seul appareil. Le rôle choisi dans Réglages sert seulement à tester l’affichage.
- En mode comptes, les données sont dans Supabase (tables `goalies`, `goalie_records`, `goalie_sensitive`, `trainings`, `settings`). Les fichiers vidéo des entraînements restent sur l’appareil (IndexedDB).
- Exporte une sauvegarde régulière : **Réglages › Exporter une sauvegarde (.json)**. En mode comptes, l’admin peut importer une sauvegarde du mode démo dans un club.
- Les données enregistrent des codes stables (`glove`, `planned`…) et non les libellés : renommer un élément dans Réglages met à jour tout l’historique. Les données d’une ancienne version sont converties automatiquement au premier chargement.
- Modèle de données : [docs/modele-de-donnees.md](docs/modele-de-donnees.md).
- Le site utilise les polices du système : rien n’est chargé depuis Google ni depuis un autre service au démarrage.

## Limites connues

- Pas de synchronisation entre appareils en mode démo.
- Les vidéos Redplus s’ouvrent dans un nouvel onglet, sans aller automatiquement au bon temps.
- Pas de fabrication de fichier vidéo : le montage produit une liste de séquences.
- L’anglais couvre les écrans des comptes (connexion, invitations, club, ma fiche). Les écrans de saisie restent en français pour l’instant.
- En mode comptes, deux personnes qui modifient la même fiche en même temps : la dernière sauvegarde l’emporte.

## Mise en place de Supabase

Compte gratuit sur [supabase.com](https://supabase.com). Il faut aussi la [CLI Supabase](https://supabase.com/docs/guides/cli) pour déployer les Edge Functions, et un compte [Resend](https://resend.com) pour les e-mails.

### 1. Créer le projet

1. Sur supabase.com : **New project**. Choisis une région en Europe (par exemple **Central EU (Frankfurt)** ou **Zurich** si proposée).
2. Note le mot de passe de la base dans un gestionnaire de mots de passe.
3. Dans **Project Settings › API**, note l’**URL du projet** et la clé **anon public**. Ne copie jamais la clé `service_role` dans le site ni dans ce dépôt.

### 2. Créer les tables et les règles d’accès

Dans **SQL Editor › New query**, colle puis exécute, **dans cet ordre**, le contenu de :

1. `supabase/migrations/20261210000001_schema.sql` (tables, types, déclencheurs)
2. `supabase/migrations/20261210000002_rls.sql` (RLS sur toutes les tables et droits minimaux)
3. `supabase/migrations/20261210000003_functions.sql` (invitations, exclusion, journal)

Variante avec la CLI, depuis le dossier du dépôt :

```powershell
supabase login
```

```powershell
supabase link --project-ref TON_PROJECT_REF
```

```powershell
supabase db push
```

### 3. Régler l’authentification

Dans **Authentication** :

1. **Sign In / Providers › Email** : laisse **Email** activé et **désactive « Allow new users to sign up »**. Les comptes ne se créent que par invitation.
2. **Sign In / Providers** : mets la longueur minimale du mot de passe à 10.
3. **URL Configuration** : **Site URL** = l’adresse du site (par exemple `https://ton-compte.github.io/Goalie-track/`). Ajoute la même adresse dans **Redirect URLs** (c’est là qu’arrive le lien « mot de passe oublié »).
4. **Emails › SMTP Settings** : branche Resend pour que les e-mails de réinitialisation partent de ton domaine. Hôte `smtp.resend.com`, port `465`, utilisateur `resend`, mot de passe = une clé API Resend.

### 4. Configurer Resend

1. Sur resend.com, ajoute et vérifie ton domaine d’envoi (enregistrements DNS), région **EU** si possible.
2. Crée une clé API avec le droit **Sending access** seulement.

### 5. Déployer les Edge Functions

Les deux fonctions tournent chez Supabase. Elles seules utilisent la clé `service_role`, que Supabase leur fournit automatiquement : rien à copier.

Copie `.env.example` en `supabase/functions/.env` (ignoré par git), remplis les valeurs, puis :

```powershell
supabase secrets set --env-file supabase/functions/.env
```

```powershell
supabase functions deploy invite
```

```powershell
supabase functions deploy accept-invite --no-verify-jwt
```

| Secret | Valeur |
|---|---|
| `APP_URL` | Adresse du site, utilisée dans le lien d’invitation |
| `ALLOWED_ORIGINS` | Origines autorisées à appeler les fonctions, séparées par des virgules (par exemple `https://ton-compte.github.io`) |
| `RESEND_API_KEY` | Clé API Resend |
| `INVITE_FROM` | Expéditeur, par exemple `GoalieTrack <invitations@ton-domaine.ch>` |

`accept-invite` est appelée par une personne qui n’a pas encore de compte, d’où `--no-verify-jwt`. La fonction vérifie elle-même le jeton d’invitation.

### 6. Brancher le site

Copie `config.example.js` en `config.js` à la racine du site et remplis l’URL du projet et la clé **anon public** :

```js
window.GT_CONFIG = {supabaseUrl: 'https://xxxx.supabase.co', supabaseAnonKey: 'eyJ...'};
```

`config.js` est ignoré par git. La clé anon peut être publique : ce sont la RLS et les fonctions SQL qui protègent les données. Pour GitHub Pages, il faut donc déposer `config.js` à côté de `index.html` au moment de la publication (par exemple avec un workflow GitHub Actions qui l’écrit à partir des variables du dépôt), ou héberger le site ailleurs avec ce fichier.

### 7. Créer le compte admin

1. **Authentication › Users › Add user › Create new user** : ton e-mail, un mot de passe solide, coche **Auto Confirm User**.
2. Dans **SQL Editor**, exécute (en remplaçant l’e-mail et le nom) :

```sql
insert into public.profiles (id, role, full_name)
select id, 'admin', 'Prénom Nom' from auth.users where email = 'ton-email@exemple.ch'
on conflict (id) do update set role = 'admin';
```

3. Ouvre le site, connecte-toi : tu arrives sur **Administration**. Crée un club, puis invite un entraîneur depuis **Invitations**. L’entraîneur invitera ensuite ses gardiens.

### 8. Vérifier les règles d’accès

Les tests `supabase/tests/rls_test.sql` prouvent notamment qu’un entraîneur ne lit pas un autre club, qu’un joueur ne lit pas une autre fiche et que les données sensibles restent réservées à l’admin.

- Sans Docker, avec Node 20 ou plus : `npm install` puis `npm run test:rls` (base Postgres en mémoire, PGlite).
- Avec la CLI et Docker : `supabase start` puis `supabase test db`.

## Données de mineurs

Le site traite des données de joueurs mineurs (coordonnées des parents, santé). Avant de saisir de vraies données, il faut une relecture de sécurité et de conformité à la nLPD (loi suisse sur la protection des données), en particulier pour une version en ligne. N’ajoute jamais de données réelles dans ce dépôt.

## Licence

© 2026 jngsan. Tous droits réservés. Le code est visible, mais aucune utilisation, copie, modification ni redistribution n’est permise sans autorisation écrite. Détails : [LICENSE](LICENSE). Les composants de tiers gardent leur propre licence (`vendor/supabase.js` : MIT).

## Suite prévue

MVP en Next.js/React (PWA), API Node/TypeScript et PostgreSQL (Supabase), hébergé en Europe. Détails : [docs/cahier-des-charges.md](docs/cahier-des-charges.md).
