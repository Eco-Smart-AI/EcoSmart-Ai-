-- ============================================================================
-- EcoSmart AI — Real Live GPS Columns & RPCs (Abuja Pilot)
-- ============================================================================
-- Run this in Supabase Dashboard -> SQL Editor -> New query
-- Adds yard GPS to recycler_profiles and live driver/household GPS to pickup_requests.
-- ============================================================================

alter table public.recycler_profiles
  add column if not exists yard_lat double precision,
  add column if not exists yard_lng double precision;

alter table public.pickup_requests
  add column if not exists household_lat double precision,
  add column if not exists household_lng double precision,
  add column if not exists driver_lat double precision,
  add column if not exists driver_lng double precision,
  add column if not exists driver_location_updated_at timestamptz;

-- 1. Publicly readable yard coordinates for approved recyclers (used by the Abuja Map)
create or replace function public.get_recycler_coords()
returns table (
  user_id uuid,
  yard_lat double precision,
  yard_lng double precision
)
language sql
security definer
stable
set search_path = public
as $$
  select rp.user_id, rp.yard_lat, rp.yard_lng
  from public.recycler_profiles rp
  where rp.verification_status = 'approved'
    and rp.yard_lat is not null
    and rp.yard_lng is not null;
$$;

grant execute on function public.get_recycler_coords() to anon, authenticated;

-- 2. Recycler streams live GPS while heading to a pickup (accepted / en_route)
create or replace function public.update_driver_location(
  p_pickup_id uuid,
  p_lat double precision,
  p_lng double precision
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  update public.pickup_requests
  set driver_lat = p_lat,
      driver_lng = p_lng,
      driver_location_updated_at = now()
  where id = p_pickup_id
    and recycler_id = auth.uid()
    and status in ('accepted', 'en_route');
end;
$$;

grant execute on function public.update_driver_location(uuid, double precision, double precision) to authenticated;

-- 3. Pickup participants fetch live household & driver GPS coordinates
create or replace function public.get_pickup_gps(p_pickup_id uuid)
returns table (
  household_lat double precision,
  household_lng double precision,
  driver_lat double precision,
  driver_lng double precision,
  driver_location_updated_at timestamptz
)
language sql
security definer
stable
set search_path = public
as $$
  select p.household_lat, p.household_lng, p.driver_lat, p.driver_lng, p.driver_location_updated_at
  from public.pickup_requests p
  where p.id = p_pickup_id
    and (
      p.household_id = auth.uid()
      or p.recycler_id = auth.uid()
      or exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
    );
$$;

grant execute on function public.get_pickup_gps(uuid) to authenticated;
