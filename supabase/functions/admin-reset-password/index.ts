// Admin-only: give a household or recycler a new temporary password (they asked for help).
// The caller must be a signed-in EcoSmart admin. The new password is shown once to the admin.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

function tempPassword(): string {
  const words = ['kubwa', 'green', 'bottle', 'carton', 'abuja', 'river', 'mango', 'palm'];
  const n = new Uint32Array(2);
  crypto.getRandomValues(n);
  return `${words[n[0] % words.length]}-${1000 + (n[1] % 9000)}`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ message: 'Use POST.' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const asCaller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') || '' } },
  });
  const { data: u } = await asCaller.auth.getUser();
  if (!u?.user) return json({ message: 'Please sign in again.' }, 401);

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: me } = await admin.from('profiles').select('role, status').eq('id', u.user.id).maybeSingle();
  if (me?.role !== 'admin' || me?.status !== 'active') return json({ message: 'Only EcoSmart admins can do this.' }, 403);

  let body: { user_id?: string };
  try {
    body = await req.json();
  } catch {
    return json({ message: 'Bad request.' }, 400);
  }
  if (!body.user_id) return json({ message: 'Choose a person.' }, 400);

  const { data: target } = await admin
    .from('profiles')
    .select('id, role, full_name, phone')
    .eq('id', body.user_id)
    .maybeSingle();
  if (!target || !['household', 'recycler'].includes(target.role)) {
    return json({ message: 'You can only reset household and recycler accounts.' }, 400);
  }

  const password = tempPassword();
  const { error } = await admin.auth.admin.updateUserById(target.id, { password });
  if (error) {
    console.error('reset failed', error.message);
    return json({ message: 'Could not reset the password. Try again.' }, 500);
  }

  if (target.phone) {
    await admin
      .from('password_reset_requests')
      .update({ handled_at: new Date().toISOString(), handled_by: u.user.id })
      .eq('phone', target.phone)
      .is('handled_at', null);
  }
  await admin.from('audit_logs').insert({
    actor_id: u.user.id,
    action: 'Reset password',
    target_type: 'user',
    target_id: target.full_name || target.phone || target.id,
    details: { role: target.role },
  });

  return json({ ok: true, temp_password: password, phone: target.phone, name: target.full_name });
});
