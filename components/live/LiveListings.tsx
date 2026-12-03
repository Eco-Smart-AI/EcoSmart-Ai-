import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Tag } from 'lucide-react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { RecyclerBottomNavBar } from '@/components/common/RecyclerBottomNavBar';
import { colors, fonts } from '@/theme';
import { useLive, fetchMyPickups } from '@/utils/pickups';
import { fetchMyRecyclerProfile, saveMyRecyclerProfile, isSetupComplete } from '@/utils/recyclers';
import { MATERIALS, materialById, useMarketRates } from '@/utils/materials';
import { showToast } from '@/utils/toast';
import { Button, Card, Empty, Note, Section, Title, ui } from './ui';

/** "Listings" for real recyclers: what you buy and your price per kg, edited in one place. */
export function LiveListings() {
  const router = useRouter();
  const biz = useLive(fetchMyRecyclerProfile, 120000, true);
  const mine = useLive(fetchMyPickups, 60000, true);
  const market = useMarketRates();
  const [bought, setBought] = useState<string[]>([]);
  const [rates, setRates] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!biz.data || dirty) return;
    setBought(biz.data.materials_bought || []);
    setRates(
      Object.fromEntries(Object.entries(biz.data.rates_naira || {}).map(([k, v]) => [k, String(v)]))
    );
    setOpen(biz.data.taking_pickups_now !== false);
  }, [biz.data, dirty]);

  const toggle = (id: string) => {
    setDirty(true);
    setBought((b) => {
      if (b.includes(id)) return b.filter((x) => x !== id);
      if (!rates[id] && market[id]?.avg) setRates((r) => ({ ...r, [id]: String(market[id].avg) }));
      return [...b, id];
    });
  };

  const save = async () => {
    if (!bought.length) return showToast('Pick at least one material you buy.');
    const clean: Record<string, number> = {};
    for (const id of bought) {
      const n = Math.round(Number(rates[id]) || 0);
      if (n > 0) clean[id] = n;
    }
    setSaving(true);
    const r = await saveMyRecyclerProfile({ materials_bought: bought, rates_naira: clean, taking_pickups_now: open });
    setSaving(false);
    if (!r.ok) return showToast(r.message);
    setDirty(false);
    biz.refresh();
    showToast('Saved. New requests use these prices.');
  };

  // How many requests each material brought in (from your own pickups).
  const counts: Record<string, number> = {};
  for (const p of mine.data || []) {
    const id = p.materials?.[0]?.bucket;
    if (id) counts[id] = (counts[id] || 0) + 1;
  }

  if (!biz.loading && !isSetupComplete(biz.data)) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
        <AppHeader showWave rightAction="bell" onPressBell={() => router.push('/recycler/notifications' as any)} />
        <ScrollView contentContainerStyle={ui.scroll}>
          <Card>
            <Empty
              icon={<Tag size={24} color={colors.action} />}
              title="Set up your business first"
              text="Tell households what you buy and your prices. It takes about 3 minutes."
            />
          </Card>
          <Button label="Set up my business" onPress={() => router.push('/recycler/setup' as any)} />
        </ScrollView>
        <RecyclerBottomNavBar activeTab="listings" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <AppHeader showWave rightAction="bell" onPressBell={() => router.push('/recycler/notifications' as any)} />
      <ScrollView contentContainerStyle={ui.scroll}>
        <Title sub="What you buy and what you pay per kg. Households see these prices.">My prices</Title>

        <Card>
          <View style={styles.openRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.openTitle}>{open ? 'Taking new requests' : 'Not taking requests'}</Text>
              <Text style={styles.openSub}>Turn off when you're busy or closed.</Text>
            </View>
            <Switch
              value={open}
              onValueChange={(v) => {
                setDirty(true);
                setOpen(v);
              }}
              trackColor={{ false: colors.border, true: colors.action }}
            />
          </View>
        </Card>

        <Section>Materials</Section>
        <Card>
          {MATERIALS.map((m, i) => {
            const on = bought.includes(m.id);
            const r = market[m.id];
            return (
              <View key={m.id} style={[styles.matRow, i === MATERIALS.length - 1 && { borderBottomWidth: 0 }]}>
                <TouchableOpacity
                  style={[styles.check, on && styles.checkOn]}
                  onPress={() => toggle(m.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={m.title}
                >
                  {on && <Text style={styles.checkMark}>✓</Text>}
                </TouchableOpacity>
                <TouchableOpacity style={{ flex: 1 }} onPress={() => toggle(m.id)} activeOpacity={0.7}>
                  <Text style={[styles.matTitle, !on && { color: colors.inkMuted }]}>{m.title}</Text>
                  <Text style={styles.matSub}>
                    {r ? `Market ₦${r.min}–₦${r.max}` : m.sub}
                    {counts[m.id] ? ` · ${counts[m.id]} request${counts[m.id] === 1 ? '' : 's'}` : ''}
                  </Text>
                </TouchableOpacity>
                {on && (
                  <View style={styles.priceBox}>
                    <Text style={styles.naira}>₦</Text>
                    <TextInput
                      style={styles.priceInput}
                      value={rates[m.id] || ''}
                      onChangeText={(t) => {
                        setDirty(true);
                        setRates((x) => ({ ...x, [m.id]: t.replace(/[^0-9]/g, '') }));
                      }}
                      placeholder="At pickup"
                      placeholderTextColor={colors.disabled}
                      keyboardType="numeric"
                      accessibilityLabel={`${m.title} price per kg`}
                    />
                    <Text style={styles.perKg}>/kg</Text>
                  </View>
                )}
              </View>
            );
          })}
        </Card>
        <Note>Leave a price empty to agree it at pickup. Households then see the market price as a guide.</Note>

        <Button label={saving ? 'Saving…' : dirty ? 'Save prices' : 'Saved'} onPress={save} disabled={saving || !dirty} />
        <Button
          kind="outline"
          label="Edit areas, hours and pickup options"
          onPress={() => router.push('/recycler/setup' as any)}
        />
        {biz.data?.verification_status !== 'approved' && (
          <Text style={[styles.openSub, { textAlign: 'center', marginTop: 12 }]}>
            Households see your prices once EcoSmart approves you.
          </Text>
        )}
      </ScrollView>
      <RecyclerBottomNavBar activeTab="listings" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  openRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  openTitle: { fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.ink },
  openSub: { fontSize: 12.5, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 2 },
  matRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    minHeight: 60,
  },
  check: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.action, borderColor: colors.action },
  checkMark: { color: colors.onAction, fontSize: 14, fontFamily: fonts.interBold },
  matTitle: { fontSize: 15, fontFamily: fonts.interMedium, color: colors.ink },
  matSub: { fontSize: 12, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 2 },
  priceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 8,
    height: 40,
    width: 118,
  },
  naira: { fontSize: 14, fontFamily: fonts.interMedium, color: colors.inkMuted },
  priceInput: { flex: 1, fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.ink, minWidth: 0, paddingHorizontal: 4 },
  perKg: { fontSize: 12, fontFamily: fonts.interRegular, color: colors.inkMuted },
});

export default LiveListings;
