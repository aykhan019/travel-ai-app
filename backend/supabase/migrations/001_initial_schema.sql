-- ============================================================
-- TravelAI Database Schema
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor)
-- ============================================================

-- 1. User Profiles (extends Supabase auth.users)
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null default '',
  home_city text not null default '',
  preferences text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;

create policy "Users can read their own profile"
  on public.user_profiles for select
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on public.user_profiles for update
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.user_profiles for insert
  with check (auth.uid() = id);

-- Auto-update updated_at on changes
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger user_profiles_updated_at
  before update on public.user_profiles
  for each row
  execute function public.set_updated_at();


-- 2. Saved Itineraries
create table if not exists public.saved_itineraries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles(id) on delete cascade,
  title text not null,
  city text not null,
  itinerary_data jsonb not null,
  created_at timestamptz not null default now()
);

create index idx_saved_itineraries_user on public.saved_itineraries(user_id);

alter table public.saved_itineraries enable row level security;

create policy "Users can read their own itineraries"
  on public.saved_itineraries for select
  using (auth.uid() = user_id);

create policy "Users can insert their own itineraries"
  on public.saved_itineraries for insert
  with check (auth.uid() = user_id);

create policy "Users can delete their own itineraries"
  on public.saved_itineraries for delete
  using (auth.uid() = user_id);
