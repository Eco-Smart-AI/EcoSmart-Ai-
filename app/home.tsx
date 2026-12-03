import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Modal,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  Bell,
  MapPin,
  Wallet,
  ArrowUp,
  Truck,
  Scan,
  Tag,
  Leaf,
  Check,
  ChevronRight,
  Home as HomeIcon,
  Inbox,
  User as UserIcon,
} from 'lucide-react-native';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';

import { TopGreenWave } from '../components/common/TopGreenWave';
import { BottomNavBar } from '../components/common/BottomNavBar';
import { colors, fonts, shadows } from '@/theme';
import { WalletCard } from '@/components/common/WalletCard';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { useProfile, firstName } from '@/utils/auth';
import { useLive, fetchMyPickups, materialText, naira, type MyPickup } from '@/utils/pickups';
import { fetchRecyclers } from '@/utils/recyclers';
import { getSelection, materialById } from '@/utils/materials';
import { when } from '@/utils/admin';

const IN_PROGRESS = ['pending', 'accepted', 'en_route', 'weighed', 'disputed'];
const greetingWord = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};
function activeTitle(p: MyPickup): string {
  const who = p.other_party_name || 'Your recycler';
  const yard = p.pickup_type === 'yard_dropoff';
  switch (p.status) {
    case 'pending':
      return 'Waiting for a recycler to accept';
    case 'accepted':
      return yard ? `${who} is expecting you` : `${who} accepted`;
    case 'en_route':
      return yard ? `You're on your way to ${who}` : `${who} is on the way`;
    case 'weighed':
      return 'Check the amount and accept';
    case 'disputed':
      return 'EcoSmart is checking this pickup';
    default:
      return who;
  }
}
export default function HomeScreen() {
  const { profile } = useProfile();
  // Google accounts that haven't added a phone number yet finish setting up first.
  useEffect(() => {
    if (!SHOW_DEMO_TOOLS && profile && !profile.phone && profile.role !== 'admin') {
      router.replace('/complete-profile' as any);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);
  const name = firstName(profile);
  const router = useRouter();
  const { t } = useTranslation();

  // Toggle between G-H01 (Pickup in progress) and G-H02 (First visit)
  const [isFirstVisit, setIsFirstVisit] = useState(false);
  const [minaModalVisible, setMinaModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'scan' | 'requests' | 'profile'>('home');

  // ---------- Real account ----------
  const live = !SHOW_DEMO_TOOLS;
  const mine = useLive(fetchMyPickups, 10000, live);
  const recyclers = useLive(fetchRecyclers, 120000, live);
  const sel = getSelection();
  const selMaterial = materialById(sel.materialId);
  const real = useMemo(() => {
    const list = mine.data || [];
    const done = list.filter((p) => p.status === 'completed');
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const bestRate = Math.max(
      0,
      ...(recyclers.data || [])
        .filter((r) => (r.materials_bought || []).includes(selMaterial.id))
        .map((r) => Number(r.rates_naira?.[selMaterial.id]) || 0)
    );
    const buyers = (recyclers.data || []).filter((r) =>
      (r.materials_bought || []).includes(selMaterial.id)
    ).length;
    return {
      active: list.filter((p) => IN_PROGRESS.includes(p.status)),
      done,
      earned: done.reduce((n, p) => n + (p.final_payout_naira || 0), 0),
      earnedMonth: done
        .filter((p) => new Date(p.updated_at) >= monthStart)
        .reduce((n, p) => n + (p.final_payout_naira || 0), 0),
      doneMonth: done.filter((p) => new Date(p.updated_at) >= monthStart).length,
      kg:
        Math.round(
          done.reduce((n, p) => n + Number(p.verified_scale_weight_kg || p.estimated_weight_kg || 0), 0) * 10
        ) / 10,
      bestRate,
      buyers,
    };
  }, [mine.data, recyclers.data, selMaterial.id]);
  const firstVisit = live ? !mine.loading && (mine.data || []).length === 0 : isFirstVisit;
  const current = real.active[0];

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Bar: Logo, View Toggle Pill, Notification Bell */}
      <View style={styles.topHeader}>
        <View style={styles.logoRow}>
          <Image
            source={require('../assets/images/logo.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>

        {/* Demo state switch (G-H01 vs G-H02) */}
        {SHOW_DEMO_TOOLS && (
          <TouchableOpacity
          style={styles.stateTogglePill}
          onPress={() => setIsFirstVisit(!isFirstVisit)}
          activeOpacity={0.7}
        >
          <Text style={styles.stateToggleText}>
            {isFirstVisit ? 'View: G-H02 (First)' : 'View: G-H01 (Active)'}
          </Text>
        </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.bellBtn}
          activeOpacity={0.7}
          onPress={() => router.push((live ? '/profile?view=notifications' : '/profile') as any)}
        >
          <Bell size={20} color={colors.ink} />
          {!live && <View style={styles.bellDot} />}
        </TouchableOpacity>
      </View>

      {/* Small Green Wave Strip directly under topHeader */}
      <TopGreenWave />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* User Greeting and Location */}
        <View style={styles.greetingSection}>
          <Text style={styles.greetingTitle}>
            {(() => {
              if (live) return `${firstVisit ? 'Welcome' : greetingWord()}${name ? ', ' + name : ''}`;
              const line = isFirstVisit ? t('home.welcome') : t('home.goodMorning');
              // Translations say "…, Musa": use the signed-in person's first name.
              return name ? line.replace('Musa', name) : line;
            })()}
          </Text>
          <View style={styles.locationRow}>
            <MapPin size={14} color={colors.inkMuted} />
            <Text style={styles.locationText}>
              {profile?.area ? `${profile.area}, Abuja` : t('home.location')}
            </Text>
          </View>
        </View>

        {/* G-H02: First Visit "Start by scanning" Card */}
        {firstVisit && (
          <View style={styles.firstScanCard}>
            <View style={styles.scanIconCircle}>
              <Scan size={26} color={colors.action} />
            </View>
            <Text style={styles.firstScanTitle}>{t('home.startScanning')}</Text>
            <Text style={styles.firstScanSub}>{t('home.startScanningSub')}</Text>
            <TouchableOpacity
              style={styles.firstScanBtn}
              activeOpacity={0.85}
              onPress={() => router.push('/scan')}
            >
              <Text style={styles.firstScanBtnText}>{t('home.scanMyWaste')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* EcoSmart Wallet Card — Figma "WalletCard · Household" */}
        {live ? (
          <WalletCard
            title="My earnings"
            balanceLabel={firstVisit ? 'Your money will show here' : 'Earned so far'}
            balance={naira(real.earned)}
            stats={[
              {
                label: 'This month',
                value: naira(real.earnedMonth),
                detail: real.done.length
                  ? `From ${real.doneMonth} pickup${real.doneMonth === 1 ? '' : 's'}`
                  : 'Sell your first item',
              },
              {
                label: 'Recycled',
                value: `${real.kg} kg`,
                detail: real.kg ? 'Kept out of drains' : 'Nothing yet',
              },
            ]}
            onPress={() => router.push('/wallet' as any)}
            style={{ marginBottom: 16 }}
          />
        ) : (
        <WalletCard
          balanceLabel={isFirstVisit ? 'Your money will show here' : t('home.available')}
          balance={isFirstVisit ? '₦0' : '₦1,624'}
          stats={[
            {
              label: t('home.onHold'),
              value: isFirstVisit ? '₦0' : '₦450',
              detail: isFirstVisit ? t('home.nothingOnHold') : t('home.paidAfterPickup'),
              held: true,
            },
            {
              label: t('home.earnedSoFar'),
              value: isFirstVisit ? '₦0' : '₦2,624',
              detail: isFirstVisit ? t('home.sellFirstItem') : t('home.fromPickups'),
            },
          ]}
          actionLabel={isFirstVisit ? undefined : t('home.cashOut')}
          onAction={() => router.push('/wallet' as any)}
          style={{ marginBottom: 16 }}
        />
        )}

        {/* Live: the pickup in progress, if any */}
        {live && current && (
          <View style={styles.pickupCard}>
            <View style={styles.pickupTimeRow}>
              <View style={styles.pickupStatusDot} />
              <Text style={styles.pickupTimeText}>
                {current.pickup_type === 'yard_dropoff' ? 'Drop-off' : 'Pickup'}
                {current.scheduled_window ? ` · ${current.scheduled_window}` : ''}
              </Text>
            </View>
            <View style={styles.pickupMainRow}>
              <View style={styles.truckIconBox}>
                <Truck size={22} color={colors.pendingText} />
              </View>
              <View style={styles.pickupInfo}>
                <Text style={styles.pickupTitle}>{activeTitle(current)}</Text>
                <Text style={styles.pickupSub}>{materialText(current)}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.viewPickupBtn}
              activeOpacity={0.8}
              onPress={() => router.push(`/pickup/${current.id}` as any)}
            >
              <Text style={styles.viewPickupText}>
                {current.status === 'weighed' ? 'Check the amount' : t('home.viewPickup')}
              </Text>
            </TouchableOpacity>
            {real.active.length > 1 && (
              <TouchableOpacity onPress={() => router.push('/requests' as any)} activeOpacity={0.7}>
                <Text style={[styles.seeAllText, { marginTop: 10, textAlign: 'center' }]}>
                  {`+${real.active.length - 1} more in progress`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* G-H01: Active Pickup in Progress Card */}
        {!live && !isFirstVisit && (
          <View style={styles.pickupCard}>
            <View style={styles.pickupTimeRow}>
              <View style={styles.pickupStatusDot} />
              <Text style={styles.pickupTimeText}>{t('home.pickupToday')}</Text>
            </View>

            <View style={styles.pickupMainRow}>
              <View style={styles.truckIconBox}>
                <Truck size={22} color={colors.pendingText} />
              </View>
              <View style={styles.pickupInfo}>
                <Text style={styles.pickupTitle}>{t('home.hubComing')}</Text>
                <Text style={styles.pickupSub}>{t('home.petBottles')}</Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              <TouchableOpacity
                style={[styles.viewPickupBtn, { flex: 1, marginTop: 0 }]}
                activeOpacity={0.8}
                onPress={() => router.push('/pickup/REQ-001' as any)}
              >
                <Text style={styles.viewPickupText}>{t('home.viewPickup')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.viewPickupBtn, { flex: 1, marginTop: 0, backgroundColor: colors.brandTint }]}
                activeOpacity={0.8}
                onPress={() => router.push('/drop-off/REQ-001' as any)}
              >
                <Text style={[styles.viewPickupText, { color: colors.action }]}>Yard Drop-Off</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Quick Action Tiles (Scan waste, Find recyclers, Buyers want) */}
        {!firstVisit && (
          <View style={styles.actionTilesRow}>
            <TouchableOpacity
              style={styles.actionTile}
              activeOpacity={0.8}
              onPress={() => router.push('/scan')}
            >
              <View style={styles.actionTileIcon}>
                <Scan size={22} color={colors.action} />
              </View>
              <Text style={styles.actionTileLabel}>{t('home.scanWaste')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionTile}
              activeOpacity={0.8}
              onPress={() => router.push('/recyclers')}
            >
              <View style={styles.actionTileIcon}>
                <MapPin size={22} color={colors.action} />
              </View>
              <Text style={styles.actionTileLabel}>{t('home.findRecyclers')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionTile}
              activeOpacity={0.8}
              onPress={() => router.push('/wanted' as any)}
            >
              <View style={styles.actionTileIcon}>
                <Tag size={22} color={colors.action} />
              </View>
              <Text style={styles.actionTileLabel}>{t('home.buyersWant')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* G-H02: How It Works section */}
        {firstVisit && (
          <View style={styles.howItWorksCard}>
            <Text style={styles.sectionHeaderTitle}>How it works</Text>

            <View style={styles.howStepRow}>
              <View style={styles.howBadge}><Text style={styles.howBadgeText}>1</Text></View>
              <View style={styles.howInfo}>
                <Text style={styles.howTitle}>Scan</Text>
                <Text style={styles.howSub}>See what it is and what it's worth</Text>
              </View>
            </View>

            <View style={styles.howStepRow}>
              <View style={styles.howBadge}><Text style={styles.howBadgeText}>2</Text></View>
              <View style={styles.howInfo}>
                <Text style={styles.howTitle}>Choose a recycler</Text>
                <Text style={styles.howSub}>They come to you, or you drop off</Text>
              </View>
            </View>

            <View style={styles.howStepRow}>
              <View style={styles.howBadge}><Text style={styles.howBadgeText}>3</Text></View>
              <View style={styles.howInfo}>
                <Text style={styles.howTitle}>Get paid</Text>
                <Text style={styles.howSub}>
                  {live
                    ? 'They weigh it in front of you and pay you'
                    : 'Money goes to your EcoSmart wallet'}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Demand Banner: Buyers want PET near you */}
        {(!live || real.buyers > 0) && (
        <TouchableOpacity
          style={styles.demandBanner}
          activeOpacity={0.8}
          onPress={() => router.push((live ? '/recyclers' : '/wanted') as any)}
        >
          <View style={styles.demandIconBox}>
            <Tag size={18} color={colors.action} />
          </View>
          <View style={styles.demandInfo}>
            <Text style={styles.demandTitle}>
              {live ? `Recyclers buy ${selMaterial.title}` : 'Buyers want PET near you'}
            </Text>
            <Text style={styles.demandSub}>
              {live
                ? `${real.buyers} verified recycler${real.buyers === 1 ? '' : 's'}${
                    real.bestRate ? ` · up to ₦${real.bestRate}/kg` : ''
                  }`
                : '3 recyclers already set money aside · up to ₦150/kg'}
            </Text>
          </View>
          <ChevronRight size={18} color={colors.disabled} />
        </TouchableOpacity>
        )}

        {/* Live: recent finished pickups */}
        {live && real.done.length > 0 && (
          <View style={styles.activitySection}>
            <View style={styles.activityHeader}>
              <Text style={styles.activityTitle}>{t('home.recentActivity')}</Text>
              <TouchableOpacity onPress={() => router.push('/requests' as any)} activeOpacity={0.7}>
                <Text style={styles.seeAllText}>{t('home.seeAll')}</Text>
              </TouchableOpacity>
            </View>
            {real.done.slice(0, 3).map((p) => (
              <TouchableOpacity
                key={p.id}
                style={styles.activityItem}
                activeOpacity={0.75}
                onPress={() => router.push(`/pickup/receipt?id=${p.id}` as any)}
              >
                <View style={styles.activityIconCircleGreen}>
                  <Check size={16} color={colors.action} strokeWidth={2.5} />
                </View>
                <View style={styles.activityInfo}>
                  <Text style={styles.activityName}>
                    {(p.materials?.[0]?.label || 'Recyclables') +
                      ` · ${Number(p.verified_scale_weight_kg || p.estimated_weight_kg)} kg sold`}
                  </Text>
                  <Text style={styles.activityDate}>
                    {(p.other_party_name || 'Recycler') + ' · ' + when(p.updated_at)}
                  </Text>
                </View>
                <Text style={styles.activityAmountPositive}>+{naira(p.final_payout_naira)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* G-H01: Milestone / Weight Recycled Tile */}
        {!live && !isFirstVisit && (
          <View style={styles.milestoneTile}>
            <View style={styles.milestoneLeaf}>
              <Leaf size={18} color={colors.action} />
            </View>
            <View style={styles.milestoneInfo}>
              <Text style={styles.milestoneTitle}>{t('home.recycledSoFar')}</Text>
              <Text style={styles.milestoneSub}>{t('home.keepItUp')}</Text>
            </View>
          </View>
        )}

        {/* G-H01: Recent Activity List */}
        {!live && !isFirstVisit && (
          <View style={styles.activitySection}>
            <View style={styles.activityHeader}>
              <Text style={styles.activityTitle}>{t('home.recentActivity')}</Text>
              <TouchableOpacity onPress={() => router.push('/wallet' as any)} activeOpacity={0.7}>
                <Text style={styles.seeAllText}>{t('home.seeAll')}</Text>
              </TouchableOpacity>
            </View>

            {/* Activity Item 1 */}
            <View style={styles.activityItem}>
              <View style={styles.activityIconCircleGreen}>
                <Check size={16} color={colors.action} strokeWidth={2.5} />
              </View>
              <View style={styles.activityInfo}>
                <Text style={styles.activityName}>PET · 3.2 kg sold</Text>
                <Text style={styles.activityDate}>Kubwa Green Hub · Sat</Text>
              </View>
              <Text style={styles.activityAmountPositive}>+₦384</Text>
            </View>

            {/* Activity Item 2 */}
            <View style={styles.activityItem}>
              <View style={styles.activityIconCircleBlue}>
                <ArrowUp size={16} color={colors.focus} strokeWidth={2.5} />
              </View>
              <View style={styles.activityInfo}>
                <Text style={styles.activityName}>Cash out to OPay</Text>
                <Text style={styles.activityDate}>Fri</Text>
              </View>
              <Text style={styles.activityAmountNegative}>-₦1,000</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Floating Mina Mascot Avatar Button */}
      <TouchableOpacity
        style={styles.floatingMinaBtn}
        onPress={() => setMinaModalVisible(true)}
        activeOpacity={0.85}
      >
        <Image
          source={require('../assets/images/mina-avatar.png')}
          style={styles.floatingMinaAvatar}
          resizeMode="cover"
        />
        <View style={styles.minaOnlineDot} />
      </TouchableOpacity>

      {/* G-H02: Meet Mina Modal Popup */}
      <Modal
        visible={minaModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMinaModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setMinaModalVisible(false)}
        >
          <View style={styles.minaPopupCard} onStartShouldSetResponder={() => true}>
            <View style={styles.minaPopupHeader}>
              <View style={styles.minaPopupAvatar}>
                <Image
                  source={require('../assets/images/mina-avatar.png')}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="cover"
                />
              </View>
              <Text style={styles.minaPopupTitle}>{t('home.meetMinaTitle')}</Text>
            </View>

            <Text style={styles.minaPopupDesc}>{t('home.meetMinaDesc')}</Text>

            <View style={styles.minaPopupActions}>
              <TouchableOpacity
                style={styles.minaNotNowBtn}
                onPress={() => setMinaModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.minaNotNowText}>{t('home.notNow')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.minaTryItBtn}
                onPress={() => {
                  setMinaModalVisible(false);
                  router.push('/mina' as any);
                }}
                activeOpacity={0.85}
              >
                <Text style={styles.minaTryItText}>{t('home.tryIt')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Bottom Navigation */}
      <BottomNavBar activeTab="home" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas, position: 'relative' },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: colors.brandTint,
    zIndex: 10,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center' },
  logoImage: { width: 120, height: 32 },
  floatingMinaAvatar: { width: 44, height: 44, borderRadius: 22 },
  stateTogglePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: colors.brandTint,
    borderWidth: 1,
    borderColor: colors.brandTint,
  },
  stateToggleText: { fontSize: 11, fontFamily: fonts.interSemiBold, color: colors.brandDeep },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.errorText,
  },
  scrollContent: { paddingBottom: 100, paddingHorizontal: 16 },
  greetingSection: { marginTop: 8, marginBottom: 16 },
  greetingTitle: { fontSize: 28,
    lineHeight: 34, fontFamily: fonts.manropeBold, color: colors.ink, letterSpacing: -0.5 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  locationText: { fontSize: 13, fontFamily: fonts.interRegular, color: colors.inkMuted },

  firstScanCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  scanIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  firstScanTitle: { fontSize: 17, fontFamily: fonts.manropeBold, color: colors.ink, marginBottom: 4 },
  firstScanSub: { fontSize: 13, fontFamily: fonts.interRegular, color: colors.inkMuted, textAlign: 'center', lineHeight: 18, marginBottom: 14 },
  firstScanBtn: {
    backgroundColor: colors.action,
    width: '100%',
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  firstScanBtnText: { color: colors.onAction, fontFamily: fonts.interSemiBold, fontSize: 16 },

  walletCard: {
    backgroundColor: colors.brandDeep,
    borderRadius: 24,
    padding: 20,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: colors.brandDeep,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  walletHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  walletTag: { fontSize: 11, fontFamily: fonts.interSemiBold, color: '#A7D7A9', letterSpacing: 0.8 },
  availableLabel: { fontSize: 13, fontFamily: fonts.interRegular, color: colors.brandTint },
  availableValue: { fontSize: 36, fontFamily: fonts.manropeExtraBold, color: colors.onAction, marginVertical: 4, letterSpacing: -0.5 },
  walletSubRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  walletSubBox: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 16,
    padding: 12,
  },
  subBoxLabel: { fontSize: 12, color: colors.brandTint, fontFamily: fonts.interSemiBold,},
  subBoxValue: { fontSize: 18, fontFamily: fonts.manropeBold, color: colors.onAction, marginVertical: 2 },
  subBoxMeta: { fontSize: 11, fontFamily: fonts.interRegular, color: '#BBF7D0' },
  cashOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    height: 52,
    borderRadius: 999,
    marginTop: 16,
  },
  cashOutText: { color: colors.brandDeep, fontFamily: fonts.interSemiBold, fontSize: 15 },

  pickupCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: colors.action,
    marginBottom: 16,
  },
  pickupTimeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  pickupStatusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.action },
  pickupTimeText: { fontSize: 12, fontFamily: fonts.interSemiBold, color: colors.action },
  pickupMainRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  truckIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.pendingBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  pickupInfo: { flex: 1 },
  pickupTitle: { fontSize: 16, fontFamily: fonts.manropeBold, color: colors.ink },
  pickupSub: { fontSize: 13, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 2 },
  viewPickupBtn: {
    borderWidth: 1.2,
    borderColor: colors.action,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewPickupText: { color: colors.action, fontFamily: fonts.interSemiBold, fontSize: 15 },

  actionTilesRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  actionTile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  actionTileIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionTileLabel: { fontSize: 12, fontFamily: fonts.interSemiBold, color: colors.ink, textAlign: 'center' },

  howItWorksCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    ...shadows.card,
  },
  sectionHeaderTitle: { fontSize: 16, fontFamily: fonts.manropeBold, color: colors.ink, marginBottom: 14 },
  howStepRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  howBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  howBadgeText: { fontSize: 12, fontFamily: fonts.interSemiBold, color: colors.action },
  howInfo: { flex: 1 },
  howTitle: { fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.ink },
  howSub: { fontSize: 13, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 1 },

  demandBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    ...shadows.card,
  },
  demandIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  demandInfo: { flex: 1 },
  demandTitle: { fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.ink },
  demandSub: { fontSize: 13, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 2 },

  milestoneTile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brandTint,
    borderRadius: 16,
    padding: 14,
    marginBottom: 18,
    gap: 12,
  },
  milestoneLeaf: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  milestoneInfo: { flex: 1 },
  milestoneTitle: { fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.action },
  milestoneSub: { fontSize: 13, fontFamily: fonts.interRegular, color: colors.action, marginTop: 1 },

  activitySection: { marginBottom: 20 },
  activityHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  activityTitle: { fontSize: 16, fontFamily: fonts.manropeBold, color: colors.ink },
  seeAllText: { fontSize: 13, fontFamily: fonts.interSemiBold, color: colors.action },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 16,
    marginBottom: 8,
    ...shadows.card,
  },
  activityIconCircleGreen: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  activityIconCircleBlue: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  activityInfo: { flex: 1 },
  activityName: { fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.ink },
  activityDate: { fontSize: 13, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 2 },
  activityAmountPositive: { fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.action },
  activityAmountNegative: { fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.ink },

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
  minaOnlineDot: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.action,
    borderWidth: 2,
    borderColor: colors.surface,
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  minaPopupCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 14,
    elevation: 8,
  },
  minaPopupHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  minaPopupAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  minaPopupTitle: { fontSize: 18, fontFamily: fonts.manropeBold, color: colors.ink },
  minaPopupDesc: { fontSize: 15, fontFamily: fonts.interRegular, color: colors.inkMuted, lineHeight: 20, marginBottom: 20 },
  minaPopupActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  minaNotNowBtn: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 16 },
  minaNotNowText: { fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.inkMuted },
  minaTryItBtn: {
    backgroundColor: colors.action,
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 16,
  },
  minaTryItText: { fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.onAction },

  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 64,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  navItem: { alignItems: 'center', justifyContent: 'center' },
  navItemText: { fontSize: 11, fontFamily: fonts.interSemiBold, color: colors.disabled, marginTop: 3 },
  navItemTextActive: { color: colors.action },
});
