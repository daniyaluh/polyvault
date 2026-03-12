-- ============================================================================
-- Migration: Add admin role to user_profiles
-- ============================================================================
-- Run this in Supabase SQL Editor AFTER the initial schema.
-- ============================================================================

-- Add role column (default 'user')
alter table public.user_profiles
  add column if not exists role text not null default 'user'
  check (role in ('user', 'admin'));

-- Allow admins to manage assets via authenticated role
-- (Previously only service-role could insert/update/delete assets)
create policy "Admins can insert assets"
  on public.assets for insert
  to authenticated
  with check (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  );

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

create policy "Admins can delete assets"
  on public.assets for delete
  to authenticated
  using (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Allow admins to view all user profiles (for admin dashboard)
create policy "Admins can view all profiles"
  on public.user_profiles for select
  to authenticated
  using (
    auth.uid() = id
    or exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Promote yourself: after running this migration, run:
--   UPDATE public.user_profiles SET role = 'admin' WHERE email = 'YOUR_EMAIL';
