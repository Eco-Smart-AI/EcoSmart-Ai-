import React, { useState, useEffect } from 'react';
import { callAbout } from '@/utils/chat';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Image,
  Modal,
  TextInput,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  ShieldCheck,
  Star,
  MessageSquare,
  Phone,
  AlertTriangle,
  Wallet,
  Sparkles,
  Scale,
  Maximize2,
  Camera,
  Lock,
  WifiOff,
  X,
  Truck,
  MapPin,
  Info,
} from 'lucide-react-native';

import { PickupStepper, PickupStage } from '../../components/pickup/PickupStepper';
import { BottomNavBar } from '../../components/common/BottomNavBar';
import { AcceptAmountModal } from '../../components/pickup/AcceptAmountModal';
import { DisputeSheet } from '../../components/pickup/DisputeSheet';
import { LiveDriverMap } from '../../components/pickup/LiveDriverMap';
import { colors, fonts, shadows } from '@/theme';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { showToast } from '@/utils/toast';
import { fetchMyPickups, isUuid, openDispute, updatePickup, useLive } from '@/utils/pickups';
import { estimateEtaMinutes, fetchPickupGps, haversineKm, type PickupGpsState } from '@/utils/gps';
type PickupDemoStep =
  | 'g_p01'
  | 'g_p02'
  | 'g_p03'
  | 'g_p04'
  | 'g_p05'
  | '3.04_scale_photo'
  | '3.06_somethings_wrong'
  | '3.08_on_hold'
  | '3.07_code_offline'
  | '3.09_paying_you';

export default function PickupDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const requestId = (params.id as string) || 'REQ-001';

  // ?step=g_p03 etc. opens a step directly (handy for review and links).
  const [currentStep, setCurrentStep] = useState<PickupDemoStep>(
    typeof params.step === 'string' && params.step.length > 0 ? (params.step as PickupDemoStep) : 'g_p01'
  );

  // Modals
  const [acceptModalVisible, setAcceptModalVisible] = useState(false);
  const [disputeSheetVisible, setDisputeSheetVisible] = useState(false);
  const [scalePhotoEnlarged, setScalePhotoEnlarged] = useState(false);
  const [payoutCelebrated, setPayoutCelebrated] = useState(false);

  // 3.06 Something's wrong state
  const [disputeReason, setDisputeReason] = useState<'weight' | 'rate' | 'other'>('weight');
  const [disputeNote, setDisputeNote] = useState(
    "The scale wasn't set to zero before weighing."
  );

  // Real pickup (an id from Supabase, signed in, not demo mode)
  const live = !SHOW_DEMO_TOOLS && isUuid(requestId);
  const pickupFeed = useLive(
    async () => {
      const r = await fetchMyPickups();
      return r.ok ? { ok: true as const, data: r.data.find((x) => x.id === requestId) || null } : r;
    },
    5000,
    live
  );
  const realPickup = pickupFeed.data;
  const isYard = live && realPickup?.pickup_type === 'yard_dropoff';
  const [onMyWaySending, setOnMyWaySending] = useState(false);
  const [pickupGps, setPickupGps] = useState<PickupGpsState | null>(null);

  useEffect(() => {
    if (!live || !isUuid(requestId)) return;
    if (realPickup?.status !== 'accepted' && realPickup?.status !== 'en_route') return;
    let active = true;
    const poll = async () => {
      const gps = await fetchPickupGps(requestId);
      if (active && gps) setPickupGps(gps);
    };
    poll();
    const timer = setInterval(poll, 10_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [live, requestId, realPickup?.status]);

  // Data (sample values in demo mode)
  const recyclerName = live ? realPickup?.other_party_name || 'Your recycler' : 'Kubwa Green Hub';
  const recyclerRating = 4.8;
  const actualWeightKg = live && realPickup?.verified_scale_weight_kg ? Number(realPickup.verified_scale_weight_kg) : 3.2;
  const finalPayout =
    live && realPickup?.final_payout_naira != null ? realPickup.final_payout_naira : Math.round(3.2 * 120); // ₦384
  const agreedRate = actualWeightKg > 0 ? Math.round(finalPayout / actualWeightKg) : 120;
  const verificationCode = '4 8 2 7';

  // Follow the real status: accepted/on the way -> on the way; weighed -> check the amount;
  // completed -> paid; disputed -> on hold.
  useEffect(() => {
    if (!live || !realPickup) return;
    const s = realPickup.status;
    if (s === 'cancelled') {
      showToast('This request was cancelled.');
      router.replace('/requests' as any);
      return;
    }
    const target: PickupDemoStep =
      s === 'weighed' ? 'g_p03' : s === 'completed' ? '3.09_paying_you' : s === 'disputed' ? '3.08_on_hold' : 'g_p01';
    setCurrentStep((cur) => (cur === target || (target === 'g_p03' && (cur === '3.04_scale_photo' || cur === '3.06_somethings_wrong')) ? cur : target));
  }, [live, realPickup?.status]);

  // Map step to stepper stage
  const getStepperStage = (): PickupStage => {
    switch (currentStep) {
      case 'g_p01':
        // Real pickups: "Accepted" until the recycler taps "On my way".
        return live && (realPickup?.status === 'accepted' || realPickup?.status === 'pending')
          ? 'accepted'
          : 'on_the_way';
      case 'g_p02':
      case 'g_p03':
      case 'g_p04':
      case '3.04_scale_photo':
      case '3.06_somethings_wrong':
      case '3.08_on_hold':
        return 'arrived';
      case 'g_p05':
      case '3.07_code_offline':
        return payoutCelebrated ? 'paid' : 'agreed';
      case '3.09_paying_you':
        return 'paid';
      default:
        return 'on_the_way';
    }
  };

  const handleConfirmAcceptance = async () => {
    setAcceptModalVisible(false);
    if (live) {
      // Household accepts the weighed amount: the pickup is done.
      const r = await updatePickup(requestId, { status: 'completed' });
      if (!r.ok) return showToast(r.message);
      setCurrentStep('3.09_paying_you');
      pickupFeed.refresh();
      return;
    }
    setCurrentStep('g_p05');
  };

  // Until live driver updates are wired, the pickup moves on by itself for real
  // users (demo mode keeps the manual buttons instead).
  useEffect(() => {
    if (SHOW_DEMO_TOOLS || live) return;
    const next: Partial<Record<PickupDemoStep, [PickupDemoStep, number]>> = {
      g_p01: ['g_p02', 8000],
      g_p02: ['g_p03', 8000],
      g_p05: ['3.09_paying_you', 10000],
    };
    const n = next[currentStep];
    if (!n) return;
    const t = setTimeout(() => setCurrentStep(n[0]), n[1]);
    return () => clearTimeout(t);
  }, [currentStep, live]);

  const handleSimulatePayment = () => {
    setCurrentStep('3.09_paying_you');
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        currentStep === '3.09_paying_you' && { backgroundColor: colors.brandTint },
      ]}
    >
      <View
        style={[
          styles.container,
          currentStep === '3.09_paying_you' && { backgroundColor: colors.brandTint },
        ]}
      >
        {/* Top White Navigation Bar + Wave Strip (hidden on full-screen 3.09 Paying you) */}
        {currentStep !== '3.09_paying_you' && (
          <>
            <View style={styles.topWhiteNav}>
              <TouchableOpacity
                style={styles.logoRow}
                onPress={() => router.push('/home' as any)}
                activeOpacity={0.8}
              >
                <Image
                  source={require('../../assets/images/logo.png')}
                  style={styles.brandLogo}
                  resizeMode="contain"
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.bellBtn}
                onPress={() => router.push('/profile' as any)}
                activeOpacity={0.7}
              >
                <Bell size={21} color={colors.ink} strokeWidth={2} />
              </TouchableOpacity>
            </View>

          </>
        )}

        {/* Demo Switcher Bar (Screens 08 & 09) */}
        {SHOW_DEMO_TOOLS && (
          <View style={styles.demoBar}>
            <Text style={styles.demoBarLabel}>Screen 08/09:</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.demoScroll}
            >
              {(
                [
                  { key: 'g_p01', label: '08 On the way' },
                  { key: 'g_p02', label: '08 Arrived' },
                  { key: 'g_p03', label: '09 Check amount' },
                  { key: 'g_p04', label: '09 Accept pop-up' },
                  { key: 'g_p05', label: '09 Give code' },
                  { key: '3.04_scale_photo', label: '3.04 Scale photo' },
                  { key: '3.06_somethings_wrong', label: "3.06 What's wrong" },
                  { key: '3.08_on_hold', label: '3.08 On hold' },
                  { key: '3.07_code_offline', label: '3.07 Code · Offline' },
                  { key: '3.09_paying_you', label: '3.09 Paying you' },
                ] as const
              ).map((item) => {
                const isSelected = currentStep === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
                    style={[styles.demoPill, isSelected && styles.demoPillActive]}
                    onPress={() => {
                      setCurrentStep(item.key);
                      if (item.key === 'g_p04') {
                        setAcceptModalVisible(true);
                      }
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.demoPillText, isSelected && styles.demoPillTextActive]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* ============================================================== */}
        {/* 3.09 Payment · Processing (Full Light-Green Screen)             */}
        {/* ============================================================== */}
        {currentStep === '3.09_paying_you' ? (
          <View style={styles.payingFullScreen}>
            <View style={styles.payingWalletCircle}>
              <Wallet size={28} color={colors.onAction} />
            </View>
            <Text style={styles.payingHeadline}>Paying you</Text>
            <Text style={styles.payingSub}>
              {live
                ? `Sale complete. The money ${recyclerName} held for you is now in your wallet.`
                : "Code confirmed. Kubwa Green Hub's money is moving to your wallet."}
            </Text>
            <Text style={styles.payingBigAmount}>₦{finalPayout}</Text>
            <Text style={styles.payingRedirectHint}>Taking you to your receipt...</Text>
            <ActivityIndicator size="small" color={colors.action} style={{ marginTop: 12 }} />

            <TouchableOpacity
              style={styles.openReceiptNowBtn}
              onPress={() => router.push((live ? `/pickup/receipt?id=${requestId}` : '/pickup/receipt') as any)}
              activeOpacity={0.85}
            >
              <Text style={styles.openReceiptNowText}>Open receipt now →</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Request Header Bar */}
            <View style={styles.requestHeader}>
              <TouchableOpacity
                style={styles.backBtn}
                onPress={() => router.back()}
                activeOpacity={0.7}
              >
                <ArrowLeft size={22} color={colors.ink} strokeWidth={2} />
              </TouchableOpacity>
              <Text style={styles.requestTitle}>
                {currentStep === '3.04_scale_photo' ||
                currentStep === '3.06_somethings_wrong' ||
                currentStep === '3.08_on_hold' ||
                currentStep === '3.07_code_offline'
                  ? 'Handover'
                  : `Your pickup ${live ? realPickup?.request_code || '' : requestId}`}
              </Text>
            </View>

            {/* 5-Stage Stepper Bar (shown on standard G-P01..G-P05 stages) */}
            {(currentStep === 'g_p01' ||
              currentStep === 'g_p02' ||
              currentStep === 'g_p03' ||
              currentStep === 'g_p04' ||
              currentStep === 'g_p05') && (
              <View style={{ paddingHorizontal: 16 }}>
                <PickupStepper currentStage={getStepperStage()} />
              </View>
            )}

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
            >
              {/* ============================================================== */}
              {/* STAGE 1: G-P01 · Recycler on the way                           */}
              {/* ============================================================== */}
              {currentStep === 'g_p01' && (
                <View>
                  <View style={styles.p01Hero}>
                    <View style={styles.p01HeroIcon}>
                      <Truck size={30} color={colors.action} />
                    </View>
                    <Text style={[styles.mainHeadline, { textAlign: 'center' }]}>
                      {live && realPickup?.status === 'pending'
                        ? 'Waiting for a recycler to accept'
                        : live && isYard && realPickup?.status === 'accepted'
                        ? `${recyclerName} is expecting you`
                        : live && isYard
                        ? `You're on your way to ${recyclerName}`
                        : live && realPickup?.status === 'accepted'
                        ? `${recyclerName} accepted your request`
                        : `${recyclerName} is on the way`}
                    </Text>
                    <Text style={[styles.subHeadline, { textAlign: 'center' }]}>
                      {!live
                        ? 'About 8 minutes. Get your bottles ready by the gate.'
                        : realPickup?.status === 'pending'
                        ? 'We’ll show it here as soon as a recycler accepts.'
                        : isYard && realPickup?.status === 'accepted'
                        ? `Bring it to their yard${realPickup?.scheduled_window ? ` · ${realPickup.scheduled_window}` : ''}. Tap “I’m on my way” when you leave.`
                        : isYard
                        ? 'They’ll weigh it in front of you at the yard, then send you the amount to check.'
                        : realPickup?.status === 'accepted'
                        ? `Pickup time: ${realPickup?.scheduled_window || 'to be agreed'}. Chat with them if anything changes.`
                        : 'Get your waste ready by the gate. They’ll weigh it in front of you.'}
                    </Text>
                  </View>

                  {live ? (
                    <View>
                      {!isYard && (realPickup?.status === 'accepted' || realPickup?.status === 'en_route') && (
                        <LiveDriverMap
                          driverLabel={recyclerName}
                          driverCoords={pickupGps?.driver || undefined}
                          householdCoords={pickupGps?.household || undefined}
                          distanceKm={
                            pickupGps?.driver && pickupGps?.household
                              ? haversineKm(pickupGps.driver, pickupGps.household)
                              : 0.6
                          }
                          etaMinutes={
                            pickupGps?.driver && pickupGps?.household
                              ? estimateEtaMinutes(haversineKm(pickupGps.driver, pickupGps.household))
                              : 8
                          }
                        />
                      )}
                      <View style={[styles.p01Map, { height: undefined, paddingVertical: 14 }]}>
                        <View style={styles.p01MapPin}>
                          <MapPin size={20} color={colors.onAction} />
                        </View>
                        <Text style={[styles.p01MapText, { textAlign: 'center', paddingHorizontal: 16 }]}>
                          {realPickup?.address || ''}
                        </Text>
                        {isYard && !!realPickup?.address && (
                          <TouchableOpacity
                            onPress={() =>
                              Linking.openURL(
                                'https://www.google.com/maps/search/?api=1&query=' +
                                  encodeURIComponent(realPickup.address + ', Abuja')
                              )
                            }
                            activeOpacity={0.7}
                            style={{ marginTop: 8 }}
                          >
                            <Text style={[styles.p01MapText, { color: colors.action, textDecorationLine: 'underline' }]}>
                              Open in Maps
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  ) : (
                  <View style={styles.p01Map}>
                    <View style={styles.p01MapPin}>
                      <MapPin size={20} color={colors.onAction} />
                    </View>
                    <Text style={styles.p01MapText}>0.6 km away</Text>
                  </View>
                  )}

                  {live && isYard && realPickup?.status === 'accepted' && (
                    <TouchableOpacity
                      style={[styles.nextStageBtn, { backgroundColor: colors.action }, onMyWaySending && { opacity: 0.6 }]}
                      disabled={onMyWaySending}
                      onPress={async () => {
                        setOnMyWaySending(true);
                        const r = await updatePickup(requestId, { status: 'en_route' });
                        setOnMyWaySending(false);
                        if (!r.ok) return showToast(r.message);
                        showToast(`${recyclerName} can see you're on your way.`);
                        pickupFeed.refresh();
                      }}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.nextStageBtnText}>
                        {onMyWaySending ? 'Sending…' : 'I’m on my way'}
                      </Text>
                    </TouchableOpacity>
                  )}

                  {(!live || realPickup?.status !== 'pending') && (
                  <RecyclerContactCard
                    name={recyclerName}
                    rating={recyclerRating}
                    live={live}
                    onMessage={() => router.push((live ? `/chat/${requestId}` : '/chat/kubwa-green-hub') as any)}
                    onCall={() => (live ? callAbout(requestId as string) : router.push('/call/kubwa-green-hub'))}
                  />
                  )}

                  {SHOW_DEMO_TOOLS && (
                    <TouchableOpacity
                      style={styles.nextStageBtn}
                      onPress={() => setCurrentStep('g_p02')}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.nextStageBtnText}>
                        Simulate: Driver arrived at your gate →
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {/* ============================================================== */}
              {/* STAGE 2: G-P02 · Recycler arrived                              */}
              {/* ============================================================== */}
              {currentStep === 'g_p02' && (
                <View>
                  <View style={styles.headlineBox}>
                    <Text style={styles.mainHeadline}>{recyclerName} has arrived</Text>
                    <Text style={styles.subHeadline}>Here's what happens now.</Text>
                  </View>

                  <View style={styles.protocolCard}>
                    <View style={styles.protocolStepRow}>
                      <View style={styles.stepRail}>
                        <View style={[styles.stepBadge, styles.stepBadgeActive]}>
                          <Text style={[styles.stepBadgeNum, styles.stepBadgeNumActive]}>1</Text>
                        </View>
                        <View style={styles.stepLine} />
                      </View>
                      <View style={styles.p02Text}>
                        <View style={styles.actorRow}>
                          <Text style={styles.protocolStepTitle}>They weigh your bottles</Text>
                          <View style={styles.themTag}>
                            <Text style={styles.themTagText}>Them</Text>
                          </View>
                        </View>
                        <Text style={styles.protocolStepDesc}>Watch the scale</Text>
                      </View>
                    </View>

                    <View style={styles.protocolStepRow}>
                      <View style={styles.stepRail}>
                        <View style={styles.stepBadge}>
                          <Text style={styles.stepBadgeNum}>2</Text>
                        </View>
                        <View style={styles.stepLine} />
                      </View>
                      <View style={styles.p02Text}>
                        <View style={styles.actorRow}>
                          <Text style={styles.protocolStepTitle}>
                            Check the amount on your phone
                          </Text>
                          <View style={styles.youTag}>
                            <Text style={styles.youTagText}>You</Text>
                          </View>
                        </View>
                        <Text style={styles.protocolStepDesc}>With their scale photo</Text>
                      </View>
                    </View>

                    <View style={styles.protocolStepRow}>
                      <View style={styles.stepRail}>
                        <View style={styles.stepBadge}>
                          <Text style={styles.stepBadgeNum}>3</Text>
                        </View>
                      </View>
                      <View style={styles.p02Text}>
                        <View style={styles.actorRow}>
                          <Text style={styles.protocolStepTitle}>
                            Accept, then give your code
                          </Text>
                          <View style={styles.youTag}>
                            <Text style={styles.youTagText}>You</Text>
                          </View>
                        </View>
                        <Text style={styles.protocolStepDesc}>Only after you agree</Text>
                      </View>
                    </View>
                  </View>

                  <RecyclerContactCard
                    name={recyclerName}
                    rating={recyclerRating}
                    live={live}
                    onMessage={() => router.push((live ? `/chat/${requestId}` : '/chat/kubwa-green-hub') as any)}
                    onCall={() => (live ? callAbout(requestId as string) : router.push('/call/kubwa-green-hub'))}
                  />

                  {SHOW_DEMO_TOOLS && (
                    <TouchableOpacity
                      style={styles.nextStageBtn}
                      onPress={() => setCurrentStep('g_p03')}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.nextStageBtnText}>
                        Simulate: Driver took scale photo & sent amount →
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {/* ============================================================== */}
              {/* STAGE 3 & 4: G-P03 & G-P04 · Check final amount                */}
              {/* ============================================================== */}
              {(currentStep === 'g_p03' || currentStep === 'g_p04') && (
                <View>
                  <View style={styles.headlineBox}>
                    <Text style={styles.mainHeadline}>Check your final amount</Text>
                    <Text style={styles.subHeadline}>
                      {recyclerName} weighed your bottles. Check the scale photo.
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={styles.scalePhotoGreenCard}
                    onPress={() => setCurrentStep('3.04_scale_photo')}
                    activeOpacity={0.85}
                  >
                    <View style={styles.scaleIconCircle}>
                      <Scale size={34} color={colors.action} strokeWidth={1.8} />
                    </View>
                    <Text style={styles.scalePhotoGreenTitle}>
                      Scale photo · {actualWeightKg} kg
                    </Text>
                    <View style={styles.tapToEnlargeRow}>
                      <Maximize2 size={13} color={colors.action} strokeWidth={2.4} />
                      <Text style={styles.tapToEnlargeText}>Tap to enlarge</Text>
                    </View>
                  </TouchableOpacity>

                  <View style={styles.payoutCardWhite}>
                    <Text style={styles.youGetTitle}>You get</Text>
                    <Text style={styles.finalPayoutNumber}>₦{finalPayout}</Text>
                    <Text style={styles.formulaLine}>
                      {actualWeightKg} kg PET × ₦{agreedRate}/kg (agreed)
                    </Text>
                  </View>

                  <View style={styles.escrowSafeBox}>
                    <ShieldCheck size={16} color={colors.action} />
                    <Text style={styles.escrowSafeText}>
                      {live
                        ? `${recyclerName} offered ₦${(realPickup?.estimated_payout_naira || 0).toLocaleString('en-NG')} when they accepted. Accept only if the weight is right.`
                        : "₦450 is safe with EcoSmart. You'll see your code after you accept."}
                    </Text>
                  </View>

                  <View style={styles.actionsContainer}>
                    <TouchableOpacity
                      style={styles.acceptPrimaryBtn}
                      onPress={() => setAcceptModalVisible(true)}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.acceptPrimaryBtnText}>Accept ₦{finalPayout}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.somethingWrongBtn}
                      onPress={() => setCurrentStep('3.06_somethings_wrong')}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.somethingWrongBtnText}>Something's wrong</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* ============================================================== */}
              {/* STAGE 5: G-P05 · Give your code                                */}
              {/* ============================================================== */}
              {currentStep === 'g_p05' && (
                <View>
                  <View style={styles.headlineBox}>
                    <View style={styles.acceptedTagRow}>
                      <CheckCircle2 size={16} color={colors.action} />
                      <Text style={styles.acceptedTagText}>
                        You accepted ₦{finalPayout} for {actualWeightKg} kg PET
                      </Text>
                    </View>
                  </View>

                  <View style={styles.codeCard}>
                    <Text style={styles.codePromptText}>Tell {recyclerName} this code</Text>

                    <View style={styles.codeBoxes}>
                      {verificationCode.split(' ').map((d, i) => (
                        <View key={i} style={styles.codeDigitBox}>
                          <Text style={styles.codeDigits}>{d}</Text>
                        </View>
                      ))}
                    </View>

                    <View style={styles.offlineRow}>
                      <Check size={12} color={colors.action} strokeWidth={3} />
                      <Text style={styles.offlineText}>
                        Works without network · also sent by SMS
                      </Text>
                    </View>
                  </View>

                  <View style={styles.releaseCard}>
                    <View style={styles.releaseLabelRow}>
                      <Lock size={16} color={colors.inkMuted} />
                      <Text style={styles.releaseLabel}>Paid to you when they enter the code</Text>
                    </View>
                    <Text style={styles.releaseAmount}>₦{finalPayout}</Text>
                    <View style={styles.releaseLabelRow}>
                      <Info size={16} color={colors.inkMuted} />
                      <Text style={[styles.releaseLabel, { flex: 1 }]}>
                        Give the code yourself. EcoSmart never shares it.
                      </Text>
                    </View>
                  </View>

                  <View style={styles.actionsContainer}>
                    {SHOW_DEMO_TOOLS && (
                      <TouchableOpacity
                        style={styles.simulateCodeEnteredBtn}
                        onPress={handleSimulatePayment}
                        activeOpacity={0.85}
                      >
                        <Check size={16} color={colors.onAction} strokeWidth={2.6} />
                        <Text style={styles.simulateCodeEnteredText}>
                          Simulate: Driver enters code 4827 →
                        </Text>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      style={styles.somethingWrongBtn}
                      onPress={() => setCurrentStep('3.06_somethings_wrong')}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.somethingWrongBtnText}>Something's wrong</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* ============================================================== */}
              {/* 3.04 Handover · Scale photo enlarged                           */}
              {/* ============================================================== */}
              {currentStep === '3.04_scale_photo' && (
                <View>
                  <View style={styles.headlineBox}>
                    <Text style={styles.mainHeadline}>Scale photo</Text>
                    <Text style={styles.subHeadline}>Check the reading before you accept.</Text>
                  </View>

                  <View style={styles.scaleEnlargedCard}>
                    <Image
                      source={require('../../assets/images/scale-photo.jpg')}
                      style={styles.scaleEnlargedPhoto}
                      resizeMode="cover"
                    />
                    <View style={styles.scaleEnlargedFooter}>
                      <View>
                        <Text style={styles.scaleEnlargedTitle}>
                          Recycler scale · 3.2 kg PET
                        </Text>
                        <Text style={styles.scaleEnlargedSub}>
                          Scale photo from this handover · {recyclerName}
                        </Text>
                      </View>
                      <Check size={18} color={colors.action} />
                    </View>
                  </View>

                  <View style={styles.measuredWeightBox}>
                    <View style={styles.measuredWeightRow}>
                      <Text style={styles.measuredWeightLabel}>Measured PET weight</Text>
                      <Text style={styles.measuredWeightVal}>3.2 kg</Text>
                    </View>
                    <Text style={styles.measuredWeightHint}>
                      Review the photo, then return to confirm the amount. No payment has been released.
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={styles.closePhotoOutlineBtn}
                    onPress={() => setCurrentStep('g_p03')}
                    activeOpacity={0.8}
                  >
                    <X size={15} color={colors.action} />
                    <Text style={styles.closePhotoOutlineText}>Close photo</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* ============================================================== */}
              {/* 3.06 Handover · Something's wrong                              */}
              {/* ============================================================== */}
              {currentStep === '3.06_somethings_wrong' && (
                <View>
                  <View style={styles.headlineBox}>
                    <Text style={styles.mainHeadline}>What's wrong?</Text>
                    <Text style={styles.subHeadline}>Tell us before you give your code.</Text>
                  </View>

                  <View style={styles.sentDetailsCard}>
                    <Text style={styles.sentDetailsTitle}>What the recycler sent</Text>
                    <View style={styles.sentDetailRow}>
                      <Text style={styles.sentDetailLabel}>Weight</Text>
                      <Text style={styles.sentDetailVal}>3.2 kg</Text>
                    </View>
                    <View style={styles.sentDetailRow}>
                      <Text style={styles.sentDetailLabel}>Rate</Text>
                      <Text style={styles.sentDetailVal}>₦120 per kg</Text>
                    </View>
                    <View style={styles.sentDetailRow}>
                      <Text style={styles.sentDetailLabel}>Amount</Text>
                      <Text style={styles.sentDetailValBold}>₦384</Text>
                    </View>
                  </View>

                  <Text style={styles.fieldSectionLabel}>Choose a reason</Text>
                  <View style={styles.reasonPillsRow}>
                    {(
                      [
                        { key: 'weight', label: 'Weight looks wrong' },
                        { key: 'rate', label: 'Rate changed' },
                        { key: 'other', label: 'Other' },
                      ] as const
                    ).map((r) => {
                      const active = disputeReason === r.key;
                      return (
                        <TouchableOpacity
                          key={r.key}
                          style={[styles.reasonPill, active && styles.reasonPillActive]}
                          onPress={() => setDisputeReason(r.key)}
                        >
                          {active && <Check size={13} color={colors.action} strokeWidth={2.8} />}
                          <Text
                            style={[
                              styles.reasonPillText,
                              active && styles.reasonPillTextActive,
                            ]}
                          >
                            {r.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <Text style={styles.fieldSectionLabel}>Add a short note</Text>
                  <TextInput
                    style={styles.disputeNoteInput}
                    value={disputeNote}
                    onChangeText={setDisputeNote}
                    multiline
                  />

                  <TouchableOpacity
                    style={styles.addPhotoOutlineBtn}
                    onPress={() => showToast('Photo capture is coming soon.')}
                    activeOpacity={0.75}
                  >
                    <Camera size={15} color={colors.action} />
                    <Text style={styles.addPhotoOutlineText}>Add a photo</Text>
                  </TouchableOpacity>

                  <View style={styles.dontGiveCodeBox}>
                    <AlertTriangle size={16} color={colors.pendingText} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.dontGiveCodeTitle}>Don't give your code yet</Text>
                      <Text style={styles.dontGiveCodeSub}>
                        Your ₦450 stays set aside while we check.
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.sendToEcosmartBtn}
                    onPress={async () => {
                      if (live) {
                        const reason =
                          (disputeReason === 'weight' ? 'Weight looks wrong' : disputeReason === 'rate' ? 'Rate changed' : 'Other') +
                          (disputeNote.trim() ? `: ${disputeNote.trim()}` : '');
                        const d = await openDispute(requestId, reason);
                        if (!d.ok) return showToast(d.message);
                        pickupFeed.refresh();
                      }
                      setCurrentStep('3.08_on_hold');
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.sendToEcosmartBtnText}>Send to EcoSmart</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.somethingWrongBtn}
                    onPress={() => router.push((live ? `/chat/${requestId}` : '/chat/kubwa-green-hub') as any)}
                  >
                    <Text style={[styles.somethingWrongBtnText, { color: colors.action }]}>
                      Chat with {recyclerName}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* ============================================================== */}
              {/* 3.08 Handover · On hold                                        */}
              {/* ============================================================== */}
              {currentStep === '3.08_on_hold' && (
                <View>
                  <View style={styles.headlineBox}>
                    <Text style={styles.mainHeadline}>Handover on hold</Text>
                    <Text style={styles.subHeadline}>
                      We're checking the weight with you both.
                    </Text>
                  </View>

                  {/* Dark Green Frozen Escrow Card */}
                  <View style={styles.darkGreenEscrowCard}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.darkGreenSmallLabel}>Set aside for you</Text>
                      <Text style={styles.darkGreenBigAmount}>₦450</Text>
                      <Text style={styles.darkGreenSubText}>
                        Frozen until we decide · not paid yet
                      </Text>
                    </View>
                    <View style={styles.darkGreenLockCircle}>
                      <Lock size={18} color={colors.onAction} />
                    </View>
                  </View>

                  <View style={styles.sentDetailsCard}>
                    <View style={styles.sentDetailRow}>
                      <Text style={styles.sentDetailLabel}>Issue</Text>
                      <Text style={styles.sentDetailValBold}>Weight looks wrong</Text>
                    </View>
                    <View style={styles.sentDetailRow}>
                      <Text style={styles.sentDetailLabel}>Reported</Text>
                      <Text style={styles.sentDetailVal}>Sat 9 Nov, 14:22</Text>
                    </View>
                    <View style={styles.sentDetailRow}>
                      <Text style={styles.sentDetailLabel}>Reference</Text>
                      <Text style={styles.sentDetailValBold}>ES-1048</Text>
                    </View>
                  </View>

                  <View style={styles.protocolCard}>
                    <Text style={[styles.sentDetailsTitle, { marginBottom: 12 }]}>
                      What happens next
                    </Text>
                    <View style={styles.protocolStepRow}>
                      <View style={styles.stepBadge}>
                        <Text style={styles.stepBadgeNum}>1</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.protocolStepTitle}>
                          We review the scale photo and chat
                        </Text>
                        <Text style={styles.protocolStepDesc}>Today</Text>
                      </View>
                    </View>
                    <View style={styles.protocolDivider} />
                    <View style={styles.protocolStepRow}>
                      <View style={styles.stepBadge}>
                        <Text style={styles.stepBadgeNum}>2</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.protocolStepTitle}>We decide</Text>
                        <Text style={styles.protocolStepDesc}>Within 24 hours</Text>
                      </View>
                    </View>
                    <View style={styles.protocolDivider} />
                    <View style={styles.protocolStepRow}>
                      <View style={styles.stepBadge}>
                        <Text style={styles.stepBadgeNum}>3</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.protocolStepTitle}>
                          The money goes to the right person
                        </Text>
                        <Text style={styles.protocolStepDesc}>You'll get a message</Text>
                      </View>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.closePhotoOutlineBtn}
                    onPress={() => router.push('/reports' as any)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.closePhotoOutlineText}>Contact EcoSmart support</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.somethingWrongBtn, { marginTop: 6 }]}
                    onPress={() => router.push((live ? `/chat/${requestId}` : '/chat/kubwa-green-hub') as any)}
                  >
                    <Text style={[styles.somethingWrongBtnText, { color: colors.action }]}>
                      Chat with {recyclerName}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* ============================================================== */}
              {/* 3.07 Handover · Give your code · Offline                       */}
              {/* ============================================================== */}
              {currentStep === '3.07_code_offline' && (
                <View>
                  <View style={styles.offlineAmberBanner}>
                    <WifiOff size={16} color={colors.pendingText} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.offlineAmberTitle}>You're offline</Text>
                      <Text style={styles.offlineAmberSub}>
                        Your code still works without internet.
                      </Text>
                    </View>
                  </View>

                  {/* Dark Green Offline Code Card */}
                  <View style={styles.darkGreenCodeCard}>
                    <Text style={styles.darkGreenCodeLabel}>Your code</Text>
                    <Text style={styles.darkGreenCodeDigits}>4 8 2 7</Text>
                    <Text style={styles.darkGreenCodeSub}>
                      Read it out to {recyclerName}
                    </Text>
                  </View>

                  <View style={styles.sentDetailsCard}>
                    <View style={styles.sentDetailRow}>
                      <Text style={styles.sentDetailLabel}>You agreed</Text>
                      <Text style={styles.sentDetailValBold}>₦384</Text>
                    </View>
                    <View style={styles.sentDetailRow}>
                      <Text style={styles.sentDetailLabel}>Weight</Text>
                      <Text style={styles.sentDetailVal}>3.2 kg</Text>
                    </View>
                    <View style={styles.sentDetailRow}>
                      <Text style={styles.sentDetailLabel}>Rate</Text>
                      <Text style={styles.sentDetailVal}>₦120 per kg</Text>
                    </View>
                  </View>

                  <View style={styles.escrowSafeBox}>
                    <ShieldCheck size={16} color={colors.action} />
                    <Text style={styles.escrowSafeText}>
                      The same code is in your SMS. Your receipt appears when you're back online.
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={styles.somethingWrongBtn}
                    onPress={() => setCurrentStep('3.06_somethings_wrong')}
                  >
                    <Text style={styles.somethingWrongBtnText}>Something's wrong</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </>
        )}
      </View>

      {currentStep !== '3.09_paying_you' && <BottomNavBar activeTab="requests" />}

      {/* G-P04 Modal Popup */}
      <AcceptAmountModal
        visible={acceptModalVisible}
        amount={finalPayout}
        weightKg={actualWeightKg}
        itemType="PET"
        ratePerKg={agreedRate}
        onAccept={handleConfirmAcceptance}
        note={live ? `Only accept once ${recyclerName} has weighed your waste in front of you.` : undefined}
        onGoBack={() => setAcceptModalVisible(false)}
      />

      {/* Dispute Sheet ("Something's wrong") */}
      <DisputeSheet
        visible={disputeSheetVisible}
        onClose={() => setDisputeSheetVisible(false)}
        onSubmitIssue={(issue) => {
          showToast('Thanks. Your report has gone to EcoSmart support.');
        }}
      />

      {/* Enlarged Scale Photo Modal */}
      <Modal
        visible={scalePhotoEnlarged}
        transparent
        animationType="fade"
        onRequestClose={() => setScalePhotoEnlarged(false)}
      >
        <View style={styles.enlargedModalContainer}>
          <TouchableOpacity
            style={styles.closeEnlargedBtn}
            onPress={() => setScalePhotoEnlarged(false)}
            activeOpacity={0.8}
          >
            <Text style={styles.closeEnlargedText}>Close ✕</Text>
          </TouchableOpacity>
          <Image
            source={require('../../assets/images/scale-photo.jpg')}
            style={styles.enlargedImage}
            resizeMode="contain"
          />
          <Text style={styles.enlargedCaption}>
            Kubwa Green Hub Scale Photo · 3.2 kg electronic reading
          </Text>
        </View>
      </Modal>
    </SafeAreaView>
  );
}


/** Figma G-P01 / G-P02 "Card": recycler avatar, name, Verified · rating, message + call. */
const RecyclerContactCard: React.FC<{
  name: string;
  rating: number | string;
  onMessage: () => void;
  onCall: () => void;
  /** Real accounts: no sample photo or rating, just "Verified recycler". */
  live?: boolean;
}> = ({ name, rating, onMessage, onCall, live }) => (
  <View style={styles.contactCard}>
    {live ? (
      <View style={[styles.contactAvatar, { backgroundColor: colors.brandWash, alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ fontFamily: fonts.interSemiBold, color: colors.action, fontSize: 15 }}>
          {name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
        </Text>
      </View>
    ) : (
      <Image source={require('../../assets/images/kubwa-yard.jpg')} style={styles.contactAvatar} />
    )}
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={styles.contactName}>{name}</Text>
      <Text style={styles.contactMeta}>
        {live ? 'Verified recycler · chat or call' : `Verified · ${rating}`}
      </Text>
    </View>
    <TouchableOpacity style={styles.contactBtn} onPress={onMessage} accessibilityLabel={`Message ${name}`}>
      <MessageSquare size={20} color={colors.action} />
    </TouchableOpacity>
    <TouchableOpacity style={styles.contactBtn} onPress={onCall} accessibilityLabel={`Call ${name}`}>
      <Phone size={20} color={colors.action} />
    </TouchableOpacity>
  </View>
);

const styles = StyleSheet.create({
  releaseLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  /* Figma G-P01 – G-P05 additions */
  p01Hero: { alignItems: 'center', gap: 8, paddingTop: 8, marginBottom: 16 },
  p01HeroIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  p01Map: {
    height: 150,
    gap: 6,
    borderRadius: 12,
    backgroundColor: colors.brandWash,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  p01MapPin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  p01MapText: { fontFamily: fonts.interSemiBold, fontSize: 13, lineHeight: 16, color: colors.action },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.surface,
    marginBottom: 16,
    ...shadows.card,
  },
  contactAvatar: { width: 44, height: 44, borderRadius: 22 },
  contactName: { fontFamily: fonts.interSemiBold, fontSize: 15, lineHeight: 22, color: colors.ink },
  contactMeta: { fontFamily: fonts.interRegular, fontSize: 13, lineHeight: 18, color: colors.inkMuted },
  contactBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.brandWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  p02Text: { flex: 1, gap: 2, paddingTop: 3, paddingBottom: 18 },
  stepRail: { width: 28, alignItems: 'center', alignSelf: 'stretch' },
  stepLine: { flex: 1, width: 2, backgroundColor: colors.border, marginTop: 2 },
  stepBadgeActive: { backgroundColor: colors.action, borderColor: colors.action },
  stepBadgeNumActive: { color: colors.onAction },
  codeBoxes: { flexDirection: 'row', gap: 12, justifyContent: 'center' },

  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  container: {
    flex: 1,
    width: '100%',
    backgroundColor: colors.canvas,
  },
  topWhiteNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    zIndex: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandLogo: {
    width: 118,
    height: 32,
  },
  bellBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveStrip: {
    width: '100%',
    height: 16,
    backgroundColor: 'transparent',
  },
  demoBar: {
    backgroundColor: colors.surface,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  demoBarLabel: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  demoScroll: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  demoPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: colors.border,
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
  requestHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
    gap: 10,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestTitle: {
    fontFamily: fonts.interSemiBold,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 40,
  },
  headlineBox: {
    marginBottom: 12,
  },
  mainHeadline: {
    fontFamily: fonts.manropeBold,
    fontSize: 22,
    lineHeight: 28,
    color: colors.ink,
  },
  subHeadline: {
    fontFamily: fonts.interRegular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.inkMuted,
  },
  recyclerInfoCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    ...shadows.card,
  },
  recyclerInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardRecyclerName: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  verifiedBadgeText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  dot: {
    color: colors.border,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  quickContactRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  nextStageBtn: {
    backgroundColor: colors.ink,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  nextStageBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  protocolCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.surface,
    marginBottom: 16,
    ...shadows.card,
  },
  protocolStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  stepBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadgeNum: {
    fontFamily: fonts.interSemiBold,
    fontSize: 12,
    lineHeight: 16,
    color: colors.inkMuted,
  },
  actorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  protocolStepTitle: {
    fontSize: 13.5,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    flex: 1,
  },
  themTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: colors.neutralBg,
  },
  themTagText: {
    fontFamily: fonts.interSemiBold,
    fontSize: 12,
    lineHeight: 16,
    color: colors.neutralText,
  },
  youTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: colors.brandTint,
  },
  youTagText: {
    fontFamily: fonts.interSemiBold,
    fontSize: 12,
    lineHeight: 16,
    color: colors.action,
  },
  protocolStepDesc: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  protocolDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
  },
  scalePhotoGreenCard: {
    backgroundColor: colors.brandTint,
    borderRadius: 16,
    paddingVertical: 26,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  scaleIconCircle: {
    marginBottom: 8,
  },
  scalePhotoGreenTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
    marginBottom: 6,
  },
  tapToEnlargeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  tapToEnlargeText: {
    fontSize: 12.5,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  payoutCardWhite: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  youGetTitle: {
    fontSize: 13,
    color: colors.inkMuted,
    fontFamily: fonts.interMedium,
  },
  finalPayoutNumber: {
    fontSize: 40,
    fontFamily: fonts.manropeExtraBold,
    color: colors.ink,
    marginVertical: 4,
  },
  formulaLine: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  escrowSafeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.brandTint,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    marginBottom: 16,
  },
  escrowSafeText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.brandDeep,
    flex: 1,
    lineHeight: 16,
  },
  actionsContainer: {
    gap: 10,
    marginBottom: 20,
  },
  acceptPrimaryBtn: {
    backgroundColor: colors.action,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptPrimaryBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  somethingWrongBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  somethingWrongBtnText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  acceptedTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  acceptedTagText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  codeCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    marginBottom: 14,
  },
  codePromptText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
    marginBottom: 12,
  },
  codeDigitBox: {
    width: 64,
    height: 76,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.action,
    backgroundColor: colors.brandWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeDigits: {
    fontFamily: fonts.manropeExtraBold,
    fontSize: 40,
    lineHeight: 44,
    color: colors.ink,
  },
  offlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  offlineText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  releaseCard: {
    gap: 4,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.surface,
    marginBottom: 16,
    ...shadows.card,
  },
  releaseLabel: {
    fontFamily: fonts.interRegular,
    fontSize: 13,
    lineHeight: 18,
    color: colors.inkMuted,
  },
  releaseAmount: {
    fontFamily: fonts.manropeBold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
    color: colors.ink,
  },
  releaseRule: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
  },
  simulateCodeEnteredBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.action,
    paddingVertical: 15,
    borderRadius: 24,
  },
  simulateCodeEnteredText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },

  /* 3.04 Scale photo enlarged screen */
  scaleEnlargedCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 14,
    ...shadows.card,
  },
  scaleEnlargedPhoto: {
    width: '100%',
    height: 240,
  },
  scaleEnlargedFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
  },
  scaleEnlargedTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  scaleEnlargedSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  measuredWeightBox: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  measuredWeightRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  measuredWeightLabel: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  measuredWeightVal: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  measuredWeightHint: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 16,
  },
  closePhotoOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.action,
    height: 52,
    borderRadius: 999,
  },
  closePhotoOutlineText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },

  /* 3.06 Something's wrong & 3.08 Handover on hold */
  sentDetailsCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    gap: 8,
    ...shadows.card,
  },
  sentDetailsTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 4,
  },
  sentDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sentDetailLabel: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  sentDetailVal: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  sentDetailValBold: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  fieldSectionLabel: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 8,
  },
  reasonPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  reasonPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  reasonPillActive: {
    backgroundColor: colors.brandTint,
    borderColor: colors.action,
  },
  reasonPillText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  reasonPillTextActive: {
    color: colors.action,
    fontFamily: fonts.interSemiBold,
  },
  disputeNoteInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 12,
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.ink,
    minHeight: 68,
    marginBottom: 12,
  },
  addPhotoOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 11,
    borderRadius: 16,
    marginBottom: 14,
  },
  addPhotoOutlineText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  dontGiveCodeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.pendingBg,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 16,
    padding: 12,
    marginBottom: 16,
  },
  dontGiveCodeTitle: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.pendingText,
  },
  dontGiveCodeSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.pendingText,
    marginTop: 2,
  },
  sendToEcosmartBtn: {
    backgroundColor: colors.action,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    marginBottom: 6,
  },
  sendToEcosmartBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  darkGreenEscrowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.action,
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
  },
  darkGreenSmallLabel: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.brandTint,
  },
  darkGreenBigAmount: {
    fontSize: 30,
    fontFamily: fonts.manropeExtraBold,
    color: colors.onAction,
    marginVertical: 2,
  },
  darkGreenSubText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.brandTint,
  },
  darkGreenLockCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* 3.07 Offline Code Card */
  offlineAmberBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.pendingBg,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
  },
  offlineAmberTitle: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.pendingText,
  },
  offlineAmberSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.pendingText,
  },
  darkGreenCodeCard: {
    backgroundColor: colors.action,
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginBottom: 14,
  },
  darkGreenCodeLabel: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.brandTint,
    marginBottom: 6,
  },
  darkGreenCodeDigits: {
    fontSize: 36,
    fontFamily: fonts.manropeExtraBold,
    color: colors.onAction,
    letterSpacing: 6,
    marginBottom: 6,
  },
  darkGreenCodeSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.brandTint,
  },

  /* 3.09 Paying you full screen */
  payingFullScreen: {
    flex: 1,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  payingWalletCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  payingHeadline: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 6,
  },
  payingSub: {
    fontSize: 13.5,
    fontFamily: fonts.interRegular,
    color: colors.neutralText,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 18,
  },
  payingBigAmount: {
    fontSize: 34,
    fontFamily: fonts.manropeExtraBold,
    color: colors.action,
    marginBottom: 8,
  },
  payingRedirectHint: {
    fontSize: 12.5,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  openReceiptNowBtn: {
    marginTop: 28,
    backgroundColor: colors.action,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 16,
  },
  openReceiptNowText: {
    fontSize: 13.5,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  enlargedModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  closeEnlargedBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    padding: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 16,
  },
  closeEnlargedText: {
    color: colors.onAction,
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
  },
  enlargedImage: {
    width: '100%',
    height: 300,
  },
  enlargedCaption: {
    color: colors.border,
    fontSize: 13,
    fontFamily: fonts.interRegular,
    textAlign: 'center',
    marginTop: 14,
  },
});
