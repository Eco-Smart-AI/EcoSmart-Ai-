import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Modal,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  Clock,
  MapPin,
  CheckCircle,
  XCircle,
  Sparkles,
  ChevronRight,
  Info,
} from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import RecyclerBottomNavBar from '../../components/common/RecyclerBottomNavBar';
import { colors, fonts, shadows } from '@/theme';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { fetchMyPickups, fetchOpenPickups, isSignedIn, materialText, myRecyclerApproval, naira, STATUS_LABEL,
  RECYCLER_STATUS_LABEL, useLive } from '@/utils/pickups';
import { showToast } from '@/utils/toast';
type RequestTab = 'new' | 'active' | 'done';

export default function RecyclerRequestsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<RequestTab>('new');
  const [declineModalVisible, setDeclineModalVisible] = useState(false);
  const [selectedRequestName, setSelectedRequestName] = useState('Musa A.');

  // Signed in (and not demo mode): real requests from Supabase
  const [live, setLive] = useState(false);
  const [approval, setApproval] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState<string[]>([]);
  useEffect(() => {
    if (SHOW_DEMO_TOOLS) return;
    isSignedIn().then(async (yes) => {
      setLive(yes);
      if (yes) setApproval(await myRecyclerApproval());
    });
  }, []);
  const openFeed = useLive(fetchOpenPickups, 8000, live);
  const mineFeed = useLive(fetchMyPickups, 8000, live);
  const openList = (openFeed.data || []).filter((p) => !dismissed.includes(p.id));
  const mine = (mineFeed.data || []).filter((p) => p.i_am === 'recycler');
  const activeList = mine.filter((p) => ['accepted', 'en_route', 'weighed', 'disputed'].includes(p.status));
  const doneList = mine.filter((p) => ['completed', 'cancelled'].includes(p.status));
  const ago = (iso: string) => {
    const m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        showBack={true}
        rightAction="bell"
        onPressBell={() => router.push('/recycler/notifications' as any)}
      />

      {/* Page Title Row below green wave */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Requests</Text>
        <TouchableOpacity
          onPress={() => router.push('/recycler/messages' as any)}
          style={{ paddingVertical: 4, paddingHorizontal: 8 }}
        >
          <Text style={{ fontSize: 13, fontFamily: fonts.interSemiBold, color: colors.action }}>Messages →</Text>
        </TouchableOpacity>
      </View>

      {/* 3 Main Tabs: New (2) | Active (1) | Done */}
      <View style={styles.tabsRow}>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'new' && styles.tabBtnActive]}
          onPress={() => setActiveTab('new')}
        >
          <Text style={[styles.tabBtnText, activeTab === 'new' && styles.tabBtnTextActive]}>
            New
          </Text>
          <View style={[styles.badgePill, activeTab === 'new' && styles.badgePillActive]}>
            <Text style={[styles.badgePillText, activeTab === 'new' && styles.badgePillTextActive]}>
              {live ? openList.length : 2}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'active' && styles.tabBtnActive]}
          onPress={() => setActiveTab('active')}
        >
          <Text style={[styles.tabBtnText, activeTab === 'active' && styles.tabBtnTextActive]}>
            Active
          </Text>
          <View style={[styles.badgePill, activeTab === 'active' && styles.badgePillActive]}>
            <Text style={[styles.badgePillText, activeTab === 'active' && styles.badgePillTextActive]}>
              {live ? activeList.length : 1}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'done' && styles.tabBtnActive]}
          onPress={() => setActiveTab('done')}
        >
          <Text style={[styles.tabBtnText, activeTab === 'done' && styles.tabBtnTextActive]}>
            Done
          </Text>
        </TouchableOpacity>

        {SHOW_DEMO_TOOLS && (
          <TouchableOpacity
            style={styles.tabBtn}
            onPress={() => router.push('/recycler/system-states' as any)}
          >
            <Text style={styles.tabBtnText}>States →</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ================= TAB 1: NEW REQUESTS ================= */}
        {live && (
          <View style={styles.tabContent}>
            {activeTab === 'new' && approval !== null && approval !== 'approved' && (
              <View style={styles.requestCard}>
                <Text style={styles.cardUserName}>Waiting for EcoSmart approval</Text>
                <Text style={[styles.cardLocation, { marginTop: 6 }]}>
                  New requests show here once EcoSmart has checked your details. Finish your business setup and verification if you haven’t.
                </Text>
                <TouchableOpacity
                  style={[styles.viewRequestBtn, { marginTop: 14 }]}
                  onPress={() => router.push('/recycler/verification' as any)}
                >
                  <Text style={styles.viewRequestBtnText}>Check my verification</Text>
                </TouchableOpacity>
              </View>
            )}

            {activeTab === 'new' &&
              approval === 'approved' &&
              (openList.length === 0 ? (
                <View style={styles.requestCard}>
                  <Text style={styles.cardUserName}>No new requests right now</Text>
                  <Text style={[styles.cardLocation, { marginTop: 6 }]}>
                    We’ll show requests from households near you here. This page updates by itself.
                  </Text>
                </View>
              ) : (
                openList.map((p) => (
                  <View key={p.id} style={styles.requestCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.avatarCircle}>
                        <Text style={styles.avatarText}>{p.sent_to_me ? '★' : 'H'}</Text>
                      </View>
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.cardUserName}>
                          {p.sent_to_me ? 'Sent to you' : 'Household near you'}
                        </Text>
                        <Text style={styles.cardLocation}>
                          {p.area}
                          {p.pickup_type === 'yard_dropoff' ? ' · brings it to your yard' : ' · home pickup'}
                          {p.scheduled_window ? ` · ${p.scheduled_window}` : ''}
                        </Text>
                      </View>
                      <Text style={styles.timeAgo}>{ago(p.created_at)}</Text>
                    </View>
                    <View style={styles.cardDetailsRow}>
                      <View style={styles.materialBadge}>
                        <Text style={styles.materialBadgeText}>{materialText(p)}</Text>
                      </View>
                      <Text style={styles.priceEstimateText}>{naira(p.estimated_payout_naira)}</Text>
                    </View>
                    <View style={styles.cardButtonsRow}>
                      <TouchableOpacity
                        style={styles.viewRequestBtn}
                        onPress={() => router.push(`/recycler/pickup?id=${p.id}` as any)}
                      >
                        <Text style={styles.viewRequestBtnText}>View request</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.cardDeclineBtn}
                        onPress={() => {
                          setDismissed((d) => [...d, p.id]);
                          showToast('Hidden. Other recyclers can still take it.');
                        }}
                      >
                        <Text style={styles.cardDeclineBtnText}>Not for me</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              ))}

            {activeTab !== 'new' &&
              ((activeTab === 'active' ? activeList : doneList).length === 0 ? (
                <View style={styles.requestCard}>
                  <Text style={styles.cardUserName}>
                    {activeTab === 'active' ? 'No pickups in progress' : 'Nothing finished yet'}
                  </Text>
                  <Text style={[styles.cardLocation, { marginTop: 6 }]}>
                    {activeTab === 'active'
                      ? 'Pickups you accept show here until they’re done.'
                      : 'Completed pickups show here.'}
                  </Text>
                </View>
              ) : (
                (activeTab === 'active' ? activeList : doneList).map((p) => (
                  <View key={p.id} style={styles.requestCard}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.avatarCircle}>
                        <Text style={styles.avatarText}>
                          {(p.other_party_name || 'H').slice(0, 1).toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.cardUserName}>{p.other_party_name || 'Household'}</Text>
                        <Text style={styles.cardLocation}>
                          {p.area} · {p.pickup_type === 'yard_dropoff' ? 'Drop-off' : 'Pickup'} · {materialText(p)}
                        </Text>
                      </View>
                      <Text style={styles.timeAgo}>{p.scheduled_window || ago(p.created_at)}</Text>
                    </View>
                    <View style={styles.cardDetailsRow}>
                      <View style={styles.statusOnWayBadge}>
                        <Text style={styles.statusOnWayText}>{RECYCLER_STATUS_LABEL[p.status]}</Text>
                      </View>
                      <Text style={styles.priceEstimateText}>
                        {p.status === 'completed'
                          ? `${naira(p.final_payout_naira)} paid`
                          : `~${naira(p.estimated_payout_naira)} offered`}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.viewRequestBtn, { marginTop: 14 }]}
                      onPress={() => router.push(`/recycler/pickup?id=${p.id}` as any)}
                    >
                      <Text style={styles.viewRequestBtnText}>
                        {activeTab === 'active' ? 'Continue pickup' : 'View'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))
              ))}
          </View>
        )}

        {!live && activeTab === 'new' && (
          <View style={styles.tabContent}>
            {/* Request Card 1: Musa A. */}
            <View style={styles.requestCard}>
              <View style={styles.cardTopRow}>
                <View style={styles.avatarCircle}>
                  <Text style={styles.avatarText}>MA</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.cardUserName}>Musa A.</Text>
                  <Text style={styles.cardLocation}>Household · Kubwa · 1.2 km</Text>
                </View>
                <Text style={styles.timeAgo}>5 min ago</Text>
              </View>

              <View style={styles.cardDetailsRow}>
                <View style={styles.materialBadge}>
                  <Text style={styles.materialBadgeText}>PET · ~3 kg</Text>
                </View>
                <Text style={styles.priceEstimateText}>₦300–₦450</Text>
              </View>

              <View style={styles.cardButtonsRow}>
                <TouchableOpacity
                  style={styles.viewRequestBtn}
                  onPress={() => router.push('/recycler/pickup' as any)}
                >
                  <Text style={styles.viewRequestBtnText}>View request</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cardDeclineBtn}
                  onPress={() => {
                    setSelectedRequestName('Musa A.');
                    setDeclineModalVisible(true);
                  }}
                >
                  <Text style={styles.cardDeclineBtnText}>Decline</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Request Card 2: Halima B. */}
            <View style={styles.requestCard}>
              <View style={styles.cardTopRow}>
                <View style={[styles.avatarCircle, { backgroundColor: '#FCE7F3' }]}>
                  <Text style={[styles.avatarText, { color: '#BE185D' }]}>HB</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.cardUserName}>Halima B.</Text>
                  <Text style={styles.cardLocation}>Dutse · 2.1 km</Text>
                </View>
                <Text style={styles.timeAgo}>22 min ago</Text>
              </View>

              <View style={styles.cardDetailsRow}>
                <View style={styles.materialBadge}>
                  <Text style={styles.materialBadgeText}>Cardboard · ~6 kg</Text>
                </View>
                <Text style={styles.priceEstimateText}>₦250–₦330</Text>
              </View>

              <View style={styles.cardButtonsRow}>
                <TouchableOpacity
                  style={styles.viewRequestBtn}
                  onPress={() => router.push('/recycler/pickup' as any)}
                >
                  <Text style={styles.viewRequestBtnText}>View request</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cardDeclineBtn}
                  onPress={() => {
                    setSelectedRequestName('Halima B.');
                    setDeclineModalVisible(true);
                  }}
                >
                  <Text style={styles.cardDeclineBtnText}>Decline</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Tip Banner */}
            <View style={styles.tipBanner}>
              <Clock size={16} color={colors.action} />
              <Text style={styles.tipBannerText}>
                Replying within 30 minutes helps you get more requests.
              </Text>
            </View>
          </View>
        )}

        {/* ================= TAB 2: ACTIVE REQUESTS ================= */}
        {!live && activeTab === 'active' && (
          <View style={styles.tabContent}>
            {/* Active Card 1: Musa A. - Pickup */}
            <View style={styles.requestCard}>
              <View style={styles.cardTopRow}>
                <View style={styles.avatarCircle}>
                  <Text style={styles.avatarText}>MA</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.cardUserName}>Musa A.</Text>
                  <Text style={styles.cardLocation}>Kubwa · 1.2 km</Text>
                </View>
                <Text style={styles.timeAgo}>Today, 10–11am</Text>
              </View>

              <View style={styles.cardDetailsRow}>
                <View style={styles.statusOnWayBadge}>
                  <Text style={styles.statusOnWayText}>On the way</Text>
                </View>
                <Text style={styles.priceEstimateText}>₦450 set aside</Text>
              </View>

              <TouchableOpacity
                style={[styles.viewRequestBtn, { marginTop: 14 }]}
                onPress={() => router.push('/recycler/pickup' as any)}
              >
                <Text style={styles.viewRequestBtnText}>Continue pickup</Text>
              </TouchableOpacity>
            </View>

            {/* Active Card 2: Amaka O. - Drop-off at yard */}
            <View style={styles.requestCard}>
              <View style={styles.cardTopRow}>
                <View style={[styles.avatarCircle, { backgroundColor: '#E0F2FE' }]}>
                  <Text style={[styles.avatarText, { color: '#0369A1' }]}>AO</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.cardUserName}>Amaka O.</Text>
                  <Text style={styles.cardLocation}>Dutse · drop-off at your yard</Text>
                </View>
                <Text style={styles.timeAgo}>Tomorrow, 9am</Text>
              </View>

              <View style={styles.cardDetailsRow}>
                <View style={[styles.statusOnWayBadge, { backgroundColor: '#E0F2FE' }]}>
                  <Text style={[styles.statusOnWayText, { color: '#0284C7' }]}>Drop-off · ~6 kg</Text>
                </View>
                <Text style={styles.priceEstimateText}>₦300 set aside</Text>
              </View>

              <TouchableOpacity
                style={[styles.viewRequestBtn, { marginTop: 14 }]}
                onPress={() => router.push('/recycler/drop-offs' as any)}
              >
                <Text style={styles.viewRequestBtnText}>View drop-off</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.tipBanner}>
              <Clock size={16} color={colors.action} />
              <Text style={styles.tipBannerText}>
                Money stays set aside until the household gives you their code.
              </Text>
            </View>
          </View>
        )}

        {/* ================= TAB 3: DONE REQUESTS ================= */}
        {!live && activeTab === 'done' && (
          <View style={styles.tabContent}>
            {/* Done Card 1: Musa A. */}
            <View style={styles.requestCard}>
              <View style={styles.cardTopRow}>
                <View style={styles.avatarCircle}>
                  <Text style={styles.avatarText}>MA</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.cardUserName}>Musa A.</Text>
                  <Text style={styles.cardLocation}>Kubwa · 3.2 kg PET</Text>
                </View>
                <Text style={styles.timeAgo}>Yesterday</Text>
              </View>

              <View style={styles.cardDetailsRow}>
                <View style={[styles.statusOnWayBadge, { backgroundColor: colors.brandTint }]}>
                  <Text style={[styles.statusOnWayText, { color: colors.action }]}>Paid</Text>
                </View>
                <Text style={styles.priceEstimateText}>₦384 paid</Text>
              </View>

              <TouchableOpacity
                style={[styles.viewRequestBtn, { marginTop: 14 }]}
                onPress={() => router.push('/recycler/pickup' as any)}
              >
                <Text style={styles.viewRequestBtnText}>View receipt</Text>
              </TouchableOpacity>
            </View>

            {/* Done Card 2: Ibrahim K. */}
            <View style={styles.requestCard}>
              <View style={styles.cardTopRow}>
                <View style={[styles.avatarCircle, { backgroundColor: colors.pendingBg }]}>
                  <Text style={[styles.avatarText, { color: colors.pendingText }]}>IK</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.cardUserName}>Ibrahim K.</Text>
                  <Text style={styles.cardLocation}>Kubwa · ~2 kg PET</Text>
                </View>
                <Text style={styles.timeAgo}>Mon</Text>
              </View>

              <View style={styles.cardDetailsRow}>
                <View style={[styles.statusOnWayBadge, { backgroundColor: colors.canvas }]}>
                  <Text style={[styles.statusOnWayText, { color: colors.inkMuted }]}>No-show · money back</Text>
                </View>
                <Text style={styles.priceEstimateText}>₦300 returned</Text>
              </View>

              <TouchableOpacity
                style={[styles.outlineSecondaryBtn, { marginTop: 14 }]}
                onPress={() => router.push('/recycler/pickup-what-ifs' as any)}
              >
                <Text style={styles.outlineSecondaryBtnText}>View details</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.tipBanner}>
              <Clock size={16} color={colors.action} />
              <Text style={styles.tipBannerText}>
                Finished requests stay here for 90 days.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Floating Ask Mina Button */}
      <TouchableOpacity
        style={styles.floatingMinaBtn}
        onPress={() => router.push('/recycler/mina' as any)}
        activeOpacity={0.8}
      >
        <Image
          source={require('../../assets/images/mina-avatar.png')}
          style={{ width: 44, height: 44, borderRadius: 22 }}
          resizeMode="cover"
        />
      </TouchableOpacity>

      {/* Decline Modal (Screen 07 Frame 1) */}
      <Modal
        visible={declineModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeclineModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.declineModalBox}>
            <Text style={styles.declineModalTitle}>Decline {selectedRequestName}'s request?</Text>
            <Text style={styles.declineModalSub}>
              We'll tell {selectedRequestName} so they can choose another recycler. Nothing is taken from your wallet.
            </Text>

            <TouchableOpacity
              style={styles.keepRequestBtn}
              onPress={() => setDeclineModalVisible(false)}
            >
              <Text style={styles.keepRequestBtnText}>Keep request</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.confirmDeclineBtn}
              onPress={() => setDeclineModalVisible(false)}
            >
              <Text style={styles.confirmDeclineBtnText}>Decline</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Recycler 5-tab Bottom Navigation */}
      <RecyclerBottomNavBar activeTab="Requests" />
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
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  bellBtn: {
    padding: 6,
    position: 'relative',
  },
  bellDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.errorText,
    position: 'absolute',
    top: 6,
    right: 6,
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.canvas,
    gap: 10,
  },
  tabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: colors.canvas,
    gap: 6,
  },
  tabBtnActive: {
    backgroundColor: colors.action,
  },
  tabBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  tabBtnTextActive: {
    color: colors.onAction,
  },
  badgePill: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePillActive: {
    backgroundColor: colors.surface,
  },
  badgePillText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  badgePillTextActive: {
    color: colors.action,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  tabContent: {
    gap: 14,
  },
  requestCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    ...shadows.card,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  cardUserName: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  cardLocation: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  timeAgo: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
  },
  cardDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
  materialBadge: {
    backgroundColor: colors.canvas,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  materialBadgeText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  priceEstimateText: {
    fontSize: 16,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  cardButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  viewRequestBtn: {
    flex: 1,
    backgroundColor: colors.action,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewRequestBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  cardDeclineBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardDeclineBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.errorText,
  },
  outlineSecondaryBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  outlineSecondaryBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  statusOnWayBadge: {
    backgroundColor: colors.pendingBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusOnWayText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.pendingText,
  },
  tipBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.brandTint,
    padding: 12,
    borderRadius: 8,
    marginTop: 6,
  },
  tipBannerText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.action,
    flex: 1,
  },
  floatingMinaBtn: {
    position: 'absolute',
    right: 16,
    bottom: 88,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F1729',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 60,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  declineModalBox: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
  },
  declineModalTitle: {
    fontSize: 18,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    textAlign: 'center',
  },
  declineModalSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  keepRequestBtn: {
    backgroundColor: colors.action,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  keepRequestBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  confirmDeclineBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  confirmDeclineBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.errorText,
  },
});
