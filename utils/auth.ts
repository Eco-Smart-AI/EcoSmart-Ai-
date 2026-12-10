import { useEffect, useState } from 'react';
import { showToast } from '@/utils/toast';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

export type Role = 'household' | 'recycler' | 'admin';

export interface Profile {
  id: string;
  role: Role;
  full_name: string;
  phone: string | null;
  email: string | null;
  area: string | null;
  address: string | null;
  status: 'active' | 'suspended';
}

/**
 * Nigerian numbers: 0803…, 803…, +234803…, 234803… -> '2348031234567', or null.
 * Must match the 'signup' server function.
 */
export function normalisePhone(input: string): string | null {
  let d = input.replace(/\D/g, '');
  if (d.startsWith('234')) d = d.slice(3);
  if (d.startsWith('0')) d = d.slice(1);
  if (!/^[789][01]\d{8}$/.test(d)) return null;
  return '234' + d;
}

/** Phone accounts sign in with an internal address built from the number (no SMS yet). */
export const phoneLoginId = (phone234: string) => `${phone234}@phone.ecosmart.invalid`;

/** Friendly message for anything that goes wrong talking to the server. */
export function friendlyError(e: unknown): string {
  const msg = String((e as any)?.message || e || '').toLowerCase();
  if (msg.includes('invalid login') || msg.includes('invalid_credentials')) {
    return 'Wrong phone number or password. New to EcoSmart? Tap Create account below.';
  }
  if (msg.includes('network') || msg.includes('fetch')) {
    return 'No connection. Check your internet and try again.';
  }
  return 'Something went wrong. Please try again.';
}

/** Create an account (phone + password) and sign straight in. */
export async function signUpWithPhone(input: {
  phone: string;
  password: string;
  fullName: string;
  role: 'household' | 'recycler';
  email?: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const phone = normalisePhone(input.phone);
  if (!phone) return { ok: false, message: 'Enter a valid Nigerian phone number.' };
  const { data, error } = await supabase.functions.invoke('signup', {
    body: {
      phone,
      password: input.password,
      full_name: input.fullName,
      role: input.role,
      email: input.email || undefined,
    },
  });
  if (error) {
    // Server sends a readable message in the body for 4xx answers.
    let message = 'We couldn’t create your account. Please try again.';
    try {
      const body = await (error as any).context?.json?.();
      if (body?.message) message = body.message;
    } catch {}
    return { ok: false, message };
  }
  if (!data?.ok) return { ok: false, message: 'We couldn’t create your account. Please try again.' };
  const signIn = await supabase.auth.signInWithPassword({
    email: phoneLoginId(phone),
    password: input.password,
  });
  if (signIn.error) return { ok: false, message: friendlyError(signIn.error) };
  return { ok: true };
}

/**
 * Create an account with real Email + Password so Supabase sends a 6-digit Email OTP.
 * Requires "Confirm email" ON and `{{ .Token }}` in the Supabase Confirm Signup template.
 */
export async function signUpWithEmailOtp(input: {
  phone: string;
  password: string;
  fullName: string;
  role: 'household' | 'recycler';
  email: string;
}): Promise<{ ok: true; needsVerification: boolean } | { ok: false; message: string }> {
  const phone = normalisePhone(input.phone);
  if (!phone) return { ok: false, message: 'Enter a valid Nigerian phone number.' };
  const cleanEmail = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, message: 'Enter a valid email address.' };
  }

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password: input.password,
    options: {
      data: {
        full_name: input.fullName.trim(),
        phone: `+${phone}`,
        role: input.role,
        contact_email: cleanEmail,
      },
    },
  });

  if (error) {
    const msg = (error.message || '').toLowerCase();
    if (msg.includes('rate limit')) {
      return { ok: false, message: 'Email rate limit reached (Supabase free tier allows 2 emails/hour). Wait a bit or connect custom SMTP.' };
    }
    if (msg.includes('already registered') || msg.includes('already exists')) {
      return { ok: false, message: 'This email already has an account. Sign in instead.' };
    }
    return { ok: false, message: error.message || 'Could not send verification email.' };
  }

  // When Supabase returns an obfuscated existing user with empty identities
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return { ok: false, message: 'This email already has an account. Sign in instead.' };
  }

  return { ok: true, needsVerification: !data.session };
}

/** Verify the 6-digit Email OTP code sent by Supabase on sign-up. */
export async function verifyEmailOtp(
  email: string,
  token: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanToken = token.replace(/\D/g, '');
  if (cleanToken.length !== 6) {
    return { ok: false, message: 'Enter the full 6-digit code from your email.' };
  }
  const { error } = await supabase.auth.verifyOtp({
    email: cleanEmail,
    token: cleanToken,
    type: 'signup',
  });
  if (error) {
    return { ok: false, message: error.message || 'Invalid or expired code. Please try again.' };
  }
  return { ok: true };
}

/** Resend the 6-digit Email OTP code for sign-up. */
export async function resendEmailOtp(
  email: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: cleanEmail,
  });
  if (error) {
    return { ok: false, message: error.message || 'Could not resend code. Please wait and try again.' };
  }
  return { ok: true };
}

/** Sign in with a phone number (households, recyclers) or an email (admins). */
export async function signIn(
  identifier: string,
  password: string
): Promise<{ ok: true; profile: Profile } | { ok: false; message: string }> {
  const id = identifier.trim();
  let email: string;
  if (id.includes('@')) {
    email = id.toLowerCase();
  } else {
    const phone = normalisePhone(id);
    if (!phone) return { ok: false, message: 'Enter a valid Nigerian phone number.' };
    email = phoneLoginId(phone);
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (!id.includes('@')) return { ok: false, message: friendlyError(error) };
    // Households and recyclers who added an email at sign-up sign in through the server.
    const viaEmail = await supabase.functions.invoke('signin-email', { body: { email, password } });
    if (viaEmail.error || !viaEmail.data?.access_token) {
      let message = 'Wrong email or password. New to EcoSmart? Tap Create account below.';
      try {
        const b = await (viaEmail.error as any)?.context?.json?.();
        if (b?.message) message = b.message;
      } catch {}
      return { ok: false, message };
    }
    const set = await supabase.auth.setSession({
      access_token: viaEmail.data.access_token,
      refresh_token: viaEmail.data.refresh_token,
    });
    if (set.error) return { ok: false, message: friendlyError(set.error) };
  }
  const profile = await fetchMyProfile();
  if (!profile) {
    await supabase.auth.signOut();
    return { ok: false, message: 'We couldn’t load your account. Please try again.' };
  }
  if (profile.status === 'suspended') {
    await supabase.auth.signOut();
    return { ok: false, message: 'This account is suspended. Contact EcoSmart support.' };
  }
  return { ok: true, profile };
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function fetchMyProfile(): Promise<Profile | null> {
  const { data: userData } = await supabase.auth.getUser();
  const uid = userData.user?.id;
  if (!uid) return null;
  const { data } = await supabase
    .from('profiles')
    .select('id, role, full_name, phone, email, area, address, status')
    .eq('id', uid)
    .maybeSingle();
  return (data as Profile) ?? null;
}

/** Save the signed-in person's own details (name, area, address). */
export async function updateMyProfile(
  patch: Partial<Pick<Profile, 'full_name' | 'area' | 'address'>>
): Promise<{ ok: true } | { ok: false; message: string }> {
  const { data: userData } = await supabase.auth.getUser();
  const uid = userData.user?.id;
  if (!uid) return { ok: false, message: 'Please sign in.' };
  const { error } = await supabase.from('profiles').update(patch).eq('id', uid);
  if (error) return { ok: false, message: friendlyError(error) };
  return { ok: true };
}

export async function saveMyAddress(address: string, area?: string) {
  return updateMyProfile(area ? { address, area } : { address });
}

/** Where each kind of account lands after signing in on the public app (Admin uses standalone admin-site). */
export const homeFor = (role: Role) =>
  role === 'recycler' ? '/recycler/home' : '/home';

/** The signed-in person's profile (null while loading or when signed out). */
export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    const load = async (session: Session | null) => {
      if (!session) {
        if (alive) {
          setProfile(null);
          setLoading(false);
        }
        return;
      }
      const p = await fetchMyProfile();
      if (alive) {
        setProfile(p);
        setLoading(false);
      }
    };
    supabase.auth.getSession().then(({ data }) => load(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      load(session);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);
  return { profile, loading };
}

/** First name for greetings ("Good morning, Amina"). */
export const firstName = (p: Profile | null) =>
  (p?.full_name || '').trim().split(/\s+/)[0] || '';


/* ---------------- Google sign-in ---------------- */

const ROLE_KEY = 'ecosmart_google_role';
// One Google sign-in at a time: extra taps would replace the saved code and break the sign-in.
let googleStarting = false;

/** Start "Continue with Google". role = what they picked before (sign-up), if any. */
export async function signInWithGoogle(
  role?: 'household' | 'recycler'
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (typeof window === 'undefined') return { ok: false, message: 'Google sign-in works in the browser.' };
  if (googleStarting) return { ok: true };
  googleStarting = true;
  showToast('Opening Google…');
  setTimeout(() => {
    googleStarting = false;
  }, 8000);
  try {
    if (role) window.localStorage.setItem(ROLE_KEY, role);
    else window.localStorage.removeItem(ROLE_KEY);
  } catch {}
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth-callback`,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) {
    googleStarting = false;
    return { ok: false, message: 'Google sign-in isn’t available right now. Use your phone number.' };
  }
  return { ok: true };
}

export function googleRoleChoice(): 'household' | 'recycler' | null {
  try {
    const r = window.localStorage.getItem(ROLE_KEY);
    return r === 'household' || r === 'recycler' ? r : null;
  } catch {
    return null;
  }
}

/** Once, after the first Google sign-in: household or recycler, and a phone number. */
export async function completeProfile(
  role: 'household' | 'recycler',
  phone: string,
  fullName: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const { error } = await supabase.rpc('complete_profile', { p_role: role, p_phone: phone, p_full_name: fullName });
  if (error) {
    const m = String(error.message || '');
    return { ok: false, message: /phone|household|name|already|sign in/i.test(m) ? m : friendlyError(error) };
  }
  try {
    window.localStorage.removeItem(ROLE_KEY);
  } catch {}
  return { ok: true };
}

/* ---------------- Forgot password (phone accounts) ---------------- */

/** Ask EcoSmart to reset the password. Never says whether the number has an account. */
export async function requestPasswordReset(
  phone: string,
  note?: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!normalisePhone(phone)) return { ok: false, message: 'Enter a valid Nigerian phone number.' };
  const { error } = await supabase.rpc('request_password_reset', { p_phone: phone, p_note: note || null });
  if (error) return { ok: false, message: friendlyError(error) };
  return { ok: true };
}

/* ---------------- Google sign-in for a number that already has an account ---------------- */

/**
 * Signed in with Google but the phone number already has an account: prove it with that
 * account's password. The empty Google-only account is removed, the phone account is signed in,
 * and Google is connected to it (if "manual linking" is on in Supabase) so Google works next time.
 */
export async function joinExistingPhoneAccount(
  phone: string,
  password: string
): Promise<{ ok: true; linking: boolean } | { ok: false; message: string }> {
  const r = await supabase.functions.invoke('merge-google', { body: { phone, password } });
  if (r.error || !r.data?.access_token) {
    let message = 'Couldn’t use that account. Check the password and try again.';
    try {
      const b = await (r.error as any)?.context?.json?.();
      if (b?.message) message = b.message;
    } catch {}
    return { ok: false, message };
  }
  const set = await supabase.auth.setSession({
    access_token: r.data.access_token,
    refresh_token: r.data.refresh_token,
  });
  if (set.error) return { ok: false, message: friendlyError(set.error) };
  try {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const { error } = await (supabase.auth as any).linkIdentity({
      provider: 'google',
      options: { redirectTo: `${origin}/auth-callback`, queryParams: { prompt: 'select_account' } },
    });
    if (!error) return { ok: true, linking: true };
    console.warn('linkIdentity', error.message);
  } catch (e) {
    console.warn('linkIdentity', String(e));
  }
  return { ok: true, linking: false };
}
