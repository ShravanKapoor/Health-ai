-- Health.AI: wearable connections (Google Health API) and daily activity. Safe to run more than once.
-- Tokens are encrypted by the app and only the server (secret key) can write these tables.
create table if not exists public.wearable_connections (
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null check (provider in ('google_health')),
  refresh_token_enc text not null,
  connected_at timestamptz not null default now(),
  last_sync_at timestamptz,
  primary key (user_id, provider)
);
create table if not exists public.activity_logs (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  source text not null check (source in ('google_health')),
  steps int check (steps between 0 and 200000),
  active_kcal int check (active_kcal between 0 and 20000),
  updated_at timestamptz not null default now(),
  primary key (user_id, day, source)
);
alter table public.wearable_connections enable row level security;
alter table public.activity_logs enable row level security;
drop policy if exists "Read own" on public.wearable_connections;
create policy "Read own" on public.wearable_connections for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Read own" on public.activity_logs;
create policy "Read own" on public.activity_logs for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.wearable_connections from anon, authenticated;
grant select (user_id, provider, connected_at, last_sync_at) on public.wearable_connections to authenticated;
grant select on public.activity_logs to authenticated;
notify pgrst, 'reload schema';
