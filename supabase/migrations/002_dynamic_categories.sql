-- ============================================================================
-- Migration: Replace fixed category enum with dynamic categories table
-- ============================================================================
-- Run this in Supabase SQL Editor.
-- ============================================================================

-- 1. Create categories table
create table if not exists public.categories (
  id          uuid primary key default uuid_generate_v4(),
  slug        text not null unique,
  name        text not null,
  description text not null default '',
  icon        text not null default 'Package',       -- Lucide icon name
  color       text not null default 'violet',        -- Tailwind color name
  sort_order  integer not null default 0,
  is_visible  boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Auto-update timestamps
create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- RLS — categories are publicly readable
alter table public.categories enable row level security;

create policy "Categories are publicly readable"
  on public.categories for select
  using (true);

create policy "Admins can insert categories"
  on public.categories for insert
  to authenticated
  with check (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Admins can update categories"
  on public.categories for update
  to authenticated
  using (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Admins can delete categories"
  on public.categories for delete
  to authenticated
  using (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- 2. Change assets.category from enum to plain text
--    (allows any category slug, no enum migrations needed)
alter table public.assets
  alter column category type text using category::text;

-- Drop the old enum (if it exists)
drop type if exists public.asset_category;

-- 3. Change assets.format from enum to plain text
--    (allows adding new formats without migrations)
alter table public.assets
  alter column format type text using format::text;

drop type if exists public.asset_format;

-- 4. Remove the seed data (user will add real products)
delete from public.assets;
