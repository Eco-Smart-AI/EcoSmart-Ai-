import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Home, Truck } from 'lucide-react-native';
import { AppHeader } from '../components/common/AppHeader';
import { colors, fonts } from '@/theme';
import { completeProfile, googleRoleChoice, homeFor, useProfile, signOut } from '@/utils/auth';
import { showToast } from '@/utils/toast';

/** After a first Google sign-in: household or recycler, name and phone — once. */
export default function CompleteProfileScreen() {
  const router = useRouter();
  const { profile, loading } = useProfile();
  const [role, setRole] = useState<'household' | 'recycler'>(googleRoleChoice() || 'household');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!profile) return void router.replace('/sign-in' as any);
    if (profile.phone) return void router.replace(homeFor(profile.role) as any);
    if (!name && profile.full_name) setName(profile.full_name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, profile]);

  const save = async () => {
    if (name.trim().length < 2) return showToast('Enter your name.');
    if (phone.replace(/\D/g, '').length < 10) return showToast('Enter your phone number.');
    setBusy(true);
    const r = await completeProfile(role, phone, name);
    setBusy(false);
    if (!r.ok) return showToast(r.message);
    // Reload so the new role and phone are used everywhere.
    if (typeof window !== 'undefined') window.location.replace(role === 'recycler' ? '/recycler/home' : '/home');
    else router.replace((role === 'recycler' ? '/recycler/home' : '/home') as any);
  };

  const Option = ({ k, title, sub, Icon }: { k: 'household' | 'recycler'; title: string; sub: string; Icon: any }) => (
    <TouchableOpacity
      style={[styles.option, role === k && styles.optionOn]}
      onPress={() => setRole(k)}
      activeOpacity={0.85}
      accessibilityRole="radio"
      accessibilityState={{ selected: role === k }}
    >
      <View style={[styles.icon, role === k && { backgroundColor: colors.action }]}>
        <Icon size={20} color={role === k ? colors.onAction : colors.action} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.optionTitle}>{title}</Text>
        <Text style={styles.optionSub}>{sub}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <AppHeader rightAction="none" />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Finish setting up</Text>
        <Text style={styles.sub}>Just once. Recyclers use your phone number to reach you about pickups.</Text>

        <Text style={styles.label}>I am a…</Text>
        <Option k="household" title="Household" sub="Homes, shops and offices. Sell your waste." Icon={Home} />
        <Option k="recycler" title="Recycler" sub="Collectors and companies. Buy and collect waste." Icon={Truck} />

        <Text style={styles.label}>Your name</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Full name"
          placeholderTextColor={colors.disabled}
        />

        <Text style={styles.label}>Phone number</Text>
        <TextInput
          style={styles.input}
          value={phone}
          onChangeText={setPhone}
          placeholder="0803 000 0000"
          placeholderTextColor={colors.disabled}
          keyboardType="phone-pad"
        />

        <TouchableOpacity style={[styles.btn, busy && { opacity: 0.6 }]} onPress={save} disabled={busy} activeOpacity={0.85}>
          <Text style={styles.btnText}>{busy ? 'Saving…' : 'Continue'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={async () => {
            await signOut();
            router.replace('/sign-in' as any);
          }}
          style={{ alignItems: 'center', padding: 14 }}
        >
          <Text style={styles.link}>Use a different account</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 60, maxWidth: 480, width: '100%', alignSelf: 'center' },
  title: { fontSize: 26, fontFamily: fonts.manropeBold, color: colors.ink },
  sub: { fontSize: 14, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 6, lineHeight: 20 },
  label: { fontSize: 14, fontFamily: fonts.interSemiBold, color: colors.ink, marginTop: 20, marginBottom: 8 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginBottom: 10,
  },
  optionOn: { borderWidth: 2, padding: 15, borderColor: colors.action, backgroundColor: colors.brandWash },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.brandWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTitle: { fontSize: 16, fontFamily: fonts.interSemiBold, color: colors.ink },
  optionSub: { fontSize: 13, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 2 },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    fontFamily: fonts.interRegular,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  btn: {
    marginTop: 24,
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontSize: 16, fontFamily: fonts.interSemiBold, color: colors.onAction },
  link: { fontSize: 14, fontFamily: fonts.interSemiBold, color: colors.action },
});
