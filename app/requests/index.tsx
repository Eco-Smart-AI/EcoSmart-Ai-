import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Check,
  Clock,
  Inbox,
  X,
  Lock,
  Info,
} from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import { BottomNavBar } from '../../components/common/BottomNavBar';
import { colors, fonts, shadows } from '@/theme';
import { MinaFab } from '@/components/common/MinaFab';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { fetchMyPickups, isSignedIn, materialText, naira, STATUS_LABEL, useLive } from '@/utils/pickups';
type RequestsDemoMode =
  | '12.1_active'
  | '4.04_completed'
  | '4.04_closed'
  | '6.05_active_empty'
  | '6.06_completed_empty'
  | '6.07_closed_empty'
  | '12.3_cancelled'
  | '4.02_time_passed';

export default function RequestsScreen() {
  const router = useRouter();

  const [mode, setMode] = useState<RequestsDemoMode>('12.1_active');

  // Signed in (and not demo mode): show the person's real requests.
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!SHOW_DEMO_TOOLS) isSignedIn().then(setLive);
  }, []);
  const feed = useLive(fetchMyPickups, 8000, live);

  const activeTabFilter: 'active' | 'completed' | 'closed' =
    mode === '4.04_completed' || mode === '6.06_completed_empty'
      ? 'completed'
      : mode === '4.04_closed' || mode === '6.07_closed_empty'
      ? 'closed'
      : 'active';

  const realItems = (feed.data || []).filter((p) =>
    activeTabFilter === 'completed'
      ? p.status === 'completed'
      : activeTabFilter === 'closed'
      ? p.status === 'cancelled'
      : !['completed', 'cancelled'].includes(p.status)
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        showBack={false}
        rightAction="bell"
        onPressBell={() => router.push('/profile?view=notifications' as any)}
      />

      {/* Demo Switcher for all 8 Request states in Screens · 12 */}
      {SHOW_DEMO_TOOLS && (
        <View style={styles.demoBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.demoScroll}
          >
            {(
              [
                { key: '12.1_active', label: '12.1 Active' },
                { key: '4.04_completed', label: '4.04 Completed' },
                { key: '4.04_closed', label: '4.04 Closed' },
                { key: '6.05_active_empty', label: '6.05 Active Empty' },
                { key: '6.06_completed_empty', label: '6.06 Completed Empty' },
                { key: '6.07_closed_empty', label: '6.07 Closed Empty' },
                { key: '12.3_cancelled', label: '12.3 Recycler Cancelled' },
                { key: '4.02_time_passed', label: '4.02 Time Passed' },
              ] as const
            ).map((item) => {
              const active = mode === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  style={[styles.demoPill, active && styles.demoPillActive]}
                  onPress={() => setMode(item.key)}
                >
                  <Text style={[styles.demoPillText, active && styles.demoPillTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ===================================================== */}
        {/* 12.3 Recycler cancelled                               */}
        {/* ===================================================== */}
        {mode === '12.3_cancelled' && (
          <View>
            <View style={styles.topBackRow}>
              <TouchableOpacity
                style={styles.backBtnRow}
                onPress={() => setMode('12.1_active')}
              >
                <ArrowLeft size={22} color={colors.ink} strokeWidth={2} />
                <Text style={styles.backTitle}>Your pickup</Text>
              </TouchableOpacity>
              <Text style={styles.reqIdText}>REQ-001</Text>
            </View>

            <View style={styles.cancelledCard}>
              <View style={styles.cancelledXCircle}>
                <X size={22} color={colors.inkMuted} />
              </View>
              <Text style={styles.cancelledTitle}>Kubwa Green Hub cancelled</Text>
              <Text style={styles.cancelledDesc}>
                Sorry about that. Your waste is still worth money — other recyclers near you can take it.
              </Text>
              <View style={styles.reliabilityNoteBox}>
                <Text style={styles.reliabilityNoteText}>
                  This counts against their reliability score.
                </Text>
              </View>
            </View>

            <View style={{ marginTop: 190 }}>
              <TouchableOpacity
                style={styles.primaryGreenBtn}
                onPress={() => router.push('/recyclers')}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryGreenBtnText}>Find another recycler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryTextBtn}
                onPress={() => router.push('/home')}
              >
                <Text style={styles.secondaryTextBtnLabel}>Back to home</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ===================================================== */}
        {/* 4.02 Request · Time passed                            */}
        {/* ===================================================== */}
        {mode === '4.02_time_passed' && (
          <View>
            <TouchableOpacity
              style={[styles.backBtnRow, { marginBottom: 14 }]}
              onPress={() => setMode('12.1_active')}
            >
              <ArrowLeft size={22} color={colors.ink} strokeWidth={2} />
              <Text style={styles.backTitle}>Your request</Text>
            </TouchableOpacity>

            <View style={styles.timePassedCard}>
              <View style={styles.timePassedHeader}>
                <View style={styles.amberClockCircle}>
                  <Clock size={18} color={colors.pendingText} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.timePassedTitle}>Pickup time has passed</Text>
                  <Text style={styles.timePassedSub}>
                    Your window was Sat 10–11am. It's now 11:15.
                  </Text>
                </View>
              </View>

              <View style={styles.recyclerMiniRow}>
                <Image
                  source={require('../../assets/images/kubwa-yard.jpg')}
                  style={styles.recyclerMiniThumb}
                />
                <View>
                  <Text style={styles.recyclerMiniName}>Kubwa Green Hub</Text>
                  <Text style={styles.recyclerMiniSub}>
                    PET · ~3 kg · Pickup at home
                  </Text>
                </View>
              </View>

              <View style={styles.darkGreenEscrowBox}>
                <View>
                  <Text style={styles.darkGreenLabel}>Set aside for you</Text>
                  <Text style={styles.darkGreenAmount}>₦450</Text>
                  <Text style={styles.darkGreenMeta}>
                    Your request is still active
                  </Text>
                </View>
                <View style={styles.darkGreenLockCircle}>
                  <Lock size={18} color={colors.brandTint} />
                </View>
              </View>
            </View>

            <View style={styles.infoHintRow}>
              <Info size={14} color={colors.inkMuted} />
              <Text style={styles.infoHintText}>
                Ask them what happened, or pick a new time.
              </Text>
            </View>

            <View style={{ marginTop: 150 }}>
              <View style={styles.twoButtonsRow}>
                <TouchableOpacity
                  style={styles.outlineHalfBtn}
                  onPress={() => router.push('/chat/kubwa-green-hub')}
                >
                  <Text style={styles.outlineHalfBtnText}>Chat</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.primaryHalfBtn}
                  onPress={() => router.push('/chat/kubwa-green-hub')}
                >
                  <Text style={styles.primaryHalfBtnText}>Pick a new time</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={styles.secondaryTextBtn}
                onPress={() => setMode('4.04_closed')}
              >
                <Text style={styles.secondaryTextBtnLabel}>Cancel request</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ===================================================== */}
        {/* Requests Hub (Active / Completed / Closed + Empties)  */}
        {/* ===================================================== */}
        {mode !== '12.3_cancelled' && mode !== '4.02_time_passed' && (
          <View>
            <View style={styles.headerTitleRow}>
              <Text style={styles.pageTitle}>Requests</Text>
              <TouchableOpacity onPress={() => router.push('/messages')}>
                <Text style={styles.messagesGreenLink}>Messages</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.pageSubtitle}>
              {activeTabFilter === 'closed'
                ? 'Closed includes cancelled and expired requests.'
                : 'Track your recycling requests in one place.'}
            </Text>

            {/* 3 Segmented Tabs */}
            <View style={styles.segmentedBar}>
              <TouchableOpacity
                style={[
                  styles.segmentTab,
                  activeTabFilter === 'active' && styles.segmentTabActive,
                ]}
                onPress={() => setMode('12.1_active')}
              >
                <Text
                  style={[
                    styles.segmentTabText,
                    activeTabFilter === 'active' && styles.segmentTabTextActive,
                  ]}
                >
                  Active
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.segmentTab,
                  activeTabFilter === 'completed' && styles.segmentTabActive,
                ]}
                onPress={() => setMode('4.04_completed')}
              >
                <Text
                  style={[
                    styles.segmentTabText,
                    activeTabFilter === 'completed' && styles.segmentTabTextActive,
                  ]}
                >
                  Completed
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.segmentTab,
                  activeTabFilter === 'closed' && styles.segmentTabActive,
                ]}
                onPress={() => setMode('4.04_closed')}
              >
                <Text
                  style={[
                    styles.segmentTabText,
                    activeTabFilter === 'closed' && styles.segmentTabTextActive,
                  ]}
                >
                  Closed
                </Text>
              </TouchableOpacity>
            </View>

            {/* 12.1 Active Requests List */}
            {!live && mode === '12.1_active' && (
              <View style={{ gap: 12 }}>
                <TouchableOpacity
                  style={styles.requestCard}
                  onPress={() => router.push('/pickup/REQ-001')}
                  activeOpacity={0.8}
                >
                  <View style={styles.requestCardRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.requestRecyclerName}>
                        Kubwa Green Hub
                      </Text>
                      <Text style={styles.requestMetaText}>
                        PET · ~3 kg · Today, 10:00–11:00
                      </Text>
                    </View>
                    <View style={styles.acceptedBadge}>
                      <Check size={12} color={colors.action} strokeWidth={2.8} />
                      <Text style={styles.acceptedBadgeText}>Accepted</Text>
                    </View>
                    <Text style={styles.chevron}>›</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.requestCard}
                  onPress={() => router.push('/recyclers/request-pickup')}
                  activeOpacity={0.8}
                >
                  <View style={styles.requestCardRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.requestRecyclerName}>Bwari Renew</Text>
                      <Text style={styles.requestMetaText}>
                        Cardboard · ~6 kg · Tomorrow
                      </Text>
                    </View>
                    <View style={styles.waitingBadge}>
                      <Clock size={12} color={colors.pendingText} />
                      <Text style={styles.waitingBadgeText}>Waiting</Text>
                    </View>
                    <Text style={styles.chevron}>›</Text>
                  </View>
                </TouchableOpacity>
              </View>
            )}

            {/* 4.04 Completed List */}
            {!live && mode === '4.04_completed' && (
              <View style={styles.detailRequestCard}>
                <View style={styles.completedPill}>
                  <Text style={styles.completedPillText}>Completed · Paid</Text>
                </View>

                <View style={styles.recyclerMiniRow}>
                  <Image
                    source={require('../../assets/images/kubwa-yard.jpg')}
                    style={styles.recyclerMiniThumb}
                  />
                  <View>
                    <Text style={styles.recyclerMiniName}>Kubwa Green Hub</Text>
                    <Text style={styles.recyclerPartnerSub}>
                      Verified Eco Partner · Kubwa, Abuja
                    </Text>
                  </View>
                </View>

                <View style={styles.itemBreakdownBox}>
                  <Text style={styles.itemBreakdownTitle}>PET · 3.2 kg</Text>
                  <Text style={styles.itemBreakdownSub}>
                    3.2 kg × ₦120/kg = ₦384 · Final weight and amount
                  </Text>
                </View>

                <View style={styles.kvRow}>
                  <Text style={styles.kvLabel}>Method</Text>
                  <Text style={styles.kvVal}>Pickup</Text>
                </View>
                <View style={styles.kvRow}>
                  <Text style={styles.kvLabel}>Paid to your wallet</Text>
                  <Text style={styles.kvValGreen}>₦384</Text>
                </View>
                <Text style={styles.dateFooterText}>Sat 9 Nov · 14:15</Text>

                <TouchableOpacity
                  style={[styles.primaryGreenBtn, { marginTop: 12 }]}
                  onPress={() => router.push('/pickup/receipt')}
                >
                  <Text style={styles.primaryGreenBtnText}>Leave a review</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.secondaryTextBtn}
                  onPress={() => router.push('/recyclers/kubwa-green-hub')}
                >
                  <Text style={styles.secondaryTextBtnLabel}>Repeat request</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* 4.04 Closed List */}
            {!live && mode === '4.04_closed' && (
              <View style={{ gap: 14 }}>
                <View style={styles.detailRequestCard}>
                  <View style={styles.closedNeutralPill}>
                    <Text style={styles.closedNeutralPillText}>Cancelled</Text>
                  </View>
                  <View style={styles.recyclerMiniRow}>
                    <Image
                      source={require('../../assets/images/kubwa-yard.jpg')}
                      style={styles.recyclerMiniThumb}
                    />
                    <View>
                      <Text style={styles.recyclerMiniName}>Kubwa Green Hub</Text>
                      <Text style={styles.recyclerPartnerSub}>
                        Verified Eco Partner · Kubwa, Abuja
                      </Text>
                    </View>
                  </View>
                  <View style={styles.itemBreakdownBox}>
                    <Text style={styles.itemBreakdownTitle}>PET · ~3 kg</Text>
                    <Text style={styles.itemBreakdownSub}>
                      AI scan · Photo attached · One material per request
                    </Text>
                  </View>
                  <Text style={styles.closedReasonText}>
                    Pickup · Cancelled by recycler · Vehicle issue
                  </Text>
                  <TouchableOpacity
                    style={styles.outlineFullBtn}
                    onPress={() => router.push('/recyclers')}
                  >
                    <Text style={styles.outlineFullBtnText}>
                      Find another recycler
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.detailRequestCard}>
                  <View style={styles.closedNeutralPill}>
                    <Text style={styles.closedNeutralPillText}>Expired</Text>
                  </View>
                  <View style={styles.recyclerMiniRow}>
                    <Image
                      source={require('../../assets/images/kubwa-yard.jpg')}
                      style={styles.recyclerMiniThumb}
                    />
                    <View>
                      <Text style={styles.recyclerMiniName}>Bwari Renew</Text>
                      <Text style={styles.recyclerPartnerSub}>
                        Verified Eco Partner · Bwari, Abuja
                      </Text>
                    </View>
                  </View>
                  <View style={styles.itemBreakdownBox}>
                    <Text style={styles.itemBreakdownTitle}>PET · ~3 kg</Text>
                    <Text style={styles.itemBreakdownSub}>
                      AI scan · Photo attached · One material per request
                    </Text>
                  </View>
                  <Text style={styles.closedReasonText}>
                    Pickup · No reply before this request expired
                  </Text>
                  <TouchableOpacity
                    style={styles.outlineFullBtn}
                    onPress={() => router.push('/recyclers')}
                  >
                    <Text style={styles.outlineFullBtnText}>Try again</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* 6.05, 6.06, 6.07 Empty States */}
            {/* Real requests (signed in): saved pickups from Supabase */}
            {live && (
              <View style={{ gap: 12 }}>
                {feed.loading && !feed.data ? (
                  <Text style={styles.requestMetaText}>Loading your requests…</Text>
                ) : realItems.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <View style={styles.emptyIconCircle}>
                      <Inbox size={26} color={colors.action} />
                    </View>
                    <Text style={styles.emptyTitle}>
                      {activeTabFilter === 'active'
                        ? 'No active requests'
                        : activeTabFilter === 'completed'
                        ? 'No completed sales yet'
                        : 'No closed requests'}
                    </Text>
                    <Text style={styles.emptyDesc}>
                      {activeTabFilter === 'active'
                        ? 'Scan an item to find verified recyclers near you. Your active pickups will appear here.'
                        : activeTabFilter === 'completed'
                        ? 'Your completed recycling sales will appear here after handover.'
                        : 'Cancelled requests will appear here.'}
                    </Text>
                    <TouchableOpacity
                      style={[styles.primaryGreenBtn, { width: '100%' }]}
                      onPress={() => router.push('/scan')}
                    >
                      <Text style={styles.primaryGreenBtnText}>Scan an item</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  realItems.map((p) => {
                    const good = p.status === 'accepted' || p.status === 'en_route' || p.status === 'completed';
                    return (
                      <TouchableOpacity
                        key={p.id}
                        style={styles.requestCard}
                        activeOpacity={0.8}
                        disabled={p.status === 'cancelled'}
                        onPress={() =>
                          router.push(
                            (p.status === 'completed' ? `/pickup/receipt?id=${p.id}` : `/pickup/${p.id}`) as any
                          )
                        }
                      >
                        <View style={styles.requestCardRow}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.requestRecyclerName}>
                              {p.other_party_name || 'Finding a recycler…'}
                            </Text>
                            <Text style={styles.requestMetaText}>
                              {p.pickup_type === 'yard_dropoff' ? 'Drop-off · ' : ''}
                              {materialText(p)}
                              {p.scheduled_window ? ` · ${p.scheduled_window}` : ''}
                              {p.status === 'completed' ? ` · ${naira(p.final_payout_naira)}` : ''}
                            </Text>
                          </View>
                          <View style={good ? styles.acceptedBadge : styles.waitingBadge}>
                            {good ? (
                              <Check size={12} color={colors.action} strokeWidth={2.8} />
                            ) : (
                              <Clock size={12} color={colors.pendingText} />
                            )}
                            <Text style={good ? styles.acceptedBadgeText : styles.waitingBadgeText}>
                              {STATUS_LABEL[p.status]}
                            </Text>
                          </View>
                          {p.status !== 'cancelled' && <Text style={styles.chevron}>›</Text>}
                        </View>
                      </TouchableOpacity>
                    );
                  })
                )}
              </View>
            )}

            {/* 6.05, 6.06, 6.07 Empty States */}
            {!live && (mode === '6.05_active_empty' ||
              mode === '6.06_completed_empty' ||
              mode === '6.07_closed_empty') && (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIconCircle}>
                  <Inbox size={26} color={colors.action} />
                </View>
                <Text style={styles.emptyTitle}>
                  {mode === '6.05_active_empty'
                    ? 'No active requests'
                    : mode === '6.06_completed_empty'
                    ? 'No completed sales yet'
                    : 'No closed requests'}
                </Text>
                <Text style={styles.emptyDesc}>
                  {mode === '6.05_active_empty'
                    ? 'Scan an item to find verified recyclers near you. Your active pickups and drop-offs will appear here.'
                    : mode === '6.06_completed_empty'
                    ? 'Your completed recycling sales and payment receipts will appear here after handover.'
                    : "Closed contains Cancelled and Expired requests. You don't have any in either state."}
                </Text>
                <TouchableOpacity
                  style={[styles.primaryGreenBtn, { width: '100%' }]}
                  onPress={() => router.push('/scan')}
                >
                  <Text style={styles.primaryGreenBtnText}>Scan an item</Text>
                </TouchableOpacity>
                {mode === '6.05_active_empty' && (
                  <TouchableOpacity
                    style={styles.secondaryTextBtn}
                    onPress={() => router.push('/recyclers')}
                  >
                    <Text style={styles.secondaryTextBtnLabel}>
                      Find recyclers
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      <MinaFab />
      <BottomNavBar activeTab="requests" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  demoBar: {
    backgroundColor: colors.brandTint,
    borderBottomWidth: 1,
    borderBottomColor: '#C7E4B2',
  },
  demoScroll: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  demoPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#C7E4B2',
  },
  demoPillActive: {
    backgroundColor: colors.action,
    borderColor: colors.action,
  },
  demoPillText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  demoPillTextActive: {
    color: colors.onAction,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 36,
  },
  headerTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  pageTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    letterSpacing: -0.5,
  },
  messagesGreenLink: {
    fontSize: 13.5,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  pageSubtitle: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginBottom: 14,
  },
  // Figma G-R01: sunken pill track, white active segment with card shadow.
  segmentedBar: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: colors.surfaceSunken,
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  segmentTab: {
    flex: 1,
    height: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentTabActive: {
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  segmentTabText: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  segmentTabTextActive: {
    color: colors.ink,
    fontFamily: fonts.interSemiBold,
  },
  requestCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    ...shadows.card,
  },
  requestCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  requestRecyclerName: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 2,
  },
  requestMetaText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  acceptedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  acceptedBadgeText: {
    fontSize: 11.5,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  waitingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.pendingBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  waitingBadgeText: {
    fontSize: 11.5,
    fontFamily: fonts.interSemiBold,
    color: colors.pendingText,
  },
  chevron: {
    fontSize: 18,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
  },

  /* 4.04 Completed & Closed Detail Cards */
  detailRequestCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    ...shadows.card,
  },
  completedPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.brandTint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  completedPillText: {
    fontSize: 11.5,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  closedNeutralPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  closedNeutralPillText: {
    fontSize: 11.5,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  recyclerMiniRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  recyclerMiniThumb: {
    width: 40,
    height: 40,
    borderRadius: 12,
  },
  recyclerMiniName: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  recyclerPartnerSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.action,
  },
  recyclerMiniSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  itemBreakdownBox: {
    backgroundColor: colors.surfaceSunken,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  itemBreakdownTitle: {
    fontSize: 13.5,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  itemBreakdownSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  kvLabel: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  kvVal: {
    fontSize: 12.5,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  kvValGreen: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  dateFooterText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
    marginTop: 4,
  },
  closedReasonText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginBottom: 12,
  },
  outlineFullBtn: {
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineFullBtnText: {
    fontSize: 13.5,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    ...shadows.card,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 17,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 18,
  },
  primaryGreenBtn: {
    backgroundColor: colors.action,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryGreenBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  secondaryTextBtn: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryTextBtnLabel: {
    fontSize: 13.5,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },

  /* 12.3 Cancelled & 4.02 Time Passed */
  topBackRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  backBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backTitle: {
    fontFamily: fonts.interSemiBold,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  reqIdText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  cancelledCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    ...shadows.card,
  },
  cancelledXCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  cancelledTitle: {
    fontSize: 18,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 6,
  },
  cancelledDesc: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 14,
  },
  reliabilityNoteBox: {
    backgroundColor: colors.surfaceSunken,
    borderRadius: 12,
    padding: 10,
    width: '100%',
  },
  reliabilityNoteText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
  },
  timePassedCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    ...shadows.card,
  },
  timePassedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  amberClockCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.pendingBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timePassedTitle: {
    fontSize: 16,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  timePassedSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  darkGreenEscrowBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.brandDeep,
    borderRadius: 16,
    padding: 16,
  },
  darkGreenLabel: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.brandTint,
  },
  darkGreenAmount: {
    fontSize: 28,
    fontFamily: fonts.manropeExtraBold,
    color: '#FCD34D',
    marginVertical: 2,
  },
  darkGreenMeta: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.brandTint,
  },
  darkGreenLockCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoHintText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  twoButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  outlineHalfBtn: {
    flex: 1,
    height: 52,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineHalfBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  primaryHalfBtn: {
    flex: 1,
    height: 52,
    borderRadius: 999,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryHalfBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
});
