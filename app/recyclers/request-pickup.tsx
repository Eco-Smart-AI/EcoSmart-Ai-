import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  SafeAreaView,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  MapPin,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  WifiOff,
  RotateCcw,
  ArrowRight,
} from 'lucide-react-native';

import { AppHeader } from '../../components/common/AppHeader';
import { BottomNavBar } from '../../components/common/BottomNavBar';
import { LanguageBottomSheet } from '../../components/sheets/LanguageBottomSheet';
import { colors, fonts, shadows } from '@/theme';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { getSelection, setSelection, materialById, useMarketRates } from '@/utils/materials';
import { fetchRecycler } from '@/utils/recyclers';
import { useProfile, saveMyAddress } from '@/utils/auth';
import { MaterialPickerSheet } from '../../components/sheets/MaterialPickerSheet';
import { showToast } from '@/utils/toast';
import { createPickup, fetchMyPickups, isSignedIn, isUuid, updatePickup, useLive } from '@/utils/pickups';
type RequestStep = 'form' | 'send_failed' | 'waiting' | 'match_sent' | 'no_response' | 'accepted';

export default function RequestPickupScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const demo = SHOW_DEMO_TOOLS;
  const recyclerName = (params.name as string) || (demo ? 'Bwari Renew' : 'Recycler');
  const sel0 = getSelection();
  const [materialId, setMaterialId] = useState(
    materialById((params.material as string) || sel0.materialId).id
  );
  const material = materialById(materialId);
  const [weightKg, setWeightKg] = useState(Number(params.weight) || sel0.kg || 3);
  const market = useMarketRates();
  const passedRate = Number(params.rate);
  // The recycler's own price for the first material; market average otherwise.
  const ratePerKg =
    (materialId === materialById((params.material as string) || sel0.materialId).id && passedRate > 0
      ? passedRate
      : market[materialId]?.avg) || (demo ? 150 : 0);
  const estimatedPayout = Math.round(weightKg * ratePerKg);
  const isDropoff = !demo && params.type === 'dropoff' && isUuid(params.id as string);
  const { profile } = useProfile();
  const { data: yard } = useLive(
    () => fetchRecycler(params.id as string),
    60000,
    isDropoff
  );
  const [pickerVisible, setPickerVisible] = useState(false);

  const [address, setAddress] = useState(demo ? '12 Byazhin Road, Kubwa' : '');
  const [landmark, setLandmark] = useState(demo ? 'Blue gate opposite the pharmacy' : '');
  useEffect(() => {
    if (!demo && profile?.address && !address) setAddress(profile.address);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);
  const [day, setDay] = useState<'today' | 'tomorrow'>('today');
  const [timeSlot, setTimeSlot] = useState<'morning' | 'afternoon' | 'evening'>('morning');
  const [step, setStep] = useState<RequestStep>('form');

  const [cancelSheetVisible, setCancelSheetVisible] = useState(false);
  const [langSheetVisible, setLangSheetVisible] = useState(false);

  // Real requests (signed in, not demo mode) are saved in Supabase.
  const [live, setLive] = useState(false);
  const [sending, setSending] = useState(false);
  const [pickupId, setPickupId] = useState<string | null>(null);
  const [requestCode, setRequestCode] = useState('REQ-001');
  const [acceptedBy, setAcceptedBy] = useState<string | null>(null);
  useEffect(() => {
    if (!SHOW_DEMO_TOOLS) isSignedIn().then(setLive);
  }, []);

  // A request sent to "verified recyclers near you" rather than one named recycler.
  const isOpenRequest = live && !isUuid(params.id);
  const shownName = acceptedBy || (isOpenRequest ? 'a verified recycler' : recyclerName);
  const ShownName = shownName.charAt(0).toUpperCase() + shownName.slice(1);

  // While waiting, watch for a recycler to accept.
  const watch = useLive(
    async () => {
      const r = await fetchMyPickups();
      return r.ok ? { ok: true as const, data: r.data.find((x) => x.id === pickupId) || null } : r;
    },
    5000,
    live && !!pickupId && (step === 'waiting' || step === 'match_sent')
  );
  useEffect(() => {
    const p = watch.data;
    if (!p) return;
    if (p.status !== 'pending' && p.status !== 'cancelled') {
      setAcceptedBy(p.other_party_name || null);
      setStep('accepted');
    }
  }, [watch.data]);

  const handleSendRequest = async () => {
    if (SHOW_DEMO_TOOLS) {
      setStep('waiting');
      return;
    }
    if (!live) {
      showToast('Please sign in to request a pickup.');
      router.push('/sign-in' as any);
      return;
    }
    if (!isDropoff && address.trim().length < 6) {
      showToast('Enter your full address so the recycler can find you.');
      return;
    }
    if (!estimatedPayout && !ratePerKg) {
      // Fine: price is agreed at pickup.
    }
    setSending(true);
    const slotLabel = timeSlot === 'morning' ? 'Morning' : timeSlot === 'afternoon' ? 'Afternoon' : 'Evening';
    const area = getSelection().area || profile?.area || 'Kubwa';
    const res = await createPickup({
      recyclerId: params.id as string,
      materialLabel: material.title,
      materialId: material.id,
      pickupType: isDropoff ? 'yard_dropoff' : 'home_pickup',
      weightKg,
      payoutNaira: estimatedPayout,
      address: isDropoff ? yard?.yard_address || 'Their yard' : address,
      area,
      scheduledWindow: `${day === 'today' ? 'Today' : 'Tomorrow'}, ${slotLabel}`,
      notes: landmark,
    });
    if (res.ok && !isDropoff && address.trim() !== (profile?.address || '')) {
      // Remember the address for next time (best effort).
      saveMyAddress(address.trim(), area);
    }
    setSending(false);
    if (!res.ok) {
      setStep('send_failed');
      showToast(res.message);
      return;
    }
    setPickupId(res.data.id);
    setRequestCode(res.data.request_code);
    setStep(isOpenRequest ? 'match_sent' : 'waiting');
  };

  const cancelRequest = async () => {
    setCancelSheetVisible(false);
    if (live && pickupId) {
      const r = await updatePickup(pickupId, { status: 'cancelled' });
      if (!r.ok) return showToast(r.message);
      showToast('Request cancelled.');
      setPickupId(null);
    }
    setStep('form');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        showBack
        title={isDropoff ? 'Drop-off' : 'Request pickup'}
        onOpenLanguage={() => setLangSheetVisible(true)}
      />

      {/* Top Demo State Switcher */}
      {SHOW_DEMO_TOOLS && (
        <View style={styles.demoBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.demoScroll}
          >
            <Text style={styles.demoBarLabel}>Request State:</Text>
            {(
              [
                { key: 'form', label: '04 Form' },
                { key: 'send_failed', label: '6.13 Saved draft' },
                { key: 'waiting', label: 'Waiting' },
                { key: 'match_sent', label: '1.09 Match sent' },
                { key: 'no_response', label: '1.11 No reply' },
                { key: 'accepted', label: 'Accepted' },
              ] as const
            ).map((item) => (
              <TouchableOpacity
                key={item.key}
                style={[styles.demoPill, step === item.key && styles.demoPillActive]}
                onPress={() => setStep(item.key)}
              >
                <Text
                  style={[
                    styles.demoPillText,
                    step === item.key && styles.demoPillTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.demoPill, cancelSheetVisible && styles.demoPillActive]}
              onPress={() => setCancelSheetVisible(true)}
            >
              <Text style={[styles.demoPillText, cancelSheetVisible && styles.demoPillTextActive]}>
                Cancel sheet
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}

      <View style={styles.container}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* ===================================================== */}
          {/* 1. FORM STATE (G-F03) & SEND FAILED BANNER            */}
          {/* ===================================================== */}
          {(step === 'form' || step === 'send_failed') && (
            <View>
              {step === 'send_failed' && (
                <View style={styles.sendFailedBanner}>
                  <View style={styles.sendFailedIconBox}>
                    <WifiOff size={18} color={colors.errorText} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sendFailedTitle}>Couldn't send your request</Text>
                    <Text style={styles.sendFailedSub}>
                      Check your internet connection. Your address and time are saved below.
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.retryPillBtn}
                    onPress={() => setStep('waiting')}
                    activeOpacity={0.8}
                  >
                    <RotateCcw size={13} color={colors.onAction} />
                    <Text style={styles.retryPillBtnText}>Retry</Text>
                  </TouchableOpacity>
                </View>
              )}

              <Text style={styles.screenTitle}>{isDropoff ? 'Drop off at their yard' : 'Request pickup'}</Text>
              <Text style={styles.recyclerSub}>
                {isOpenRequest
                  ? `Sent to every verified recycler who buys ${material.title}`
                  : recyclerName}
              </Text>

              {/* Material Pill */}
              <TouchableOpacity
                style={styles.materialCard}
                disabled={demo}
                onPress={() => setPickerVisible(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.materialText}>
                  {demo ? 'PET bottles' : material.title} · ~{weightKg} kg
                </Text>
                <Text style={[styles.materialMeta, !demo && { color: colors.action }]}>
                  {demo ? 'Verified waste' : 'Change'}
                </Text>
              </TouchableOpacity>

              {/* Drop-off: where to go */}
              {isDropoff && (
                <View style={styles.fieldCard}>
                  <Text style={styles.fieldLabel}>Where to bring it</Text>
                  <View style={styles.addressRow}>
                    <MapPin size={16} color={colors.action} />
                    <Text style={styles.addressText}>{yard?.yard_address || 'Loading…'}</Text>
                  </View>
                  <Text style={styles.addressPrivacyText}>
                    {yard?.opens_at && yard?.closes_at
                      ? `Open ${yard.opens_at} – ${yard.closes_at}`
                      : 'Wait for them to accept before you go.'}
                  </Text>
                  <Text style={styles.inputLabel}>Note for the recycler (optional)</Text>
                  <TextInput
                    style={styles.textInput}
                    value={landmark}
                    onChangeText={setLandmark}
                    placeholder="e.g. I'll come with my brother on a keke"
                    placeholderTextColor={colors.disabled}
                  />
                </View>
              )}

              {/* Address card (live: type your own address) */}
              {!demo && !isDropoff && (
                <View style={styles.fieldCard}>
                  <Text style={styles.fieldLabel}>Pickup address</Text>
                  <View style={[styles.addressRow, { alignItems: 'center' }]}>
                    <MapPin size={16} color={colors.action} />
                    <TextInput
                      style={[styles.textInput, { flex: 1, marginTop: 0 }]}
                      value={address}
                      onChangeText={setAddress}
                      placeholder="House number, street, area"
                      placeholderTextColor={colors.disabled}
                    />
                  </View>
                  <Text style={styles.addressPrivacyText}>
                    Only shown to the recycler after they accept
                  </Text>
                  <Text style={styles.inputLabel}>Landmark (helps them find you)</Text>
                  <TextInput
                    style={styles.textInput}
                    value={landmark}
                    onChangeText={setLandmark}
                    placeholder="e.g. Blue gate opposite the pharmacy"
                    placeholderTextColor={colors.disabled}
                  />
                </View>
              )}

              {demo && (
              <View style={styles.fieldCard}>
                <View style={styles.fieldHeader}>
                  <Text style={styles.fieldLabel}>Pickup address</Text>
                  <TouchableOpacity
                    onPress={() =>
                      setAddress(
                        address.includes('Byazhin')
                          ? 'Phase 4, Gado Nasko Road, Kubwa'
                          : '12 Byazhin Road, Kubwa'
                      )
                    }
                    activeOpacity={0.7}
                  >
                    <Text style={styles.changeActionText}>Change</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.addressRow}>
                  <MapPin size={16} color={colors.action} />
                  <Text style={styles.addressText}>{address}</Text>
                </View>
                <Text style={styles.addressPrivacyText}>
                  Only shown to the recycler after they accept
                </Text>

                {/* Landmark Input */}
                <Text style={styles.inputLabel}>
                  Landmark (helps them find you)
                </Text>
                <TextInput
                  style={styles.textInput}
                  value={landmark}
                  onChangeText={setLandmark}
                  placeholder="e.g. Blue gate opposite the pharmacy"
                  placeholderTextColor={colors.disabled}
                />
              </View>
              )}

              {/* When Selection */}
              <View style={styles.fieldCard}>
                <Text style={styles.fieldLabel}>{isDropoff ? 'When will you come?' : 'When?'}</Text>

                <View style={styles.optionRow}>
                  <TouchableOpacity
                    style={[
                      styles.dayButton,
                      day === 'today' && styles.dayButtonActive,
                    ]}
                    onPress={() => setDay('today')}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dayButtonText,
                        day === 'today' && styles.dayButtonTextActive,
                      ]}
                    >
                      Today
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.dayButton,
                      day === 'tomorrow' && styles.dayButtonActive,
                    ]}
                    onPress={() => setDay('tomorrow')}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dayButtonText,
                        day === 'tomorrow' && styles.dayButtonTextActive,
                      ]}
                    >
                      Tomorrow
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.slotRow}>
                  {(['morning', 'afternoon', 'evening'] as const).map((slot) => {
                    const label =
                      slot === 'morning'
                        ? 'Morning'
                        : slot === 'afternoon'
                        ? 'Afternoon'
                        : 'Evening';
                    const isSelected = timeSlot === slot;
                    return (
                      <TouchableOpacity
                        key={slot}
                        style={[
                          styles.slotButton,
                          isSelected && styles.slotButtonActive,
                        ]}
                        onPress={() => setTimeSlot(slot)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.slotButtonText,
                            isSelected && styles.slotButtonTextActive,
                          ]}
                        >
                          {label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Payout Calculation Box */}
              <View style={styles.payoutCard}>
                <Text style={styles.payoutLabel}>You'll get about</Text>
                <Text style={styles.payoutAmount}>₦{estimatedPayout.toLocaleString()}</Text>
                <Text style={styles.payoutFormula}>
                  ~{weightKg} kg × ₦{ratePerKg} per kg
                  {!demo ? ' · final amount after weighing' : ''}
                </Text>
              </View>

              {/* Mina Promo link */}
              <TouchableOpacity
                style={styles.minaPromoRow}
                activeOpacity={0.7}
                onPress={() => router.push('/mina' as any)}
              >
                <Sparkles size={16} color={colors.action} />
                <Text style={styles.minaPromoText}>
                  Questions about pickups? Ask Mina →
                </Text>
              </TouchableOpacity>

              {/* Send Request Button */}
              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleSendRequest}
                activeOpacity={0.85}
              >
                <Text style={styles.submitBtnText}>
                  {sending ? 'Sending…' : step === 'send_failed' ? 'Try sending again' : 'Send request'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ===================================================== */}
          {/* 2. WAITING STATE (G-F04)                              */}
          {/* ===================================================== */}
          {step === 'waiting' && (
            <View>
              <View style={styles.trackingHeader}>
                <Text style={styles.requestIdText}>Your request {requestCode}</Text>
                <View style={styles.statusBadgeWaiting}>
                  <Clock size={13} color={colors.pendingText} />
                  <Text style={styles.statusBadgeWaitingText}>Waiting for response</Text>
                </View>
              </View>

              <Text style={styles.trackingTitle}>
                Waiting for {shownName}
              </Text>
              <Text style={styles.trackingSub}>
                {demo
                  ? "They usually reply in about 15 minutes. We'll send you an SMS."
                  : 'You can leave this page. We’ll show their reply here and under Requests.'}
              </Text>

              {/* What happens next steps */}
              <View style={styles.stepsCard}>
                <Text style={styles.stepsCardTitle}>What happens next</Text>

                <View style={styles.stepItem}>
                  <View style={styles.stepNumberCircle}>
                    <Text style={styles.stepNumberText}>1</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.stepTitle}>They accept</Text>
                    <Text style={styles.stepDesc}>
                      {demo
                        ? 'Money for your waste is set aside with EcoSmart'
                        : isDropoff
                        ? 'You can chat with them and head to the yard'
                        : 'They see your address and you can chat'}
                    </Text>
                  </View>
                </View>

                <View style={styles.stepItem}>
                  <View style={styles.stepNumberCircle}>
                    <Text style={styles.stepNumberText}>2</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.stepTitle}>
                      {isDropoff ? 'You bring it and they weigh it' : 'They come and weigh it'}
                    </Text>
                    <Text style={styles.stepDesc}>
                      You check the scale and agree the amount
                    </Text>
                  </View>
                </View>

                <View style={styles.stepItem}>
                  <View style={styles.stepNumberCircle}>
                    <Text style={styles.stepNumberText}>3</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.stepTitle}>You get paid</Text>
                    <Text style={styles.stepDesc}>
                      {demo
                        ? 'Into your EcoSmart wallet straight away'
                        : 'They pay you at handover (cash or transfer). You confirm the amount in the app.'}
                    </Text>
                  </View>
                </View>
              </View>

{SHOW_DEMO_TOOLS && (
              <TouchableOpacity
                style={styles.submitBtn}
                onPress={() => setStep('accepted')}
                activeOpacity={0.85}
              >
                <Text style={styles.submitBtnText}>Simulate: Recycler accepts →</Text>
              </TouchableOpacity>
              )}

              {/* Cancel Request Button triggers Confirmation Sheet */}
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setCancelSheetVisible(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelBtnText}>Cancel request</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ===================================================== */}
          {/* 2B. 1.09 Let EcoSmart match me · Sent                 */}
          {/* ===================================================== */}
          {step === 'match_sent' && (
            <View
              style={{
                backgroundColor: colors.brandTint,
                borderRadius: 24,
                paddingVertical: 56,
                paddingHorizontal: 24,
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 460,
              }}
            >
              <View
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: colors.action,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 18,
                }}
              >
                <Sparkles size={28} color={colors.onAction} />
              </View>
              <Text
                style={{
                  fontSize: 21,
                  fontFamily: fonts.manropeBold,
                  color: colors.ink,
                  textAlign: 'center',
                  marginBottom: 8,
                }}
              >
                Finding a recycler for you
              </Text>
              <Text
                style={{
                  fontSize: 13.5,
                  fontFamily: fonts.interRegular,
                  color: colors.neutralText,
                  textAlign: 'center',
                  lineHeight: 20,
                  marginBottom: 16,
                }}
              >
                {live ? `We sent your request to verified recyclers near you. The first to accept takes it.` : `We sent your request to 4 recyclers near you who pick up about ${weightKg} kg. The first to accept takes it.`}
              </Text>
              <Text
                style={{
                  fontSize: 12.5,
                  fontFamily: fonts.interSemiBold,
                  color: colors.action,
                  marginBottom: 32,
                }}
              >
                We'll tell you as soon as one accepts
              </Text>

              {SHOW_DEMO_TOOLS && (
              <TouchableOpacity
                style={{
                  backgroundColor: colors.action,
                  paddingVertical: 13,
                  paddingHorizontal: 24,
                  borderRadius: 24,
                  marginBottom: 14,
                }}
                onPress={() => setStep('accepted')}
              >
                <Text style={{ color: colors.onAction, fontSize: 13.5, fontFamily: fonts.interSemiBold,}}>
                  Simulate: Match found →
                </Text>
              </TouchableOpacity>
              )}

              <TouchableOpacity onPress={() => setStep('form')}>
                <Text
                  style={{
                    fontSize: 13,
                    fontFamily: fonts.interSemiBold,
                    color: colors.action,
                    textDecorationLine: 'underline',
                  }}
                >
                  Withdraw request
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ===================================================== */}
          {/* 3. NO RESPONSE STATE (Household · State · No response)*/}
          {/* ===================================================== */}
          {step === 'no_response' && (
            <View>
              <View style={styles.trackingHeader}>
                <Text style={styles.requestIdText}>Your request {requestCode}</Text>
                <View style={styles.statusBadgeWaiting}>
                  <AlertCircle size={13} color={colors.pendingText} />
                  <Text style={styles.statusBadgeWaitingText}>No response yet</Text>
                </View>
              </View>

              <Text style={styles.trackingTitle}>
                No reply from {shownName}
              </Text>
              <Text style={styles.trackingSub}>
                It's been over an hour. You can let EcoSmart match you with the first available recycler near Kubwa.
              </Text>

              <View style={styles.autoMatchHighlightCard}>
                <View style={styles.autoMatchTopRow}>
                  <View style={styles.sparkleCircle}>
                    <Sparkles size={20} color={colors.action} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.autoMatchTitle}>Let EcoSmart match me</Text>
                    <Text style={styles.autoMatchDesc}>
                      We send your ~{weightKg} kg PET request to 4 verified recyclers near Kubwa. First to accept comes today.
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.autoMatchActionBtn}
                  onPress={() => setStep('accepted')}
                  activeOpacity={0.85}
                >
                  <Text style={styles.autoMatchActionBtnText}>Match me now</Text>
                  <ArrowRight size={16} color={colors.onAction} />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.secondaryChoiceBtn}
                onPress={() => router.push('/recyclers' as any)}
                activeOpacity={0.75}
              >
                <Text style={styles.secondaryChoiceBtnText}>Choose another recycler</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setCancelSheetVisible(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelBtnText}>Cancel request</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ===================================================== */}
          {/* 4. ACCEPTED STATE (G-F05)                             */}
          {/* ===================================================== */}
          {step === 'accepted' && (
            <View>
              <View style={styles.trackingHeader}>
                <Text style={styles.requestIdText}>Your request {requestCode}</Text>
                <View style={styles.statusBadgeAccepted}>
                  <CheckCircle2 size={13} color={colors.action} />
                  <Text style={styles.statusBadgeAcceptedText}>Accepted</Text>
                </View>
              </View>

              {/* Stage Progress Pills */}
              <View style={styles.stageProgressBar}>
                <View style={[styles.stagePill, styles.stagePillActive]}>
                  <Text style={styles.stagePillTextActive}>Accepted</Text>
                </View>
                <View style={styles.stagePill}>
                  <Text style={styles.stagePillText}>On the way</Text>
                </View>
                <View style={styles.stagePill}>
                  <Text style={styles.stagePillText}>Arrived</Text>
                </View>
                <View style={styles.stagePill}>
                  <Text style={styles.stagePillText}>Agreed</Text>
                </View>
                <View style={styles.stagePill}>
                  <Text style={styles.stagePillText}>Paid</Text>
                </View>
              </View>

              <Text style={styles.trackingTitle}>
                {ShownName} accepted!
              </Text>
              <Text style={styles.trackingSub}>
                {live ? `Pickup time: ${watch.data?.scheduled_window || (day === 'today' ? 'Today' : 'Tomorrow')}` : 'Estimated arrival: Today between 9:00 AM – 11:30 AM'}
              </Text>

              {/* Escrow Guarantee Card */}
              <View style={styles.escrowCard}>
                <ShieldCheck size={20} color={colors.action} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.escrowTitle}>{live ? `About ₦${estimatedPayout} for your waste` : `₦${estimatedPayout} reserved`}</Text>
                  <Text style={styles.escrowSub}>
                    {live
                      ? 'The final amount is set when they weigh it in front of you.'
                      : 'Locked in EcoSmart Escrow until pickup verification'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.submitBtn}
                onPress={() => router.push(`/pickup/${pickupId || 'REQ-001'}` as any)}
                activeOpacity={0.85}
              >
                <Text style={styles.submitBtnText}>Track pickup & Handover →</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.homeBtn, { marginTop: 10, backgroundColor: colors.border }]}
                onPress={() => router.push('/home' as any)}
                activeOpacity={0.85}
              >
                <Text style={[styles.homeBtnText, { color: colors.ink }]}>Return to Home</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </View>

      <BottomNavBar activeTab="requests" />

      <MaterialPickerSheet
        visible={pickerVisible}
        materialId={materialId}
        kg={weightKg}
        onClose={() => setPickerVisible(false)}
        onDone={(id, kg) => {
          setMaterialId(id);
          setWeightKg(kg);
          setSelection({ materialId: id, kg });
          setPickerVisible(false);
        }}
      />

      {/* ===================================================== */}
      {/* Cancel Request Confirmation Bottom Sheet              */}
      {/* ===================================================== */}
      <Modal
        visible={cancelSheetVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelSheetVisible(false)}
      >
        <View style={styles.sheetBackdrop}>
          <View style={styles.cancelSheetCard}>
            <View style={styles.sheetHandle} />
            <Text style={styles.cancelSheetTitle}>Cancel this pickup request?</Text>
            <Text style={styles.cancelSheetDesc}>
              {ShownName} hasn't accepted yet, so there is no fee to cancel. Your scanned waste items will stay saved.
            </Text>

            <TouchableOpacity
              style={styles.confirmCancelRedBtn}
              onPress={cancelRequest}
              activeOpacity={0.85}
            >
              <Text style={styles.confirmCancelRedBtnText}>Yes, cancel request</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.keepWaitingBtn}
              onPress={() => setCancelSheetVisible(false)}
              activeOpacity={0.75}
            >
              <Text style={styles.keepWaitingBtnText}>Keep waiting</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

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
    backgroundColor: colors.border,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: 8,
  },
  demoScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 6,
  },
  demoBarLabel: {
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
  sendFailedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.errorBg,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 16,
    padding: 12,
    marginBottom: 16,
  },
  sendFailedIconBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.errorBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendFailedTitle: {
    fontSize: 13.5,
    fontFamily: fonts.interSemiBold,
    color: colors.errorText,
  },
  sendFailedSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.errorText,
    marginTop: 2,
    lineHeight: 16,
  },
  retryPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.errorText,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
  },
  retryPillBtnText: {
    fontSize: 11.5,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  screenTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  recyclerSub: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginBottom: 16,
  },
  materialCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 16,
    marginBottom: 14,
    ...shadows.card,
  },
  materialText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  materialMeta: {
    fontSize: 11,
    color: colors.action,
    fontFamily: fonts.interSemiBold,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  fieldCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  fieldHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  fieldLabel: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  changeActionText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  addressText: {
    fontSize: 13.5,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  addressPrivacyText: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: colors.surfaceSunken,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.ink,
  },
  optionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
    marginBottom: 10,
  },
  dayButton: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  dayButtonActive: {
    borderColor: colors.ink,
    backgroundColor: colors.ink,
  },
  dayButtonText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  dayButtonTextActive: {
    color: colors.onAction,
  },
  slotRow: {
    flexDirection: 'row',
    gap: 8,
  },
  slotButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  slotButtonActive: {
    borderColor: colors.ink,
    backgroundColor: colors.ink,
  },
  slotButtonText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  slotButtonTextActive: {
    color: colors.onAction,
  },
  payoutCard: {
    backgroundColor: colors.brandWash,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#D5E8C8',
    alignItems: 'center',
    marginBottom: 14,
  },
  payoutLabel: {
    fontSize: 12,
    color: colors.action,
    fontFamily: fonts.interSemiBold,
  },
  payoutAmount: {
    fontSize: 32,
    fontFamily: fonts.manropeExtraBold,
    color: colors.action,
    marginVertical: 4,
  },
  payoutFormula: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  minaPromoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 16,
  },
  minaPromoText: {
    fontSize: 12.5,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  submitBtn: {
    backgroundColor: colors.ink,
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    color: colors.onAction,
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
  },
  trackingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  requestIdText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  statusBadgeWaiting: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.pendingBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusBadgeWaitingText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.pendingText,
  },
  statusBadgeAccepted: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusBadgeAcceptedText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  trackingTitle: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 4,
  },
  trackingSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 18,
    marginBottom: 16,
  },
  stepsCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    ...shadows.card,
  },
  stepsCardTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 14,
  },
  stepItem: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  stepNumberCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.brandWash,
    borderWidth: 1,
    borderColor: '#D5E8C8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  stepTitle: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  stepDesc: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  autoMatchHighlightCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#C7E4B2',
    marginBottom: 14,
  },
  autoMatchTopRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  sparkleCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  autoMatchTitle: {
    fontSize: 16,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 4,
  },
  autoMatchDesc: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 18,
  },
  autoMatchActionBtn: {
    backgroundColor: colors.action,
    paddingVertical: 13,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  autoMatchActionBtnText: {
    color: colors.onAction,
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
  },
  secondaryChoiceBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 8,
  },
  secondaryChoiceBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 4,
  },
  cancelBtnText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.errorText,
  },
  stageProgressBar: {
    flexDirection: 'row',
    gap: 4,
    marginVertical: 12,
  },
  stagePill: {
    flex: 1,
    paddingVertical: 6,
    backgroundColor: colors.border,
    borderRadius: 8,
    alignItems: 'center',
  },
  stagePillActive: {
    backgroundColor: colors.action,
  },
  stagePillText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  stagePillTextActive: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  escrowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.brandTint,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    marginBottom: 20,
  },
  escrowTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.brandDeep,
  },
  escrowSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.action,
    marginTop: 2,
  },
  homeBtn: {
    backgroundColor: colors.ink,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  homeBtnText: {
    color: colors.onAction,
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 30, 18, 0.45)',
    justifyContent: 'flex-end',
  },
  cancelSheetCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    paddingBottom: 32,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 16,
  },
  cancelSheetTitle: {
    fontSize: 20,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 8,
  },
  cancelSheetDesc: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 20,
    marginBottom: 20,
  },
  confirmCancelRedBtn: {
    backgroundColor: colors.errorText,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 10,
  },
  confirmCancelRedBtnText: {
    color: colors.onAction,
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
  },
  keepWaitingBtn: {
    backgroundColor: colors.border,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  keepWaitingBtnText: {
    color: colors.ink,
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
  },
});
