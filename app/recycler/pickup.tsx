import React, { useState, useEffect } from 'react';
import { callAbout } from '@/utils/chat';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Modal,
  SafeAreaView,
  Platform,
  Linking,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  Check,
  Phone,
  MessageSquare,
  Navigation,
  MapPin,
  Camera,
  RefreshCw,
  Clock,
  AlertTriangle,
  Wallet,
  Star,
  ShieldCheck,
  ChevronRight,
  Info,
  Package,
  Sparkles,
  Lock,
} from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import RecyclerBottomNavBar from '../../components/common/RecyclerBottomNavBar';
import { colors, fonts, shadows } from '@/theme';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { showToast } from '@/utils/toast';
import { acceptPickup, fetchMyPickups, fetchOpenPickups, isUuid, materialText, updatePickup, useLive, type MyPickup, type OpenPickup } from '@/utils/pickups';
import { getCurrentGps, updateDriverLocation } from '@/utils/gps';
type PickupStage =
  | 'new_request'
  | 'insufficient_funds'
  | 'accepted'
  | 'on_the_way'
  | 'arrived'
  | 'weigh'
  | 'checking'
  | 'enter_code'
  | 'confirm_pay'
  | 'paid_receipt';

export default function RecyclerPickupScreen() {
  const router = useRouter();

  // Active Stage
  const [stage, setStage] = useState<PickupStage>('new_request');

  // Input states
  const [scaleWeight, setScaleWeight] = useState(SHOW_DEMO_TOOLS ? '3.2' : '');
  const [code, setCode] = useState(['4', '8', '2', '7']);
  const [rating, setRating] = useState(5);
  const [topUpAmount, setTopUpAmount] = useState('250');
  const [paymentMethod, setPaymentMethod] = useState<'bank' | 'ussd' | 'pos'>('bank');

  // Real pickup (?id=… from the Requests tab; signed in, not demo mode)
  const params = useLocalSearchParams();
  const pickupId = typeof params.id === 'string' ? params.id : '';
  const live = !SHOW_DEMO_TOOLS && isUuid(pickupId);
  const feed = useLive(
    async () => {
      const mine = await fetchMyPickups();
      if (mine.ok) {
        const m = mine.data.find((x) => x.id === pickupId);
        if (m) return { ok: true as const, data: { mine: m, open: null as OpenPickup | null } };
      }
      const open = await fetchOpenPickups();
      if (!open.ok) return open;
      return { ok: true as const, data: { mine: null as MyPickup | null, open: open.data.find((x) => x.id === pickupId) || null } };
    },
    5000,
    live
  );
  const mineP = feed.data?.mine || null;
  const openP = feed.data?.open || null;
  const lp = mineP || openP;
  const [busy, setBusy] = useState(false);

  const hhName = live ? mineP?.other_party_name || 'the household' : 'Musa A.';
  const hhInitials = live
    ? mineP?.other_party_name
      ? mineP.other_party_name.split(' ').map((w) => w[0] || '').join('').slice(0, 2).toUpperCase()
      : 'H'
    : 'MA';
  const hhFirst = live ? (mineP?.other_party_name ? mineP.other_party_name.split(' ')[0] : 'the household') : 'Musa';
  const address = live ? mineP?.address || 'Shown after you accept' : '12 Byazhin Road, Kubwa';
  const landmark = live ? mineP?.notes || '' : 'opposite the pharmacy, blue gate';
  const timeWindow = live ? lp?.scheduled_window || 'To agree' : 'Today, morning';
  const area = live ? `${lp?.area || 'Kubwa'}, Abuja` : 'Kubwa, Abuja';
  const estKg = live ? Number(lp?.estimated_weight_kg || 0) : 3;

  // Helper calculations
  const weightNum = parseFloat(scaleWeight) || 0;
  const setAsideAmount = live ? lp?.estimated_payout_naira || 0 : 450;
  const ratePerKg = live && estKg > 0 ? Math.round(setAsideAmount / estKg) : 120;
  // Real pickups: the agreed price per kg × the real weight (the database checks the same rule).
  const calcAmount = live
    ? estKg > 0
      ? Math.round((weightNum * setAsideAmount) / estKg)
      : setAsideAmount
    : Math.min(Math.round(weightNum * ratePerKg), Infinity);
  const [amountOverride, setAmountOverride] = useState('');
  const maxAmount = live ? Math.max(setAsideAmount, calcAmount) : Infinity;
  const finalAmount =
    live && amountOverride !== ''
      ? Math.max(0, Math.min(Math.round(Number(amountOverride) || 0), maxAmount))
      : calcAmount;
  const isYard = live && lp?.pickup_type === 'yard_dropoff';
  // After sending, show what was saved (survives a page reload).
  const shownFinal = live && mineP?.final_payout_naira != null ? mineP.final_payout_naira : finalAmount;
  const shownWeight = live && mineP?.verified_scale_weight_kg ? Number(mineP.verified_scale_weight_kg) : scaleWeight;
  const shownRate =
    live && mineP?.verified_scale_weight_kg
      ? Math.round((mineP.final_payout_naira || 0) / Number(mineP.verified_scale_weight_kg))
      : ratePerKg;
  const hhPronoun = live ? 'they' : 'he';
  const [confirmCancel, setConfirmCancel] = useState(false);
  const cancelPickup = async () => {
    if (!confirmCancel) {
      setConfirmCancel(true);
      setTimeout(() => setConfirmCancel(false), 4000);
      return;
    }
    setBusy(true);
    const r = await updatePickup(pickupId, { status: 'cancelled' });
    setBusy(false);
    if (!r.ok) return showToast(r.message);
    showToast('Pickup cancelled. The household can send a new request.');
    router.replace('/recycler/requests' as any);
  };
  const refundToWallet = Math.max(0, setAsideAmount - finalAmount);

  // Follow the real status
  useEffect(() => {
    if (!live || !feed.data) return;
    if (!mineP && !openP) {
      showToast('This request is no longer available.');
      router.replace('/recycler/requests' as any);
      return;
    }
    if (!mineP) return setStage('new_request');
    const st = mineP.status;
    if (st === 'cancelled') {
      showToast('The household cancelled this pickup.');
      router.replace('/recycler/requests' as any);
    } else if (st === 'accepted') setStage((c) => (c === 'new_request' ? 'accepted' : c));
    else if (st === 'en_route') setStage((c) => (c === 'arrived' || c === 'weigh' ? c : 'on_the_way'));
    else if (st === 'weighed' || st === 'disputed') setStage('checking');
    else if (st === 'completed') setStage('paid_receipt');
  }, [live, feed.data]);

  const accept = async () => {
    if (!live) return setStage('accepted');
    setBusy(true);
    const r = await acceptPickup(pickupId);
    setBusy(false);
    if (!r.ok) return showToast(r.message);
    feed.refresh();
    setStage('accepted');
  };
  const startTrip = async () => {
    if (!live) return setStage('on_the_way');
    setBusy(true);
    const r = await updatePickup(pickupId, { status: 'en_route' });
    setBusy(false);
    if (!r.ok) return showToast(r.message);
    // Push initial GPS fix immediately when starting the trip
    getCurrentGps().then((coords) => {
      if (coords) updateDriverLocation(pickupId, coords);
    });
    feed.refresh();
    setStage('on_the_way');
  };

  // Stream live GPS every ~10 seconds while recycler is en_route
  useEffect(() => {
    if (!live || !isUuid(pickupId) || stage !== 'on_the_way') return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    let lastSent = 0;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now();
        if (now - lastSent < 10_000) return;
        lastSent = now;
        updateDriverLocation(pickupId, {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 8000 }
    );
    return () => {
      try {
        navigator.geolocation.clearWatch(watchId);
      } catch {}
    };
  }, [live, pickupId, stage]);
  const sendWeight = async () => {
    if (!live) return setStage('checking');
    if (!(weightNum > 0)) return showToast('Enter the weight from your scale.');
    if (weightNum > 2000) return showToast('Check the weight. That looks too high.');
    setBusy(true);
    const r = await updatePickup(pickupId, {
      status: 'weighed',
      verified_scale_weight_kg: weightNum,
      final_payout_naira: finalAmount,
    });
    setBusy(false);
    if (!r.ok) return showToast(r.message);
    feed.refresh();
    setStage('checking');
  };

  const stagesList: { id: PickupStage; label: string }[] = [
    { id: 'new_request', label: '1. New Request' },
    { id: 'insufficient_funds', label: '2. Top Up' },
    { id: 'accepted', label: '3. Accepted' },
    { id: 'on_the_way', label: '4. On Way' },
    { id: 'arrived', label: '5. Arrived' },
    { id: 'weigh', label: '6. Weigh' },
    { id: 'checking', label: '7. Checking' },
    { id: 'enter_code', label: '8. Enter Code' },
    { id: 'confirm_pay', label: '9. Confirm Pay' },
    { id: 'paid_receipt', label: '10. Receipt' },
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
          onPress={() => router.push('/recycler/requests' as any)}
          style={styles.headerBackBtn}
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={colors.ink} strokeWidth={2} />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>
            {stage === 'new_request'
              ? 'New request'
              : stage === 'paid_receipt'
              ? 'Pickup complete'
              : `Pickup · ${hhName}`}
          </Text>
        </View>
        <Text style={styles.headerSub}>
          {live ? lp?.request_code || '' : stage === 'new_request' ? '5 min ago' : 'REQ-001'}
        </Text>
      </View>

      {/* Demo Stage Switcher Pill Bar */}
      {SHOW_DEMO_TOOLS && (
        <View style={styles.demoPillsContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.demoPillsScroll}>
            {stagesList.map((st) => (
              <TouchableOpacity
                key={st.id}
                style={[styles.demoPill, stage === st.id && styles.demoPillActive]}
                onPress={() => setStage(st.id)}
              >
                <Text style={[styles.demoPillText, stage === st.id && styles.demoPillTextActive]}>
                  {st.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Stepper (Only visible during active pickup steps) */}
      {stage !== 'new_request' && stage !== 'insufficient_funds' && (
        <View style={styles.stepperContainer}>
          {[
            { key: 'accepted', label: 'Accepted', done: true },
            { key: 'on_the_way', label: isYard ? 'Coming' : 'On the way', done: ['on_the_way', 'arrived', 'weigh', 'checking', 'enter_code', 'confirm_pay', 'paid_receipt'].includes(stage) },
            { key: 'arrived', label: isYard ? 'At yard' : 'Arrived', done: ['arrived', 'weigh', 'checking', 'enter_code', 'confirm_pay', 'paid_receipt'].includes(stage) },
            { key: 'weigh', label: 'Weighed', done: ['weigh', 'checking', 'enter_code', 'confirm_pay', 'paid_receipt'].includes(stage) },
            { key: 'paid', label: 'Paid', done: stage === 'paid_receipt' },
          ].map((step, idx) => (
            <View key={step.key} style={styles.stepItem}>
              <View style={[styles.stepDot, step.done ? styles.stepDotActive : styles.stepDotInactive]}>
                {step.done ? <Check size={10} color={colors.onAction} /> : <View style={styles.stepInnerDot} />}
              </View>
              <Text style={[styles.stepLabel, step.done && styles.stepLabelActive]}>{step.label}</Text>
            </View>
          ))}
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ================= STAGE 1: NEW REQUEST ================= */}
        {stage === 'new_request' && (
          <View style={styles.contentWrap}>
            {/* Figma R-P01 · Household */}
            <View style={styles.userCard}>
              <View style={styles.userAvatar}>
                <Text style={styles.userAvatarText}>{hhInitials}</Text>
              </View>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{live && !mineP ? 'Household near you' : hhName}</Text>
                <Text style={styles.userSubtitle}>
                  {live
                    ? `Household · ${lp?.area || 'Abuja'}${isYard ? ' · Drop-off at your yard' : ' · Home pickup'}`
                    : 'Household · Kubwa · 1.2 km away'}
                </Text>
              </View>
            </View>

            {/* Figma R-P01 · Waste + set aside, one card */}
            <View style={styles.p01Card}>
              <View style={styles.p01WasteRow}>
                <View style={styles.p01Photo}>
                  <Package size={28} color={colors.action} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.p01WasteTitle}>{live && lp ? materialText(lp) : 'PET bottles · ~3 kg'}</Text>
                  <View style={styles.p01AiRow}>
                    <Sparkles size={14} color={colors.action} />
                    <Text style={styles.p01Muted}>{live ? 'Estimated by the household' : 'AI verified · High confidence'}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.p01Divider} />
              <View style={{ gap: 2 }}>
                <View style={styles.p01AiRow}>
                  <Lock size={16} color={colors.inkMuted} />
                  <Text style={styles.p01Muted}>{live ? 'Your offer for this request' : 'Set aside when you accept'}</Text>
                </View>
                <Text style={styles.p01Amount}>₦{setAsideAmount.toLocaleString('en-NG')}</Text>
              </View>
              <View style={styles.p01Tiles}>
                <View style={styles.p01Tile}>
                  <Text style={styles.p01Muted}>Your rate</Text>
                  <Text style={styles.p01TileValue}>₦{ratePerKg} per kg</Text>
                </View>
                <View style={styles.p01Tile}>
                  <Text style={styles.p01Muted}>Estimate for ~{estKg} kg</Text>
                  <Text style={styles.p01TileValue}>~₦{Math.round(estKg * ratePerKg).toLocaleString('en-NG')}</Text>
                </View>
              </View>
              <View style={styles.p01Footnote}>
                <Info size={16} color={colors.inkMuted} />
                <Text style={[styles.p01Muted, { flex: 1 }]}>
                  {live ? 'This estimate is held from your wallet when you accept. You pay for the real weight; unused money comes back to you.' : 'You pay for the real weight. Unused money comes back to you.'}
                </Text>
              </View>
            </View>

            {/* Figma R-P01 · Time — two tiles */}
            <View style={styles.p01Tiles}>
              <View style={styles.p01OutlineTile}>
                <View style={styles.p01AiRow}>
                  <Clock size={16} color={colors.inkMuted} />
                  <Text style={styles.p01Muted}>Pickup time</Text>
                </View>
                <Text style={styles.p01TileValue}>{timeWindow}</Text>
              </View>
              <View style={styles.p01OutlineTile}>
                <View style={styles.p01AiRow}>
                  <MapPin size={16} color={colors.inkMuted} />
                  <Text style={styles.p01Muted}>Area</Text>
                </View>
                <Text style={styles.p01TileValue}>{area}</Text>
              </View>
            </View>

            {/* Figma R-P01 · Note */}
            <View style={styles.p01Note}>
              <Lock size={20} color={colors.action} />
              <Text style={styles.p01NoteText}>The full address and chat open after you accept.</Text>
            </View>

            {/* Figma R-P01 · Footer */}
            <TouchableOpacity style={styles.primaryBtn} onPress={accept} disabled={busy} activeOpacity={0.8}>
              <Text style={styles.primaryBtnText}>{busy ? 'Accepting…' : live ? 'Accept request' : `Accept · set aside ₦${setAsideAmount.toLocaleString('en-NG')}`}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.p01TertiaryBtn}
              onPress={() => router.push('/recycler/requests' as any)}
              activeOpacity={0.7}
            >
              <Text style={styles.p01TertiaryBtnText}>Decline</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= STAGE 2: INSUFFICIENT FUNDS MODAL / SHEET ================= */}
        {stage === 'insufficient_funds' && (
          <View style={styles.contentWrap}>
            <View style={styles.sheetBox}>
              <Text style={styles.sheetTitle}>Add ₦250 to accept</Text>
              <Text style={styles.sheetSub}>
                You have ₦200. This pickup needs ₦450 set aside.
              </Text>

              <View style={styles.holdingBanner}>
                <Clock size={15} color={colors.pendingText} />
                <Text style={styles.holdingBannerText}>
                  We're holding this request for you · <Text style={{ fontFamily: fonts.interSemiBold }}>9:42 left</Text>
                </Text>
              </View>

              {/* Amount Quick Pills */}
              <View style={styles.pillsRow}>
                {['250', '1,000', '5,000'].map((amt) => (
                  <TouchableOpacity
                    key={amt}
                    style={[styles.amtPill, topUpAmount === amt && styles.amtPillActive]}
                    onPress={() => setTopUpAmount(amt)}
                  >
                    <Text style={[styles.amtPillText, topUpAmount === amt && styles.amtPillTextActive]}>
                      {topUpAmount === amt ? '✓ ' : ''}₦{amt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.sectionHeaderLabel}>Pay with</Text>

              {/* Payment Option: Bank */}
              <TouchableOpacity
                style={[styles.payOption, paymentMethod === 'bank' && styles.payOptionActive]}
                onPress={() => setPaymentMethod('bank')}
              >
                <View style={styles.payIconCircle}>
                  <Wallet size={18} color={colors.action} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.payOptionTitle}>Bank transfer</Text>
                  <Text style={styles.payOptionSub}>Instant · to your EcoSmart account number</Text>
                </View>
                <View style={[styles.radioCircle, paymentMethod === 'bank' && styles.radioCircleSelected]}>
                  {paymentMethod === 'bank' && <View style={styles.radioInner} />}
                </View>
              </TouchableOpacity>

              {/* Payment Option: USSD */}
              <TouchableOpacity
                style={[styles.payOption, paymentMethod === 'ussd' && styles.payOptionActive]}
                onPress={() => setPaymentMethod('ussd')}
              >
                <View style={styles.payIconCircle}>
                  <Text style={{ fontFamily: fonts.interSemiBold, color: colors.neutralText }}>#</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.payOptionTitle}>USSD</Text>
                  <Text style={styles.payOptionSub}>Dial a code from your bank</Text>
                </View>
                <View style={[styles.radioCircle, paymentMethod === 'ussd' && styles.radioCircleSelected]}>
                  {paymentMethod === 'ussd' && <View style={styles.radioInner} />}
                </View>
              </TouchableOpacity>

              {/* Payment Option: POS Cash */}
              <TouchableOpacity
                style={[styles.payOption, paymentMethod === 'pos' && styles.payOptionActive]}
                onPress={() => setPaymentMethod('pos')}
              >
                <View style={styles.payIconCircle}>
                  <Text style={{ fontFamily: fonts.interSemiBold, color: colors.neutralText }}>₦</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.payOptionTitle}>Cash at a POS agent</Text>
                  <Text style={styles.payOptionSub}>Give cash, agent tops you up</Text>
                </View>
                <View style={[styles.radioCircle, paymentMethod === 'pos' && styles.radioCircleSelected]}>
                  {paymentMethod === 'pos' && <View style={styles.radioInner} />}
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.primaryBtn, { marginTop: 20 }]}
                onPress={() => setStage('accepted')}
              >
                <Text style={styles.primaryBtnText}>Top up ₦{topUpAmount} and accept</Text>
              </TouchableOpacity>

              <Text style={styles.autoAcceptNote}>
                Once the money arrives, the request is accepted automatically.
              </Text>
            </View>
          </View>
        )}

        {/* ================= STAGE 3: ACCEPTED ================= */}
        {stage === 'accepted' && (
          <View style={styles.contentWrap}>
            {/* Green Notification Banner */}
            <View style={styles.greenBanner}>
              <Check size={18} color={colors.action} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.greenBannerTitle}>Accepted · ₦{setAsideAmount.toLocaleString('en-NG')} offered</Text>
                <Text style={styles.greenBannerSub}>
                  {isYard
                    ? `${hhFirst} will bring it to your yard.`
                    : live
                    ? `${hhFirst} can see you accepted.`
                    : `${hhFirst} can see the money is ready.`}
                </Text>
              </View>
            </View>

            {/* Household Contact Card */}
            <View style={styles.contactCard}>
              <View style={styles.userAvatar}>
                <Text style={styles.userAvatarText}>{hhInitials}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.userName}>{hhName}</Text>
                <Text style={styles.userSubtitle}>{live ? `Household · ${lp?.area || 'Abuja'}` : 'Household · Kubwa'}</Text>
              </View>
              <TouchableOpacity
                style={styles.actionIconBtn}
                onPress={() => router.push((live ? `/recycler/chat?id=${pickupId}` : '/recycler/chat') as any)}
              >
                <MessageSquare size={18} color={colors.action} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionIconBtn, { marginLeft: 8 }]}
                onPress={() => (live ? callAbout(pickupId) : router.push('/recycler/call' as any))}
              >
                <Phone size={18} color={colors.action} />
              </TouchableOpacity>
            </View>

            {/* Drop-off: they come to the yard */}
            {isYard && (
              <View style={styles.addressCard}>
                <View style={styles.pickupTimeBox}>
                  <Clock size={16} color={colors.neutralText} />
                  <Text style={styles.pickupTimeText}>
                    Coming: <Text style={{ fontFamily: fonts.interSemiBold }}>{timeWindow}</Text>
                  </Text>
                </View>
                {!!landmark && <Text style={styles.landmarkText}>Note: {landmark}</Text>}
              </View>
            )}
            {isYard && (
              <>
                <TouchableOpacity style={styles.primaryBtn} onPress={() => setStage('weigh')}>
                  <Text style={styles.primaryBtnText}>They're here · weigh now</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.textLinkBtn} onPress={cancelPickup} disabled={busy}>
                  <Text style={styles.textLinkDanger}>
                    {confirmCancel ? 'Tap again to cancel this drop-off' : "Can't take it? Cancel drop-off"}
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {/* Address & Landmark Card */}
            {!isYard && (<>
            <View style={styles.addressCard}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                <MapPin size={20} color={colors.action} style={{ marginTop: 2 }} />
                <View style={{ marginLeft: 10, flex: 1 }}>
                  <Text style={styles.addressTitle}>{address}</Text>
                  {!!landmark && <Text style={styles.landmarkText}>Landmark: {landmark}</Text>}
                </View>
              </View>

              {/* Map Preview Area */}
              <View style={styles.mapMockWrap}>
                <View style={styles.mapRoadLine} />
                <View style={styles.mapPinBadge}>
                  <MapPin size={16} color={colors.onAction} />
                  <Text style={styles.mapPinText}>{live ? 'Open directions for the route' : '1.2 km · about 8 min'}</Text>
                </View>
              </View>

              <View style={styles.pickupTimeBox}>
                <Clock size={16} color={colors.neutralText} />
                <Text style={styles.pickupTimeText}>Pickup time: <Text style={{ fontFamily: fonts.interSemiBold }}>{live ? timeWindow : 'Today, 10:00–11:00'}</Text></Text>
              </View>
            </View>

            {/* CTA Buttons */}
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={startTrip}
              disabled={busy}
            >
              <Text style={styles.primaryBtnText}>{busy ? 'Saving…' : "I'm on my way"}</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address + ', Abuja'))} style={styles.outlineBtn}>
              <Navigation size={18} color={colors.action} />
              <Text style={styles.outlineBtnText}>Get directions</Text>
            </TouchableOpacity>
            {live && (
              <TouchableOpacity style={styles.textLinkBtn} onPress={cancelPickup} disabled={busy}>
                <Text style={styles.textLinkDanger}>
                  {confirmCancel ? 'Tap again to cancel this pickup' : "Can't make it? Cancel pickup"}
                </Text>
              </TouchableOpacity>
            )}
            </>)}
          </View>
        )}

        {/* ================= STAGE 4: ON THE WAY ================= */}
        {stage === 'on_the_way' && (
          <View style={styles.contentWrap}>
            <View style={styles.wayIconWrap}>
              <Navigation size={32} color={colors.action} />
            </View>
            <Text style={styles.wayTitle}>
              {isYard ? `${hhFirst} is on the way to your yard` : "You're on your way"}
            </Text>
            <Text style={styles.waySub}>
              {isYard
                ? 'Weigh it in front of them when they arrive.'
                : `${hhFirst} has been told. Tap "I've arrived" when you get there.`}
            </Text>

            {/* Distance Preview */}
            <View style={styles.distanceBadge}>
              <MapPin size={18} color={colors.action} />
              <Text style={styles.distanceText}>
                {isYard ? `Coming: ${timeWindow}` : live ? address : '12 Byazhin Road · 0.6 km left'}
              </Text>
            </View>

            {/* Contact Musa */}
            <View style={[styles.contactCard, { marginTop: 16 }]}>
              <View style={styles.userAvatar}>
                <Text style={styles.userAvatarText}>{hhInitials}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.userName}>{hhName}</Text>
                <Text style={styles.userSubtitle}>{live ? `Household · ${lp?.area || 'Abuja'}` : 'Household · Kubwa'}</Text>
              </View>
              <TouchableOpacity
                style={styles.actionIconBtn}
                onPress={() => router.push((live ? `/recycler/chat?id=${pickupId}` : '/recycler/chat') as any)}
              >
                <MessageSquare size={18} color={colors.action} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionIconBtn, { marginLeft: 8 }]}
                onPress={() => (live ? callAbout(pickupId) : router.push('/recycler/call' as any))}
              >
                <Phone size={18} color={colors.action} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 30 }]}
              onPress={() => setStage(isYard ? 'weigh' : 'arrived')}
            >
              <Text style={styles.primaryBtnText}>{isYard ? "They're here · weigh now" : "I've arrived"}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.textLinkBtn}
              onPress={() => (live ? cancelPickup() : router.push('/recycler/pickup-what-ifs' as any))}
              disabled={busy}
            >
              <Text style={styles.textLinkDanger}>
                {confirmCancel ? 'Tap again to cancel' : "Can't make it? Cancel pickup"}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= STAGE 5: ARRIVED ================= */}
        {stage === 'arrived' && (
          <View style={styles.contentWrap}>
            <Text style={styles.arrivedHeading}>You've arrived</Text>
            <Text style={styles.arrivedSub}>
              {live
                ? `Weigh the waste in front of ${hhFirst}, then send the amount to check.`
                : `Weigh the waste in front of ${hhFirst} and take a photo of the scale.`}
            </Text>

            {/* Checklist Guide */}
            <View style={styles.guideCard}>
              <View style={styles.guideItem}>
                <View style={styles.guideNumBadge}>
                  <Text style={styles.guideNumText}>1</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.guideItemTitle}>Weigh the bottles</Text>
                  <Text style={styles.guideItemSub}>Use your scale, in front of {hhFirst}</Text>
                </View>
                <View style={styles.guideRoleBadge}>
                  <Text style={styles.guideRoleText}>You</Text>
                </View>
              </View>

              <View style={styles.guideItem}>
                <View style={styles.guideNumBadge}>
                  <Text style={styles.guideNumText}>2</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.guideItemTitle}>{live ? 'Show them the scale' : 'Photo the scale'}</Text>
                  <Text style={styles.guideItemSub}>
                    {live ? 'Let them read the number too' : 'Make sure the number is easy to read'}
                  </Text>
                </View>
                <View style={styles.guideRoleBadge}>
                  <Text style={styles.guideRoleText}>You</Text>
                </View>
              </View>

              <View style={styles.guideItem}>
                <View style={styles.guideNumBadge}>
                  <Text style={styles.guideNumText}>3</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.guideItemTitle}>{hhFirst} accepts the amount</Text>
                  <Text style={styles.guideItemSub}>
                    {live ? 'They check it on their phone' : 'He checks it on his phone'}
                  </Text>
                </View>
                <View style={[styles.guideRoleBadge, { backgroundColor: colors.canvas }]}>
                  <Text style={[styles.guideRoleText, { color: colors.neutralText }]}>{hhFirst}</Text>
                </View>
              </View>

              <View style={styles.guideItem}>
                <View style={styles.guideNumBadge}>
                  <Text style={styles.guideNumText}>4</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.guideItemTitle}>{live ? `${hhFirst} accepts` : `Enter ${hhFirst}'s code`}</Text>
                  <Text style={styles.guideItemSub}>
                    {live ? 'They tap Accept and the held money pays them. Then take the waste.' : 'This pays him. Then take the bottles.'}
                  </Text>
                </View>
                <View style={styles.guideRoleBadge}>
                  <Text style={styles.guideRoleText}>You</Text>
                </View>
              </View>
            </View>

            {/* Contact Musa */}
            <View style={styles.contactCard}>
              <View style={styles.userAvatar}>
                <Text style={styles.userAvatarText}>{hhInitials}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.userName}>{hhName}</Text>
                <Text style={styles.userSubtitle}>{live ? `Household · ${lp?.area || 'Abuja'}` : 'Household · Kubwa'}</Text>
              </View>
              <TouchableOpacity
                style={styles.actionIconBtn}
                onPress={() => router.push((live ? `/recycler/chat?id=${pickupId}` : '/recycler/chat') as any)}
              >
                <MessageSquare size={18} color={colors.action} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionIconBtn, { marginLeft: 8 }]}
                onPress={() => (live ? callAbout(pickupId) : router.push('/recycler/call' as any))}
              >
                <Phone size={18} color={colors.action} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 24 }]}
              onPress={() => setStage('weigh')}
            >
              <Text style={styles.primaryBtnText}>Weigh the waste</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.textLinkBtn}
              onPress={() => (live ? cancelPickup() : router.push('/recycler/pickup-what-ifs' as any))}
            >
              <Text style={styles.textLinkDanger}>
                {live ? (confirmCancel ? 'Tap again to cancel' : 'Household not here? Cancel') : 'Household not here?'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= STAGE 6: WEIGH THE WASTE ================= */}
        {stage === 'weigh' && (
          <View style={styles.contentWrap}>
            <Text style={styles.arrivedHeading}>Weigh the waste</Text>
            <Text style={styles.arrivedSub}>
              {live ? `Enter what the scale shows. ${hhFirst} checks it on their phone.` : 'Enter what the scale shows and take a photo of it.'}
            </Text>

            {/* Photo Preview Container (demo only until photo upload is wired) */}
            {!live && (
            <View style={styles.scalePhotoBox}>
              <View style={styles.scalePhotoCheck}>
                <Check size={18} color={colors.action} />
                <View style={{ marginLeft: 8 }}>
                  <Text style={styles.scalePhotoTitle}>Scale photo added</Text>
                  <Text style={styles.scalePhotoSub}>Reading is clear</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => showToast('Photo capture is coming soon.')} style={styles.retakeBtn}>
                <RefreshCw size={14} color={colors.action} />
                <Text style={styles.retakeBtnText}>Retake</Text>
              </TouchableOpacity>
            </View>
            )}

            {/* Weight Input */}
            <Text style={styles.inputFieldLabel}>Weight on the scale</Text>
            <View style={styles.weightInputRow}>
              <TextInput
                style={styles.weightTextInput}
                keyboardType="numeric"
                value={scaleWeight}
                onChangeText={setScaleWeight}
                placeholder="0.0"
              />
              <Text style={styles.weightUnit}>kg</Text>
            </View>
            <Text style={styles.inputHelperText}>Type the number the scale shows</Text>

            {/* Amount Calculation Box */}
            <View style={styles.calcBox}>
              <Text style={styles.calcLabel}>Final amount</Text>
              <Text style={styles.calcValue}>₦{finalAmount}</Text>

              <View style={styles.calcDetailRow}>
                <View>
                  <Text style={styles.calcDetailHeader}>Weight</Text>
                  <Text style={styles.calcDetailBody}>{scaleWeight} kg</Text>
                </View>
                <View>
                  <Text style={styles.calcDetailHeader}>Agreed rate</Text>
                  <Text style={styles.calcDetailBody}>₦{ratePerKg} per kg</Text>
                </View>
              </View>

              <View style={styles.priceDivider} />
              <View style={styles.calcRefundRow}>
                <Info size={14} color={colors.inkMuted} />
                <Text style={styles.calcRefundText}>
                  {live
                    ? `Estimate was ~${estKg} kg for ₦${setAsideAmount.toLocaleString('en-NG')}.`
                    : `From ₦450 set aside. ₦${refundToWallet} comes back to you.`}
                </Text>
              </View>
            </View>

            {live ? (
              <View>
                <Text style={styles.inputFieldLabel}>Paying less? (optional)</Text>
                <View style={styles.weightInputRow}>
                  <TextInput
                    style={styles.weightTextInput}
                    keyboardType="numeric"
                    value={amountOverride}
                    onChangeText={(t) => setAmountOverride(t.replace(/[^0-9]/g, ''))}
                    placeholder={`${calcAmount} (leave empty to pay this)`}
                    placeholderTextColor={colors.disabled}
                  />
                  <Text style={styles.weightUnit}>₦</Text>
                </View>
                <Text style={styles.inputHelperText}>
                  For wet or mixed waste. Agree it with {hhFirst} first — they can ask EcoSmart to check.
                </Text>
              </View>
            ) : (
            <TouchableOpacity
              style={styles.rateProposalLink}
              onPress={() => router.push('/recycler/pickup-what-ifs' as any)}
            >
              <Text style={styles.rateProposalLinkText}>
                ✏️ Need a different rate? Propose a new rate
              </Text>
            </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 20 }]}
              onPress={sendWeight}
              disabled={busy}
            >
              <Text style={styles.primaryBtnText}>{busy ? 'Sending…' : `Send to ${hhFirst} to check`}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= STAGE 7: MUSA IS CHECKING ================= */}
        {stage === 'checking' && (
          <View style={styles.contentWrap}>
            <View style={styles.checkingClockWrap}>
              <Clock size={36} color={colors.pendingText} />
            </View>
            <Text style={styles.checkingTitle}>{hhFirst} is checking the amount</Text>
            <Text style={styles.checkingSub}>
              {live
                ? `They see ₦${shownFinal.toLocaleString('en-NG')} on their phone. When they tap Accept, the held money goes to their wallet.`
                : `He sees your scale photo and ₦${finalAmount} on his phone. Ask him to tap Accept.`}
            </Text>

            <View style={styles.summaryCard}>
              <Text style={styles.summarySmallLabel}>Final amount</Text>
              <Text style={styles.summaryBigAmount}>₦{shownFinal.toLocaleString('en-NG')}</Text>

              <View style={styles.calcDetailRow}>
                <View>
                  <Text style={styles.calcDetailHeader}>Weight</Text>
                  <Text style={styles.calcDetailBody}>{shownWeight} kg</Text>
                </View>
                <View>
                  <Text style={styles.calcDetailHeader}>Agreed rate</Text>
                  <Text style={styles.calcDetailBody}>₦{shownRate} per kg</Text>
                </View>
              </View>
              <View style={styles.priceDivider} />
              <Text style={styles.calcRefundText}>
                {live
                  ? `They agreed to about ₦${setAsideAmount.toLocaleString('en-NG')} for ~${estKg} kg.`
                  : `From ₦450 set aside. ₦${refundToWallet} comes back to you.`}
              </Text>
            </View>

            <View style={styles.warningYellowBox}>
              <AlertTriangle size={18} color={colors.pendingText} />
              <Text style={styles.warningYellowText}>
                {live
                  ? `Pay and take the waste only after ${hhFirst} taps Accept.`
                  : `Don't take the waste until ${hhFirst} accepts and gives you his code.`}
              </Text>
            </View>

            {live ? (
              <Text style={[styles.checkingTitle, { fontSize: 14, marginTop: 24, textAlign: 'center' }]}>
                {mineP?.status === 'disputed'
                  ? `${hhFirst} asked EcoSmart to check the amount. We’ll contact you.`
                  : 'This page updates by itself when they accept.'}
              </Text>
            ) : (
            <TouchableOpacity
                style={[styles.primaryBtn, { marginTop: 24 }]}
                onPress={() => setStage('enter_code')}
              >
                <Text style={styles.primaryBtnText}>Enter {hhFirst}'s code</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.textLinkBtn}
              onPress={() =>
                router.push((live ? `/recycler/chat?id=${pickupId}` : '/recycler/pickup-what-ifs') as any)
              }
            >
              <Text style={live ? [styles.textLinkDanger, { color: colors.action }] : styles.textLinkDanger}>
                {live ? `Chat with ${hhFirst}` : "Something's wrong"}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= STAGE 8: ENTER MUSA'S CODE ================= */}
        {stage === 'enter_code' && (
          <View style={styles.contentWrap}>
            <View style={styles.greenBanner}>
              <Check size={18} color={colors.action} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.greenBannerTitle}>{hhFirst} accepted ₦{finalAmount}</Text>
                <Text style={styles.greenBannerSub}>Ask him for his 4-digit code.</Text>
              </View>
            </View>

            <Text style={[styles.arrivedHeading, { marginTop: 20 }]}>Enter {hhFirst}'s code</Text>
            <Text style={styles.arrivedSub}>Only take the waste once the code is entered.</Text>

            {/* 4 Digit OTP Code Blocks */}
            <View style={styles.codeRow}>
              {code.map((digit, i) => (
                <View key={i} style={styles.codeBox}>
                  <Text style={styles.codeDigit}>{digit}</Text>
                </View>
              ))}
            </View>

            <View style={styles.offlineTipRow}>
              <Info size={14} color={colors.inkMuted} />
              <Text style={styles.offlineTipText}>
                No network? Enter the code anyway. We'll send it as soon as you're back online.
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 32 }]}
              onPress={() => setStage('confirm_pay')}
            >
              <Text style={styles.primaryBtnText}>Release ₦{finalAmount} to {hhFirst}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.textLinkBtn}
              onPress={() => router.push('/recycler/pickup-what-ifs' as any)}
            >
              <Text style={styles.textLinkDanger}>Something's wrong</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= STAGE 9: CONFIRMATION MODAL ================= */}
        {stage === 'confirm_pay' && (
          <View style={styles.contentWrap}>
            <View style={styles.modalSimBox}>
              <View style={styles.modalIconWrap}>
                <Wallet size={28} color={colors.action} />
              </View>
              <Text style={styles.modalTitle}>Release ₦{finalAmount} to {hhFirst}?</Text>

              <View style={styles.modalBreakdown}>
                <View style={styles.modalRow}>
                  <Text style={styles.modalRowLeft}>{scaleWeight} kg PET × ₦{ratePerKg}/kg</Text>
                  <Text style={styles.modalRowRight}>₦{finalAmount}</Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={styles.modalRowLeft}>Returns to your wallet</Text>
                  <Text style={styles.modalRowRight}>₦{refundToWallet}</Text>
                </View>
              </View>

              <Text style={styles.modalUndone}>This can't be undone.</Text>

              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => setStage('paid_receipt')}
              >
                <Text style={styles.primaryBtnText}>Confirm and pay</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => setStage('enter_code')}
              >
                <Text style={styles.secondaryBtnText}>Go back</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ================= STAGE 10: PAID & RECEIPT ================= */}
        {stage === 'paid_receipt' && (
          <View style={styles.contentWrap}>
            <View style={styles.receiptSuccessCircle}>
              <Check size={36} color={colors.action} />
            </View>
            <Text style={styles.receiptTitle}>₦{finalAmount} paid to {hhFirst}</Text>
            <Text style={styles.receiptSub}>
              Pickup complete · {scaleWeight} kg PET · Today, 10:24
            </Text>

            {/* Wallet summary card */}
            <View style={styles.receiptWalletBox}>
              <View style={styles.walletStatRow}>
                <View>
                  <Text style={styles.walletStatLabel}>Returned to you</Text>
                  <Text style={styles.walletStatGreen}>+₦{refundToWallet}</Text>
                </View>
                <View>
                  <Text style={styles.walletStatLabel}>Wallet now</Text>
                  <Text style={styles.walletStatBody}>₦{refundToWallet + 200}</Text>
                </View>
              </View>
              <View style={styles.priceDivider} />
              <Text style={styles.walletExplainText}>
                From ₦{setAsideAmount} set aside: ₦{finalAmount} to {hhFirst}, ₦{refundToWallet} back to you.
              </Text>
            </View>

            {/* 5-star rating */}
            <View style={styles.reviewBox}>
              <Text style={styles.reviewPrompt}>How was the pickup with {hhFirst}?</Text>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((starIdx) => (
                  <TouchableOpacity
                    key={starIdx}
                    onPress={() => setRating(starIdx)}
                    style={{ padding: 4 }}
                  >
                    <Star
                      size={28}
                      color={starIdx <= rating ? colors.rating : colors.border}
                      fill={starIdx <= rating ? colors.rating : 'none'}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 24 }]}
              onPress={() => router.push('/recycler/requests' as any)}
            >
              <Text style={styles.primaryBtnText}>Back to requests</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Recycler 5-tab Bottom Navigation */}
      <RecyclerBottomNavBar activeTab="Requests" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  /* Figma R-P01 · New request */
  p01Card: { gap: 16, padding: 16, borderRadius: 16, backgroundColor: colors.surface, ...shadows.card },
  p01WasteRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  p01Photo: {
    width: 64,
    height: 64,
    borderRadius: 8,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  p01WasteTitle: { fontFamily: fonts.manropeBold, fontSize: 18, lineHeight: 24, color: colors.ink },
  p01AiRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  p01Muted: { fontFamily: fonts.interRegular, fontSize: 13, lineHeight: 18, color: colors.inkMuted },
  p01Divider: { height: 1, backgroundColor: colors.border },
  p01Amount: { fontFamily: fonts.manropeBold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5, color: colors.ink },
  p01Tiles: { flexDirection: 'row', gap: 8 },
  p01Tile: { flex: 1, gap: 4, padding: 12, borderRadius: 12, backgroundColor: colors.surfaceSunken },
  p01OutlineTile: {
    flex: 1,
    gap: 4,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  p01TileValue: { fontFamily: fonts.interSemiBold, fontSize: 15, lineHeight: 22, color: colors.ink },
  p01Footnote: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  p01Note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.brandWash,
  },
  p01NoteText: { flex: 1, fontFamily: fonts.interRegular, fontSize: 13, lineHeight: 18, color: colors.ink },
  p01TertiaryBtn: { height: 52, alignItems: 'center', justifyContent: 'center' },
  p01TertiaryBtnText: { fontFamily: fonts.interSemiBold, fontSize: 16, lineHeight: 24, color: colors.action },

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
  headerBackBtn: {
    padding: 6,
  },
  headerTitleWrap: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    fontFamily: fonts.interSemiBold,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  headerSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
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
  demoPillsContainer: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.canvas,
    paddingVertical: 8,
  },
  demoPillsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  demoPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.canvas,
  },
  demoPillActive: {
    backgroundColor: colors.action,
  },
  demoPillText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  demoPillTextActive: {
    color: colors.onAction,
  },
  stepperContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  stepItem: {
    alignItems: 'center',
  },
  stepDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: {
    backgroundColor: colors.action,
  },
  stepDotInactive: {
    backgroundColor: colors.border,
  },
  stepInnerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.disabled,
  },
  stepLabel: {
    fontSize: 11,
    color: colors.disabled,
    marginTop: 4,
    fontFamily: fonts.interMedium,
  },
  stepLabelActive: {
    color: colors.action,
    fontFamily: fonts.interSemiBold,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  contentWrap: {
    gap: 16,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 12,
    ...shadows.card,
  },
  userAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  userInfo: {
    marginLeft: 12,
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  userSubtitle: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  materialCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 12,
    ...shadows.card,
  },
  matIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  matIconEmoji: {
    fontSize: 20,
    fontFamily: fonts.interRegular,
  },
  matTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  aiTag: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  aiTagText: {
    fontSize: 12,
    color: colors.action,
    fontFamily: fonts.interSemiBold,
  },
  priceCard: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 12,
    ...shadows.card,
  },
  priceSubLabel: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  priceMainText: {
    fontSize: 32,
    fontFamily: fonts.manropeExtraBold,
    color: colors.ink,
    marginTop: 4,
    marginBottom: 12,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  priceDetailText: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  priceDetailValue: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  priceDivider: {
    height: 1,
    backgroundColor: colors.canvas,
    marginVertical: 10,
  },
  priceNoticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  priceNoticeText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    flex: 1,
  },
  metaCard: {
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 12,
    ...shadows.card,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  metaText: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.neutralText,
  },
  metaBold: {
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  privacyNote: {
    backgroundColor: colors.surfaceSunken,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  privacyNoteText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  primaryBtn: {
    backgroundColor: colors.action,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  primaryBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  secondaryBtn: {
    backgroundColor: colors.brandTint,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  declineBtn: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  declineBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.errorText,
  },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.action,
    paddingVertical: 14,
    borderRadius: 12,
  },
  outlineBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  sheetBox: {
    backgroundColor: colors.surface,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sheetTitle: {
    fontSize: 20,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  sheetSub: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 4,
  },
  holdingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.pendingBg,
    padding: 10,
    borderRadius: 8,
    marginTop: 12,
    gap: 8,
  },
  holdingBannerText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.pendingText,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  amtPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: colors.surfaceSunken,
  },
  amtPillActive: {
    borderColor: colors.action,
    backgroundColor: colors.brandTint,
  },
  amtPillText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  amtPillTextActive: {
    color: colors.action,
    fontFamily: fonts.interSemiBold,
  },
  sectionHeaderLabel: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginTop: 18,
    marginBottom: 8,
  },
  payOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginBottom: 8,
  },
  payOptionActive: {
    borderColor: colors.action,
    backgroundColor: colors.surfaceSunken,
  },
  payIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payOptionTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  payOptionSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleSelected: {
    borderColor: colors.action,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.action,
  },
  autoAcceptNote: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
    textAlign: 'center',
    marginTop: 12,
  },
  greenBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brandTint,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  greenBannerTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  greenBannerSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.action,
    marginTop: 2,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: 12,
    ...shadows.card,
  },
  actionIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressCard: {
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 12,
    ...shadows.card,
  },
  addressTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  landmarkText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  mapMockWrap: {
    height: 110,
    backgroundColor: colors.border,
    borderRadius: 8,
    marginTop: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  mapRoadLine: {
    position: 'absolute',
    width: '120%',
    height: 4,
    backgroundColor: colors.disabled,
    transform: [{ rotate: '-15deg' }],
  },
  mapPinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.action,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  mapPinText: {
    color: colors.onAction,
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
  },
  pickupTimeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.canvas,
  },
  pickupTimeText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.neutralText,
  },
  wayIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 16,
  },
  wayTitle: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    textAlign: 'center',
    marginTop: 12,
  },
  waySub: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 16,
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.canvas,
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  distanceText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  textLinkBtn: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  textLinkDanger: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.errorText,
  },
  arrivedHeading: {
    fontSize: 20,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  arrivedSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  guideCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    ...shadows.card,
  },
  guideItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.canvas,
  },
  guideNumBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideNumText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  guideItemTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  guideItemSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 1,
  },
  guideRoleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: colors.brandTint,
  },
  guideRoleText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  scalePhotoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.brandTint,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  scalePhotoCheck: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scalePhotoTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  scalePhotoSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.action,
  },
  retakeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.action,
  },
  retakeBtnText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  inputFieldLabel: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginTop: 8,
  },
  weightInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.action,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  weightTextInput: {
    flex: 1,
    fontSize: 28,
    fontFamily: fonts.manropeExtraBold,
    color: colors.ink,
  },
  weightUnit: {
    fontSize: 20,
    fontFamily: fonts.manropeBold,
    color: colors.inkMuted,
  },
  inputHelperText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  calcBox: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  calcLabel: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  calcValue: {
    fontSize: 28,
    fontFamily: fonts.manropeExtraBold,
    color: colors.action,
    marginTop: 2,
    marginBottom: 10,
  },
  calcDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  calcDetailHeader: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  calcDetailBody: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginTop: 2,
  },
  calcRefundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  calcRefundText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    flex: 1,
  },
  rateProposalLink: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  rateProposalLinkText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  checkingClockWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.pendingBg,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 10,
  },
  checkingTitle: {
    fontSize: 20,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    textAlign: 'center',
    marginTop: 12,
  },
  checkingSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 16,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginTop: 10,
    ...shadows.card,
  },
  summarySmallLabel: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  summaryBigAmount: {
    fontSize: 28,
    fontFamily: fonts.manropeExtraBold,
    color: colors.ink,
    marginTop: 2,
    marginBottom: 8,
  },
  warningYellowBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.pendingBg,
    padding: 14,
    borderRadius: 12,
    gap: 10,
    marginTop: 10,
  },
  warningYellowText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.pendingText,
    flex: 1,
  },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginVertical: 16,
  },
  codeBox: {
    width: 56,
    height: 64,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.action,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeDigit: {
    fontSize: 26,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  offlineTipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceSunken,
    padding: 10,
    borderRadius: 8,
  },
  offlineTipText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    flex: 1,
  },
  modalSimBox: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    marginTop: 20,
    alignItems: 'center',
  },
  modalIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    textAlign: 'center',
  },
  modalBreakdown: {
    width: '100%',
    backgroundColor: colors.surfaceSunken,
    borderRadius: 12,
    padding: 14,
    marginVertical: 16,
  },
  modalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  modalRowLeft: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  modalRowRight: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  modalUndone: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
    marginBottom: 16,
  },
  receiptSuccessCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 10,
  },
  receiptTitle: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    textAlign: 'center',
    marginTop: 12,
  },
  receiptSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  receiptWalletBox: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginTop: 16,
  },
  walletStatRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  walletStatLabel: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  walletStatGreen: {
    fontSize: 18,
    fontFamily: fonts.manropeBold,
    color: colors.action,
    marginTop: 2,
  },
  walletStatBody: {
    fontSize: 18,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginTop: 2,
  },
  walletExplainText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
  },
  reviewBox: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  reviewPrompt: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 10,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 8,
  },
});
