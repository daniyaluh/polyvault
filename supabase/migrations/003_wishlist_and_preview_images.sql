-- ============================================================================
-- Migration 003: Add wishlist table and preview_images column to assets
-- ============================================================================

-- 1. Add preview_images array to assets (multiple preview images for carousel)
alter table public.assets
  add column if not exists preview_images text[] not null default '{}';

-- 2. Create wishlists table
create table if not exists public.wishlists (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid not null references public.user_profiles(id) on delete cascade,
  asset_id   uuid not null references public.assets(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, asset_id)
);

-- Indexes
create index if not exists idx_wishlists_user  on public.wishlists (user_id);
create index if not exists idx_wishlists_asset on public.wishlists (asset_id);

-- RLS
alter table public.wishlists enable row level security;

create policy "Users can view their own wishlist"
  on public.wishlists for select
  using (auth.uid() = user_id);

create policy "Users can add to their own wishlist"
  on public.wishlists for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can remove from their own wishlist"
  on public.wishlists for delete
  to authenticated
  using (auth.uid() = user_id);
