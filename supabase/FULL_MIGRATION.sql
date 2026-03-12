-- ============================================================================
-- PolyVault — FULL DATABASE SETUP (paste into Supabase SQL Editor)
-- ============================================================================
-- IDEMPOTENT — safe to run multiple times. Skips what already exists.
-- ============================================================================

-- Enable required extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm";

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. USER PROFILES
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.user_profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  email             text not null,
  display_name      text not null default '',
  avatar_url        text,
  stripe_customer_id text unique,
  role              text not null default 'user' check (role in ('user', 'admin')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- Add columns that might be missing from an older schema
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='user_profiles' and column_name='role') then
    alter table public.user_profiles add column role text not null default 'user' check (role in ('user', 'admin'));
  end if;
end $$;

-- Auto-create a profile row when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS helper: check admin without triggering RLS recursion
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- RLS for user_profiles
alter table public.user_profiles enable row level security;

drop policy if exists "Users can view their own profile" on public.user_profiles;
create policy "Users can view their own profile"
  on public.user_profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.user_profiles;
create policy "Users can update their own profile"
  on public.user_profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Admins can view all profiles" on public.user_profiles;
create policy "Admins can view all profiles"
  on public.user_profiles for select
  to authenticated
  using ( auth.uid() = id or public.is_admin() );

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. ASSETS
-- ─────────────────────────────────────────────────────────────────────────────

do $$ begin
  if not exists (select 1 from pg_type where typname = 'asset_license') then
    create type public.asset_license as enum ('personal', 'commercial', 'enterprise');
  end if;
end $$;

create table if not exists public.assets (
  id                uuid primary key default uuid_generate_v4(),
  slug              text not null unique,
  name              text not null,
  description       text not null default '',
  category          text not null,
  format            text not null,
  license           public.asset_license not null default 'personal',
  price_cents       integer not null check (price_cents >= 0),

  -- R2 pointers
  preview_url       text not null,
  preview_images    text[] not null default '{}',
  model_preview_url text,
  video_preview_url text,
  file_key          text not null,

  file_size_bytes   bigint not null default 0,
  poly_count        integer,
  resolution        text,
  tags              text[] not null default '{}',
  is_featured       boolean not null default false,

  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- Add preview_images if missing from older schema
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='assets' and column_name='preview_images') then
    alter table public.assets add column preview_images text[] not null default '{}';
  end if;
end $$;

-- Indexes (IF NOT EXISTS)
create index if not exists idx_assets_category   on public.assets (category);
create index if not exists idx_assets_price      on public.assets (price_cents);
create index if not exists idx_assets_featured   on public.assets (is_featured) where is_featured = true;
create index if not exists idx_assets_tags       on public.assets using gin (tags);
create index if not exists idx_assets_name_trgm  on public.assets using gin (name gin_trgm_ops);

-- RLS
alter table public.assets enable row level security;

drop policy if exists "Assets are publicly readable" on public.assets;
create policy "Assets are publicly readable"
  on public.assets for select
  using (true);

drop policy if exists "Admins can insert assets" on public.assets;
create policy "Admins can insert assets"
  on public.assets for insert
  to authenticated
  with check (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  );

drop policy if exists "Admins can update assets" on public.assets;
create policy "Admins can update assets"
  on public.assets for update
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

drop policy if exists "Admins can delete assets" on public.assets;
create policy "Admins can delete assets"
  on public.assets for delete
  to authenticated
  using (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. CATEGORIES
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.categories (
  id          uuid primary key default uuid_generate_v4(),
  slug        text not null unique,
  name        text not null,
  description text not null default '',
  icon        text not null default 'Package',
  color       text not null default 'violet',
  sort_order  integer not null default 0,
  is_visible  boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.categories enable row level security;

drop policy if exists "Categories are publicly readable" on public.categories;
create policy "Categories are publicly readable"
  on public.categories for select
  using (true);

drop policy if exists "Admins can insert categories" on public.categories;
create policy "Admins can insert categories"
  on public.categories for insert
  to authenticated
  with check (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  );

drop policy if exists "Admins can update categories" on public.categories;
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

drop policy if exists "Admins can delete categories" on public.categories;
create policy "Admins can delete categories"
  on public.categories for delete
  to authenticated
  using (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. PURCHASES
-- ─────────────────────────────────────────────────────────────────────────────

do $$ begin
  if not exists (select 1 from pg_type where typname = 'purchase_status') then
    create type public.purchase_status as enum ('pending', 'completed', 'refunded', 'failed');
  end if;
end $$;

create table if not exists public.purchases (
  id                       uuid primary key default uuid_generate_v4(),
  user_id                  uuid not null references public.user_profiles(id) on delete cascade,
  asset_id                 uuid not null references public.assets(id) on delete restrict,
  stripe_payment_intent_id text not null,
  amount_cents             integer not null,
  currency                 text not null default 'usd',
  status                   public.purchase_status not null default 'pending',
  download_count           integer not null default 0,
  max_downloads            integer not null default 5,
  expires_at               timestamptz,
  created_at               timestamptz not null default now(),
  unique (user_id, asset_id)
);

create index if not exists idx_purchases_user   on public.purchases (user_id);
create index if not exists idx_purchases_asset  on public.purchases (asset_id);
create index if not exists idx_purchases_status on public.purchases (status);
create index if not exists idx_purchases_pi     on public.purchases (stripe_payment_intent_id);

alter table public.purchases enable row level security;

drop policy if exists "Users can view their own purchases" on public.purchases;
create policy "Users can view their own purchases"
  on public.purchases for select
  using (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. WISHLISTS
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.wishlists (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid not null references public.user_profiles(id) on delete cascade,
  asset_id   uuid not null references public.assets(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, asset_id)
);

create index if not exists idx_wishlists_user  on public.wishlists (user_id);
create index if not exists idx_wishlists_asset on public.wishlists (asset_id);

alter table public.wishlists enable row level security;

drop policy if exists "Users can view their own wishlist" on public.wishlists;
create policy "Users can view their own wishlist"
  on public.wishlists for select
  using (auth.uid() = user_id);

drop policy if exists "Users can add to their own wishlist" on public.wishlists;
create policy "Users can add to their own wishlist"
  on public.wishlists for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can remove from their own wishlist" on public.wishlists;
create policy "Users can remove from their own wishlist"
  on public.wishlists for delete
  to authenticated
  using (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. HELPER: auto-update `updated_at`
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_profiles_updated_at on public.user_profiles;
create trigger trg_user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_assets_updated_at on public.assets;
create trigger trg_assets_updated_at
  before update on public.assets
  for each row execute function public.set_updated_at();

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- ============================================================================
-- DONE! All tables created. Next steps:
-- 1. Sign up via the app UI
-- 2. Promote yourself to admin:
--    UPDATE public.user_profiles SET role = 'admin' WHERE email = 'YOUR_EMAIL';
-- 3. Add categories and assets via the admin dashboard
-- ============================================================================
