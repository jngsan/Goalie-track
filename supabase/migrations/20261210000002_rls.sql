-- GoalieTrack : Row Level Security sur toutes les tables, et droits SQL minimaux.
-- Règle : le navigateur ne peut rien faire que ces policies n'autorisent, quel que soit le code du front.

alter table public.profiles enable row level security;
alter table public.clubs enable row level security;
alter table public.memberships enable row level security;
alter table public.goalies enable row level security;
alter table public.goalie_records enable row level security;
alter table public.goalie_sensitive enable row level security;
alter table public.trainings enable row level security;
alter table public.settings enable row level security;
alter table public.invitations enable row level security;
alter table public.audit_log enable row level security;

/* ---------- Droits SQL : on repart de zéro ---------- */
revoke all on all tables in schema public from anon, authenticated;

grant select on public.profiles, public.clubs, public.memberships, public.goalies, public.goalie_records,
  public.goalie_sensitive, public.trainings, public.settings, public.audit_log to authenticated;
grant update (full_name, locale) on public.profiles to authenticated;
grant insert, update, delete on public.clubs, public.goalies, public.goalie_records, public.goalie_sensitive,
  public.trainings, public.settings to authenticated;
-- Invitations : lecture sans la colonne token_hash. Aucune écriture directe (fonctions sécurisées seulement).
grant select (id, email, club_id, role, goalie_id, expires_at, used_at, revoked_at, invited_by, accepted_by,
  send_count, last_sent_at, created_at) on public.invitations to authenticated;
grant select on public.invitations_status to authenticated;

grant all on all tables in schema public to service_role;

/* ---------- profiles ---------- */
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin() or public.coaches_user(id));
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

/* ---------- clubs ---------- */
create policy clubs_select on public.clubs for select to authenticated
  using (public.is_admin() or public.is_member_of(id));
create policy clubs_insert on public.clubs for insert to authenticated with check (public.is_admin());
create policy clubs_update on public.clubs for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy clubs_delete on public.clubs for delete to authenticated using (public.is_admin());

/* ---------- memberships : lecture seulement (écriture par fonctions sécurisées) ---------- */
create policy memberships_select on public.memberships for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or public.is_coach_of(club_id));

/* ---------- goalies ---------- */
create policy goalies_select on public.goalies for select to authenticated
  using (public.is_admin() or public.is_coach_of(club_id) or public.is_coach_of(selection_id)
    or (user_id = auth.uid() and (public.is_member_of(club_id) or public.is_member_of(selection_id))));
create policy goalies_insert on public.goalies for insert to authenticated
  with check (public.is_admin() or (
    (club_id is not null or selection_id is not null)
    and (club_id is null or public.is_coach_of(club_id))
    and (selection_id is null or public.is_coach_of(selection_id))));
create policy goalies_update on public.goalies for update to authenticated
  using (public.is_admin() or public.is_coach_of(club_id) or public.is_coach_of(selection_id))
  with check (public.is_admin() or public.is_coach_of(club_id) or public.is_coach_of(selection_id));
create policy goalies_delete on public.goalies for delete to authenticated using (public.is_admin());

/* ---------- goalie_records ----------
   Le joueur ne lit que ses matchs, ses tirs, ses objectifs et la partie publique de sa fiche.
   Notes, évaluations, clips, fiches d'entraînement et documents restent aux entraîneurs. */
create policy records_select on public.goalie_records for select to authenticated
  using (public.can_manage_goalie(goalie_id)
    or (public.is_own_goalie(goalie_id) and (collection in ('matches', 'goals', 'infos') or collection like 'events.%')));
create policy records_insert on public.goalie_records for insert to authenticated
  with check (public.can_manage_goalie(goalie_id));
create policy records_update on public.goalie_records for update to authenticated
  using (public.can_manage_goalie(goalie_id)) with check (public.can_manage_goalie(goalie_id));
create policy records_delete on public.goalie_records for delete to authenticated
  using (public.can_manage_goalie(goalie_id));

/* ---------- goalie_sensitive : admin seulement ---------- */
create policy sensitive_all on public.goalie_sensitive for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

/* ---------- trainings ---------- */
create policy trainings_select on public.trainings for select to authenticated
  using (public.is_admin() or public.is_coach_of(club_id)
    or (goalie_id is not null and public.is_own_goalie(goalie_id)));
create policy trainings_insert on public.trainings for insert to authenticated
  with check ((public.is_admin() or public.is_coach_of(club_id))
    and (goalie_id is null or public.goalie_in_club(goalie_id, club_id)));
create policy trainings_update on public.trainings for update to authenticated
  using (public.is_admin() or public.is_coach_of(club_id))
  with check ((public.is_admin() or public.is_coach_of(club_id))
    and (goalie_id is null or public.goalie_in_club(goalie_id, club_id)));
create policy trainings_delete on public.trainings for delete to authenticated
  using (public.is_admin() or public.is_coach_of(club_id));

/* ---------- settings ---------- */
create policy settings_select on public.settings for select to authenticated
  using (key in ('config', 'exlib') or public.is_admin());
create policy settings_insert on public.settings for insert to authenticated
  with check (public.is_admin() or (key = 'exlib' and public.is_coach_any()));
create policy settings_update on public.settings for update to authenticated
  using (public.is_admin() or (key = 'exlib' and public.is_coach_any()))
  with check (public.is_admin() or (key = 'exlib' and public.is_coach_any()));
create policy settings_delete on public.settings for delete to authenticated using (public.is_admin());

/* ---------- invitations : lecture seulement ---------- */
create policy invitations_select on public.invitations for select to authenticated
  using (public.is_admin() or invited_by = auth.uid() or (role = 'joueur' and public.is_coach_of(club_id)));

/* ---------- audit_log : admin seulement ---------- */
create policy audit_select on public.audit_log for select to authenticated using (public.is_admin());
