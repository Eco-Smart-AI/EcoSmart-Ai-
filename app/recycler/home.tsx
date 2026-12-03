import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Image,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  MapPin,
  Wallet,
  Lock,
  Check,
  Navigation,
  ChevronRight,
  Inbox,
  Sparkles,
} from 'lucide-react-native';
import { RecyclerBottomNavBar } from '../../components/common/RecyclerBottomNavBar';
import { colors, fonts, shadows } from '@/theme';
import { WalletCard } from '@/components/common/WalletCard';
import { TopGreenWave } from '@/components/common/TopGreenWave';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { useProfile, firstName } from '@/utils/auth';
import {
  useLive,
  fetchMyPickups,
  fetchOpenPickups,
  materialText,
  naira,
  STATUS_LABEL,
  RECYCLER_STATUS_LABEL,
  type MyPickup,
} from '@/utils/pickups';
import {
  fetchMyRecyclerProfile,
  saveMyRecyclerProfile,
  isSetupComplete,
} from '@/utils/recyclers';
import { showToast } from '@/utils/toast';
import { when } from '@/utils/admin';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};
const ACTIVE = ['accepted', 'en_route', 'weighed'];
const STEP_INDEX: Record<string, number> = { accepted: 1, en_route: 2, weighed: 4 };
type RecyclerHomeDemoMode = 'busy_day' | 'first_day' | 'meet_mina';

export default function RecyclerHomeScreen() {
  const router = useRouter();

  const [demoMode, setDemoMode] = useState<RecyclerHomeDemoMode>('busy_day');
  const [isOpen, setIsOpen] = useState(true);
  const [minaPopupVisible, setMinaPopupVisible] = useState(false);

  // ---------- Real account ----------
  const live = !SHOW_DEMO_TOOLS;
  const { profile } = useProfile();
  // Google accounts that haven't added a phone number yet finish setting up first.
  useEffect(() => {
    if (!SHOW_DEMO_TOOLS && profile && !profile.phone && profile.role !== 'admin') {
      router.replace('/complete-profile' as any);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);
  const biz = useLive(fetchMyRecyclerProfile, 30000, live);
  const mine = useLive(fetchMyPickups, 10000, live);
  const approved = biz.data?.verification_status === 'approved';
  const open = useLive(fetchOpenPickups, 15000, live && approved);
  const setupDone = isSetupComplete(biz.data);
  useEffect(() => {
    if (live && biz.data) setIsOpen(biz.data.taking_pickups_now !== false);
  }, [live, biz.data]);
  const toggleOpen = async () => {
    const next = !isOpen;
    setIsOpen(next);
    if (!live) return;
    const r = await saveMyRecyclerProfile({ taking_pickups_now: next });
    if (!r.ok) {
      setIsOpen(!next);
      showToast(r.message);
    } else {
      showToast(next ? 'You’re open. Households can find you.' : 'You’re closed. You won’t get new requests.');
      biz.refresh();
    }
  };
  const stats = useMemo(() => {
    const list = mine.data || [];
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const doneThisMonth = list.filter(
      (p) => p.status === 'completed' && new Date(p.updated_at) >= monthStart
    );
    return {
      active: list.filter((p) => ACTIVE.includes(p.status)),
      paidMonth: doneThisMonth.reduce((n, p) => n + (p.final_payout_naira || 0), 0),
      doneMonth: doneThisMonth.length,
      doneAll: list.filter((p) => p.status === 'completed').length,
    };
  }, [mine.data]);
  const current: MyPickup | undefined = stats.active[0];
  const areaText =
    biz.data?.covered_areas?.slice(0, 2).join(', ') || profile?.area || 'Abuja';

  const handleSelectMode = (mode: RecyclerHomeDemoMode) => {
    setDemoMode(mode);
    setMinaPopupVisible(mode === 'meet_mina');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Figma BrandHeader "Main": logo + bell, no back button */}
      <View style={styles.topHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <TouchableOpacity
            style={styles.brandRow}
            onPress={() => router.push('/choose-account' as any)}
            activeOpacity={0.8}
          >
            <Image
              source={require('../../assets/images/logo.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.bellBtn}
          onPress={() => router.push('/recycler/notifications' as any)}
          activeOpacity={0.7}
        >
          <Bell size={21} color={colors.ink} strokeWidth={2} />
          {!live && demoMode === 'busy_day' && <View style={styles.bellRedDot} />}
        </TouchableOpacity>
      </View>

      {/* 22px Light Green Wave Strip */}
      <View style={styles.waveStrip} pointerEvents="none">
        <TopGreenWave />
      </View>

      {/* Demo State Switcher (Screens · 01 · Home.png) */}
      {SHOW_DEMO_TOOLS && (
        <View style={styles.demoBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.demoScroll}
          >
            <Text style={styles.demoBarLabel}>Recycler 01:</Text>
            {(
              [
                { key: 'busy_day', label: 'Busy day' },
                { key: 'first_day', label: 'First day live' },
                { key: 'meet_mina', label: 'Meet Mina' },
              ] as const
            ).map((item) => (
              <TouchableOpacity
                key={item.key}
                style={[styles.demoPill, demoMode === item.key && styles.demoPillActive]}
                onPress={() => handleSelectMode(item.key)}
              >
                <Text
                  style={[
                    styles.demoPillText,
                    demoMode === item.key && styles.demoPillTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.demoPill}
              onPress={() => router.push('/recycler/verification' as any)}
            >
              <Text style={styles.demoPillText}>02 Verification →</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.demoPill}
              onPress={() => router.push('/recycler/setup' as any)}
            >
              <Text style={styles.demoPillText}>03 Setup →</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.demoPill}
              onPress={() => router.push('/recycler/requests' as any)}
            >
              <Text style={styles.demoPillText}>06 Requests →</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.demoPill}
              onPress={() => router.push('/recycler/pickup' as any)}
            >
              <Text style={styles.demoPillText}>04 Pickup →</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.demoPill}
              onPress={() => router.push('/recycler/pickup-what-ifs' as any)}
            >
              <Text style={styles.demoPillText}>05 What-ifs →</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.demoPill}
              onPress={() => router.push('/recycler/drop-offs' as any)}
            >
              <Text style={styles.demoPillText}>07 Drop-offs →</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.demoPill}
              onPress={() => router.push('/recycler/analytics' as any)}
            >
              <Text style={styles.demoPillText}>07 Analytics →</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.demoPill}
              onPress={() => router.push('/recycler/listings' as any)}
            >
              <Text style={styles.demoPillText}>08 Listings →</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.demoPill}
              onPress={() => router.push('/recycler/wallet' as any)}
            >
              <Text style={styles.demoPillText}>09 Wallet →</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.demoPill}
              onPress={() => router.push('/recycler/profile' as any)}
            >
              <Text style={styles.demoPillText}>10 Profile →</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.demoPill}
              onPress={() => router.push('/recycler/system-states' as any)}
            >
              <Text style={styles.demoPillText}>11 System States →</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.demoPill}
              onPress={() => router.push('/recycler/mina' as any)}
            >
              <Text style={styles.demoPillText}>12 Ask Mina →</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Greeting + Open/Closed Toggle Pill */}
        <View style={styles.greetingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greetingTitle}>
              {live
                ? `${greeting()}${firstName(profile) ? ', ' + firstName(profile) : ''}`
                : demoMode === 'busy_day'
                ? 'Good morning, Musa'
                : 'Welcome, Musa'}
            </Text>
            <View style={styles.locationRow}>
              <MapPin size={13} color={colors.inkMuted} />
              <Text style={styles.locationText}>{live ? `${areaText}, Abuja` : 'Kubwa, Abuja'}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.openTogglePill}
            onPress={toggleOpen}
            activeOpacity={0.8}
          >
            <Text style={styles.openToggleLabel}>{isOpen ? 'Open' : 'Closed'}</Text>
            <View style={[styles.switchTrack, isOpen && styles.switchTrackOn]}>
              <View style={[styles.switchThumb, isOpen && styles.switchThumbOn]} />
            </View>
          </TouchableOpacity>
        </View>

        {live ? (
          <>
            {!biz.loading && !setupDone ? (
              <View style={styles.topUpPromptCard}>
                <View style={styles.topUpTopRow}>
                  <View style={styles.amberWalletCircle}>
                    <Sparkles size={18} color={colors.pendingText} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.topUpTitle}>Set up your business</Text>
                    <Text style={styles.topUpSub}>
                      Tell households what you buy, your prices and where you work. It takes about 3 minutes.
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.continuePickupBtn}
                  onPress={() => router.push('/recycler/setup' as any)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.continuePickupBtnText}>Set up my business</Text>
                </TouchableOpacity>
              </View>
            ) : !biz.loading && !approved ? (
              <View style={styles.topUpPromptCard}>
                <View style={styles.topUpTopRow}>
                  <View style={styles.amberWalletCircle}>
                    <Lock size={18} color={colors.pendingText} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.topUpTitle}>
                      {biz.data?.verification_status === 'rejected'
                        ? 'EcoSmart couldn’t approve you yet'
                        : 'Waiting for EcoSmart approval'}
                    </Text>
                    <Text style={styles.topUpSub}>
                      {biz.data?.verification_note ||
                        'Your business profile is saved. Once EcoSmart checks your details, households can find you and you can accept requests.'}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.continuePickupBtn}
                  onPress={() => router.push('/recycler/verification' as any)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.continuePickupBtnText}>Check my verification</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            <WalletCard
              title="This month"
              verified={approved}
              balanceLabel="Paid to households"
              balance={naira(stats.paidMonth)}
              stats={[
                {
                  label: 'Active pickups',
                  value: String(stats.active.length),
                  detail: stats.active.length ? 'In progress now' : 'Nothing in progress',
                },
                {
                  label: 'Pickups done',
                  value: String(stats.doneMonth),
                  detail: `${stats.doneAll} in total`,
                },
              ]}
              onPress={() => router.push('/recycler/wallet' as any)}
              style={{ marginBottom: 16 }}
            />

            {current && (
              <View style={styles.happeningCard}>
                <View style={styles.happeningHeaderRow}>
                  <View style={styles.liveDotRow}>
                    <View style={styles.greenLiveDot} />
                    <Text style={styles.happeningLabel}>Happening now</Text>
                  </View>
                  <Text style={styles.happeningTimeWindow}>{current.scheduled_window || ''}</Text>
                </View>
                <View style={styles.happeningInfoRow}>
                  <View style={styles.navIconCircle}>
                    <Navigation size={16} color={colors.inkMuted} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.happeningTitle}>
                      {RECYCLER_STATUS_LABEL[current.status]} · {current.other_party_name || 'Household'}
                    </Text>
                    <Text style={styles.happeningSub} numberOfLines={2}>
                      {materialText(current)} ·{' '}
                      {current.pickup_type === 'yard_dropoff' ? 'Drop-off at your yard' : current.address}
                    </Text>
                  </View>
                </View>
                <View style={styles.progressSegmentsRow}>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <View
                      key={i}
                      style={[
                        styles.progressSegment,
                        i <= (STEP_INDEX[current.status] || 1) && styles.progressSegmentFilled,
                      ]}
                    />
                  ))}
                </View>
                <TouchableOpacity
                  style={styles.continuePickupBtn}
                  onPress={() => router.push(`/recycler/pickup?id=${current.id}` as any)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.continuePickupBtnText}>Continue pickup</Text>
                </TouchableOpacity>
              </View>
            )}

            {approved && (
              <>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>
                    New requests{open.data?.length ? ` · ${open.data.length}` : ''}
                  </Text>
                  <TouchableOpacity
                    onPress={() => router.push('/recycler/requests' as any)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.seeAllText}>See all</Text>
                  </TouchableOpacity>
                </View>
                {open.data && open.data.length > 0 ? (
                  <View style={styles.requestsCardList}>
                    {open.data.slice(0, 3).map((r, i) => (
                      <React.Fragment key={r.id}>
                        {i > 0 && <View style={styles.requestDivider} />}
                        <TouchableOpacity
                          style={styles.requestRow}
                          onPress={() => router.push('/recycler/requests' as any)}
                          activeOpacity={0.75}
                        >
                          <View style={{ flex: 1 }}>
                            <View style={styles.reqNameRow}>
                              <Text style={styles.reqName}>
                                {r.sent_to_me ? 'Sent to you' : 'Open request'}
                              </Text>
                              <Text style={styles.reqTimeAgo}>{when(r.created_at)}</Text>
                            </View>
                            <View style={styles.reqMetaRow}>
                              <View style={styles.petTag}>
                                <Text style={styles.petTagText}>{materialText(r)}</Text>
                              </View>
                              <Text style={styles.reqLocationText}>
                                {r.area}
                                {r.pickup_type === 'yard_dropoff' ? ' · Drop-off' : ''}
                              </Text>
                            </View>
                          </View>
                          <Text style={styles.reqPriceRange}>~{naira(r.estimated_payout_naira)}</Text>
                          <ChevronRight size={16} color={colors.disabled} />
                        </TouchableOpacity>
                      </React.Fragment>
                    ))}
                  </View>
                ) : (
                  <View style={styles.emptyRequestsCard}>
                    <Inbox size={24} color={colors.inkMuted} />
                    <Text style={styles.emptyRequestsTitle}>
                      {isOpen ? `Requests near ${areaText} will show here` : 'You’re closed'}
                    </Text>
                    <Text style={styles.emptyRequestsSub}>
                      {isOpen
                        ? 'Households can find you now. Fair prices bring more requests.'
                        : 'Turn on “Open” at the top to get new requests.'}
                    </Text>
                  </View>
                )}
              </>
            )}

            <TouchableOpacity
              style={[styles.requestsCardList, { flexDirection: 'row', alignItems: 'center', padding: 14, marginTop: 12 }]}
              onPress={() => router.push('/recycler/setup' as any)}
              activeOpacity={0.75}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.reqName}>Business profile and prices</Text>
                <Text style={styles.reqLocationText}>
                  {setupDone
                    ? `${biz.data?.materials_bought?.length || 0} materials · ${
                        biz.data?.covered_areas?.length || 0
                      } areas`
                    : 'Not set up yet'}
                </Text>
              </View>
              <ChevronRight size={16} color={colors.disabled} />
            </TouchableOpacity>
          </>
        ) : (
        <>
        {/* Figma "WalletCard" */}
        <WalletCard
          verified
          balanceLabel="Available"
          balance={demoMode === 'busy_day' ? '₦1,550' : '₦0'}
          stats={[
            {
              label: 'Set aside',
              value: demoMode === 'busy_day' ? '₦450' : '₦0',
              detail: demoMode === 'busy_day' ? 'Locked for 1 active pickup' : 'Nothing locked',
              held: true,
            },
            {
              label: 'Paid this week',
              value: demoMode === 'busy_day' ? '₦24,800' : '₦0',
              detail: demoMode === 'busy_day' ? 'To 31 households' : 'No pickups yet',
            },
          ]}
          onPress={() => router.push('/recycler/wallet' as any)}
          style={{ marginBottom: 16 }}
        />

        {demoMode === 'busy_day' ? (
          /* ======================================================= */
          /* BUSY DAY MODE: Happening Now + 2 New Requests           */
          /* ======================================================= */
          <>
            {/* Happening Now Card */}
            <View style={styles.happeningCard}>
              <View style={styles.happeningHeaderRow}>
                <View style={styles.liveDotRow}>
                  <View style={styles.greenLiveDot} />
                  <Text style={styles.happeningLabel}>Happening now</Text>
                </View>
                <Text style={styles.happeningTimeWindow}>10:00–11:00</Text>
              </View>

              <View style={styles.happeningInfoRow}>
                <View style={styles.navIconCircle}>
                  <Navigation size={16} color={colors.inkMuted} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.happeningTitle}>On your way to Musa A.</Text>
                  <Text style={styles.happeningSub}>
                    PET ~3 kg · 12 Byazhin Road · 0.6 km
                  </Text>
                </View>
              </View>

              {/* 5-segment progress bar */}
              <View style={styles.progressSegmentsRow}>
                <View style={[styles.progressSegment, styles.progressSegmentFilled]} />
                <View style={[styles.progressSegment, styles.progressSegmentFilled]} />
                <View style={styles.progressSegment} />
                <View style={styles.progressSegment} />
                <View style={styles.progressSegment} />
              </View>

              <TouchableOpacity
                style={styles.continuePickupBtn}
                onPress={() => router.push('/recycler/pickup' as any)}
                activeOpacity={0.85}
              >
                <Text style={styles.continuePickupBtnText}>Continue pickup</Text>
              </TouchableOpacity>
            </View>

            {/* New requests · 2 */}
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>New requests · 2</Text>
              <TouchableOpacity
                onPress={() => router.push('/recycler/requests' as any)}
                activeOpacity={0.7}
              >
                <Text style={styles.seeAllText}>See all</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.requestsCardList}>
              <TouchableOpacity
                style={styles.requestRow}
                onPress={() => router.push('/recycler/requests' as any)}
                activeOpacity={0.75}
              >
                <View style={{ flex: 1 }}>
                  <View style={styles.reqNameRow}>
                    <Text style={styles.reqName}>Halima B.</Text>
                    <Text style={styles.reqTimeAgo}>22 min</Text>
                  </View>
                  <View style={styles.reqMetaRow}>
                    <View style={styles.cardboardTag}>
                      <Text style={styles.cardboardTagText}>Cardboard · ~6 kg</Text>
                    </View>
                    <Text style={styles.reqLocationText}>Dutse · 2.1 km</Text>
                  </View>
                </View>
                <Text style={styles.reqPriceRange}>₦250–₦330</Text>
                <ChevronRight size={16} color={colors.disabled} />
              </TouchableOpacity>

              <View style={styles.requestDivider} />

              <TouchableOpacity
                style={styles.requestRow}
                onPress={() => router.push('/recycler/requests' as any)}
                activeOpacity={0.75}
              >
                <View style={{ flex: 1 }}>
                  <View style={styles.reqNameRow}>
                    <Text style={styles.reqName}>Ibrahim K.</Text>
                    <Text style={styles.reqTimeAgo}>40 min</Text>
                  </View>
                  <View style={styles.reqMetaRow}>
                    <View style={styles.petTag}>
                      <Text style={styles.petTagText}>PET · ~2 kg</Text>
                    </View>
                    <Text style={styles.reqLocationText}>Kubwa · 0.9 km</Text>
                  </View>
                </View>
                <Text style={styles.reqPriceRange}>₦200–₦300</Text>
                <ChevronRight size={16} color={colors.disabled} />
              </TouchableOpacity>
            </View>
          </>
        ) : (
          /* ======================================================= */
          /* FIRST DAY LIVE MODE: Top Up Prompt + Empty Requests     */
          /* ======================================================= */
          <>
            <View style={styles.topUpPromptCard}>
              <View style={styles.topUpTopRow}>
                <View style={styles.amberWalletCircle}>
                  <Wallet size={18} color={colors.pendingText} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.topUpTitle}>Add money to accept pickups</Text>
                  <Text style={styles.topUpSub}>
                    Money is set aside each time you accept, and unused money comes back.
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.continuePickupBtn}
                onPress={() => router.push('/recycler/wallet' as any)}
                activeOpacity={0.85}
              >
                <Text style={styles.continuePickupBtnText}>Top up wallet</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>New requests</Text>
            </View>

            <View style={styles.emptyRequestsCard}>
              <Inbox size={24} color={colors.inkMuted} />
              <Text style={styles.emptyRequestsTitle}>
                Requests near Kubwa will show here
              </Text>
              <Text style={styles.emptyRequestsSub}>
                Households see you because you're live. Fair prices bring more requests.
              </Text>
            </View>
          </>
        )}
        </>
        )}
      </ScrollView>

      {/* Floating Mina AI Helper Button */}
      <TouchableOpacity
        style={styles.minaFab}
        onPress={() => setMinaPopupVisible(true)}
        activeOpacity={0.85}
      >
        <View style={styles.minaAvatarCircle}>
          <Image
            source={require('../../assets/images/mina-avatar.png')}
            style={{ width: 44, height: 44, borderRadius: 22 }}
            resizeMode="cover"
          />
        </View>
      </TouchableOpacity>

      {/* Meet Mina Popup Modal (Frame 3 of Screens · 01 · Home.png) */}
      <Modal
        visible={minaPopupVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMinaPopupVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setMinaPopupVisible(false)}
        >
          <View style={styles.minaModalCard}>
            <View style={styles.minaModalHeader}>
              <View style={styles.minaModalAvatar}>
                <Image
                  source={require('../../assets/images/mina-avatar.png')}
                  style={{ width: 28, height: 28, borderRadius: 14 }}
                  resizeMode="cover"
                />
              </View>
              <Text style={styles.minaModalTitle}>Meet Mina 👋</Text>
            </View>

            <Text style={styles.minaModalDesc}>
              Ask me about requests, prices, payments or getting verified. You can type or speak.
            </Text>

            <View style={styles.minaModalActions}>
              <TouchableOpacity
                style={styles.notNowBtn}
                onPress={() => setMinaPopupVisible(false)}
              >
                <Text style={styles.notNowText}>Not now</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.tryItGreenBtn}
                onPress={() => {
                  setMinaPopupVisible(false);
                  router.push('/recycler/mina' as any);
                }}
              >
                <Text style={styles.tryItGreenText}>Try it</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      <RecyclerBottomNavBar activeTab="home" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
    position: 'relative',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: colors.brandTint,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoImage: {
    width: 125,
    height: 32,
  },
  bellBtn: {
    padding: 6,
    position: 'relative',
  },
  bellRedDot: {
    position: 'absolute',
    top: 5,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.errorText,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  waveStrip: {
    width: '100%',
    height: 10,
    backgroundColor: 'transparent',
  },
  demoBar: {
    backgroundColor: colors.border,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: 7,
  },
  demoScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 6,
  },
  demoBarLabel: {
    fontSize: 11.5,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
    marginRight: 2,
  },
  demoPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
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
    fontFamily: fonts.interSemiBold,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 90,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  greetingTitle: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    letterSpacing: -0.3,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  locationText: {
    fontSize: 12.5,
    color: colors.inkMuted,
    fontFamily: fonts.interMedium,
  },
  openTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 5,
  },
  openToggleLabel: {
    fontSize: 12.5,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  switchTrack: {
    width: 34,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.border,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  switchTrackOn: {
    backgroundColor: colors.action,
  },
  switchThumb: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  switchThumbOn: {
    alignSelf: 'flex-end',
  },
  walletCard: {
    backgroundColor: colors.action,
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    shadowColor: colors.action,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  walletTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  walletTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  walletBrandLabel: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.brandTint,
    letterSpacing: 0.7,
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 12,
  },
  verifiedTagText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  availableCaption: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.brandTint,
  },
  availableAmount: {
    fontSize: 32,
    fontFamily: fonts.manropeExtraBold,
    color: colors.onAction,
    marginVertical: 2,
  },
  walletStatsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  walletStatBox: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.13)',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  statHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statHeaderText: {
    fontSize: 11.5,
    fontFamily: fonts.interSemiBold,
    color: colors.brandTint,
  },
  statAmount: {
    fontSize: 17,
    fontFamily: fonts.manropeBold,
    color: colors.onAction,
    marginVertical: 3,
  },
  statSubText: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.brandTint,
  },
  happeningCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: colors.action,
    marginBottom: 18,
  },
  happeningHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  liveDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  greenLiveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.action,
  },
  happeningLabel: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  happeningTimeWindow: {
    fontSize: 12,
    color: colors.inkMuted,
    fontFamily: fonts.interSemiBold,
  },
  happeningInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  navIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  happeningTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  happeningSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  progressSegmentsRow: {
    flexDirection: 'row',
    gap: 5,
    marginBottom: 14,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  progressSegmentFilled: {
    backgroundColor: colors.action,
  },
  continuePickupBtn: {
    backgroundColor: colors.action,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continuePickupBtnText: {
    color: colors.onAction,
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  seeAllText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  requestsCardList: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    ...shadows.card,
  },
  requestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 10,
  },
  requestDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  reqNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  reqName: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  reqTimeAgo: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
  },
  reqMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardboardTag: {
    backgroundColor: colors.pendingBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  cardboardTagText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.pendingText,
  },
  petTag: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  petTagText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.focus,
  },
  reqLocationText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  reqPriceRange: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  topUpPromptCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 18,
    ...shadows.card,
  },
  topUpTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  amberWalletCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.pendingBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topUpTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 2,
  },
  topUpSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 17,
  },
  emptyRequestsCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    ...shadows.card,
  },
  emptyRequestsTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginTop: 10,
    marginBottom: 4,
    textAlign: 'center',
  },
  emptyRequestsSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  minaFab: {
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
  minaAvatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 30, 18, 0.35)',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    paddingHorizontal: 18,
    paddingBottom: 145,
  },
  minaModalCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 18,
    width: 290,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 8,
  },
  minaModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  minaModalAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  minaModalTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  minaModalDesc: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 18,
    marginBottom: 14,
  },
  minaModalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 12,
  },
  notNowBtn: {
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  notNowText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  tryItGreenBtn: {
    backgroundColor: colors.action,
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: 16,
  },
  tryItGreenText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
});
