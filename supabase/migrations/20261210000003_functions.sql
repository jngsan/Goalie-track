-- GoalieTrack : opérations sensibles, exécutées dans la base pour qu'elles soient atomiques et vérifiées côté serveur.
-- Les messages d'erreur sont des codes courts (ex. « limite_atteinte ») traduits par le site.

/* ---------- Invitations (appelées seulement par les Edge Functions, clé service_role) ----------
   p_actor est l'utilisateur authentifié par l'Edge Function. Ces fonctions ne sont PAS exécutables
   depuis le navigateur : sinon un entraîneur pourrait choisir lui-même le token, et donc accepter
   une invitation à la place du vrai propriétaire de l'adresse e-mail. */

create function public.invite_rights(p_actor uuid, p_club uuid, p_role public.club_role) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_actor is null or not exists (select 1 from public.profiles where id = p_actor) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;
  if p_role = 'entraineur' and not public.user_is_admin(p_actor) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;
  if not (public.user_is_admin(p_actor) or public.user_coaches(p_actor, p_club)) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;
end $$;

-- 20 envois par heure et par personne (création et renvoi confondus).
create function public.invite_rate_limit(p_actor uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('gt-invite:' || p_actor::text, 0));
  if (select count(*) from public.audit_log
      where actor_id = p_actor and action in ('invitation_envoyee', 'invitation_renvoyee')
        and at > now() - interval '1 hour') >= 20 then
    raise exception 'limite_atteinte' using errcode = 'P0001';
  end if;
end $$;

create function public.create_invitation(
  p_actor uuid, p_email text, p_club uuid, p_role public.club_role,
  p_goalie uuid, p_goalie_name text, p_token_hash text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_club public.clubs;
  v_goalie uuid := p_goalie;
  v_inv public.invitations;
begin
  select * into v_club from public.clubs where id = p_club;
  if not found then raise exception 'club_introuvable' using errcode = 'P0001'; end if;
  perform public.invite_rights(p_actor, p_club, p_role);
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254 then
    raise exception 'email_invalide' using errcode = '22023';
  end if;
  perform public.invite_rate_limit(p_actor);

  if exists (select 1 from public.memberships m join auth.users u on u.id = m.user_id
             where m.club_id = p_club and lower(u.email) = v_email) then
    raise exception 'deja_membre' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.invitations where club_id = p_club and email = v_email
             and used_at is null and revoked_at is null and expires_at > now()) then
    raise exception 'invitation_en_attente' using errcode = 'P0001';
  end if;

  if p_role = 'joueur' then
    if v_goalie is not null then
      if not exists (select 1 from public.goalies where id = v_goalie and p_club in (club_id, selection_id)) then
        raise exception 'fiche_introuvable' using errcode = 'P0001';
      end if;
      if exists (select 1 from public.goalies where id = v_goalie and user_id is not null) then
        raise exception 'fiche_deja_liee' using errcode = 'P0001';
      end if;
    else
      if char_length(btrim(coalesce(p_goalie_name, ''))) = 0 then
        raise exception 'nom_requis' using errcode = '22023';
      end if;
      insert into public.goalies (club_id, selection_id, name)
      values (case when v_club.kind = 'club' then p_club end,
              case when v_club.kind = 'selection' then p_club end,
              left(btrim(p_goalie_name), 120))
      returning id into v_goalie;
    end if;
  else
    v_goalie := null;
  end if;

  insert into public.invitations (email, club_id, role, goalie_id, token_hash, expires_at, invited_by)
  values (v_email, p_club, p_role, v_goalie, p_token_hash, now() + interval '48 hours', p_actor)
  returning * into v_inv;

  insert into public.audit_log (actor_id, action, club_id, target_email, details)
  values (p_actor, 'invitation_envoyee', p_club, v_email, jsonb_build_object('invitation', v_inv.id, 'role', p_role));

  return jsonb_build_object('id', v_inv.id, 'email', v_email, 'role', p_role, 'club_name', v_club.name,
    'club_kind', v_club.kind, 'expires_at', v_inv.expires_at);
end $$;

-- Renvoi : nouveau token (l'ancien hash est remplacé, donc l'ancien lien ne marche plus) et 48 h de plus.
create function public.resend_invitation(p_actor uuid, p_id uuid, p_token_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_inv public.invitations;
  v_club public.clubs;
begin
  select * into v_inv from public.invitations where id = p_id for update;
  if not found then raise exception 'invitation_introuvable' using errcode = 'P0001'; end if;
  perform public.invite_rights(p_actor, v_inv.club_id, v_inv.role);
  if v_inv.used_at is not null then raise exception 'invitation_utilisee' using errcode = 'P0001'; end if;
  if v_inv.revoked_at is not null then raise exception 'invitation_annulee' using errcode = 'P0001'; end if;
  perform public.invite_rate_limit(p_actor);

  update public.invitations
     set token_hash = p_token_hash, expires_at = now() + interval '48 hours',
         send_count = send_count + 1, last_sent_at = now()
   where id = p_id
  returning * into v_inv;
  select * into v_club from public.clubs where id = v_inv.club_id;

  insert into public.audit_log (actor_id, action, club_id, target_email, details)
  values (p_actor, 'invitation_renvoyee', v_inv.club_id, v_inv.email, jsonb_build_object('invitation', p_id));

  return jsonb_build_object('id', v_inv.id, 'email', v_inv.email, 'role', v_inv.role, 'club_name', v_club.name,
    'club_kind', v_club.kind, 'expires_at', v_inv.expires_at);
end $$;

-- Lecture d'une invitation par son hash (page « Rejoindre le club »), sans la consommer.
create function public.invitation_by_hash(p_token_hash text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', i.id, 'email', i.email, 'role', i.role, 'club_name', c.name, 'club_kind', c.kind,
    'expires_at', i.expires_at,
    'status', case when i.revoked_at is not null then 'annulee' when i.used_at is not null then 'acceptee'
                   when i.expires_at <= now() then 'expiree' else 'en_attente' end)
  from public.invitations i join public.clubs c on c.id = i.club_id
  where i.token_hash = p_token_hash;
$$;

-- Acceptation : la ligne est verrouillée, puis marquée utilisée dans la même transaction.
-- Deux acceptations simultanées ne peuvent donc pas réussir toutes les deux.
-- Le compte doit avoir exactement l'adresse de l'invitation.
create function public.accept_invitation(p_token_hash text, p_user uuid, p_full_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_inv public.invitations;
  v_email text;
  v_name text := left(btrim(coalesce(p_full_name, '')), 120);
begin
  select * into v_inv from public.invitations where token_hash = p_token_hash for update;
  if not found then raise exception 'invitation_invalide' using errcode = 'P0001'; end if;
  if v_inv.revoked_at is not null then raise exception 'invitation_annulee' using errcode = 'P0001'; end if;
  if v_inv.used_at is not null then raise exception 'invitation_utilisee' using errcode = 'P0001'; end if;
  if v_inv.expires_at <= now() then raise exception 'invitation_expiree' using errcode = 'P0001'; end if;

  select lower(email) into v_email from auth.users where id = p_user;
  if v_email is null or v_email <> v_inv.email then
    raise exception 'email_different' using errcode = 'P0001';
  end if;

  update public.invitations set used_at = now() where id = v_inv.id and used_at is null;

  insert into public.profiles (id, role, full_name)
  values (p_user, v_inv.role::text::public.app_role, v_name)
  on conflict (id) do update set
    role = case when public.profiles.role = 'admin' then 'admin'::public.app_role
                when excluded.role = 'entraineur' then 'entraineur'::public.app_role
                else public.profiles.role end,
    full_name = case when public.profiles.full_name = '' then excluded.full_name else public.profiles.full_name end;

  update public.invitations set accepted_by = p_user where id = v_inv.id;

  insert into public.memberships (user_id, club_id, role_in_club)
  values (p_user, v_inv.club_id, v_inv.role)
  on conflict (user_id, club_id) do update set role_in_club = excluded.role_in_club;

  if v_inv.goalie_id is not null then
    update public.goalies set user_id = p_user
     where id = v_inv.goalie_id and (user_id is null or user_id = p_user);
    if not found then raise exception 'fiche_deja_liee' using errcode = 'P0001'; end if;
  end if;

  insert into public.audit_log (actor_id, action, club_id, target_user_id, target_email, details)
  values (p_user, 'invitation_acceptee', v_inv.club_id, p_user, v_inv.email,
          jsonb_build_object('invitation', v_inv.id, 'role', v_inv.role, 'invited_by', v_inv.invited_by));

  return jsonb_build_object('club_id', v_inv.club_id, 'role', v_inv.role);
end $$;

/* ---------- Appelées depuis le navigateur (auth.uid() = l'utilisateur connecté) ---------- */

create function public.revoke_invitation(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_inv public.invitations;
begin
  select * into v_inv from public.invitations where id = p_id for update;
  if not found then raise exception 'invitation_introuvable' using errcode = 'P0001'; end if;
  if not (public.is_admin() or (v_inv.role = 'joueur' and public.is_coach_of(v_inv.club_id))) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;
  if v_inv.used_at is not null then raise exception 'invitation_utilisee' using errcode = 'P0001'; end if;
  if v_inv.revoked_at is not null then return; end if;
  update public.invitations set revoked_at = now() where id = p_id;
  insert into public.audit_log (actor_id, action, club_id, target_email, details)
  values (auth.uid(), 'invitation_annulee', v_inv.club_id, v_inv.email, jsonb_build_object('invitation', p_id));
end $$;

-- Exclusion d'un membre. Le compte est conservé ; il perd l'accès au club.
-- Un entraîneur n'exclut que des joueurs de SES clubs ; l'admin peut aussi retirer un entraîneur.
create function public.exclude_member(p_club uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_role public.club_role;
  v_name text;
begin
  if auth.uid() is null or not (public.is_admin() or public.is_coach_of(p_club)) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;
  if p_user = auth.uid() then raise exception 'exclusion_de_soi' using errcode = 'P0001'; end if;
  select role_in_club into v_role from public.memberships where club_id = p_club and user_id = p_user for update;
  if not found then raise exception 'membre_introuvable' using errcode = 'P0001'; end if;
  if v_role = 'entraineur' and not public.is_admin() then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;
  select full_name into v_name from public.profiles where id = p_user;

  delete from public.memberships where club_id = p_club and user_id = p_user;
  -- Fiche du club : elle reste au club, mais n'est plus reliée au compte du joueur.
  update public.goalies set user_id = null
   where user_id = p_user and (club_id = p_club or (club_id is null and selection_id = p_club));
  -- Fiche d'un club suivie par cette sélection : la sélection ne la suit plus.
  update public.goalies set selection_id = null
   where user_id = p_user and selection_id = p_club and club_id is not null;

  insert into public.audit_log (actor_id, action, club_id, target_user_id, target_email, details)
  values (auth.uid(), 'exclusion', p_club, p_user,
          (select lower(email) from auth.users where id = p_user),
          jsonb_build_object('role', v_role, 'name', v_name));
end $$;

/* ---------- Droits d'exécution ---------- */
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.is_admin(), public.is_coach_of(uuid), public.is_coach_any(), public.is_member_of(uuid),
  public.can_manage_goalie(uuid), public.is_own_goalie(uuid), public.goalie_in_club(uuid, uuid),
  public.coaches_user(uuid), public.club_kind_of(uuid) to authenticated;
grant execute on function public.revoke_invitation(uuid), public.exclude_member(uuid, uuid) to authenticated;

grant execute on all functions in schema public to service_role;
