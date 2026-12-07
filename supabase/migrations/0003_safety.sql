-- Health.AI: production safety. Safe to run more than once.
-- Adds rate limiting, self-service account deletion, a keep-awake ping,
-- and removes table access for signed-out visitors (RLS still guards everything).

-- 1. Rate limiting --------------------------------------------------------
-- Counters live in a table nobody can read directly; only the function below touches it.
create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 0,
  primary key (key, window_start)
);
alter table public.rate_limits enable row level security; -- no policies on purpose
revoke all on public.rate_limits from anon, authenticated;

-- Counts one hit and says whether the caller is still under the limit.
-- Signed-in callers are always keyed by their own user id, so nobody can use up
-- someone else's allowance. Signed-out callers pass a key the server derives
-- from their IP with a secret, so it can't be guessed either.
create or replace function public.rate_limit_hit(bucket text, max_hits int, window_seconds int, client_key text default null)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  k text;
  w timestamptz;
  n int;
begin
  if bucket !~ '^[a-z0-9_-]{1,40}$' or max_hits < 1 or window_seconds < 1 or window_seconds > 86400 then
    raise exception 'invalid rate limit arguments';
  end if;
  k := bucket || ':' || coalesce((select auth.uid())::text, 'anon:' || left(coalesce(client_key, 'none'), 64));
  w := to_timestamp(floor(extract(epoch from now()) / window_seconds) * window_seconds);
  insert into public.rate_limits as r (key, window_start, hits) values (k, w, 1)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning r.hits into n;
  -- Tidy up old counters now and then.
  if random() < 0.02 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;
  return n <= max_hits;
end;
$$;
revoke execute on function public.rate_limit_hit(text, int, int, text) from public;
grant execute on function public.rate_limit_hit(text, int, int, text) to anon, authenticated;

-- 2. Delete my account ----------------------------------------------------
-- Removes the signed-in user. Every table references auth.users with
-- "on delete cascade", so their profile, goals and logs go with it.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = uid;
end;
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 3. Keep-awake ping ------------------------------------------------------
create or replace function public.ping()
returns text
language sql
stable
set search_path = ''
as $$ select 'ok'::text $$;
grant execute on function public.ping() to anon, authenticated;

-- 4. Signed-out visitors get no table access at all -----------------------
-- RLS already returns nothing to them; this closes the door one level earlier.
do $$
declare t text;
begin
  foreach t in array array['profiles', 'goals', 'food_logs', 'water_logs', 'weight_logs', 'mood_logs', 'push_subscriptions', 'meal_plans', 'ai_usage', 'activity_logs', 'wearable_connections'] loop
    if to_regclass('public.' || t) is not null then
      execute format('revoke all on public.%I from anon', t);
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';
