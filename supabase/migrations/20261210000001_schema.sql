-- GoalieTrack : schéma des comptes, clubs, fiches et invitations.
-- À exécuter en premier (puis 0002_rls, puis 0003_functions).

create type public.app_role as enum ('admin', 'entraineur', 'joueur');
create type public.club_kind as enum ('club', 'selection');
create type public.club_role as enum ('entraineur', 'joueur');

-- Un profil par compte Supabase Auth. Le rôle global sert à choisir la vue après connexion.
-- Personne ne peut changer son propre rôle : seule la colonne full_name / locale est modifiable (voir 0002).
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'joueur',
  full_name text not null default '' check (char_length(full_name) <= 120),
  locale text not null default 'fr' check (locale in ('fr', 'en')),
  created_at timestamptz not null default now()
);

-- Club ou sélection (équipe régionale, nationale…).
create table public.clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  kind public.club_kind not null default 'club',
  created_at timestamptz not null default now()
);

create table public.memberships (
  user_id uuid not null references public.profiles (id) on delete cascade,
  club_id uuid not null references public.clubs (id) on delete cascade,
  role_in_club public.club_role not null,
  created_at timestamptz not null default now(),
  primary key (user_id, club_id)
);
create index memberships_club_idx on public.memberships (club_id);

-- Fiche d'un gardien. Elle appartient à un club et peut aussi être suivie par une sélection.
-- user_id relie la fiche au compte du joueur (après acceptation de son invitation).
create table public.goalies (
  id uuid primary key default gen_random_uuid(),
  club_id uuid references public.clubs (id) on delete restrict,
  selection_id uuid references public.clubs (id) on delete restrict,
  user_id uuid references public.profiles (id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  cat text not null default '' check (char_length(cat) <= 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (club_id is not null or selection_id is not null)
);
create index goalies_club_idx on public.goalies (club_id);
create index goalies_selection_idx on public.goalies (selection_id);
create index goalies_user_idx on public.goalies (user_id);

-- Données de suivi d'un gardien, une ligne par collection (les tirs : une ligne par match).
-- data = {"items": [...]} ou {"v": ...}. Jamais de données sensibles ici.
create table public.goalie_records (
  goalie_id uuid not null references public.goalies (id) on delete cascade,
  collection text not null check (collection ~ '^(matches|events\.[A-Za-z0-9_-]{1,64}|sheets|tvideos|clips|goals|evals|notes|infos|profile|folders\.(read|edit)|docs\.(read|edit))$'),
  data jsonb not null default '{}'::jsonb check (octet_length(data::text) <= 2000000),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  primary key (goalie_id, collection)
);

-- Données sensibles : coordonnées, parents, médical, dossiers « admin ». Réservées à l'admin.
create table public.goalie_sensitive (
  goalie_id uuid not null references public.goalies (id) on delete cascade,
  collection text not null check (collection ~ '^(infos|medical|medstatus|folders\.admin|docs\.admin)$'),
  data jsonb not null default '{}'::jsonb check (octet_length(data::text) <= 2000000),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  primary key (goalie_id, collection)
);

-- Entraînements (sur glace ou hors glace), rattachés à un club et le plus souvent à un gardien.
create table public.trainings (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{1,64}$'),
  club_id uuid not null references public.clubs (id) on delete cascade,
  goalie_id uuid references public.goalies (id) on delete cascade,
  data jsonb not null default '{}'::jsonb check (octet_length(data::text) <= 500000),
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index trainings_club_idx on public.trainings (club_id);
create index trainings_goalie_idx on public.trainings (goalie_id);

-- Réglages communs : listes de saisie (config), répertoire d'exercices (exlib), contacts (admin seulement).
create table public.settings (
  key text primary key check (key in ('config', 'exlib', 'contacts')),
  data jsonb not null default '{}'::jsonb check (octet_length(data::text) <= 2000000),
  updated_at timestamptz not null default now(),
  updated_by uuid
);

-- Invitations : seul le hash SHA-256 du token est stocké, jamais le token.
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(btrim(email)) and char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  club_id uuid not null references public.clubs (id) on delete cascade,
  role public.club_role not null,
  goalie_id uuid references public.goalies (id) on delete set null,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  used_at timestamptz,
  revoked_at timestamptz,
  invited_by uuid references public.profiles (id) on delete set null,
  accepted_by uuid references public.profiles (id) on delete set null,
  send_count integer not null default 1,
  last_sent_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index invitations_club_idx on public.invitations (club_id);
create index invitations_email_idx on public.invitations (email);

-- Journal : qui a fait quoi, quand. Pas de clés étrangères, pour garder la trace même si un compte est supprimé.
create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  action text not null,
  club_id uuid,
  target_user_id uuid,
  target_email text,
  details jsonb not null default '{}'::jsonb
);
create index audit_log_actor_idx on public.audit_log (actor_id, at desc);

/* ---------- Fonctions d'aide aux droits ----------
   SECURITY DEFINER : elles lisent les tables sans repasser par la RLS (évite les boucles entre policies).
   Elles ne renvoient qu'un booléen sur l'utilisateur connecté. */

create function public.user_is_admin(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = u and role = 'admin');
$$;

create function public.user_coaches(u uuid, c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.memberships where user_id = u and club_id = c and role_in_club = 'entraineur');
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.user_is_admin(auth.uid());
$$;

create function public.is_coach_of(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select c is not null and public.user_coaches(auth.uid(), c);
$$;

create function public.is_coach_any() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.memberships where user_id = auth.uid() and role_in_club = 'entraineur');
$$;

create function public.is_member_of(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select c is not null and exists (select 1 from public.memberships where user_id = auth.uid() and club_id = c);
$$;

-- Admin, ou entraîneur du club ou de la sélection de la fiche.
create function public.can_manage_goalie(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin() or exists (
    select 1 from public.goalies x
    join public.memberships m on m.club_id in (x.club_id, x.selection_id)
    where x.id = g and m.user_id = auth.uid() and m.role_in_club = 'entraineur');
$$;

-- La fiche est celle du joueur connecté ET il est encore membre de son club ou de sa sélection.
create function public.is_own_goalie(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.goalies x
    join public.memberships m on m.club_id in (x.club_id, x.selection_id) and m.user_id = auth.uid()
    where x.id = g and x.user_id = auth.uid());
$$;

create function public.goalie_in_club(g uuid, c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.goalies where id = g and c in (club_id, selection_id));
$$;

-- L'utilisateur connecté entraîne un club dont « target » est membre (pour afficher les noms).
create function public.coaches_user(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships a join public.memberships b on a.club_id = b.club_id
    where a.user_id = auth.uid() and a.role_in_club = 'entraineur' and b.user_id = target);
$$;

create function public.club_kind_of(c uuid) returns public.club_kind
language sql stable security definer set search_path = '' as $$
  select kind from public.clubs where id = c;
$$;

/* ---------- Déclencheurs ---------- */

-- Fiches : club_id doit être un club, selection_id une sélection. Un entraîneur ne peut ni relier
-- une fiche à un compte, ni la déplacer vers un autre club : seuls l'admin et les fonctions sécurisées le font.
create function public.goalies_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.club_id is not null and public.club_kind_of(new.club_id) is distinct from 'club' then
    raise exception 'club_invalide' using errcode = '22023';
  end if;
  if new.selection_id is not null and public.club_kind_of(new.selection_id) is distinct from 'selection' then
    raise exception 'selection_invalide' using errcode = '22023';
  end if;
  if current_user in ('authenticated', 'anon') and not public.is_admin() then
    if tg_op = 'INSERT' then
      if new.user_id is not null then raise exception 'acces_refuse' using errcode = '42501'; end if;
    elsif new.club_id is distinct from old.club_id or new.selection_id is distinct from old.selection_id
       or new.user_id is distinct from old.user_id then
      raise exception 'acces_refuse' using errcode = '42501';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger goalies_guard before insert or update on public.goalies
  for each row execute function public.goalies_guard();

-- Horodatage et auteur imposés par la base (le navigateur ne peut pas les falsifier).
create function public.touch_row() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
create trigger goalie_records_touch before insert or update on public.goalie_records
  for each row execute function public.touch_row();
create trigger goalie_sensitive_touch before insert or update on public.goalie_sensitive
  for each row execute function public.touch_row();
create trigger settings_touch before insert or update on public.settings
  for each row execute function public.touch_row();

create function public.trainings_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then new.created_by := coalesce(auth.uid(), new.created_by);
  else new.created_by := old.created_by; new.created_at := old.created_at; end if;
  return new;
end $$;
create trigger trainings_touch before insert or update on public.trainings
  for each row execute function public.trainings_touch();

-- Statut lisible d'une invitation (sans le hash du token).
create view public.invitations_status with (security_invoker = true) as
select i.id, i.email, i.club_id, c.name as club_name, c.kind as club_kind, i.role, i.goalie_id, g.name as goalie_name,
  i.expires_at, i.used_at, i.revoked_at, i.invited_by, i.accepted_by, i.send_count, i.last_sent_at, i.created_at,
  case when i.revoked_at is not null then 'annulee'
       when i.used_at is not null then 'acceptee'
       when i.expires_at <= now() then 'expiree'
       else 'en_attente' end as status
from public.invitations i
left join public.clubs c on c.id = i.club_id
left join public.goalies g on g.id = i.goalie_id;
