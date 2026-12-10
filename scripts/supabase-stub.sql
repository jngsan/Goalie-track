-- Imitation minimale de Supabase pour lancer les tests sans Docker (Postgres embarqué PGlite).
-- Sur un vrai projet Supabase, ces objets existent déjà : ce fichier n'y est jamais exécuté.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
-- Comme Supabase : par défaut, les rôles de l'API reçoivent tous les droits sur les nouvelles tables.
-- Les migrations doivent donc les retirer elles-mêmes (c'est ce que l'on vérifie).
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
