-- Fitora: таблица для облачного хранения данных пользователя.
-- Supabase → SQL Editor → New query → вставить → Run.
create table if not exists public.user_data (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_data enable row level security;

-- каждый видит и меняет только свою строку
create policy "own select" on public.user_data for select using (auth.uid() = user_id);
create policy "own insert" on public.user_data for insert with check (auth.uid() = user_id);
create policy "own update" on public.user_data for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own delete" on public.user_data for delete using (auth.uid() = user_id);

-- доступ к таблице только для вошедших пользователей (правила выше ограничивают их своей строкой)
grant select, insert, update, delete on public.user_data to authenticated;
