import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Star, ShieldCheck, Check, MessageSquarePlus } from 'lucide-react-native';

import { AppHeader } from '../../../components/common/AppHeader';
import { BottomNavBar } from '../../../components/common/BottomNavBar';
import { LanguageBottomSheet } from '../../../components/sheets/LanguageBottomSheet';
import { MOCK_RECYCLERS } from '../../../data/mockRecyclers';
import { Recycler } from '../../../types/recycler';
import { colors, fonts, shadows } from '@/theme';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { useLive } from '@/utils/pickups';
import { fetchRecycler, fetchRecyclerReviews } from '@/utils/recyclers';
import { when } from '@/utils/admin';
import { Card, Empty, Note, ui } from '@/components/live/ui';

/** Real reviews left by households after completed pickups. */
function RecyclerReviewsLive() {
  const params = useLocalSearchParams();
  const id = String(params.id || '');
  const reviews = useLive(() => fetchRecyclerReviews(id), 60000, !!id);
  const info = useLive(() => fetchRecycler(id), 120000, !!id);
  const list = reviews.data || [];
  const avg = list.length ? list.reduce((n, r) => n + Number(r.rating || 0), 0) / list.length : 0;
  const name = info.data?.business_name || 'This recycler';
  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader showBack title="Reviews" />
      <ScrollView contentContainerStyle={ui.scroll}>
        <Text style={liveStyles.name}>{name}</Text>
        {list.length > 0 && (
          <View style={liveStyles.summary}>
            <Star size={18} color="#E8A317" fill="#E8A317" />
            <Text style={liveStyles.avg}>{avg.toFixed(1)}</Text>
            <Text style={liveStyles.count}>· {list.length} review{list.length === 1 ? '' : 's'} from completed pickups</Text>
          </View>
        )}
        {reviews.error && <Note>{reviews.error}</Note>}
        {list.length === 0 ? (
          <Card>
            <Empty
              title="No reviews yet"
              text="Households can review a recycler after a completed pickup. Be the first."
            />
          </Card>
        ) : (
          <Card>
            {list.map((r, i) => (
              <View key={i} style={[liveStyles.item, i === list.length - 1 && { borderBottomWidth: 0 }]}>
                <View style={liveStyles.row}>
                  <Text style={liveStyles.author}>{r.author || 'Household'}</Text>
                  <Text style={liveStyles.stars}>{'★'.repeat(Math.round(r.rating))}{'☆'.repeat(5 - Math.round(r.rating))}</Text>
                </View>
                {!!r.comment && <Text style={liveStyles.comment}>{r.comment}</Text>}
                <Text style={liveStyles.date}>{when(r.created_at)}</Text>
              </View>
            ))}
          </Card>
        )}
      </ScrollView>
      <BottomNavBar activeTab="home" />
    </SafeAreaView>
  );
}

export default function RecyclerReviewsScreen() {
  return SHOW_DEMO_TOOLS ? <RecyclerReviewsDemo /> : <RecyclerReviewsLive />;
}

function RecyclerReviewsDemo() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const recyclerId = (params.id as string) || 'kubwa-green-hub';

  const [langSheetVisible, setLangSheetVisible] = useState(false);
  const [showEmptyReviews, setShowEmptyReviews] = useState(false);

  const recycler: Recycler =
    MOCK_RECYCLERS.find((r) => r.id === recyclerId) || MOCK_RECYCLERS[0];

  const metrics = recycler.reviewMetrics || {
    fairWeighingPct: 98,
    onTimePct: 87,
    politePct: 91,
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        showBack
        title="Reviews"
        onOpenLanguage={() => setLangSheetVisible(true)}
      />

      {/* Demo State Switcher: Populated Reviews vs Reviews · None */}
      {SHOW_DEMO_TOOLS && (
        <View style={styles.demoBar}>
          <Text style={styles.demoTitle}>Reviews State:</Text>
          <TouchableOpacity
            style={[styles.demoPill, !showEmptyReviews && styles.demoPillActive]}
            onPress={() => setShowEmptyReviews(false)}
          >
            <Text style={[styles.demoPillText, !showEmptyReviews && styles.demoPillTextActive]}>
              Reviews ({recycler.reviewCount})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.demoPill, showEmptyReviews && styles.demoPillActive]}
            onPress={() => setShowEmptyReviews(true)}
          >
            <Text style={[styles.demoPillText, showEmptyReviews && styles.demoPillTextActive]}>
              State · Reviews · None
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.container}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Header Subtitle */}
          <View style={styles.titleHeader}>
            <Text style={styles.titleText}>Reviews</Text>
            <Text style={styles.recyclerSub}>{recycler.name}</Text>
          </View>

          {!showEmptyReviews ? (
            <>
              {/* Overall Rating Card */}
              <View style={styles.ratingCard}>
                <View style={styles.scoreRow}>
                  <Text style={styles.bigScore}>{recycler.rating}</Text>
                  <View style={styles.scoreStarsCol}>
                    <View style={styles.starsRow}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={18}
                          color={colors.rating}
                          fill={s <= Math.floor(recycler.rating) ? colors.rating : 'none'}
                        />
                      ))}
                    </View>
                    <Text style={styles.reviewCountText}>
                      {recycler.reviewCount} verified reviews
                    </Text>
                  </View>
                </View>

                {/* Quality Progress Bars */}
                <View style={styles.metricBarsWrapper}>
                  <View style={styles.metricItem}>
                    <View style={styles.metricLabelRow}>
                      <Text style={styles.metricLabel}>Fair weighing</Text>
                      <Text style={styles.metricPct}>{metrics.fairWeighingPct}%</Text>
                    </View>
                    <View style={styles.progressBarTrack}>
                      <View
                        style={[
                          styles.progressBarFill,
                          { width: `${metrics.fairWeighingPct}%` },
                        ]}
                      />
                    </View>
                  </View>

                  <View style={styles.metricItem}>
                    <View style={styles.metricLabelRow}>
                      <Text style={styles.metricLabel}>On time</Text>
                      <Text style={styles.metricPct}>{metrics.onTimePct}%</Text>
                    </View>
                    <View style={styles.progressBarTrack}>
                      <View
                        style={[
                          styles.progressBarFill,
                          { width: `${metrics.onTimePct}%` },
                        ]}
                      />
                    </View>
                  </View>

                  <View style={styles.metricItem}>
                    <View style={styles.metricLabelRow}>
                      <Text style={styles.metricLabel}>Polite</Text>
                      <Text style={styles.metricPct}>{metrics.politePct}%</Text>
                    </View>
                    <View style={styles.progressBarTrack}>
                      <View
                        style={[
                          styles.progressBarFill,
                          { width: `${metrics.politePct}%` },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              </View>

              {/* Reviews List */}
              <View style={styles.reviewsListSection}>
                {recycler.reviews.map((rev) => (
                  <View key={rev.id} style={styles.reviewCard}>
                    <View style={styles.reviewHeadRow}>
                      <View>
                        <Text style={styles.reviewAuthor}>{rev.author}</Text>
                        <Text style={styles.reviewActivity}>{rev.activityType}</Text>
                      </View>
                      <View style={styles.reviewMetaRight}>
                        <View style={styles.starsRowSmall}>
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              size={12}
                              color={colors.rating}
                              fill={s <= rev.rating ? colors.rating : 'none'}
                            />
                          ))}
                        </View>
                        <Text style={styles.reviewTimeAgo}>{rev.timeAgo}</Text>
                      </View>
                    </View>
                    <Text style={styles.reviewBody}>{rev.comment}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : (
            /* ===================================================== */
            /* Household · State · Reviews · None                    */
            /* ===================================================== */
            <View style={styles.emptyReviewsCard}>
              <View style={styles.emptyIconCircle}>
                <MessageSquarePlus size={28} color={colors.action} />
              </View>

              <View style={styles.newPartnerBadge}>
                <Check size={12} color={colors.action} strokeWidth={2.8} />
                <Text style={styles.newPartnerBadgeText}>New on EcoSmart · ID verified</Text>
              </View>

              <Text style={styles.emptyReviewsTitle}>No reviews yet</Text>
              <Text style={styles.emptyReviewsDesc}>
                {recycler.name} recently joined the Kubwa pilot. Their scale, ID, and business license have been verified by EcoSmart.
              </Text>

              <View style={styles.protectionBox}>
                <ShieldCheck size={18} color={colors.action} />
                <Text style={styles.protectionText}>
                  Your payment is still 100% protected in EcoSmart escrow before they come to your gate.
                </Text>
              </View>

              <TouchableOpacity
                style={styles.bookFirstBtn}
                onPress={() => router.back()}
                activeOpacity={0.85}
              >
                <Text style={styles.bookFirstBtnText}>Back to recycler profile</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Trust Guarantee Note */}
          <View style={styles.trustFooter}>
            <ShieldCheck size={16} color={colors.action} />
            <Text style={styles.trustFooterText}>
              Only people who finished a pickup or drop-off can leave a review.
            </Text>
          </View>
        </ScrollView>
      </View>

      <BottomNavBar activeTab="requests" />

      <LanguageBottomSheet
        visible={langSheetVisible}
        onClose={() => setLangSheetVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  demoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.border,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 6,
  },
  demoTitle: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
    marginRight: 4,
  },
  demoPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  demoPillActive: {
    backgroundColor: colors.action,
    borderColor: colors.action,
  },
  demoPillText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  demoPillTextActive: {
    color: colors.onAction,
  },
  container: {
    flex: 1,
    width: '100%',
    backgroundColor: colors.canvas,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  titleHeader: {
    marginBottom: 14,
  },
  titleText: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  recyclerSub: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  ratingCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: 14,
  },
  bigScore: {
    fontSize: 42,
    fontFamily: fonts.manropeExtraBold,
    color: colors.ink,
  },
  scoreStarsCol: {
    gap: 4,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 3,
  },
  reviewCountText: {
    fontSize: 12,
    color: colors.inkMuted,
    fontFamily: fonts.interMedium,
  },
  metricBarsWrapper: {
    gap: 12,
  },
  metricItem: {
    gap: 4,
  },
  metricLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricLabel: {
    fontSize: 12.5,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  metricPct: {
    fontSize: 12.5,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  progressBarTrack: {
    height: 7,
    backgroundColor: colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.action,
    borderRadius: 4,
  },
  reviewsListSection: {
    gap: 12,
    marginBottom: 16,
  },
  reviewCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    ...shadows.card,
  },
  reviewHeadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  reviewAuthor: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  reviewActivity: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 1,
  },
  reviewMetaRight: {
    alignItems: 'flex-end',
    gap: 3,
  },
  starsRowSmall: {
    flexDirection: 'row',
    gap: 2,
  },
  reviewTimeAgo: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
  },
  reviewBody: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.neutralText,
    lineHeight: 18,
  },
  emptyReviewsCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
    marginBottom: 16,
    ...shadows.card,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  newPartnerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 10,
  },
  newPartnerBadgeText: {
    fontSize: 11.5,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  emptyReviewsTitle: {
    fontSize: 20,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 6,
  },
  emptyReviewsDesc: {
    fontSize: 13.5,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 16,
  },
  protectionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.brandTint,
    borderRadius: 12,
    padding: 12,
    marginBottom: 18,
    width: '100%',
  },
  protectionText: {
    fontSize: 12,
    color: colors.action,
    fontFamily: fonts.interSemiBold,
    lineHeight: 17,
    flex: 1,
  },
  bookFirstBtn: {
    backgroundColor: colors.action,
    height: 52,
    paddingHorizontal: 24,
    borderRadius: 999,
    width: '100%',
    alignItems: 'center',
  },
  bookFirstBtnText: {
    color: colors.onAction,
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
  },
  trustFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.brandWash,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D5E8C8',
  },
  trustFooterText: {
    flex: 1,
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.ink,
    lineHeight: 16,
  },
});

const liveStyles = StyleSheet.create({
  name: { fontFamily: fonts.interSemiBold, fontSize: 18, color: colors.ink, marginBottom: 6 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  avg: { fontFamily: fonts.interSemiBold, fontSize: 16, color: colors.ink },
  count: { fontFamily: fonts.interRegular, fontSize: 14, color: colors.inkMuted },
  item: { paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  author: { fontFamily: fonts.interSemiBold, fontSize: 14, color: colors.ink },
  stars: { fontSize: 14, color: '#E8A317' },
  comment: { fontFamily: fonts.interRegular, fontSize: 14, color: colors.ink, lineHeight: 20 },
  date: { fontFamily: fonts.interRegular, fontSize: 12, color: colors.inkMuted },
});
