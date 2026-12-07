-- Health.AI: AI meal plans and a per-person daily AI quota. Safe to run more than once.
create table if not exists public.meal_plans (
  user_id uuid not null references auth.users (id) on delete cascade,
  week_start date not null,
  prefs jsonb not null default '{}',
  plan jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, week_start)
);
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  kind text not null check (kind in ('photo', 'coach', 'plan')),
  count int not null default 0,
  primary key (user_id, day, kind)
);
alter table public.meal_plans enable row level security;
alter table public.ai_usage enable row level security;
drop policy if exists "Own rows" on public.meal_plans;
create policy "Own rows" on public.meal_plans for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Read own usage" on public.ai_usage;
create policy "Read own usage" on public.ai_usage for select to authenticated using ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.meal_plans to authenticated;
grant select on public.ai_usage to authenticated;

-- Counts one AI call and says whether it is within today's limit. People can't edit their own counts.
create or replace function public.use_ai(p_kind text, p_limit int)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if auth.uid() is null then return false; end if;
  insert into public.ai_usage (user_id, day, kind, count) values (auth.uid(), (now() at time zone 'utc')::date, p_kind, 1)
  on conflict (user_id, day, kind) do update set count = public.ai_usage.count + 1
  returning count into n;
  return n <= p_limit;
end $$;
revoke all on function public.use_ai(text, int) from public, anon;
grant execute on function public.use_ai(text, int) to authenticated;
notify pgrst, 'reload schema';
