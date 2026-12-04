-- Подлёдка: база для личного кабинета и заказов.
-- Выполнить один раз: Supabase → SQL Editor → New query → вставить → Run.

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  name text,
  phone text,
  address text,
  updated_at timestamptz default now()
);

create table if not exists public.orders (
  id bigint generated always as identity primary key,
  number text unique not null,
  user_id uuid references auth.users on delete set null,
  name text not null,
  phone text not null,
  email text not null,
  country text,
  delivery text,
  address text,
  payment text,
  comment text,
  items jsonb not null,
  total_byn numeric,
  currency text,
  status text not null default 'new'
    check (status in ('new','accepted','in_work','ready','sent','done','canceled')),
  tg_chat_id bigint,
  tg_message_id bigint,
  created_at timestamptz not null default now()
);
create index if not exists orders_email_idx on public.orders (lower(email));

alter table public.profiles enable row level security;
alter table public.orders enable row level security;

-- Профиль: каждый видит и правит только свой
drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles for select using (auth.uid() = id);
drop policy if exists "own profile write" on public.profiles;
create policy "own profile write" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update using (auth.uid() = id);

-- Заказы: покупатель видит заказы, оформленные на его email (даже если оформлял без входа).
-- Создаёт и меняет заказы только серверная функция (service role), поэтому политик на запись нет.
drop policy if exists "own orders read" on public.orders;
create policy "own orders read" on public.orders for select
  using (auth.uid() = user_id or lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
