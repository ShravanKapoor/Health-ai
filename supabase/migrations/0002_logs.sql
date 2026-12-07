-- Health.AI phase 1: food diary, water and weight. Safe to run more than once.

create table if not exists public.food_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  eaten_on date not null,
  meal text not null check (meal in ('breakfast', 'lunch', 'dinner', 'snacks')),
  name text not null check (char_length(name) between 1 and 120),
  brand text check (char_length(brand) <= 80),
  serving text not null check (char_length(serving) <= 60),
  quantity numeric(6,2) not null check (quantity > 0 and quantity <= 100),
  kcal int not null check (kcal between 0 and 10000),
  protein_g numeric(6,1) not null default 0 check (protein_g >= 0),
  carbs_g numeric(6,1) not null default 0 check (carbs_g >= 0),
  fat_g numeric(6,1) not null default 0 check (fat_g >= 0),
  source text not null default 'custom' check (source in ('builtin', 'off', 'usda', 'custom')),
  external_id text,
  created_at timestamptz not null default now()
);
create index if not exists food_logs_user_day on public.food_logs (user_id, eaten_on);

create table if not exists public.water_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  logged_on date not null,
  ml int not null check (ml between 1 and 3000),
  created_at timestamptz not null default now()
);
create index if not exists water_logs_user_day on public.water_logs (user_id, logged_on);

create table if not exists public.weight_logs (
  user_id uuid not null references auth.users (id) on delete cascade,
  logged_on date not null,
  weight_kg numeric(5,1) not null check (weight_kg between 30 and 300),
  created_at timestamptz not null default now(),
  primary key (user_id, logged_on)
);

alter table public.food_logs enable row level security;
alter table public.water_logs enable row level security;
alter table public.weight_logs enable row level security;

do $$
declare t text;
begin
  foreach t in array array['food_logs', 'water_logs', 'weight_logs'] loop
    execute format('drop policy if exists "Own rows" on public.%I', t);
    execute format('create policy "Own rows" on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

notify pgrst, 'reload schema';
