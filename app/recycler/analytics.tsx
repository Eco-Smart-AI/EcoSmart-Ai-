import React, { useState } from 'react';
import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { LiveAnalytics } from '@/components/live/LiveAnalytics';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  TrendingUp,
  Star,
  Award,
  Package,
} from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import RecyclerBottomNavBar from '../../components/common/RecyclerBottomNavBar';
import { colors, fonts, shadows } from '@/theme';

type AnalyticsFilter = 'week' | 'month' | '3months';

function RecyclerAnalyticsScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<AnalyticsFilter>('month');

  const chartBars = [
    { label: 'W1', height: 45 },
    { label: 'W2', height: 60 },
    { label: 'W3', height: 40 },
    { label: 'W4', height: 75 },
    { label: 'W5', height: 90 },
    { label: 'W6', height: 65 },
    { label: 'W7', height: 85 },
    { label: 'W8', height: 100 },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        showWave={false}
        showBack={true}
        rightAction="bell"
        onPressBell={() => router.push('/recycler/notifications' as any)}
      />

      {/* Sub-Header below green wave */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push('/recycler/profile' as any)}
          style={styles.backBtn}
        >
          <ArrowLeft size={22} color={colors.ink} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Analytics</Text>
        <View style={styles.sampleDataBadge}>
          <Text style={styles.sampleDataText}>Sample data</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Time Filter Pills */}
        <View style={styles.filtersRow}>
          {[
            { id: 'week', label: 'This week' },
            { id: 'month', label: 'This month' },
            { id: '3months', label: '3 months' },
          ].map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.filterPill, filter === item.id && styles.filterPillActive]}
              onPress={() => setFilter(item.id as any)}
            >
              <Text style={[styles.filterPillText, filter === item.id && styles.filterPillTextActive]}>
                {filter === item.id ? '✓ ' : ''}{item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Big Earnings Card */}
        <View style={styles.earningsCard}>
          <Text style={styles.earningsSub}>You earned</Text>
          <Text style={styles.earningsAmount}>₦166,600</Text>
          <View style={styles.trendRow}>
            <TrendingUp size={16} color={colors.action} />
            <Text style={styles.trendText}>Up ₦12,400 on last month</Text>
          </View>
        </View>

        {/* Weekly Bar Chart */}
        <View style={styles.chartCard}>
          <View style={styles.barsContainer}>
            {chartBars.map((bar, i) => (
              <View key={i} style={styles.barCol}>
                <View style={[styles.barFill, { height: bar.height }]} />
                <Text style={styles.barLabel}>{bar.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* 3 Metric Tiles: Pickups, Weight, Rating */}
        <View style={styles.statsRow}>
          <View style={styles.statTile}>
            <Text style={styles.statNumber}>27</Text>
            <Text style={styles.statLabel}>pickups done</Text>
          </View>

          <View style={styles.statTile}>
            <Text style={styles.statNumber}>2,340 kg</Text>
            <Text style={styles.statLabel}>collected</Text>
          </View>

          <View style={styles.statTile}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={styles.statNumber}>4.8</Text>
              <Star size={18} color={colors.rating} fill={colors.rating} />
            </View>
            <Text style={styles.statLabel}>rating</Text>
          </View>
        </View>

        {/* Top Materials Collected */}
        <View style={styles.materialsCard}>
          <Text style={styles.materialsHeader}>Top materials</Text>

          {/* Material 1: Plastic */}
          <View style={styles.materialRow}>
            <View style={styles.materialNameRow}>
              <Text style={styles.materialName}>Plastic</Text>
              <Text style={styles.materialWeight}>890 kg</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressBar, { width: '85%' }]} />
            </View>
          </View>

          {/* Material 2: Aluminium */}
          <View style={styles.materialRow}>
            <View style={styles.materialNameRow}>
              <Text style={styles.materialName}>Aluminium</Text>
              <Text style={styles.materialWeight}>620 kg</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressBar, { width: '60%' }]} />
            </View>
          </View>

          {/* Material 3: Paper */}
          <View style={styles.materialRow}>
            <View style={styles.materialNameRow}>
              <Text style={styles.materialName}>Paper</Text>
              <Text style={styles.materialWeight}>430 kg</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressBar, { width: '42%' }]} />
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Recycler 5-tab Bottom Navigation */}
      <RecyclerBottomNavBar activeTab="Profile" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 48,
    paddingLeft: 4,
    paddingRight: 16,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: fonts.interSemiBold,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
    flex: 1,
  },
  sampleDataBadge: {
    backgroundColor: colors.canvas,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  sampleDataText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
    gap: 14,
  },
  filtersRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: {
    backgroundColor: colors.brandTint,
    borderColor: colors.action,
  },
  filterPillText: {
    fontSize: 13,
    color: colors.neutralText,
    fontFamily: fonts.interMedium,
  },
  filterPillTextActive: {
    color: colors.action,
    fontFamily: fonts.interSemiBold,
  },
  earningsCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 18,
    ...shadows.card,
  },
  earningsSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  earningsAmount: {
    fontSize: 34,
    fontFamily: fonts.manropeExtraBold,
    color: colors.ink,
    marginTop: 4,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  trendText: {
    fontSize: 13,
    color: colors.action,
    fontFamily: fonts.interSemiBold,
  },
  chartCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    height: 160,
    justifyContent: 'flex-end',
    ...shadows.card,
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 120,
    paddingHorizontal: 8,
  },
  barCol: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    flex: 1,
  },
  barFill: {
    width: 20,
    backgroundColor: colors.brand,
    borderRadius: 4,
    marginBottom: 8,
  },
  barLabel: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statTile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  statNumber: {
    fontSize: 18,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  statLabel: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
    textAlign: 'center',
  },
  materialsCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 18,
    ...shadows.card,
  },
  materialsHeader: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 14,
  },
  materialRow: {
    marginBottom: 14,
  },
  materialNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  materialName: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  materialWeight: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  progressTrack: {
    height: 8,
    backgroundColor: colors.canvas,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.action,
    borderRadius: 4,
  },
});

/** Real accounts get the live version; demo mode (?demo=1) keeps the designed samples. */
export default function RecyclerAnalyticsScreenRoute() {
  return SHOW_DEMO_TOOLS ? <RecyclerAnalyticsScreen /> : <LiveAnalytics />;
}
