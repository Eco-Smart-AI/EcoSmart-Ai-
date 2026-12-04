import { captureRecoveryLink } from '@/utils/recovery';
import React from 'react';
import { Stack, usePathname, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View, StyleSheet, Platform } from 'react-native';
import { useFonts } from 'expo-font';
// Import each weight on its own so only these 6 font files ship with the app.
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Manrope_800ExtraBold } from '@expo-google-fonts/manrope/800ExtraBold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import '../i18n';
import { colors, layout } from '@/theme';
import { ToastHost } from '@/components/common/ToastHost';

// Deep links on static hosting: public/404.html sends unknown addresses to
// /?redirect=/the/page. Put that address back in the URL before the router reads it.
// Phones: pin the app to the visible screen so the page itself never scrolls.
// Only the screen's own content scrolls; the header and bottom tabs stay put
// (mobile browsers otherwise let the whole page slide when the address bar moves).
if (Platform.OS === 'web' && typeof document !== 'undefined' && !document.getElementById('ecosmart-viewport-lock')) {
  const style = document.createElement('style');
  style.id = 'ecosmart-viewport-lock';
  style.textContent = [
    'html, body { height: 100%; margin: 0; overflow: hidden; overscroll-behavior: none; }',
    '#root { position: fixed; inset: 0; display: flex; overflow: hidden; }',
    '* { -webkit-tap-highlight-color: transparent; }',
    // Icons beside text inputs must keep their size (they were being squashed).
    'svg { flex-shrink: 0; }',
    // Let text boxes shrink so icons beside them stay inside the field.
    'input, textarea { min-width: 0; }',
    // No harsh black browser outline inside fields; the field's box turns green instead.
    'input:focus, textarea:focus, input:focus-visible, textarea:focus-visible { outline: none !important; }',
    '*:has(> input:only-of-type:focus), *:has(> textarea:only-of-type:focus) { border-color: #3F7A22 !important; box-shadow: 0 0 0 3px rgba(63, 122, 34, 0.15); }',
    // Code boxes (several inputs in a row) highlight the box itself, not the whole row.
    'input:not(:only-of-type):focus { border-color: #3F7A22 !important; box-shadow: 0 0 0 3px rgba(63, 122, 34, 0.15); }',
    // Keyboard users still get a clear focus ring on buttons and links (brand green, not black).
    '[role="button"]:focus-visible, a:focus-visible { outline: 2px solid #3F7A22; outline-offset: 2px; }',
  ].join('\n');
  document.head.appendChild(style);
}

let pendingRedirect: string | null = captureRecoveryLink();
if (!pendingRedirect && Platform.OS === 'web' && typeof window !== 'undefined') {
  const target = new URLSearchParams(window.location.search).get('redirect');
  if (target && target.startsWith('/') && !target.startsWith('//')) {
    pendingRedirect = target;
    window.history.replaceState(null, '', target);
  }
}

export default function RootLayout() {
  // If the router had already read the old address, open the wanted screen now.
  React.useEffect(() => {
    if (!pendingRedirect) return;
    const target = pendingRedirect;
    pendingRedirect = null;
    const t = setTimeout(() => router.replace(target as never), 0);
    return () => clearTimeout(t);
  }, []);
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin');
  const [fontsLoaded, fontError] = useFonts({
    Manrope_700Bold,
    Manrope_800ExtraBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  // Wait for Manrope + Inter so screens don't flash in the default font.
  // If the fonts fail to load, carry on with the system font rather than a blank app.
  if (!fontsLoaded && !fontError) {
    return <View style={styles.fontLoading} />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={[styles.webBackground, isAdminRoute && styles.adminWebBackground]}>
        <View style={[styles.phoneContainer, isAdminRoute && styles.adminDesktopContainer]}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
          </Stack>
          <ToastHost />
        </View>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  fontLoading: { flex: 1, backgroundColor: colors.surface },
  webBackground: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? colors.canvas : colors.surface,
    alignItems: Platform.OS === 'web' ? 'center' : 'stretch',
    justifyContent: 'flex-start',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  adminWebBackground: {
    backgroundColor: '#F6F7F9' /* Figma admin canvas */,
    alignItems: 'stretch',
  },
  phoneContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    backgroundColor: colors.surface,
    ...(Platform.OS === 'web'
      ? {
          maxWidth: layout.appMaxWidth,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.12,
          shadowRadius: 20,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: colors.border,
        }
      : {}),
  },
  adminDesktopContainer: {
    ...(Platform.OS === 'web'
      ? {
          maxWidth: '100%' as any,
          borderLeftWidth: 0,
          borderRightWidth: 0,
          shadowOpacity: 0,
          backgroundColor: '#F6F7F9',
        }
      : {}),
  },
});
