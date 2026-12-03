import { Platform } from 'react-native';

/**
 * Demo tools (the state switchers used to review every Figma frame, e.g.
 * "Scan Design: Content-1 / Content-2", "Recycler (Musa) / Admin") are hidden
 * from real users.
 *
 * To review them: open any page with ?demo=1 (it stays on in that browser until
 * you open a page with ?demo=0). In the native dev build they show automatically.
 */
function readDemoFlag(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return typeof __DEV__ !== 'undefined' ? __DEV__ : false;
  }
  try {
    const search = window.location.search;
    const redirect = new URLSearchParams(search).get('redirect') || '';
    const q =
      new URLSearchParams(search).get('demo') ??
      new URLSearchParams(redirect.split('?')[1] || '').get('demo');
    if (q === '1') window.localStorage.setItem('ecosmart_demo', '1');
    if (q === '0') window.localStorage.removeItem('ecosmart_demo');
    return window.localStorage.getItem('ecosmart_demo') === '1';
  } catch {
    return false;
  }
}

export const SHOW_DEMO_TOOLS = readDemoFlag();
