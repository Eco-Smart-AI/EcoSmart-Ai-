import { Platform } from 'react-native';

/**
 * Password-reset and sign-in links from Supabase emails open the site with tokens in the address,
 * e.g. https://site/#access_token=…&refresh_token=…&type=recovery (or ?code=… / #error=…).
 * We read them once when the app loads, remove them from the address bar, and open /set-new-password.
 */
export type RecoveryLink = { access_token?: string; refresh_token?: string; code?: string; error?: string };

const KEY = 'ecosmart_recovery_link';
let held: RecoveryLink | null = null;

/** Call once at start-up (web). Returns the path to open, or null. */
export function captureRecoveryLink(): string | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  try {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const query = new URLSearchParams(window.location.search);
    const type = hash.get('type') || query.get('type');
    const err = hash.get('error_description') || query.get('error_description');
    const onResetPage = window.location.pathname.startsWith('/set-new-password');

    let link: RecoveryLink | null = null;
    if (hash.get('access_token') && (type === 'recovery' || onResetPage)) {
      link = { access_token: hash.get('access_token')!, refresh_token: hash.get('refresh_token') || '' };
    } else if (err && (onResetPage || /expired|invalid/i.test(err))) {
      link = {
        error: /expired|invalid/i.test(err)
          ? 'This link has expired or was already used. Ask for a new one.'
          : err.replace(/\+/g, ' '),
      };
    } else if (onResetPage && query.get('code')) {
      link = { code: query.get('code')! };
    }
    if (!link) return null;
    held = link;
    try {
      window.sessionStorage.setItem(KEY, JSON.stringify(link));
    } catch {}
    window.history.replaceState(null, '', '/set-new-password');
    return '/set-new-password';
  } catch {
    return null;
  }
}

/** The link captured at start-up (used once). */
export function takeRecoveryLink(): RecoveryLink | null {
  let link = held;
  if (!link && Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const raw = window.sessionStorage.getItem(KEY);
      if (raw) link = JSON.parse(raw);
    } catch {}
  }
  held = null;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.sessionStorage.removeItem(KEY);
    } catch {}
  }
  return link;
}
