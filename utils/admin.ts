import { supabase } from '@/lib/supabase';
import { friendlyError } from '@/utils/auth';

type Result<T> = { ok: true; data: T } | { ok: false; message: string };
const fail = (e: unknown): { ok: false; message: string } => ({ ok: false, message: friendlyError(e) });

export interface AdminCounts {
  pendingRecyclers: number;
  openDisputes: number;
  activePickups: number;
  completedToday: number;
  households: number;
  recyclers: number;
}

const count = async (q: any) => {
  const { count: c, error } = await q;
  if (error) throw error;
  return c || 0;
};

export async function fetchCounts(): Promise<Result<AdminCounts>> {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const head = { count: 'exact' as const, head: true };
    const [pendingRecyclers, openDisputes, activePickups, completedToday, households, recyclers] = await Promise.all([
      count(supabase.from('recycler_profiles').select('user_id', head).eq('verification_status', 'pending')),
      count(supabase.from('disputes').select('id', head).eq('status', 'open')),
      count(supabase.from('pickup_requests').select('id', head).in('status', ['pending', 'accepted', 'en_route', 'weighed', 'disputed'])),
      count(supabase.from('pickup_requests').select('id', head).eq('status', 'completed').gte('updated_at', today.toISOString())),
      count(supabase.from('profiles').select('id', head).eq('role', 'household')),
      count(supabase.from('profiles').select('id', head).eq('role', 'recycler')),
    ]);
    return { ok: true, data: { pendingRecyclers, openDisputes, activePickups, completedToday, households, recyclers } };
  } catch (e) {
    return fail(e);
  }
}

interface NameInfo {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  role: string;
  area: string | null;
  status: string;
}
async function names(ids: (string | null | undefined)[]): Promise<Record<string, NameInfo>> {
  const list = Array.from(new Set(ids.filter(Boolean))) as string[];
  if (!list.length) return {};
  const { data } = await supabase
    .from('profiles')
    .select('id, full_name, phone, email, role, area, status')
    .in('id', list);
  const out: Record<string, NameInfo> = {};
  (data || []).forEach((p: any) => (out[p.id] = p));
  return out;
}

export interface RecyclerToCheck {
  user_id: string;
  business_name: string;
  owner_name: string;
  phone: string | null;
  operation_size: string;
  yard_address: string | null;
  covered_areas: string[];
  materials_bought: string[];
  min_pickup_kg: number;
  verification_status: string;
  verification_note: string | null;
  face_verified: boolean;
  licence_verified: boolean;
  created_at: string;
}

export async function fetchRecyclersToCheck(): Promise<Result<RecyclerToCheck[]>> {
  const { data, error } = await supabase
    .from('recycler_profiles')
    .select('*')
    .in('verification_status', ['pending', 'sent_back'])
    .order('created_at', { ascending: true });
  if (error) return fail(error);
  const n = await names((data || []).map((r: any) => r.user_id));
  return {
    ok: true,
    data: (data || []).map((r: any) => ({
      ...r,
      owner_name: n[r.user_id]?.full_name || '',
      phone: n[r.user_id]?.phone || null,
    })),
  };
}

export async function setRecyclerVerification(
  userId: string,
  status: 'approved' | 'sent_back' | 'rejected',
  note?: string
): Promise<Result<true>> {
  const { error } = await supabase
    .from('recycler_profiles')
    .update({ verification_status: status, verification_note: note?.trim() || null })
    .eq('user_id', userId);
  return error ? fail(error) : { ok: true, data: true };
}

export interface AdminUser extends NameInfo {
  suspended_reason: string | null;
  created_at: string;
}

export async function fetchUsers(search = ''): Promise<Result<AdminUser[]>> {
  let q = supabase
    .from('profiles')
    .select('id, full_name, phone, email, role, area, status, suspended_reason, created_at')
    .order('created_at', { ascending: false })
    .limit(200);
  const s = search.trim();
  if (s) q = q.or(`full_name.ilike.%${s.replace(/[%,()]/g, '')}%,phone.ilike.%${s.replace(/\D/g, '') || '~'}%`);
  const { data, error } = await q;
  return error ? fail(error) : { ok: true, data: (data || []) as AdminUser[] };
}

export async function setUserStatus(id: string, status: 'active' | 'suspended', reason?: string): Promise<Result<true>> {
  const { error } = await supabase
    .from('profiles')
    .update({ status, suspended_reason: status === 'suspended' ? reason?.trim() || null : null })
    .eq('id', id);
  return error ? fail(error) : { ok: true, data: true };
}

/** Admin: give a household/recycler a new temporary password (server function, admin only). */
export async function resetUserPassword(id: string): Promise<Result<{ temp_password: string; phone: string | null; name: string }>> {
  const { data, error } = await supabase.functions.invoke('admin-reset-password', { body: { user_id: id } });
  if (error) {
    let message = 'Could not reset the password.';
    try {
      const b = await (error as any).context?.json?.();
      if (b?.message) message = b.message;
    } catch {}
    return { ok: false, message };
  }
  return { ok: true, data };
}

export interface ResetRequest {
  id: string;
  phone: string;
  note: string | null;
  created_at: string;
}

/** Open "forgot password" requests (people waiting for a call). */
export async function fetchResetRequests(): Promise<Result<ResetRequest[]>> {
  const { data, error } = await supabase
    .from('password_reset_requests')
    .select('id, phone, note, created_at')
    .is('handled_at', null)
    .order('created_at', { ascending: false })
    .limit(50);
  return error ? fail(error) : { ok: true, data: (data || []) as ResetRequest[] };
}

export interface AdminPickup {
  id: string;
  request_code: string;
  status: string;
  household_id: string;
  recycler_id: string | null;
  household_name: string;
  household_phone: string | null;
  recycler_name: string;
  materials: { label?: string; kg?: number }[];
  estimated_weight_kg: number;
  verified_scale_weight_kg: number | null;
  estimated_payout_naira: number;
  final_payout_naira: number | null;
  address: string;
  area: string;
  scheduled_window: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

async function withNames(rows: any[]): Promise<AdminPickup[]> {
  const n = await names(rows.flatMap((p) => [p.household_id, p.recycler_id]));
  const { data: rp } = await supabase
    .from('recycler_profiles')
    .select('user_id, business_name')
    .in('user_id', rows.map((p) => p.recycler_id).filter(Boolean));
  const biz: Record<string, string> = {};
  (rp || []).forEach((r: any) => (biz[r.user_id] = r.business_name));
  return rows.map((p) => ({
    ...p,
    household_name: n[p.household_id]?.full_name || '—',
    household_phone: n[p.household_id]?.phone || null,
    recycler_name: p.recycler_id ? biz[p.recycler_id] || n[p.recycler_id]?.full_name || '—' : 'Not accepted yet',
  }));
}

export async function fetchPickups(search = ''): Promise<Result<AdminPickup[]>> {
  let q = supabase.from('pickup_requests').select('*').order('created_at', { ascending: false }).limit(100);
  const s = search.trim().toUpperCase();
  if (s) q = q.ilike('request_code', `%${s.replace(/[^A-Z0-9-]/g, '')}%`);
  const { data, error } = await q;
  if (error) return fail(error);
  return { ok: true, data: await withNames(data || []) };
}

export interface AdminDispute {
  id: string;
  reason: string;
  status: string;
  opened_by_name: string;
  created_at: string;
  resolution_type: string | null;
  resolution_note: string | null;
  adjusted_payout_naira: number | null;
  pickup: AdminPickup | null;
}

export async function fetchDisputes(): Promise<Result<AdminDispute[]>> {
  const { data, error } = await supabase
    .from('disputes')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) return fail(error);
  const pickupIds = (data || []).map((d: any) => d.pickup_id);
  const { data: ps } = pickupIds.length
    ? await supabase.from('pickup_requests').select('*').in('id', pickupIds)
    : { data: [] as any[] };
  const pk = await withNames(ps || []);
  const byId: Record<string, AdminPickup> = {};
  pk.forEach((p) => (byId[p.id] = p));
  const n = await names((data || []).map((d: any) => d.opened_by));
  return {
    ok: true,
    data: (data || []).map((d: any) => ({
      ...d,
      opened_by_name: n[d.opened_by]?.full_name || '—',
      pickup: byId[d.pickup_id] || null,
    })),
  };
}

export async function resolveDispute(
  id: string,
  decision: 'pay_as_weighed' | 'adjust' | 'cancel',
  note: string,
  amount?: number
): Promise<Result<true>> {
  const { error } = await supabase.rpc('resolve_dispute', {
    p_dispute_id: id,
    p_decision: decision,
    p_amount_naira: decision === 'adjust' ? Math.round(amount || 0) : null,
    p_note: note,
  });
  if (error) {
    const m = String(error.message || '');
    if (m.includes('amount must be') || m.includes('Add a reason') || m.includes('already decided')) {
      return { ok: false, message: m };
    }
    return fail(error);
  }
  return { ok: true, data: true };
}

export interface MarketRate {
  bucket_id: string;
  material_name: string;
  local_examples: string;
  min_rate_naira: number;
  max_rate_naira: number;
  avg_rate_naira: number;
  updated_at: string;
}

export async function fetchRates(): Promise<Result<MarketRate[]>> {
  const { data, error } = await supabase.from('market_rates').select('*').order('material_name');
  return error ? fail(error) : { ok: true, data: (data || []) as MarketRate[] };
}

export async function saveRate(bucketId: string, min: number, max: number): Promise<Result<true>> {
  if (!(min >= 0) || !(max >= min)) return { ok: false, message: 'Highest must be the same as or above lowest.' };
  const { error } = await supabase
    .from('market_rates')
    .update({ min_rate_naira: Math.round(min), max_rate_naira: Math.round(max), updated_at: new Date().toISOString() })
    .eq('bucket_id', bucketId);
  return error ? fail(error) : { ok: true, data: true };
}

export interface AuditEntry {
  id: string;
  actor_name: string;
  action: string;
  target_type: string;
  target_id: string | null;
  details: Record<string, any>;
  created_at: string;
}

export async function fetchAudit(): Promise<Result<AuditEntry[]>> {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) return fail(error);
  const n = await names((data || []).map((a: any) => a.actor_id));
  return {
    ok: true,
    data: (data || []).map((a: any) => ({ ...a, actor_name: n[a.actor_id]?.full_name || 'Admin' })),
  };
}

export const when = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  const time = d.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' });
  return sameDay ? `Today, ${time}` : `${d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}, ${time}`;
};

// ---------------------------------------------------------------- Payments (cash-outs)
export interface AdminCashout {
  id: string;
  user_id: string;
  amount_naira: number;
  status: 'pending' | 'completed' | 'failed';
  is_test: boolean;
  note: string | null;
  failure_reason: string | null;
  created_at: string;
  decided_at: string | null;
  name: string;
  role: string;
  phone: string | null;
  bank_name: string | null;
  account_number: string | null;
  account_name: string | null;
}

export async function fetchCashouts(): Promise<Result<AdminCashout[]>> {
  const { data, error } = await supabase
    .from('wallet_transactions')
    .select('id, user_id, amount_naira, status, is_test, note, failure_reason, created_at, decided_at')
    .eq('tx_type', 'cashout')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) return fail(error);
  const ids = (data || []).map((t: any) => t.user_id);
  const [n, w] = await Promise.all([
    names(ids),
    ids.length
      ? supabase.from('wallets').select('user_id, bank_name, account_number, account_name').in('user_id', Array.from(new Set(ids)))
      : Promise.resolve({ data: [] as any[] }),
  ]);
  const banks: Record<string, any> = {};
  ((w as any).data || []).forEach((b: any) => (banks[b.user_id] = b));
  return {
    ok: true,
    data: (data || []).map((t: any) => ({
      ...t,
      name: n[t.user_id]?.full_name || 'User',
      role: n[t.user_id]?.role || '',
      phone: n[t.user_id]?.phone || null,
      bank_name: banks[t.user_id]?.bank_name || null,
      account_number: banks[t.user_id]?.account_number || null,
      account_name: banks[t.user_id]?.account_name || null,
    })),
  };
}

export async function decideCashout(id: string, paid: boolean, note?: string): Promise<Result<true>> {
  const { error } = await supabase.rpc('decide_cashout', { p_tx: id, p_paid: paid, p_note: note || null });
  if (error) return fail(error);
  return { ok: true, data: true };
}
