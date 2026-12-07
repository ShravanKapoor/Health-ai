-- Health.AI: opt-in weekly report email. Safe to run more than once.
alter table public.profiles add column if not exists weekly_email boolean not null default false;
alter table public.profiles add column if not exists last_report_on date;
notify pgrst, 'reload schema';
