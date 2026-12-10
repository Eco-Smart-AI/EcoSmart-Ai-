-- ============================================================================
-- EcoSmart AI — Complete Supabase PostgreSQL Schema (Abuja Pilot)
-- ============================================================================
-- Run this entire script in your Supabase Dashboard -> SQL Editor -> New query
-- Covers: Auth Profiles (Household, Recycler, Admin), Recycler Setup & KYC,
--         Market Rates (all 11 material buckets), Waste Scans + AI Anti-Cheat,
--         Pickup Requests, Wallets & Payouts, Chat Messages, Disputes, Reviews,
--         and Admin Audit Logs — with Row Level Security (RLS) enabled.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PROFILES (1:1 with auth.users)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'household' check (role in ('household', 'recycler', 'admin')),
  full_name text not null default '',
  phone text unique,
  email text,
  avatar_url text,
  area text default 'Kubwa',
  address text,
  language text default 'en',
  status text not null default 'active' check (status in ('active', 'suspended')),
  suspended_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 2. RECYCLER PROFILES & KYC VERIFICATION
-- ============================================================================
create table if not exists public.recycler_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  business_name text not null default '',
  description text default '',
  operation_size text not null default 'just_me' check (operation_size in ('just_me', 'small_team', 'facility')),
  yard_address text default '',
  covered_areas text[] not null default array['Kubwa'],
  work_days text[] not null default array['Mon','Tue','Wed','Thu','Fri','Sat'],
  opens_at text default '6:00 am',
  closes_at text default '6:00 pm',
  taking_pickups_now boolean not null default true,
  materials_bought text[] not null default array['plastic','cardboard','aluminium'],
  rates_naira jsonb not null default '{"pet":120,"cardboard":60,"cans":600}'::jsonb,
  home_pickup boolean not null default true,
  yard_dropoff boolean not null default true,
  bulk_collection boolean not null default false,
  min_pickup_kg numeric(6,2) not null default 5,
  same_day_pickup boolean not null default false,
  verification_status text not null default 'pending' check (verification_status in ('pending', 'approved', 'sent_back', 'rejected')),
  face_verified boolean not null default false,
  licence_verified boolean not null default false,
  verification_note text,
  rating_avg numeric(3,2) not null default 5.00,
  completed_pickups_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 3. MARKET RATES (All 11 Nigerian Material Buckets)
-- ============================================================================
create table if not exists public.market_rates (
  bucket_id text primary key,
  material_name text not null,
  local_examples text not null,
  unit_name_singular text not null,
  unit_name_plural text not null,
  avg_unit_weight_kg numeric(8,4) not null,
  units_per_1kg integer not null,
  min_rate_naira integer not null,
  max_rate_naira integer not null,
  avg_rate_naira integer not null,
  updated_at timestamptz not null default now()
);

insert into public.market_rates (
  bucket_id, material_name, local_examples, unit_name_singular, unit_name_plural,
  avg_unit_weight_kg, units_per_1kg, min_rate_naira, max_rate_naira, avg_rate_naira
) values
  ('pet',         'Clear PET Plastic Bottles',         'Eva, Coke, Pepsi, Bigi, Cway water & soda bottles',           'bottle',       'bottles',       0.020, 50,  80,  150, 120),
  ('hdpe',        'Hard HD Plastic (HDPE)',            'Hypo jugs, detergent containers, rub, bottle caps',           'container',    'containers',    0.060, 17,  90,  140, 105),
  ('sachet',      'Pure Water Sachets / Nylon (LDPE)', 'Pure water leather, sachet bags, packaging film & wrappers',  'sachet',       'sachets',       0.003, 333, 30,  70,  50),
  ('glass',       'Glass Bottles & Jars',              'Beverage glass bottles, jars',                                'glass bottle', 'glass bottles', 0.250, 4,   20,  40,  30),
  ('paper',       'Paper (Office, News & Books)',      'Office A4 paper, newspapers, notebooks, magazines',           'paper bundle', 'paper bundles', 0.050, 20,  50,  100, 70),
  ('carton',      'Cardboard Boxes & Cartons',         'Indomie cartons, brown delivery boxes, UHT cartons',          'carton',       'cartons',       0.125, 8,   40,  80,  60),
  ('cans',        'Aluminium Cans & Foil',             'Maltina, Amstel, Coke, Fearless cans (Gongon)',               'can',          'cans',          0.015, 67,  500, 800, 600),
  ('steel',       'Steel & Scrap Metal',               'Scrap iron, steel pipes, metal tools, old pots',              'metal piece',  'metal pieces',  0.350, 3,   250, 450, 350),
  ('electronics', 'Electronics & E-Waste',             'Old phones, laptops, fans, circuit boards, keyboards',        'device',       'devices',       0.400, 3,   300, 800, 500),
  ('batteries',   'Batteries (All Types)',             'AA/AAA cells, phone batteries, power banks, car batteries',   'battery',      'batteries',     0.050, 20,  250, 600, 400),
  ('textiles',    'Textiles & Clothes',                'Old shirts, trousers, jackets, fabric scraps, shoes',         'garment',      'garments',      0.250, 4,   50,  120, 80)
on conflict (bucket_id) do nothing;

-- ============================================================================
-- 4. WASTE SCANS (Camera Captures + ONNX Detections + AI Anti-Cheat)
-- ============================================================================
create table if not exists public.waste_scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  image_url text,
  primary_bucket_id text references public.market_rates(bucket_id),
  detections jsonb not null default '[]'::jsonb,
  total_items integer not null default 0,
  estimated_weight_kg numeric(8,3) not null default 0,
  estimated_payout_naira integer not null default 0,
  capture_source text not null default 'camera',
  fraud_status text not null default 'pass' check (fraud_status in ('pass', 'warning', 'blocked')),
  fraud_risk_score integer not null default 0,
  fraud_reasons text[] not null default array[]::text[],
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 5. PICKUP REQUESTS (Household <-> Recycler Workflow)
-- ============================================================================
create sequence if not exists public.pickup_code_seq start 1;

create table if not exists public.pickup_requests (
  id uuid primary key default gen_random_uuid(),
  request_code text unique not null default ('REQ-' || lpad(nextval('public.pickup_code_seq')::text, 3, '0')),
  household_id uuid not null references public.profiles(id) on delete cascade,
  recycler_id uuid references public.profiles(id) on delete set null,
  scan_id uuid references public.waste_scans(id) on delete set null,
  pickup_type text not null default 'home_pickup' check (pickup_type in ('home_pickup', 'yard_dropoff', 'bulk')),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'en_route', 'weighed', 'completed', 'disputed', 'cancelled')),
  materials jsonb not null default '[]'::jsonb,
  estimated_weight_kg numeric(8,3) not null default 0,
  verified_scale_weight_kg numeric(8,3),
  estimated_payout_naira integer not null default 0,
  final_payout_naira integer,
  address text not null default '',
  area text not null default 'Kubwa',
  scheduled_window text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 6. WALLETS & PAYOUT TRANSACTIONS (OPay / Bank Cashouts)
-- ============================================================================
create table if not exists public.wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance_naira integer not null default 0,
  pending_naira integer not null default 0,
  total_earned_naira integer not null default 0,
  bank_name text,
  account_number text,
  account_name text,
  updated_at timestamptz not null default now()
);

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  pickup_id uuid references public.pickup_requests(id) on delete set null,
  tx_type text not null check (tx_type in ('pickup_earning', 'cashout', 'dispute_adjustment', 'refund')),
  amount_naira integer not null,
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed')),
  provider_ref text,
  failure_reason text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 7. CHAT MESSAGES, DISPUTES, REVIEWS & ADMIN AUDIT LOGS
-- ============================================================================
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  pickup_id uuid references public.pickup_requests(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid references public.profiles(id) on delete set null,
  channel text not null default 'pickup' check (channel in ('pickup', 'support')),
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.disputes (
  id uuid primary key default gen_random_uuid(),
  pickup_id uuid not null references public.pickup_requests(id) on delete cascade,
  opened_by uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  resolution_type text check (resolution_type in ('adjust', 'refund', 'uphold')),
  adjusted_payout_naira integer,
  resolution_note text,
  resolved_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  pickup_id uuid unique references public.pickup_requests(id) on delete cascade,
  household_id uuid not null references public.profiles(id) on delete cascade,
  recycler_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 8. AUTO-CREATE PROFILE + WALLET (+ RECYCLER PROFILE) ON AUTH SIGNUP
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_role text;
begin
  user_role := coalesce(new.raw_user_meta_data->>'role', 'household');
  if user_role not in ('household', 'recycler', 'admin') then
    user_role := 'household';
  end if;

  insert into public.profiles (id, role, full_name, phone, email)
  values (
    new.id,
    user_role,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    nullif(new.raw_user_meta_data->>'phone', ''),
    new.email
  )
  on conflict (id) do nothing;

  insert into public.wallets (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  if user_role = 'recycler' then
    insert into public.recycler_profiles (user_id, business_name)
    values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Helper function to check admin role without RLS recursion
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ============================================================================
-- 9. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.recycler_profiles enable row level security;
alter table public.market_rates enable row level security;
alter table public.waste_scans enable row level security;
alter table public.pickup_requests enable row level security;
alter table public.wallets enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.messages enable row level security;
alter table public.disputes enable row level security;
alter table public.reviews enable row level security;
alter table public.audit_logs enable row level security;

-- Profiles: users read/update their own; admins read/update all
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin" on public.profiles
  for update using (auth.uid() = id or public.is_admin());

-- Recycler profiles: anyone authenticated can browse approved recyclers; owner/admin can edit
drop policy if exists "recycler_select_approved_or_owner" on public.recycler_profiles;
create policy "recycler_select_approved_or_owner" on public.recycler_profiles
  for select using (verification_status = 'approved' or auth.uid() = user_id or public.is_admin());

drop policy if exists "recycler_upsert_own" on public.recycler_profiles;
create policy "recycler_upsert_own" on public.recycler_profiles
  for all using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

-- Market rates: readable by everyone; editable only by admin
drop policy if exists "market_rates_public_read" on public.market_rates;
create policy "market_rates_public_read" on public.market_rates
  for select using (true);

drop policy if exists "market_rates_admin_write" on public.market_rates;
create policy "market_rates_admin_write" on public.market_rates
  for all using (public.is_admin()) with check (public.is_admin());

-- Waste scans: owner & admin only
drop policy if exists "waste_scans_own_or_admin" on public.waste_scans;
create policy "waste_scans_own_or_admin" on public.waste_scans
  for all using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

-- Pickup requests: household, assigned recycler, or admin
drop policy if exists "pickups_participants_or_admin" on public.pickup_requests;
create policy "pickups_participants_or_admin" on public.pickup_requests
  for select using (
    auth.uid() = household_id
    or auth.uid() = recycler_id
    or (status = 'pending' and exists (select 1 from public.profiles where id = auth.uid() and role = 'recycler'))
    or public.is_admin()
  );

drop policy if exists "pickups_household_insert" on public.pickup_requests;
create policy "pickups_household_insert" on public.pickup_requests
  for insert with check (auth.uid() = household_id or public.is_admin());

drop policy if exists "pickups_participants_update" on public.pickup_requests;
create policy "pickups_participants_update" on public.pickup_requests
  for update using (
    auth.uid() = household_id
    or auth.uid() = recycler_id
    or (status = 'pending' and exists (select 1 from public.profiles where id = auth.uid() and role = 'recycler'))
    or public.is_admin()
  );

-- Wallets & transactions: owner read, admin full
drop policy if exists "wallets_own_or_admin" on public.wallets;
create policy "wallets_own_or_admin" on public.wallets
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "wallets_update_own_bank" on public.wallets;
create policy "wallets_update_own_bank" on public.wallets
  for update using (auth.uid() = user_id or public.is_admin());

drop policy if exists "wallet_tx_own_or_admin" on public.wallet_transactions;
create policy "wallet_tx_own_or_admin" on public.wallet_transactions
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "wallet_tx_insert_own" on public.wallet_transactions;
create policy "wallet_tx_insert_own" on public.wallet_transactions
  for insert with check (auth.uid() = user_id or public.is_admin());

-- Messages: sender, receiver, or admin
drop policy if exists "messages_participants" on public.messages;
create policy "messages_participants" on public.messages
  for select using (auth.uid() = sender_id or auth.uid() = receiver_id or public.is_admin());

drop policy if exists "messages_insert_sender" on public.messages;
create policy "messages_insert_sender" on public.messages
  for insert with check (auth.uid() = sender_id);

-- Disputes: opener, pickup participant, or admin
drop policy if exists "disputes_select" on public.disputes;
create policy "disputes_select" on public.disputes
  for select using (
    auth.uid() = opened_by
    or public.is_admin()
    or exists (
      select 1 from public.pickup_requests p
      where p.id = pickup_id and (p.household_id = auth.uid() or p.recycler_id = auth.uid())
    )
  );

drop policy if exists "disputes_insert" on public.disputes;
create policy "disputes_insert" on public.disputes
  for insert with check (auth.uid() = opened_by);

drop policy if exists "disputes_admin_update" on public.disputes;
create policy "disputes_admin_update" on public.disputes
  for update using (public.is_admin());

-- Reviews: public read, household insert
drop policy if exists "reviews_public_read" on public.reviews;
create policy "reviews_public_read" on public.reviews
  for select using (true);

drop policy if exists "reviews_household_insert" on public.reviews;
create policy "reviews_household_insert" on public.reviews
  for insert with check (auth.uid() = household_id);

-- Audit logs: admin only
drop policy if exists "audit_logs_admin_only" on public.audit_logs;
create policy "audit_logs_admin_only" on public.audit_logs
  for all using (public.is_admin()) with check (public.is_admin());
