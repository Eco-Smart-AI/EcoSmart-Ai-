import React, { useMemo, useState } from 'react';
import { SafeAreaView, ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { BarChart3 } from 'lucide-react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { RecyclerBottomNavBar } from '@/components/common/RecyclerBottomNavBar';
import { colors, fonts } from '@/theme';
import { useLive, fetchMyPickups, naira } from '@/utils/pickups';
import { fetchMyRecyclerProfile } from '@/utils/recyclers';
import { materialById } from '@/utils/materials';
import { Card, Empty, Section, ui } from './ui';

type Range = 7 | 30 | 90;

/** Recycler analytics from their own finished pickups. */
export function LiveAnalytics() {
  const mine = useLive(fetchMyPickups, 60000, true);
  const biz = useLive(fetchMyRecyclerProfile, 120000, true);
  const [range, setRange] = useState<Range>(30);

  const a = useMemo(() => {
    const now = Date.now();
    const since = now - range * 86400000;
    const all = mine.data || [];
    const done = all.filter((p) => p.status === 'completed' && +new Date(p.updated_at) >= since);
    const paid = done.reduce((n, p) => n + (p.final_payout_naira || 0), 0);
    const kg = done.reduce((n, p) => n + Number(p.verified_scale_weight_kg || 0), 0);
    const accepted = all.filter((p) => p.status !== 'pending' && +new Date(p.created_at) >= since);
    const cancelled = accepted.filter((p) => p.status === 'cancelled').length;
    // Weekly bars (last 8 weeks, or fewer for the 7-day view).
    const weeks = range === 7 ? 7 : 8;
    const bucketMs = range === 7 ? 86400000 : 7 * 86400000;
    const bars = Array.from({ length: weeks }, (_, i) => {
      const end = now - (weeks - 1 - i) * bucketMs;
      const start = end - bucketMs;
      const v = all
        .filter((p) => p.status === 'completed' && +new Date(p.updated_at) > start && +new Date(p.updated_at) <= end)
        .reduce((n, p) => n + (p.final_payout_naira || 0), 0);
      const d = new Date(end);
      return {
        v,
        label: range === 7 ? ['S', 'M', 'T', 'W', 'T', 'F', 'S'][d.getDay()] : `${d.getDate()}/${d.getMonth() + 1}`,
      };
    });
    const max = Math.max(1, ...bars.map((b) => b.v));
    const byMat: Record<string, number> = {};
    for (const p of done) {
      const id = p.materials?.[0]?.bucket || p.materials?.[0]?.label || 'other';
      byMat[id] = (byMat[id] || 0) + Number(p.verified_scale_weight_kg || 0);
    }
    const top = Object.entries(byMat).sort((x, y) => y[1] - x[1]).slice(0, 5);
    return { done, paid, kg: Math.round(kg * 10) / 10, cancelled, accepted: accepted.length, bars, max, top };
  }, [mine.data, range]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <AppHeader showBack title="Analytics" rightAction="none" />
      <ScrollView contentContainerStyle={ui.scroll}>
        <View style={styles.tabs}>
          {([7, 30, 90] as Range[]).map((r) => (
            <TouchableOpacity key={r} style={[styles.tab, range === r && styles.tabOn]} onPress={() => setRange(r)}>
              <Text style={[styles.tabText, range === r && styles.tabTextOn]}>
                {r === 7 ? 'This week' : r === 30 ? '30 days' : '3 months'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Card style={{ padding: 16 }}>
          <Text style={styles.label}>Paid to households</Text>
          <Text style={styles.big}>{naira(a.paid)}</Text>
          <View style={styles.chart} accessibilityLabel="Payments over time">
            {a.bars.map((b, i) => (
              <View key={i} style={styles.barCol}>
                <View style={[styles.bar, { height: Math.max(3, Math.round((b.v / a.max) * 96)) }, b.v === 0 && { backgroundColor: colors.border }]} />
                <Text style={styles.barLabel}>{b.label}</Text>
              </View>
            ))}
          </View>
        </Card>

        <View style={styles.tiles}>
          <Card style={styles.tile}>
            <Text style={styles.tileVal}>{a.done.length}</Text>
            <Text style={styles.label}>pickups done</Text>
          </Card>
          <Card style={styles.tile}>
            <Text style={styles.tileVal}>{a.kg} kg</Text>
            <Text style={styles.label}>collected</Text>
          </Card>
          <Card style={styles.tile}>
            <Text style={styles.tileVal}>
              {biz.data?.rating_avg != null && (biz.data?.completed_pickups_count || 0) > 0
                ? Number(biz.data.rating_avg).toFixed(1)
                : '—'}
            </Text>
            <Text style={styles.label}>rating</Text>
          </Card>
        </View>

        <Section>Top materials</Section>
        {a.top.length === 0 ? (
          <Card>
            <Empty
              icon={<BarChart3 size={24} color={colors.action} />}
              title="No finished pickups in this period"
              text="Your numbers show here as households accept your weighed amounts."
            />
          </Card>
        ) : (
          <Card>
            {a.top.map(([id, kg], i) => (
              <View key={id} style={[styles.matRow, i === a.top.length - 1 && { borderBottomWidth: 0 }]}>
                <Text style={styles.matName}>{materialById(id).id === id ? materialById(id).title : id}</Text>
                <Text style={styles.matKg}>{Math.round(kg * 10) / 10} kg</Text>
              </View>
            ))}
          </Card>
        )}
        {a.accepted > 0 && (
          <Text style={[styles.label, { marginTop: 12, textAlign: 'center' }]}>
            {a.cancelled} of {a.accepted} accepted requests were cancelled in this period.
          </Text>
        )}
      </ScrollView>
      <RecyclerBottomNavBar activeTab="profile" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    marginBottom: 14,
  },
  tab: { flex: 1, height: 38, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: colors.brandWash },
  tabText: { fontSize: 13.5, fontFamily: fonts.interMedium, color: colors.inkMuted },
  tabTextOn: { color: colors.action, fontFamily: fonts.interSemiBold },
  label: { fontSize: 12.5, fontFamily: fonts.interRegular, color: colors.inkMuted },
  big: { fontSize: 30, fontFamily: fonts.manropeBold, color: colors.ink, marginTop: 4 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 124, marginTop: 16 },
  barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: '70%', backgroundColor: colors.action, borderRadius: 4 },
  barLabel: { fontSize: 10, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 6 },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 12 },
  tile: { flex: 1, padding: 12, alignItems: 'center' },
  tileVal: { fontSize: 18, fontFamily: fonts.interBold, color: colors.ink },
  matRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  matName: { fontSize: 15, fontFamily: fonts.interMedium, color: colors.ink },
  matKg: { fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.ink },
});

export default LiveAnalytics;
