import React, { useState } from 'react';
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
import { colors, fonts } from '@/theme';

export default function HomeScreen() {
  const router = useRouter();
  const { t } = useTranslation();

  // Toggle between G-H01 (Pickup in progress) and G-H02 (First visit)
  const [isFirstVisit, setIsFirstVisit] = useState(false);
  const [minaModalVisible, setMinaModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'scan' | 'requests' | 'profile'>('home');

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
        <TouchableOpacity
          style={styles.stateTogglePill}
          onPress={() => setIsFirstVisit(!isFirstVisit)}
          activeOpacity={0.7}
        >
          <Text style={styles.stateToggleText}>
            {isFirstVisit ? 'View: G-H02 (First)' : 'View: G-H01 (Active)'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.bellBtn}
          activeOpacity={0.7}
          onPress={() => router.push('/profile' as any)}
        >
          <Bell size={20} color={colors.ink} />
          <View style={styles.bellDot} />
        </TouchableOpacity>
      </View>

      {/* Small Green Wave Strip directly under topHeader */}
      <TopGreenWave height={22} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* User Greeting and Location */}
        <View style={styles.greetingSection}>
          <Text style={styles.greetingTitle}>
            {isFirstVisit ? t('home.welcome') : t('home.goodMorning')}
          </Text>
          <View style={styles.locationRow}>
            <MapPin size={14} color={colors.inkMuted} />
            <Text style={styles.locationText}>{t('home.location')}</Text>
          </View>
        </View>

        {/* G-H02: First Visit "Start by scanning" Card */}
        {isFirstVisit && (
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

        {/* EcoSmart Wallet Card */}
        <View style={styles.walletCard}>
          <Svg
            style={StyleSheet.absoluteFill}
            width="100%"
            height="100%"
            preserveAspectRatio="none"
          >
            <Defs>
              <LinearGradient id="walletGrad" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor={colors.brandDeep} />
                <Stop offset="100%" stopColor={colors.action} />
              </LinearGradient>
            </Defs>
            <Path
              d="M0,0 L400,0 L400,240 C300,210 100,270 0,240 Z"
              fill="url(#walletGrad)"
            />
          </Svg>

          {/* Wallet Header */}
          <View style={styles.walletHeader}>
            <Wallet size={15} color="#A7D7A9" />
            <Text style={styles.walletTag}>ECOSMART WALLET</Text>
          </View>

          {/* Available balance */}
          <Text style={styles.availableLabel}>
            {isFirstVisit ? 'Your money will show here' : t('home.available')}
          </Text>
          <Text style={styles.availableValue}>
            {isFirstVisit ? '₦0' : '₦1,624'}
          </Text>

          {/* Sub balances row */}
          <View style={styles.walletSubRow}>
            <View style={styles.walletSubBox}>
              <Text style={styles.subBoxLabel}>🔒 {t('home.onHold')}</Text>
              <Text style={styles.subBoxValue}>
                {isFirstVisit ? '₦0' : '₦450'}
              </Text>
              <Text style={styles.subBoxMeta}>
                {isFirstVisit ? t('home.nothingOnHold') : t('home.paidAfterPickup')}
              </Text>
            </View>

            <View style={styles.walletSubBox}>
              <Text style={styles.subBoxLabel}>{t('home.earnedSoFar')}</Text>
              <Text style={styles.subBoxValue}>
                {isFirstVisit ? '₦0' : '₦2,624'}
              </Text>
              <Text style={styles.subBoxMeta}>
                {isFirstVisit ? t('home.sellFirstItem') : t('home.fromPickups')}
              </Text>
            </View>
          </View>

          {/* Cash Out Button (shown when funds available) */}
          {!isFirstVisit && (
            <TouchableOpacity
              style={styles.cashOutBtn}
              activeOpacity={0.85}
              onPress={() => router.push('/wallet' as any)}
            >
              <ArrowUp size={16} color={colors.brandDeep} />
              <Text style={styles.cashOutText}>{t('home.cashOut')}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* G-H01: Active Pickup in Progress Card */}
        {!isFirstVisit && (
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
        {!isFirstVisit && (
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
        {isFirstVisit && (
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
                <Text style={styles.howSub}>Money goes to your EcoSmart wallet</Text>
              </View>
            </View>
          </View>
        )}

        {/* Demand Banner: Buyers want PET near you */}
        <TouchableOpacity
          style={styles.demandBanner}
          activeOpacity={0.8}
          onPress={() => router.push('/wanted' as any)}
        >
          <View style={styles.demandIconBox}>
            <Tag size={18} color={colors.action} />
          </View>
          <View style={styles.demandInfo}>
            <Text style={styles.demandTitle}>Buyers want PET near you</Text>
            <Text style={styles.demandSub}>
              3 recyclers already set money aside · up to ₦150/kg
            </Text>
          </View>
          <ChevronRight size={18} color={colors.disabled} />
        </TouchableOpacity>

        {/* G-H01: Milestone / Weight Recycled Tile */}
        {!isFirstVisit && (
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
        {!isFirstVisit && (
          <View style={styles.activitySection}>
            <View style={styles.activityHeader}>
              <Text style={styles.activityTitle}>{t('home.recentActivity')}</Text>
              <TouchableOpacity activeOpacity={0.7}>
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
  safeArea: { flex: 1, backgroundColor: colors.surface, position: 'relative' },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    zIndex: 10,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center' },
  logoImage: { width: 120, height: 32 },
  floatingMinaAvatar: { width: 54, height: 54, borderRadius: 27 },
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
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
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
  scrollContent: { paddingBottom: 100, paddingHorizontal: 20 },
  greetingSection: { marginTop: 8, marginBottom: 16 },
  greetingTitle: { fontSize: 26, fontFamily: fonts.manropeBold, color: colors.ink, letterSpacing: -0.4 },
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
    height: 44,
    borderRadius: 22,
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
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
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
  howSub: { fontSize: 12, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 1 },

  demandBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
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
  demandSub: { fontSize: 12, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 2 },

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
  milestoneSub: { fontSize: 12, fontFamily: fonts.interRegular, color: colors.action, marginTop: 1 },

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
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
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
  activityDate: { fontSize: 12, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 2 },
  activityAmountPositive: { fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.action },
  activityAmountNegative: { fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.ink },

  floatingMinaBtn: {
    position: 'absolute',
    bottom: 80,
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 6,
    borderWidth: 2,
    borderColor: colors.brandTint,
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
