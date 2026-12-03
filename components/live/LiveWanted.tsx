import React, { useMemo } from 'react';
import { SafeAreaView, ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Tag } from 'lucide-react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { BottomNavBar } from '@/components/common/BottomNavBar';
import { colors, fonts } from '@/theme';
import { useLive } from '@/utils/pickups';
import { fetchRecyclers } from '@/utils/recyclers';
import { MATERIALS, getSelection, setSelection, useMarketRates } from '@/utils/materials';
import { Card, Empty, Note, Title, ui } from './ui';

/** "Who's buying": for each material, how many verified recyclers buy it and the best price. */
export function LiveWanted() {
  const router = useRouter();
  const { data, loading } = useLive(fetchRecyclers, 60000, true);
  const market = useMarketRates();
  const area = getSelection().area;

  const rows = useMemo(() => {
    const list = data || [];
    return MATERIALS.map((m) => {
      const buyers = list.filter((r) => (r.materials_bought || []).includes(m.id));
      const prices = buyers.map((r) => Number(r.rates_naira?.[m.id]) || 0).filter((n) => n > 0);
      const nearMe = buyers.filter((r) =>
        (r.covered_areas || []).some((a) => a.toLowerCase() === (area || '').toLowerCase())
      ).length;
      return { m, buyers: buyers.length, best: prices.length ? Math.max(...prices) : 0, nearMe };
    }).sort((a, b) => b.buyers - a.buyers || b.best - a.best);
  }, [data, area]);

  const any = rows.some((r) => r.buyers > 0);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <AppHeader showBack title="Who's buying" rightAction="bell" />
      <ScrollView contentContainerStyle={ui.scroll}>
        <Title sub="Live prices from verified recyclers in Abuja. Tap a material to see who buys it.">
          What recyclers buy
        </Title>
        {!loading && !any ? (
          <Card>
            <Empty
              icon={<Tag size={24} color={colors.action} />}
              title="No verified recyclers yet"
              text="EcoSmart is adding recyclers in Abuja every week. You can still send a pickup request — the first recycler who joins can accept it."
            />
          </Card>
        ) : (
          <Card>
            {rows.map((r, i) => (
              <TouchableOpacity
                key={r.m.id}
                style={[styles.row, i === rows.length - 1 && { borderBottomWidth: 0 }]}
                onPress={() => {
                  setSelection({ materialId: r.m.id });
                  router.push({ pathname: '/recyclers', params: { material: r.m.id } } as any);
                }}
                activeOpacity={0.75}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{r.m.title}</Text>
                  <Text style={styles.sub}>
                    {r.buyers
                      ? `${r.buyers} recycler${r.buyers === 1 ? '' : 's'}${r.nearMe ? ` · ${r.nearMe} in ${area}` : ''}`
                      : 'No buyers yet'}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.price, !r.buyers && { color: colors.disabled }]}>
                    {r.best ? `up to ₦${r.best}/kg` : r.buyers ? 'Price at pickup' : '—'}
                  </Text>
                  {!!market[r.m.id] && (
                    <Text style={styles.sub}>Market ₦{market[r.m.id].min}–₦{market[r.m.id].max}</Text>
                  )}
                </View>
                <Text style={styles.chev}>›</Text>
              </TouchableOpacity>
            ))}
          </Card>
        )}
        <Note>Prices are per kg. The final amount is set when the recycler weighs your waste in front of you.</Note>
      </ScrollView>
      <BottomNavBar activeTab="home" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.ink },
  sub: { fontSize: 12, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 2 },
  price: { fontSize: 14, fontFamily: fonts.interSemiBold, color: colors.action },
  chev: { fontSize: 20, color: colors.disabled },
});

export default LiveWanted;
