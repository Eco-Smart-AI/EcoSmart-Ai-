// Sign in with the email a household or recycler added at sign-up (their account's
// login id is phone-based, so the app can't use the email directly).
// Public endpoint: checks the password with Supabase and returns a normal session.
// Limits: 5 wrong tries per email per 15 minutes. Never says whether the email exists.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const WRONG = { message: 'Wrong email or password. New to EcoSmart? Tap Create account below.' };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json(405, { message: 'Use POST.' });

  let body: { email?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(400, { message: 'Something went wrong. Please try again.' });
  }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) return json(400, { message: 'Enter your email and password.' });

  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { count } = await admin
    .from('signin_attempts')
    .select('id', { count: 'exact', head: true })
    .eq('email', email)
    .eq('ok', false)
    .gte('created_at', since);
  if ((count || 0) >= 5) {
    return json(429, { message: 'Too many tries. Wait 15 minutes, or use Forgot password.' });
  }

  // Households and recyclers with this contact email (admins sign in with their email directly).
  const { data: prof } = await admin
    .from('profiles')
    .select('id, role')
    .ilike('email', email)
    .in('role', ['household', 'recycler'])
    .limit(2);
  if (!prof || prof.length !== 1) {
    await admin.from('signin_attempts').insert({ email, ok: false });
    return json(400, WRONG);
  }
  const { data: user } = await admin.auth.admin.getUserById(prof[0].id);
  const loginId = user?.user?.email;
  // Account made with "Continue with Google" has no password: say so instead of "wrong password".
  const providers: string[] = (user?.user?.app_metadata?.providers as string[]) || [];
  if (loginId && providers.length && !providers.includes('email')) {
    return json(400, {
      code: 'use_google',
      message: 'This email signs in with Google. Tap “Continue with Google” below (no password needed).',
    });
  }
  if (!loginId) {
    await admin.from('signin_attempts').insert({ email, ok: false });
    return json(400, WRONG);
  }

  const anon = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await anon.auth.signInWithPassword({ email: loginId, password });
  await admin.from('signin_attempts').insert({ email, ok: !error });
  if (error || !data.session) return json(400, WRONG);

  return json(200, { access_token: data.session.access_token, refresh_token: data.session.refresh_token });
});
