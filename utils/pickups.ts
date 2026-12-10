import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { friendlyError } from '@/utils/auth';
import { getCurrentGps } from '@/utils/gps';
import { getSelection, setSelection } from '@/utils/materials';

export type PickupStatus =
  | 'pending'
  | 'accepted'
  | 'en_route'
  | 'weighed'
  | 'completed'
  | 'disputed'
  | 'cancelled';

/** A pickup as the signed-in person sees it (from the my_pickups() function). */
export interface MyPickup {
  id: string;
  request_code: string;
  status: PickupStatus;
  pickup_type: string;
  materials: { bucket?: string; label?: string; kg?: number }[];
  estimated_weight_kg: number;
  verified_scale_weight_kg: number | null;
  estimated_payout_naira: number;
  final_payout_naira: number | null;
  address: string;
  area: string;
  scheduled_window: string | null;
  notes: string | null;
  i_am: 'household' | 'recycler';
  other_party_name: string | null;
  reviewed: boolean;
  created_at: string;
  updated_at: string;
}

/** A waiting request a recycler can accept (no address or name until accepted). */
export interface OpenPickup {
  id: string;
  request_code: string;
  area: string;
  pickup_type: string;
  materials: { bucket?: string; label?: string; kg?: number }[];
  estimated_weight_kg: number;
  estimated_payout_naira: number;
  scheduled_window: string | null;
  notes: string | null;
  sent_to_me: boolean;
  created_at: string;
}

export type Result<T> = { ok: true; data: T } | { ok: false; message: string };

const isUuid = (s: unknown) =>
  typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
export { isUuid };

/** Is someone signed in? (Real data is used only then, and never in demo mode.) */
export async function isSignedIn() {
  const { data } = await supabase.auth.getSession();
  return !!data.session;
}

export async function createPickup(input: {
  recyclerId?: string | null;
  materialLabel: string;
  materialId?: string;
  pickupType?: 'home_pickup' | 'yard_dropoff';
  weightKg: number;
  payoutNaira: number;
  address: string;
  area?: string;
  scheduledWindow: string;
  notes?: string;
  scanId?: string | null;
}): Promise<Result<{ id: string; request_code: string }>> {
  const scanId = input.scanId !== undefined ? input.scanId : getSelection().scanId;
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, message: 'Please sign in to request a pickup.' };
  const gps = await getCurrentGps(2500);
  const { data, error } = await supabase
    .from('pickup_requests')
    .insert({
      household_id: u.user.id,
      recycler_id: isUuid(input.recyclerId) ? input.recyclerId : null,
      pickup_type: input.pickupType || 'home_pickup',
      materials: [
        { ...(input.materialId ? { bucket: input.materialId } : {}), label: input.materialLabel, kg: input.weightKg },
      ],
      estimated_weight_kg: input.weightKg,
      estimated_payout_naira: Math.round(input.payoutNaira),
      address: input.address.trim(),
      area: input.area || 'Kubwa',
      scheduled_window: input.scheduledWindow,
      notes: input.notes?.trim() || null,
      ...(gps ? { household_lat: gps.lat, household_lng: gps.lng } : {}),
      ...(isUuid(scanId) ? { scan_id: scanId } : {}),
    })
    .select('id, request_code')
    .single();
  if (error || !data) return { ok: false, message: friendlyError(error) };
  if (scanId) setSelection({ scanId: null });
  return { ok: true, data };
}

export async function fetchMyPickups(): Promise<Result<MyPickup[]>> {
  const { data, error } = await supabase.rpc('my_pickups');
  if (error) return { ok: false, message: friendlyError(error) };
  return { ok: true, data: (data || []) as MyPickup[] };
}

export async function fetchOpenPickups(): Promise<Result<OpenPickup[]>> {
  const { data, error } = await supabase.rpc('list_open_pickups');
  if (error) return { ok: false, message: friendlyError(error) };
  return { ok: true, data: (data || []) as OpenPickup[] };
}

export async function acceptPickup(id: string): Promise<Result<true>> {
  const { error } = await supabase.rpc('accept_pickup', { p_pickup_id: id });
  if (error) {
    const m = String(error.message || '');
    if (m.includes('already taken')) return { ok: false, message: 'Another recycler already took this request.' };
    if (m.includes('Wallet needs')) return { ok: false, message: m.replace(/^.*?(Wallet needs)/, '$1') };
    if (m.includes('approved recyclers')) return { ok: false, message: 'Your account must be approved by EcoSmart before you can accept pickups.' };
    return { ok: false, message: friendlyError(error) };
  }
  return { ok: true, data: true };
}

/** Move a pickup to its next step. The database checks who may do what. */
export async function updatePickup(
  id: string,
  change: Partial<{
    status: PickupStatus;
    verified_scale_weight_kg: number;
    final_payout_naira: number;
    notes: string;
  }>
): Promise<Result<true>> {
  const { error } = await supabase.from('pickup_requests').update(change).eq('id', id);
  if (error) {
    const m = String(error.message || '');
    if (m.includes('Wallet needs')) return { ok: false, message: m.replace(/^.*?(Wallet needs)/, '$1') };
    if (String(error.message).includes('step')) {
      return { ok: false, message: 'This can’t be done at this step. Pull down to refresh.' };
    }
    return { ok: false, message: friendlyError(error) };
  }
  return { ok: true, data: true };
}

export async function leaveReview(pickupId: string, rating: number, comment?: string): Promise<Result<true>> {
  const { data: u } = await supabase.auth.getUser();
  const { data: p } = await supabase
    .from('pickup_requests')
    .select('recycler_id')
    .eq('id', pickupId)
    .maybeSingle();
  if (!u.user || !p?.recycler_id) return { ok: false, message: 'We couldn’t find this pickup.' };
  const { error } = await supabase.from('reviews').insert({
    pickup_id: pickupId,
    household_id: u.user.id,
    recycler_id: p.recycler_id,
    rating,
    comment: comment?.trim() || null,
  });
  if (error) {
    if (String(error.message).includes('duplicate')) return { ok: true, data: true };
    return { ok: false, message: friendlyError(error) };
  }
  return { ok: true, data: true };
}

/**
 * Load data now and keep it fresh (every few seconds) while the screen is open,
 * so a household sees the recycler accept, arrive and weigh without refreshing.
 */
export function useLive<T>(load: () => Promise<Result<T>>, everyMs = 5000, enabled = true) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(enabled);
  const loadRef = useRef(load);
  loadRef.current = load;

  const refresh = useCallback(async () => {
    const r = await loadRef.current();
    if (r.ok) {
      setData(r.data);
      setError(null);
    } else {
      setError(r.message);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    refresh();
    const t = setInterval(refresh, everyMs);
    return () => clearInterval(t);
  }, [enabled, everyMs, refresh]);

  return { data, error, loading, refresh };
}

/** Plain-language labels for each step. */
export const STATUS_LABEL: Record<PickupStatus, string> = {
  pending: 'Waiting for a recycler',
  accepted: 'Accepted',
  en_route: 'On the way',
  weighed: 'Check the amount',
  completed: 'Done',
  disputed: 'Being checked',
  cancelled: 'Cancelled',
};

/** The same steps, worded for the recycler. */
export const RECYCLER_STATUS_LABEL: Record<PickupStatus, string> = {
  pending: 'New request',
  accepted: 'Accepted',
  en_route: 'On the way',
  weighed: 'Waiting for them to accept',
  completed: 'Done',
  disputed: 'EcoSmart is checking',
  cancelled: 'Cancelled',
};

/** Label for whoever is looking. */
export const statusFor = (status: PickupStatus, iAm: 'household' | 'recycler' | string) =>
  (iAm === 'recycler' ? RECYCLER_STATUS_LABEL : STATUS_LABEL)[status] || status;

export const naira = (n: number | null | undefined) =>
  n == null ? '—' : '₦' + Math.round(n).toLocaleString('en-NG');

export const materialText = (p: { materials: MyPickup['materials']; estimated_weight_kg: number }) => {
  const m = p.materials?.[0];
  const label = m?.label || m?.bucket || 'Recyclables';
  return `${label} · ~${Number(p.estimated_weight_kg)} kg`;
};

/** Household or recycler disagrees with the weighed amount: EcoSmart checks it. */
export async function openDispute(pickupId: string, reason: string): Promise<Result<true>> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, message: 'Please sign in again.' };
  const s = await updatePickup(pickupId, { status: 'disputed' });
  if (!s.ok) return s;
  const { error } = await supabase.from('disputes').insert({ pickup_id: pickupId, opened_by: u.user.id, reason });
  if (error) return { ok: false, message: friendlyError(error) };
  return { ok: true, data: true };
}

/** The signed-in recycler's verification status ('pending', 'approved', …) or null. */
export async function myRecyclerApproval(): Promise<string | null> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return null;
  const { data } = await supabase
    .from('recycler_profiles')
    .select('verification_status')
    .eq('user_id', u.user.id)
    .maybeSingle();
  return (data?.verification_status as string) ?? null;
}
