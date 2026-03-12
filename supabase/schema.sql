-- ============================================================================
-- PolyVault — Supabase / PostgreSQL Schema
-- ============================================================================
-- Run this in the Supabase SQL Editor (Dashboard → SQL → New Query).
--
-- FREE TIER NOTES (Supabase):
--   • 500 MB database, 1 GB file storage, 2 GB bandwidth
--   • 50K monthly active users, unlimited API requests
--   • Enough for launch; upgrade to Pro ($25/mo) when revenue starts.
--
-- CLOUDFLARE R2 FREE TIER:
--   • 10 GB storage, 10M Class B ops/mo, ZERO egress fees.
--   • Perfect for hosting large binary assets.
-- ============================================================================

-- Enable required extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm";     -- for fast text search / fuzzy match

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. USER PROFILES
-- ─────────────────────────────────────────────────────────────────────────────
-- Mirrors auth.users; auto-created via trigger on sign-up.

create table public.user_profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  email             text not null,
  display_name      text not null default '',
  avatar_url        text,
  stripe_customer_id text unique,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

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

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS
alter table public.user_profiles enable row level security;

create policy "Users can view their own profile"
  on public.user_profiles for select
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on public.user_profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);


-- ─────────────────────────────────────────────────────────────────────────────
-- 2. ASSETS
-- ─────────────────────────────────────────────────────────────────────────────
-- Stores metadata only — binary files live on Cloudflare R2.

create type public.asset_category as enum (
  '3d-model', 'vfx-filter', 'texture', 'hdri'
);

create type public.asset_format as enum (
  'glb', 'gltf', 'obj', 'fbx', 'mp4', 'mov', 'exr', 'hdr', 'png'
);

create type public.asset_license as enum (
  'personal', 'commercial', 'enterprise'
);

create table public.assets (
  id                uuid primary key default uuid_generate_v4(),
  slug              text not null unique,
  name              text not null,
  description       text not null default '',
  category          public.asset_category not null,
  format            public.asset_format not null,
  license           public.asset_license not null default 'personal',
  price_cents       integer not null check (price_cents >= 0),

  -- R2 pointers (public preview URLs + private file key)
  preview_url       text not null,                    -- thumbnail / card image
  model_preview_url text,                             -- lightweight .glb for 3D viewer
  video_preview_url text,                             -- short video loop for VFX
  file_key          text not null,                    -- R2 object key for the full asset

  file_size_bytes   bigint not null default 0,
  poly_count        integer,                          -- 3D models only
  resolution        text,                             -- e.g. "4096x4096"
  tags              text[] not null default '{}',
  is_featured       boolean not null default false,

  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- Indexes for fast gallery queries
create index idx_assets_category on public.assets (category);
create index idx_assets_price    on public.assets (price_cents);
create index idx_assets_featured on public.assets (is_featured) where is_featured = true;
create index idx_assets_tags     on public.assets using gin (tags);
create index idx_assets_name_trgm on public.assets using gin (name gin_trgm_ops);

-- RLS — assets are publicly readable, only admins can mutate
alter table public.assets enable row level security;

create policy "Assets are publicly readable"
  on public.assets for select
  using (true);

-- Admin mutations require service-role key or a custom admin check.
-- For now, inserts/updates/deletes are blocked for anon/authenticated roles.


-- ─────────────────────────────────────────────────────────────────────────────
-- 3. PURCHASES
-- ─────────────────────────────────────────────────────────────────────────────

create type public.purchase_status as enum (
  'pending', 'completed', 'refunded', 'failed'
);

create table public.purchases (
  id                       uuid primary key default uuid_generate_v4(),
  user_id                  uuid not null references public.user_profiles(id) on delete cascade,
  asset_id                 uuid not null references public.assets(id) on delete restrict,
  stripe_payment_intent_id text not null,
  amount_cents             integer not null,
  currency                 text not null default 'usd',
  status                   public.purchase_status not null default 'pending',
  download_count           integer not null default 0,
  max_downloads            integer not null default 5,
  expires_at               timestamptz,                -- optional expiry for download links
  created_at               timestamptz not null default now(),
  unique (user_id, asset_id)
);

-- Indexes
create index idx_purchases_user   on public.purchases (user_id);
create index idx_purchases_asset  on public.purchases (asset_id);
create index idx_purchases_status on public.purchases (status);
create index idx_purchases_pi     on public.purchases (stripe_payment_intent_id);

-- RLS
alter table public.purchases enable row level security;

create policy "Users can view their own purchases"
  on public.purchases for select
  using (auth.uid() = user_id);

-- Only the backend (service-role) creates/updates purchases via Stripe webhooks.


-- ─────────────────────────────────────────────────────────────────────────────
-- 4. HELPER: auto-update `updated_at`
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

create trigger trg_user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.set_updated_at();

create trigger trg_assets_updated_at
  before update on public.assets
  for each row execute function public.set_updated_at();


-- ─────────────────────────────────────────────────────────────────────────────
-- 5. SEED DATA (optional — remove in production)
-- ─────────────────────────────────────────────────────────────────────────────

insert into public.assets (slug, name, description, category, format, license, price_cents, preview_url, model_preview_url, file_key, file_size_bytes, poly_count, tags, is_featured)
values
  ('mech-suit-alpha',
   'Mech Suit Alpha',
   'High-poly mech suit with PBR materials. 256K polys, rigged for UE5.',
   '3d-model', 'glb', 'commercial', 4900,
   '/placeholder/thumb-1.jpg', '/placeholder/mech.glb',
   'assets/full/mech-suit-alpha.glb', 52428800, 256000,
   '{mech,sci-fi,unreal,pbr,rigged}', true),

  ('neon-bloom-vfx',
   'Neon Bloom VFX Pack',
   '12 cinematic bloom & glow transitions for post-production.',
   'vfx-filter', 'mov', 'personal', 1900,
   '/placeholder/thumb-2.jpg', null,
   'assets/full/neon-bloom-pack.zip', 204800000, null,
   '{neon,bloom,glow,transitions}', false),

  ('concrete-pbr-4k',
   'Concrete PBR 4K',
   'Seamless tiling concrete texture set — diffuse, normal, roughness, AO.',
   'texture', 'png', 'personal', 990,
   '/placeholder/thumb-3.jpg', null,
   'assets/full/concrete-pbr-4k.zip', 67108864, null,
   '{concrete,pbr,tiling,architectural}', false),

  ('studio-hdri-golden',
   'Studio HDRI — Golden Hour',
   '16K HDR environment map for product rendering & look-dev.',
   'hdri', 'hdr', 'commercial', 2900,
   '/placeholder/thumb-4.jpg', null,
   'assets/full/studio-hdri-golden.hdr', 134217728, null,
   '{hdri,studio,golden-hour,lighting}', true);
