import { Platform } from 'react-native';

export type UserRole = 'household' | 'recycler';

let memoryRole: UserRole | null = null;

/** Remember which kind of account the person picked (until real accounts exist). */
export function setPreferredRole(role: UserRole) {
  memoryRole = role;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem('ecosmart_role', role);
    } catch {}
  }
}

export function getPreferredRole(): UserRole {
  if (memoryRole) return memoryRole;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const r = window.localStorage.getItem('ecosmart_role');
      if (r === 'household' || r === 'recycler') return r;
    } catch {}
  }
  return 'household';
}
