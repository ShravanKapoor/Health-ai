-- Health.AI phase 0: profiles and daily targets.
-- Every table is locked down with row-level security: a user can only see and change their own rows.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  sex text check (sex in ('male', 'female', 'other')),
  birth_year int check (birth_year between 1900 and 2100), -- age 16+ is checked by the app
  height_cm numeric(5,1) check (height_cm between 120 and 230),
  activity_level text check (activity_level in ('sedentary', 'light', 'moderate', 'active', 'athlete')),
  units text not null default 'metric' check (units in ('metric', 'imperial')),
  timezone text not null default 'UTC',
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.goals (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  goal text not null check (goal in ('lose', 'maintain', 'gain')),
  kcal_target int not null check (kcal_target between 1000 and 6000),
  protein_g int not null check (protein_g >= 0),
  carbs_g int not null check (carbs_g >= 0),
  fat_g int not null check (fat_g >= 0),
  water_ml int not null check (water_ml >= 0),
  start_weight_kg numeric(5,1) not null check (start_weight_kg between 35 and 300),
  starts_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index goals_user_latest on public.goals (user_id, starts_on desc, id desc);

alter table public.profiles enable row level security;
alter table public.goals enable row level security;

create policy "Read own profile" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "Update own profile" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "Read own goals" on public.goals for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add own goals" on public.goals for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Delete own goals" on public.goals for delete to authenticated using ((select auth.uid()) = user_id);

-- Create an empty profile as soon as someone signs up.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 60));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
