import React, { useMemo, useState } from 'react';
import { SafeAreaView, ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Wallet } from 'lucide-react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { BottomNavBar } from '@/components/common/BottomNavBar';
import { RecyclerBottomNavBar } from '@/components/common/RecyclerBottomNavBar';
import { WalletCard } from '@/components/common/WalletCard';
import { colors, fonts } from '@/theme';
import { useLive, fetchMyPickups, naira } from '@/utils/pickups';
import { when } from '@/utils/admin';
import { Card, Empty, Note, Row, Section, Title, ui } from './ui';

type Range = 'month' | 'all';

/**
 * Money record for real accounts. In the pilot, recyclers pay households at handover
 * (cash or transfer) and the household confirms the amount in the app, so this is a
 * record of confirmed payments. In-app balances and cash-out come with a payment partner.
 */
export function LiveWallet({ role }: { role: 'household' | 'recycler' }) {
  const router = useRouter();
  const mine = useLive(fetchMyPickups, 20000, true);
  const [range, setRange] = useState<Range>('month');
  const isHH = role === 'household';

  const data = useMemo(() => {
    const done = (mine.data || [])
      .filter((p) => p.status === 'completed')
      .sort((a, b) => +new Date(b.updated_at) - +new Date(a.updated_at));
    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    const inRange = range === 'month' ? done.filter((p) => new Date(p.updated_at) >= start) : done;
    const total = inRange.reduce((n, p) => n + (p.final_payout_naira || 0), 0);
    const kg = inRange.reduce((n, p) => n + Number(p.verified_scale_weight_kg || 0), 0);
    const waiting = (mine.data || []).filter((p) => p.status === 'weighed' || p.status === 'disputed');
    return { done, inRange, total, kg: Math.round(kg * 10) / 10, waiting };
  }, [mine.data, range]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      {isHH ? (
        <AppHeader showBack title="My earnings" rightAction="bell" />
      ) : (
        <AppHeader
          showWave
          rightAction="bell"
          onPressBell={() => router.push('/recycler/notifications' as any)}
        />
      )}
      <ScrollView contentContainerStyle={ui.scroll}>
        {!isHH && <Title sub="Every payment you made to a household, confirmed in the app.">Payments</Title>}
        <View style={styles.tabs}>
          {(['month', 'all'] as Range[]).map((r) => (
            <TouchableOpacity
              key={r}
              style={[styles.tab, range === r && styles.tabOn]}
              onPress={() => setRange(r)}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabText, range === r && styles.tabTextOn]}>
                {r === 'month' ? 'This month' : 'All time'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <WalletCard
          title={isHH ? 'My earnings' : 'Paid to households'}
          balanceLabel={range === 'month' ? 'This month' : 'All time'}
          balance={naira(data.total)}
          stats={[
            {
              label: isHH ? 'Sales' : 'Pickups',
              value: String(data.inRange.length),
              detail: data.inRange.length ? 'Confirmed by the household' : 'None yet',
            },
            {
              label: isHH ? 'Recycled' : 'Collected',
              value: `${data.kg} kg`,
              detail: 'Weighed at handover',
            },
          ]}
          style={{ marginBottom: 8 }}
        />

        <Note>
          {isHH
            ? 'For now, recyclers pay you at handover — cash or transfer — after you accept the amount in the app. Cash-out to your bank inside the app is coming.'
            : 'For now, you pay households at handover — cash or transfer — after they accept the amount in the app. Topping up and paying inside the app is coming.'}
        </Note>

        {data.waiting.length > 0 && (
          <>
            <Section>Waiting</Section>
            <Card>
              {data.waiting.map((p, i) => (
                <Row
                  key={p.id}
                  left={`${p.other_party_name || (isHH ? 'Recycler' : 'Household')} · ${naira(p.final_payout_naira)}`}
                  sub={
                    p.status === 'disputed'
                      ? 'EcoSmart is checking this amount'
                      : isHH
                      ? 'Check and accept the amount'
                      : 'Waiting for the household to accept'
                  }
                  onPress={() =>
                    router.push((isHH ? `/pickup/${p.id}` : `/recycler/pickup?id=${p.id}`) as any)
                  }
                  last={i === data.waiting.length - 1}
                />
              ))}
            </Card>
          </>
        )}

        <Section>History</Section>
        {data.inRange.length === 0 ? (
          <Card>
            <Empty
              icon={<Wallet size={24} color={colors.action} />}
              title={range === 'month' ? 'Nothing this month yet' : 'Nothing yet'}
              text={
                isHH
                  ? 'When a recycler weighs your waste and you accept the amount, it shows here.'
                  : 'When a household accepts your weighed amount, it shows here.'
              }
            />
          </Card>
        ) : (
          <Card>
            {data.inRange.map((p, i) => (
              <Row
                key={p.id}
                left={`${p.materials?.[0]?.label || 'Recyclables'} · ${Number(p.verified_scale_weight_kg || 0)} kg`}
                sub={`${p.other_party_name || ''} · ${when(p.updated_at)} · ${p.request_code}`}
                right={`${isHH ? '+' : '−'}${naira(p.final_payout_naira)}`}
                rightStyle={{ color: isHH ? colors.action : colors.ink }}
                onPress={() =>
                  router.push((isHH ? `/pickup/receipt?id=${p.id}` : `/recycler/pickup?id=${p.id}`) as any)
                }
                last={i === data.inRange.length - 1}
              />
            ))}
          </Card>
        )}
      </ScrollView>
      {isHH ? <BottomNavBar activeTab="home" /> : <RecyclerBottomNavBar activeTab="wallet" />}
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
  tabText: { fontSize: 14, fontFamily: fonts.interMedium, color: colors.inkMuted },
  tabTextOn: { color: colors.action, fontFamily: fonts.interSemiBold },
});

export default LiveWallet;
