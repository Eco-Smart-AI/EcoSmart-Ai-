import { supabase } from '@/lib/supabase';
import { friendlyError } from '@/utils/auth';
import { fetchRecyclerCoordsMap } from '@/utils/gps';
import type { Result } from '@/utils/pickups';
import type { Recycler } from '@/types/recycler';

/** A verified recycler as households see them (from list_recyclers()). */
export interface RecyclerRow {
  user_id: string;
  business_name: string;
  description: string | null;
  operation_size: string | null;
  yard_address: string | null;
  covered_areas: string[] | null;
  work_days: string[] | null;
  opens_at: string | null;
  closes_at: string | null;
  materials_bought: string[] | null;
  rates_naira: Record<string, number> | null;
  min_pickup_kg: number | null;
  home_pickup: boolean;
  yard_dropoff: boolean;
  bulk_collection: boolean;
  same_day_pickup: boolean;
  taking_pickups_now: boolean;
  face_verified: boolean;
  licence_verified: boolean;
  rating_avg: number | null;
  completed_pickups_count: number | null;
  review_count: number | null;
  yard_lat?: number | null;
  yard_lng?: number | null;
}

/** The signed-in recycler's own business profile (all fields they can edit). */
export interface MyRecyclerProfile {
  user_id: string;
  business_name: string;
  description: string | null;
  operation_size: string | null;
  yard_address: string | null;
  covered_areas: string[] | null;
  work_days: string[] | null;
  opens_at: string | null;
  closes_at: string | null;
  taking_pickups_now: boolean;
  materials_bought: string[] | null;
  rates_naira: Record<string, number> | null;
  home_pickup: boolean;
  yard_dropoff: boolean;
  bulk_collection: boolean;
  min_pickup_kg: number | null;
  same_day_pickup: boolean;
  verification_status: 'pending' | 'approved' | 'rejected' | 'suspended' | string;
  verification_note: string | null;
  face_verified: boolean;
  licence_verified: boolean;
  rating_avg: number | null;
  completed_pickups_count: number | null;
  yard_lat?: number | null;
  yard_lng?: number | null;
}

export type RecyclerProfilePatch = Partial<
  Omit<
    MyRecyclerProfile,
    | 'user_id'
    | 'verification_status'
    | 'verification_note'
    | 'face_verified'
    | 'licence_verified'
    | 'rating_avg'
    | 'completed_pickups_count'
  >
>;

export async function fetchRecyclers(): Promise<Result<RecyclerRow[]>> {
  const [{ data, error }, coordsMap] = await Promise.all([
    supabase.rpc('list_recyclers'),
    fetchRecyclerCoordsMap(),
  ]);
  if (error) return { ok: false, message: friendlyError(error) };
  const rows = ((data || []) as RecyclerRow[]).map((r) => {
    const c = coordsMap[r.user_id];
    return c ? { ...r, yard_lat: c.lat, yard_lng: c.lng } : r;
  });
  return { ok: true, data: rows };
}

export async function fetchRecycler(id: string): Promise<Result<RecyclerRow | null>> {
  const [{ data, error }, coordsMap] = await Promise.all([
    supabase.rpc('list_recyclers', { p_id: id }),
    fetchRecyclerCoordsMap(),
  ]);
  if (error) return { ok: false, message: friendlyError(error) };
  const row = ((data || []) as RecyclerRow[])[0] || null;
  if (!row) return { ok: true, data: null };
  const c = coordsMap[row.user_id];
  return { ok: true, data: c ? { ...row, yard_lat: c.lat, yard_lng: c.lng } : row };
}

export interface RecyclerReviewRow {
  rating: number;
  comment: string | null;
  created_at: string;
  author: string;
}

export async function fetchRecyclerReviews(id: string): Promise<Result<RecyclerReviewRow[]>> {
  const { data, error } = await supabase.rpc('recycler_reviews', { p_id: id });
  if (error) return { ok: false, message: friendlyError(error) };
  return { ok: true, data: (data || []) as RecyclerReviewRow[] };
}

export async function fetchMyRecyclerProfile(): Promise<Result<MyRecyclerProfile | null>> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, message: 'Please sign in.' };
  const { data, error } = await supabase
    .from('recycler_profiles')
    .select('*')
    .eq('user_id', u.user.id)
    .maybeSingle();
  if (error) return { ok: false, message: friendlyError(error) };
  return { ok: true, data: (data as MyRecyclerProfile) || null };
}

export async function saveMyRecyclerProfile(patch: RecyclerProfilePatch): Promise<Result<true>> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, message: 'Please sign in.' };
  const { error } = await supabase
    .from('recycler_profiles')
    .upsert({ user_id: u.user.id, ...patch }, { onConflict: 'user_id' });
  if (error) return { ok: false, message: friendlyError(error) };
  return { ok: true, data: true };
}

/** Has the recycler told households what they buy? */
export function isSetupComplete(p: MyRecyclerProfile | null | undefined): boolean {
  return !!p && !!p.business_name?.trim() && (p.materials_bought?.length || 0) > 0;
}

function openNow(row: RecyclerRow): boolean {
  if (!row.taking_pickups_now) return false;
  const days = row.work_days || [];
  if (!days.length) return true;
  const today = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];
  return days.includes(today);
}

/** Turn a database row into the card model the screens already use. */
export function toRecycler(row: RecyclerRow, materialId: string, homeArea?: string): Recycler {
  const rates = row.rates_naira || {};
  const rate = Number(rates[materialId]) || 0;
  const areas = row.covered_areas || [];
  const inMyArea = !!homeArea && areas.some((a) => a.toLowerCase() === homeArea.toLowerCase());
  return {
    id: row.user_id,
    name: row.business_name || 'Recycler',
    rating: Number(row.rating_avg) || 5,
    reviewCount: row.review_count || 0,
    verified: true,
    licensed: !!row.licence_verified,
    // We don't have GPS yet: 0 = "covers your area", 99 = elsewhere (used only for sorting).
    distanceKm: inMyArea ? 0 : 99,
    address: row.yard_address || areas.join(', '),
    replyTime: '',
    completedPickups: row.completed_pickups_count || 0,
    coordinates: {
      lat: Number(row.yard_lat) || 0,
      lng: Number(row.yard_lng) || 0,
      x: 50,
      y: 50,
    },
    rates: { pet: rate, hdpe: Number(rates.hdpe) || 0, cans: Number(rates.cans) || 0, carton: Number(rates.carton) || 0 },
    ratesById: Object.fromEntries(Object.entries(rates).map(([k, v]) => [k, Number(v) || 0])),
    materialsBought: row.materials_bought || [],
    description: row.description || '',
    minPickupKg: Number(row.min_pickup_kg) || 0,
    minDropoffKg: 0,
    pickupAvailable: !!row.home_pickup,
    dropoffAvailable: !!row.yard_dropoff && !!row.yard_address,
    openToday: openNow(row),
    openingHours:
      row.opens_at && row.closes_at ? `${row.opens_at} – ${row.closes_at}` : 'Hours not set',
    serviceAreas: areas,
    reviews: [],
    live: true,
  };
}
