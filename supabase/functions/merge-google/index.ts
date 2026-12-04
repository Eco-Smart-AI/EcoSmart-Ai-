// Someone signs in with Google, but their phone number already has an EcoSmart account.
// They prove it's theirs with that account's password. We then remove the brand-new, empty
// Google-only account (so Google can be connected to the real one) and return a session
// for the phone account. Called while signed in as the new Google account.
// Limits: 5 wrong passwords per number per 15 minutes.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

/** Same rules as the app: 0803…, 803…, +234803… -> 2348031234567. */
function normalisePhone(input: string): string | null {
  let d = String(input || '').replace(/\D/g, '');
  if (d.startsWith('234')) d = d.slice(3);
  if (d.startsWith('0')) d = d.slice(1);
  if (!/^[789][01]\d{8}$/.test(d)) return null;
  return '234' + d;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json(405, { message: 'Use POST.' });

  const url = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: req.headers.get('Authorization') || '' } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: me } = await caller.auth.getUser();
  if (!me?.user) return json(401, { message: 'Please sign in with Google again.' });

  let body: { phone?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(400, { message: 'Something went wrong. Please try again.' });
  }
  const phone = normalisePhone(typeof body.phone === 'string' ? body.phone : '');
  const password = typeof body.password === 'string' ? body.password : '';
  if (!phone || !password) return json(400, { message: 'Enter your phone number and its password.' });

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Only a fresh Google-only account with no phone and no activity can be replaced.
  const providers: string[] = (me.user.app_metadata?.providers as string[]) || [];
  const { data: prof } = await admin.from('profiles').select('phone, role').eq('id', me.user.id).maybeSingle();
  const [{ count: pickups }, { count: txs }] = await Promise.all([
    admin.from('pickup_requests').select('id', { count: 'exact', head: true }).or(`household_id.eq.${me.user.id},recycler_id.eq.${me.user.id}`),
    admin.from('wallet_transactions').select('id', { count: 'exact', head: true }).eq('user_id', me.user.id),
  ]);
  if (!providers.includes('google') || providers.includes('email') || prof?.phone || prof?.role === 'admin' || (pickups || 0) > 0 || (txs || 0) > 0) {
    return json(400, { message: 'This Google account can’t be joined automatically. Contact EcoSmart support.' });
  }

  const key = `phone:${phone}`;
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { count: fails } = await admin
    .from('signin_attempts')
    .select('id', { count: 'exact', head: true })
    .eq('email', key)
    .eq('ok', false)
    .gte('created_at', since);
  if ((fails || 0) >= 5) return json(429, { message: 'Too many tries. Wait 15 minutes, or use Forgot password.' });

  const anon = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: s, error } = await anon.auth.signInWithPassword({
    email: `${phone}@phone.ecosmart.invalid`,
    password,
  });
  await admin.from('signin_attempts').insert({ email: key, ok: !error });
  if (error || !s.session) {
    return json(400, { message: 'That password doesn’t match this phone number’s account. Try again or use Forgot password.' });
  }

  // Remove the empty Google-only account so Google can be connected to the phone account.
  const del = await admin.auth.admin.deleteUser(me.user.id);
  if (del.error) console.error('merge-google delete', del.error.message);

  return json(200, { access_token: s.session.access_token, refresh_token: s.session.refresh_token });
});
