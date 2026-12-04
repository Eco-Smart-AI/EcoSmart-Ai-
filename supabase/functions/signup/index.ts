// EcoSmart AI sign-up (public endpoint: anyone may create an account, so no JWT check).
// Phone + password, no SMS yet: the account's login id is an internal address built
// from the phone number, created already confirmed so Supabase sends no email.
// Roles are limited to household / recycler here AND in the database trigger.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

/** Nigerian numbers: 0803…, 803…, +234803…, 234803… -> 2348031234567 (or null). */
function normalisePhone(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  let d = input.replace(/\D/g, '');
  if (d.startsWith('234')) d = d.slice(3);
  if (d.startsWith('0')) d = d.slice(1);
  if (!/^[789][01]\d{8}$/.test(d)) return null;
  return '234' + d;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'bad_request', message: 'Something went wrong. Please try again.' });
  }

  const phone = normalisePhone(body.phone);
  const password = typeof body.password === 'string' ? body.password : '';
  const fullName = typeof body.full_name === 'string' ? body.full_name.trim().slice(0, 80) : '';
  const role = body.role === 'recycler' ? 'recycler' : 'household';
  const contactEmail =
    typeof body.email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())
      ? body.email.trim().toLowerCase()
      : null;

  if (!phone) return json(400, { error: 'invalid_phone', message: 'Enter a valid Nigerian phone number.' });
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return json(400, { error: 'weak_password', message: 'Use at least 8 characters with letters and numbers.' });
  }
  if (!fullName) return json(400, { error: 'missing_name', message: 'Enter your full name.' });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // One account per phone number (also covers people who first joined with Google).
  const { data: taken } = await admin.from('profiles').select('id').eq('phone', `+${phone}`).limit(1);
  if (contactEmail) {
    const { data: emailTaken } = await admin.from('profiles').select('id').ilike('email', contactEmail).limit(1);
    if (emailTaken && emailTaken.length) {
      return json(409, { error: 'email_taken', message: 'This email is already used by another account. Sign in, or leave email empty.' });
    }
  }
  if (taken && taken.length) {
    return json(409, { error: 'phone_taken', message: 'This phone number already has an account. Sign in instead, or continue with Google if you joined that way.' });
  }

  const { data, error } = await admin.auth.admin.createUser({
    email: `${phone}@phone.ecosmart.invalid`,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, phone: `+${phone}`, role, contact_email: contactEmail },
  });

  if (error) {
    const msg = (error.message || '').toLowerCase();
    if (msg.includes('already') || msg.includes('exists') || msg.includes('duplicate')) {
      return json(409, { error: 'phone_taken', message: 'This phone number already has an account. Sign in instead.' });
    }
    console.error('signup failed', error.message);
    return json(500, { error: 'signup_failed', message: 'We couldn’t create your account. Please try again.' });
  }

  return json(200, { ok: true, user_id: data.user?.id });
});
