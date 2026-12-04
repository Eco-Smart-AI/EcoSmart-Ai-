import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, ActivityIndicator, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, fonts } from '@/theme';
import { supabase } from '@/lib/supabase';
import { fetchMyProfile, homeFor, signOut } from '@/utils/auth';

/** Google sends people back here with ?code=… — turn it into a signed-in session. */
export default function AuthCallbackScreen() {
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const url = new URL(typeof window !== 'undefined' ? window.location.href : 'http://x');
      const err = url.searchParams.get('error_description') || url.searchParams.get('error');
      if (err) return setProblem('Google sign-in was cancelled or didn’t work. Please try again.');
      const code = url.searchParams.get('code');
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          // A second tab or tap may already have signed you in.
          const { data } = await supabase.auth.getSession();
          if (!data.session) return setProblem('That sign-in didn’t finish. Tap Google once and wait a moment.');
        }
      }
      const profile = await fetchMyProfile();
      if (!profile) return setProblem('We couldn’t load your account. Please try again.');
      if (profile.status === 'suspended') {
        await signOut();
        return setProblem('This account is suspended. Contact EcoSmart support.');
      }
      // Clean the code out of the address bar.
      try {
        window.history.replaceState({}, '', '/auth-callback');
      } catch {}
      if (!profile.phone && profile.role !== 'admin') return router.replace('/complete-profile' as any);
      router.replace(homeFor(profile.role) as any);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <SafeAreaView style={styles.wrap}>
      {problem ? (
        <View style={styles.box}>
          <Text style={styles.title}>Couldn’t sign you in</Text>
          <Text style={styles.text}>{problem}</Text>
          <TouchableOpacity style={styles.btn} onPress={() => router.replace('/sign-in' as any)}>
            <Text style={styles.btnText}>Back to sign in</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.box}>
          <ActivityIndicator color={colors.action} size="large" />
          <Text style={[styles.text, { marginTop: 14 }]}>Signing you in…</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center' },
  box: { alignItems: 'center', padding: 24, maxWidth: 420 },
  title: { fontSize: 20, fontFamily: fonts.manropeBold, color: colors.ink, marginBottom: 8 },
  text: { fontSize: 15, fontFamily: fonts.interRegular, color: colors.inkMuted, textAlign: 'center', lineHeight: 21 },
  btn: {
    marginTop: 20,
    height: 50,
    paddingHorizontal: 24,
    borderRadius: 14,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontSize: 16, fontFamily: fonts.interSemiBold, color: colors.onAction },
});
