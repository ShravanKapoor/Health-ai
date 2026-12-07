-- Health.AI: daily mood and energy check-ins. Safe to run more than once.
create table if not exists public.mood_logs (
  user_id uuid not null references auth.users (id) on delete cascade,
  logged_on date not null,
  mood smallint not null check (mood between 1 and 5),
  energy smallint not null check (energy between 1 and 5),
  note text check (char_length(note) <= 200),
  created_at timestamptz not null default now(),
  primary key (user_id, logged_on)
);
alter table public.mood_logs enable row level security;
drop policy if exists "Own rows" on public.mood_logs;
create policy "Own rows" on public.mood_logs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.mood_logs to authenticated;
notify pgrst, 'reload schema';
