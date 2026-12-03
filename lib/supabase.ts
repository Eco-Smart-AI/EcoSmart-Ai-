import { Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Public values: the project URL and publishable key are meant to ship in the app.
// Security comes from the database's row-level rules, not from hiding these.
// NEVER put the service_role / secret key in the app.
const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://ahwdbciilyghaqeijkda.supabase.co';
const SUPABASE_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_KEY || 'sb_publishable_mHJtl-PCrJ-f64849U3ydg_uMdS4Q_E';

const isServer = Platform.OS === 'web' && typeof window === 'undefined';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    // Web keeps the session in localStorage (the default); phones use AsyncStorage.
    storage: Platform.OS === 'web' ? undefined : AsyncStorage,
    persistSession: !isServer,
    autoRefreshToken: !isServer,
    detectSessionInUrl: false,
    // Google sign-in returns with ?code=… which /auth-callback exchanges for a session.
    flowType: 'pkce',
  },
});
