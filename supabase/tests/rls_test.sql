-- Tests des droits (pgTAP). Lancer avec : supabase test db
-- Ou sans Docker : npm run test:rls (Postgres embarqué, voir scripts/test-rls.mjs).
-- Tout se passe dans une transaction annulée à la fin : la base n'est pas modifiée.
begin;
create extension if not exists pgtap with schema extensions;
select plan(56);

/* ---------- Données de test (en tant que postgres) ----------
   Club A : entraîneur coachA, joueurs p1 (fiche gA1, suivie aussi par la sélection S) et p2 (fiche gA2)
   Club B : entraîneur coachB, joueur p3 (fiche gB1)
   Sélection S : entraîneur coachS */
insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000001', 'admin@test.ch'),
  ('a0000000-0000-4000-8000-000000000002', 'coach.a@test.ch'),
  ('a0000000-0000-4000-8000-000000000003', 'coach.b@test.ch'),
  ('a0000000-0000-4000-8000-000000000004', 'p1@test.ch'),
  ('a0000000-0000-4000-8000-000000000005', 'p2@test.ch'),
  ('a0000000-0000-4000-8000-000000000006', 'p3@test.ch'),
  ('a0000000-0000-4000-8000-000000000007', 'coach.s@test.ch');
insert into public.profiles (id, role, full_name) values
  ('a0000000-0000-4000-8000-000000000001', 'admin', 'Admin'),
  ('a0000000-0000-4000-8000-000000000002', 'entraineur', 'Coach A'),
  ('a0000000-0000-4000-8000-000000000003', 'entraineur', 'Coach B'),
  ('a0000000-0000-4000-8000-000000000004', 'joueur', 'Joueur 1'),
  ('a0000000-0000-4000-8000-000000000005', 'joueur', 'Joueur 2'),
  ('a0000000-0000-4000-8000-000000000006', 'joueur', 'Joueur 3'),
  ('a0000000-0000-4000-8000-000000000007', 'entraineur', 'Coach S');
insert into public.clubs (id, name, kind) values
  ('c0000000-0000-4000-8000-000000000001', 'Club A', 'club'),
  ('c0000000-0000-4000-8000-000000000002', 'Club B', 'club'),
  ('c0000000-0000-4000-8000-000000000003', 'Sélection S', 'selection');
insert into public.memberships (user_id, club_id, role_in_club) values
  ('a0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001', 'entraineur'),
  ('a0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000002', 'entraineur'),
  ('a0000000-0000-4000-8000-000000000007', 'c0000000-0000-4000-8000-000000000003', 'entraineur'),
  ('a0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000001', 'joueur'),
  ('a0000000-0000-4000-8000-000000000005', 'c0000000-0000-4000-8000-000000000001', 'joueur'),
  ('a0000000-0000-4000-8000-000000000006', 'c0000000-0000-4000-8000-000000000002', 'joueur');
insert into public.goalies (id, club_id, selection_id, user_id, name) values
  ('b0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000004', 'Gardien A1'),
  ('b0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001', null, 'a0000000-0000-4000-8000-000000000005', 'Gardien A2'),
  ('b0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000002', null, 'a0000000-0000-4000-8000-000000000006', 'Gardien B1');
insert into public.goalie_records (goalie_id, collection, data)
select g, c, '{"items":[]}'::jsonb
from unnest(array['b0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000003']::uuid[]) g,
     unnest(array['matches', 'events.m1', 'notes', 'infos', 'profile']) c;
insert into public.goalie_sensitive (goalie_id, collection, data) values
  ('b0000000-0000-4000-8000-000000000001', 'medical', '{"items":[{"text":"confidentiel"}]}'),
  ('b0000000-0000-4000-8000-000000000003', 'infos', '{"items":[{"phone":"079"}]}');
insert into public.trainings (id, club_id, goalie_id) values
  ('tA', 'c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001'),
  ('tB', 'c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000003');
insert into public.settings (key, data) values ('config', '{}'), ('contacts', '{"v":[{"name":"Parent"}]}');

/* ---------- Entraîneur du club A ---------- */
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);

select is((select count(*)::int from public.goalies), 2, 'entraîneur A : voit les 2 fiches de son club');
select is((select count(*)::int from public.goalies where club_id = 'c0000000-0000-4000-8000-000000000002'), 0, 'entraîneur A : ne voit aucune fiche du club B');
select is((select count(*)::int from public.goalie_records where goalie_id = 'b0000000-0000-4000-8000-000000000003'), 0, 'entraîneur A : ne lit aucune donnée du gardien du club B');
select is((select count(*)::int from public.goalie_records where goalie_id = 'b0000000-0000-4000-8000-000000000001'), 5, 'entraîneur A : lit toutes les données de son gardien, notes comprises');
select is((select count(*)::int from public.trainings), 1, 'entraîneur A : ne voit que les entraînements de son club');
select is((select count(*)::int from public.clubs), 1, 'entraîneur A : ne voit que son club');
select is((select count(*)::int from public.goalie_sensitive), 0, 'entraîneur A : aucune donnée sensible (admin seulement)');
select is((select count(*)::int from public.settings where key = 'contacts'), 0, 'entraîneur A : pas d’accès aux contacts');
select is((select count(*)::int from public.audit_log), 0, 'entraîneur A : pas d’accès au journal');
select is((select count(*)::int from public.profiles), 3, 'entraîneur A : voit son profil et ceux des 2 joueurs de son club');
select lives_ok($$update public.goalies set name = 'Piraté' where id = 'b0000000-0000-4000-8000-000000000003'$$, 'entraîneur A : modifier une fiche du club B ne fait rien');
select throws_like($$insert into public.goalies (club_id, name) values ('c0000000-0000-4000-8000-000000000002', 'Intrus')$$, '%row-level security%', 'entraîneur A : ne peut pas créer de fiche dans le club B');
select throws_like($$insert into public.goalie_records (goalie_id, collection, data) values ('b0000000-0000-4000-8000-000000000003', 'notes', '{}')$$, '%row-level security%', 'entraîneur A : ne peut pas écrire dans les données du club B');
select throws_like($$insert into public.trainings (id, club_id) values ('x1', 'c0000000-0000-4000-8000-000000000002')$$, '%row-level security%', 'entraîneur A : ne peut pas créer d’entraînement pour le club B');
select throws_like($$update public.goalies set club_id = 'c0000000-0000-4000-8000-000000000002' where id = 'b0000000-0000-4000-8000-000000000002'$$, '%acces_refuse%', 'entraîneur A : ne peut pas déplacer une fiche vers un autre club');
select throws_like($$update public.goalies set user_id = 'a0000000-0000-4000-8000-000000000006' where id = 'b0000000-0000-4000-8000-000000000002'$$, '%acces_refuse%', 'entraîneur A : ne peut pas relier une fiche à un compte');
select throws_like($$insert into public.memberships (user_id, club_id, role_in_club) values ('a0000000-0000-4000-8000-000000000006', 'c0000000-0000-4000-8000-000000000001', 'joueur')$$, '%permission denied%', 'entraîneur A : ne peut pas ajouter un membre directement');
select throws_like($$update public.profiles set role = 'admin' where id = 'a0000000-0000-4000-8000-000000000002'$$, '%permission denied%', 'entraîneur A : ne peut pas changer son propre rôle');
select throws_like($$select token_hash from public.invitations$$, '%permission denied%', 'entraîneur A : ne lit jamais le hash des tokens');
select throws_like($$select public.create_invitation('a0000000-0000-4000-8000-000000000002', 'x@test.ch', 'c0000000-0000-4000-8000-000000000001', 'joueur', null, 'X', repeat('9', 64))$$, '%permission denied%', 'entraîneur A : ne peut pas créer une invitation sans passer par l’Edge Function');
select throws_like($$select public.exclude_member('c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000006')$$, '%acces_refuse%', 'entraîneur A : ne peut pas exclure un joueur du club B');
select lives_ok($$select public.exclude_member('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005')$$, 'entraîneur A : exclut le joueur 2 de son club');

/* ---------- Entraîneur de la sélection S ---------- */
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000007","role":"authenticated"}', true);
select is((select array_agg(name order by name) from public.goalies), array['Gardien A1'], 'entraîneur S : voit seulement la fiche suivie par sa sélection');

/* ---------- Joueur 1 ---------- */
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
select is((select array_agg(name order by name) from public.goalies), array['Gardien A1'], 'joueur 1 : ne voit que sa propre fiche');
select is((select count(*)::int from public.goalie_records where goalie_id <> 'b0000000-0000-4000-8000-000000000001'), 0, 'joueur 1 : ne lit aucune autre fiche');
select is((select array_agg(collection order by collection) from public.goalie_records), array['events.m1', 'infos', 'matches'], 'joueur 1 : lit ses matchs, ses tirs et sa fiche publique, ni les notes ni la partie entraîneurs');
select is((select count(*)::int from public.goalie_sensitive), 0, 'joueur 1 : pas d’accès à son dossier médical');
select is((select count(*)::int from public.trainings), 1, 'joueur 1 : voit ses entraînements');
select is((select count(*)::int from public.profiles), 1, 'joueur 1 : ne voit que son profil');
select is((select count(*)::int from public.invitations_status), 0, 'joueur 1 : ne voit aucune invitation');
select lives_ok($$update public.goalies set name = 'Moi' where id = 'b0000000-0000-4000-8000-000000000001'$$, 'joueur 1 : modifier sa fiche ne fait rien (lecture seule)');
select throws_like($$insert into public.goalie_records (goalie_id, collection, data) values ('b0000000-0000-4000-8000-000000000001', 'goals', '{}')$$, '%row-level security%', 'joueur 1 : ne peut pas écrire dans sa fiche');
select throws_like($$select public.exclude_member('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004')$$, '%acces_refuse%', 'joueur 1 : ne peut exclure personne');

/* ---------- Joueur 2, exclu du club A ---------- */
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
select is((select count(*)::int from public.goalies), 0, 'joueur exclu : ne voit plus sa fiche');
select is((select count(*)::int from public.goalie_records), 0, 'joueur exclu : ne lit plus aucune donnée du club');
select is((select count(*)::int from public.memberships), 0, 'joueur exclu : n’est plus membre');

/* ---------- Visiteur non connecté ---------- */
set local role anon;
select set_config('request.jwt.claims', '', true);
select throws_like($$select count(*) from public.goalies$$, '%permission denied%', 'visiteur : aucun accès');

/* ---------- Vérifications en tant que postgres ---------- */
reset role;
select is((select name from public.goalies where id = 'b0000000-0000-4000-8000-000000000003'), 'Gardien B1', 'la fiche du club B n’a pas été modifiée');
select is((select name from public.goalies where id = 'b0000000-0000-4000-8000-000000000001'), 'Gardien A1', 'la fiche du joueur 1 n’a pas été modifiée');
select is((select user_id from public.goalies where id = 'b0000000-0000-4000-8000-000000000002'), null::uuid, 'exclusion : la fiche reste au club mais n’est plus reliée au compte');
select is((select count(*)::int from public.audit_log where action = 'exclusion' and actor_id = 'a0000000-0000-4000-8000-000000000002' and target_user_id = 'a0000000-0000-4000-8000-000000000005'), 1, 'exclusion : tracée dans le journal (qui, qui, quand)');

/* ---------- Invitations (comme l'Edge Function, avec la clé service_role) ---------- */
select lives_ok($$select public.create_invitation('a0000000-0000-4000-8000-000000000002', ' Nouveau@Test.ch ', 'c0000000-0000-4000-8000-000000000001', 'joueur', null, 'Nouveau Gardien', repeat('1', 64))$$, 'invitation : un entraîneur invite un gardien dans son club');
select throws_like($$select public.create_invitation('a0000000-0000-4000-8000-000000000002', 'coach2@test.ch', 'c0000000-0000-4000-8000-000000000001', 'entraineur', null, null, repeat('2', 64))$$, '%acces_refuse%', 'invitation : un entraîneur ne peut pas inviter un entraîneur');
select throws_like($$select public.create_invitation('a0000000-0000-4000-8000-000000000002', 'z@test.ch', 'c0000000-0000-4000-8000-000000000002', 'joueur', null, 'Z', repeat('2', 64))$$, '%acces_refuse%', 'invitation : un entraîneur ne peut pas inviter dans un autre club');
select throws_like($$select public.create_invitation('a0000000-0000-4000-8000-000000000002', 'nouveau@test.ch', 'c0000000-0000-4000-8000-000000000001', 'joueur', null, 'Doublon', repeat('2', 64))$$, '%invitation_en_attente%', 'invitation : pas de doublon en attente pour la même adresse');
select throws_like($$select public.accept_invitation(repeat('1', 64), 'a0000000-0000-4000-8000-000000000006', 'Autre')$$, '%email_different%', 'invitation : refusée si le compte n’a pas l’adresse invitée');
insert into auth.users (id, email) values ('a0000000-0000-4000-8000-000000000009', 'nouveau@test.ch');
select lives_ok($$select public.accept_invitation(repeat('1', 64), 'a0000000-0000-4000-8000-000000000009', 'Nouveau Gardien')$$, 'invitation : acceptée par le compte de la bonne adresse');
select is((select g.user_id from public.goalies g join public.invitations i on i.goalie_id = g.id where i.token_hash = repeat('1', 64)), 'a0000000-0000-4000-8000-000000000009'::uuid, 'invitation : la nouvelle fiche est reliée au compte du joueur');
select throws_like($$select public.accept_invitation(repeat('1', 64), 'a0000000-0000-4000-8000-000000000009', 'Nouveau Gardien')$$, '%invitation_utilisee%', 'invitation : usage unique');
select lives_ok($$select public.create_invitation('a0000000-0000-4000-8000-000000000002', 'tard@test.ch', 'c0000000-0000-4000-8000-000000000001', 'joueur', null, 'Tard', repeat('3', 64))$$, 'invitation : seconde invitation');
update public.invitations set expires_at = now() - interval '1 minute' where token_hash = repeat('3', 64);
insert into auth.users (id, email) values ('a0000000-0000-4000-8000-00000000000a', 'tard@test.ch');
select throws_like($$select public.accept_invitation(repeat('3', 64), 'a0000000-0000-4000-8000-00000000000a', 'Tard')$$, '%invitation_expiree%', 'invitation : refusée après 48 h');
select lives_ok($$select public.resend_invitation('a0000000-0000-4000-8000-000000000002', (select id from public.invitations where token_hash = repeat('3', 64)), repeat('4', 64))$$, 'invitation : renvoi avec un nouveau token');
select is(public.invitation_by_hash(repeat('3', 64)), null::jsonb, 'invitation : l’ancien lien ne fonctionne plus après un renvoi');

-- Annulation par l'entraîneur, puis tentative d'acceptation
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select lives_ok($$select public.revoke_invitation((select id from public.invitations_status where email = 'tard@test.ch'))$$, 'invitation : annulée par l’entraîneur');
reset role;
select throws_like($$select public.accept_invitation(repeat('4', 64), 'a0000000-0000-4000-8000-00000000000a', 'Tard')$$, '%invitation_annulee%', 'invitation : refusée une fois annulée');

-- Limite d'envoi : 20 invitations par heure et par entraîneur
do $$ begin
  for i in 1..20 loop
    perform public.create_invitation('a0000000-0000-4000-8000-000000000003', 'lot' || i || '@test.ch', 'c0000000-0000-4000-8000-000000000002', 'joueur', null, 'Lot ' || i, lpad(to_hex(i), 64, 'a'));
  end loop;
end $$;
select throws_like($$select public.create_invitation('a0000000-0000-4000-8000-000000000003', 'lot21@test.ch', 'c0000000-0000-4000-8000-000000000002', 'joueur', null, 'Lot 21', repeat('b', 64))$$, '%limite_atteinte%', 'invitation : la 21e de l’heure est refusée');

select * from finish();
rollback;
