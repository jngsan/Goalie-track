-- Petit sous-ensemble de pgTAP (plan, is, ok, lives_ok, throws_like, finish) pour PGlite.
-- Mêmes noms et même sortie (« ok 1 - … » / « not ok 2 - … ») que pgTAP.
create schema extensions;
create function public._tap(pass boolean, descr text, diag text default null) returns text
language plpgsql as $$
declare n int := coalesce(nullif(current_setting('tap.n', true), ''), '0')::int + 1;
begin
  perform set_config('tap.n', n::text, false);
  if not pass then perform set_config('tap.failed', (coalesce(nullif(current_setting('tap.failed', true), ''), '0')::int + 1)::text, false); end if;
  return (case when pass then 'ok ' else 'not ok ' end) || n || ' - ' || descr || coalesce(E'\n# ' || diag, '');
end $$;
create function public.plan(n int) returns text language plpgsql as $$
begin perform set_config('tap.plan', n::text, false); perform set_config('tap.n', '0', false); perform set_config('tap.failed', '0', false); return '1..' || n; end $$;
create function public.ok(pass boolean, descr text) returns text language sql as $$ select public._tap(coalesce(pass, false), descr) $$;
create function public.is(have anyelement, want anyelement, descr text) returns text language sql as $$
  select public._tap(have is not distinct from want, descr, case when have is distinct from want then 'obtenu : ' || coalesce(have::text, 'NULL') || ', attendu : ' || coalesce(want::text, 'NULL') end) $$;
create function public.lives_ok(q text, descr text) returns text language plpgsql as $$
begin execute q; return public._tap(true, descr);
exception when others then return public._tap(false, descr, 'erreur : ' || sqlerrm); end $$;
create function public.throws_like(q text, pattern text, descr text) returns text language plpgsql as $$
begin execute q; return public._tap(false, descr, 'aucune erreur');
exception when others then return public._tap(sqlerrm like pattern, descr, case when sqlerrm not like pattern then 'erreur : ' || sqlerrm end); end $$;
create function public.finish() returns setof text language plpgsql as $$
declare p int := current_setting('tap.plan', true)::int; n int := current_setting('tap.n', true)::int;
begin
  if p is distinct from n then return next '# plan : ' || p || ' tests prévus, ' || n || ' exécutés'; end if;
end $$;
grant usage on schema extensions to anon, authenticated;
