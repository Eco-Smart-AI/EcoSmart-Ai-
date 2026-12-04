import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Lock } from 'lucide-react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { PasswordStrength, checkPassword } from '@/components/auth/PasswordStrength';
import { supabase } from '@/lib/supabase';
import { fetchMyProfile, homeFor } from '@/utils/auth';
import { takeRecoveryLink } from '@/utils/recovery';
import { showToast } from '@/utils/toast';
import { colors, fonts } from '@/theme';

type State = 'checking' | 'ready' | 'expired';

/**
 * Opened from a "reset your password" email link. The link signs the person in for a short time;
 * here they choose a new password and go straight to their home.
 */
export function LiveSetPassword() {
  const router = useRouter();
  const [state, setState] = useState<State>('checking');
  const [why, setWhy] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const link = takeRecoveryLink();
      if (link?.error) {
        setWhy(link.error);
        return setState('expired');
      }
      if (link?.access_token && link.refresh_token) {
        const { error } = await supabase.auth.setSession({
          access_token: link.access_token,
          refresh_token: link.refresh_token,
        });
        if (error) {
          setWhy('This link has expired or was already used.');
          return setState('expired');
        }
        return setState('ready');
      }
      if (link?.code) {
        const { error } = await supabase.auth.exchangeCodeForSession(link.code);
        if (!error) return setState('ready');
      }
      const { data } = await supabase.auth.getSession();
      if (data.session) return setState('ready');
      setWhy('Open the newest reset link from your email on this device.');
      setState('expired');
    })();
  }, []);

  const save = async () => {
    if (!checkPassword(pw).ok) return showToast('Use at least 8 characters with letters and numbers.');
    if (pw !== pw2) return showToast('The two passwords don’t match yet.');
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) {
      setBusy(false);
      const m = String(error.message || '');
      return showToast(
        /different from the old/i.test(m)
          ? 'Choose a password you haven’t used before.'
          : /weak|pwned|leaked/i.test(m)
          ? 'That password is too common or has leaked online. Choose another one.'
          : 'Couldn’t save it. Open the reset link again and retry.'
      );
    }
    const p = await fetchMyProfile();
    setBusy(false);
    showToast('Password changed. You’re signed in.');
    router.replace((p ? homeFor(p.role) : '/sign-in') as any);
  };

  return (
    <SafeAreaView style={s.safe}>
      <AppHeader showBack={false} showWave={false} />
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.icon}>
          <Lock size={28} color={colors.action} />
        </View>
        {state === 'checking' && <ActivityIndicator color={colors.action} style={{ marginTop: 24 }} />}

        {state === 'expired' && (
          <>
            <Text style={s.title}>This reset link can’t be used</Text>
            <Text style={s.sub}>{why}</Text>
            <TouchableOpacity style={s.btn} onPress={() => router.replace('/forgot-password' as any)}>
              <Text style={s.btnText}>Get help resetting</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.replace('/sign-in' as any)}>
              <Text style={s.link}>Back to sign in</Text>
            </TouchableOpacity>
          </>
        )}

        {state === 'ready' && (
          <>
            <Text style={s.title}>Choose a new password</Text>
            <Text style={s.sub}>You’ll use it to sign in from now on.</Text>
            <Text style={s.label}>New password</Text>
            <View style={s.inputBox}>
              <TextInput
                style={s.input}
                placeholder="At least 8 characters, letters and numbers"
                placeholderTextColor={colors.disabled}
                secureTextEntry={!show}
                value={pw}
                onChangeText={setPw}
                autoComplete="new-password"
              />
              <TouchableOpacity onPress={() => setShow(!show)}>
                {show ? <EyeOff size={18} color={colors.inkMuted} /> : <Eye size={18} color={colors.inkMuted} />}
              </TouchableOpacity>
            </View>
            <PasswordStrength password={pw} />
            <Text style={s.label}>Type it again</Text>
            <View style={s.inputBox}>
              <TextInput
                style={s.input}
                placeholder="Type it again"
                placeholderTextColor={colors.disabled}
                secureTextEntry={!show}
                value={pw2}
                onChangeText={setPw2}
                autoComplete="new-password"
              />
            </View>
            {!!pw2 && (
              <Text style={[s.match, { color: pw === pw2 ? colors.action : colors.errorText }]}>
                {pw === pw2 ? '✓ Passwords match' : 'Passwords don’t match yet'}
              </Text>
            )}
            <TouchableOpacity style={[s.btn, busy && { opacity: 0.6 }]} onPress={save} disabled={busy}>
              <Text style={s.btnText}>{busy ? 'Saving…' : 'Save new password'}</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  scroll: { padding: 20, paddingTop: 32, maxWidth: 480, width: '100%', alignSelf: 'center' },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.brandWash,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 16,
  },
  title: { fontFamily: fonts.manropeBold, fontSize: 24, color: colors.ink, textAlign: 'center' },
  sub: { fontFamily: fonts.interRegular, fontSize: 15, color: colors.inkMuted, textAlign: 'center', marginTop: 6, marginBottom: 18 },
  label: { fontFamily: fonts.interMedium, fontSize: 14, color: colors.ink, marginTop: 12, marginBottom: 6 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
    gap: 8,
  },
  input: { flex: 1, fontFamily: fonts.interRegular, fontSize: 16, color: colors.ink },
  match: { fontFamily: fonts.interMedium, fontSize: 13, marginTop: 6 },
  btn: {
    height: 52,
    borderRadius: 12,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  btnText: { fontFamily: fonts.interSemiBold, fontSize: 16, color: colors.onAction },
  link: { fontFamily: fonts.interSemiBold, fontSize: 15, color: colors.action, textAlign: 'center', marginTop: 16 },
});

export default LiveSetPassword;
