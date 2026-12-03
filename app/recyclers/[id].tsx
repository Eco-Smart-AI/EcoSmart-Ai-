import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Image,
  Linking,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  Check,
  Clock,
  Star,
  MapPin,
  MessageSquare,
  Phone,
  Lock,
  ExternalLink,
  Info,
} from 'lucide-react-native';

import { BottomNavBar } from '../../components/common/BottomNavBar';
import { DropOffBottomSheet } from '../../components/sheets/DropOffBottomSheet';
import { LanguageBottomSheet } from '../../components/sheets/LanguageBottomSheet';
import { MOCK_RECYCLERS } from '../../data/mockRecyclers';
import { Recycler } from '../../types/recycler';
import { colors, fonts, shadows } from '@/theme';

import { showToast } from '@/utils/toast';
import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { useLive } from '@/utils/pickups';
import { fetchRecycler, fetchRecyclerReviews, toRecycler } from '@/utils/recyclers';
import { getSelection, materialById, MATERIALS, useMarketRates } from '@/utils/materials';
import { when } from '@/utils/admin';
export default function RecyclerDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const recyclerId = (params.id as string) || 'kubwa-green-hub';
  const userWeightKg = Number(params.weight) || 3;

  const [langSheetVisible, setLangSheetVisible] = useState(false);
  const [dropOffSheetVisible, setDropOffSheetVisible] = useState(false);

  const live = !SHOW_DEMO_TOOLS;
  const sel = getSelection();
  const material = materialById((params.material as string) || sel.materialId);
  const market = useMarketRates();
  const marketAvg = market[material.id]?.avg || 0;
  const { data: row, loading } = useLive(
    () => fetchRecycler(recyclerId),
    60000,
    live
  );
  const { data: liveReviews } = useLive(() => fetchRecyclerReviews(recyclerId), 60000, live);

  const recycler: Recycler = useMemo(
    () =>
      live
        ? row
          ? toRecycler(row, material.id, sel.area)
          : ({ ...MOCK_RECYCLERS[0], id: recyclerId, name: '', reviews: [], live: true } as Recycler)
        : MOCK_RECYCLERS.find((r) => r.id === recyclerId) || MOCK_RECYCLERS[0],
    [live, row, recyclerId, material.id, sel.area]
  );
  const priceAtPickup = live && !recycler.rates.pet;
  const ratePerKg = priceAtPickup ? marketAvg : recycler.rates.pet;

  const estimatedPay = Math.round(ratePerKg * userWeightKg);
  const isBelowPickupMin =
    !recycler.pickupAvailable || userWeightKg < recycler.minPickupKg;

  const goRequest = (type: 'pickup' | 'dropoff') =>
    router.push({
      pathname: '/recyclers/request-pickup' as any,
      params: {
        id: recycler.id,
        name: recycler.name,
        weight: userWeightKg.toString(),
        rate: String(ratePerKg),
        material: material.id,
        type,
      },
    });

  const handleAction = () => {
    if (live) {
      goRequest(isBelowPickupMin ? 'dropoff' : 'pickup');
      return;
    }
    if (isBelowPickupMin) {
      setDropOffSheetVisible(true);
    } else {
      router.push({
        pathname: '/recyclers/request-pickup' as any,
        params: {
          id: recycler.id,
          name: recycler.name,
          weight: userWeightKg.toString(),
          rate: recycler.rates.pet.toString(),
        },
      });
    }
  };

  const handleSeeAllReviews = () => {
    router.push({
      pathname: `/recyclers/[id]/reviews` as any,
      params: { id: recycler.id },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* 1. Top White Navigation Bar (Brand Logo + Notification Bell) */}
        <View style={styles.topWhiteNav}>
          <TouchableOpacity
            style={styles.logoRow}
            onPress={() => router.push('/home' as any)}
            activeOpacity={0.8}
            accessibilityLabel="EcoSmart AI Home"
          >
            <Image
              source={require('../../assets/images/logo.png')}
              style={styles.brandLogo}
              resizeMode="contain"
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => router.push('/profile?view=notifications' as any)}
            activeOpacity={0.7}
            accessibilityLabel="Notifications"
          >
            <Bell size={21} color={colors.ink} strokeWidth={2} />
          </TouchableOpacity>
        </View>


        {/* 3. Sub-header Bar: ← Recycler details */}
        <View style={styles.subHeaderBar}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.7}
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={21} color={colors.ink} strokeWidth={2.4} />
          </TouchableOpacity>
          <Text style={styles.subHeaderTitle}>Recycler details</Text>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* 4. Hero Card with Image on Top & Light Green Badges */}
          <View style={styles.heroCard}>
            {/* Yard Image at top of card (sample photo in demo only) */}
            {!live && (
              <Image
                source={require('../../assets/images/kubwa-yard.jpg')}
                style={styles.yardImage}
                resizeMode="cover"
              />
            )}

            {/* Card Body */}
            <View style={styles.heroBody}>
              {/* Title */}
              <Text style={styles.recyclerName}>
                {live && loading && !row ? 'Loading…' : recycler.name}
              </Text>
              {live && !loading && !row && (
                <Text style={styles.completedProofText}>
                  This recycler isn't available on EcoSmart right now.
                </Text>
              )}
              {live && !!recycler.description && (
                <Text style={[styles.completedProofText, { marginTop: 4 }]}>{recycler.description}</Text>
              )}

              {/* Light Green Verification Badges */}
              <View style={styles.badgesRow}>
                {recycler.verified && (
                  <View style={styles.lightGreenBadge}>
                    <Check size={13} color={colors.action} strokeWidth={2.8} />
                    <Text style={styles.lightGreenBadgeText}>
                      {live ? 'Checked by EcoSmart' : 'ID verified'}
                    </Text>
                  </View>
                )}
                {recycler.licensed && (
                  <View style={styles.lightGreenBadge}>
                    <Check size={13} color={colors.action} strokeWidth={2.8} />
                    <Text style={styles.lightGreenBadgeText}>Licensed</Text>
                  </View>
                )}
                {(!live || recycler.openToday) && (
                  <View style={styles.lightGreenBadge}>
                    <Clock size={13} color={colors.action} strokeWidth={2.2} />
                    <Text style={styles.lightGreenBadgeText}>{live ? 'Working today' : 'Open now'}</Text>
                  </View>
                )}
              </View>

              {/* Stats Row: 3 separate rounded boxes */}
              <View style={styles.statsRow}>
                <TouchableOpacity
                  style={styles.statBox}
                  onPress={handleSeeAllReviews}
                  activeOpacity={0.7}
                >
                  <View style={styles.statRatingRow}>
                    <Text style={styles.statValueBold}>{recycler.rating}</Text>
                    <Star size={13} color={colors.rating} fill={colors.rating} />
                  </View>
                  <Text style={styles.statLabelMuted}>{recycler.reviewCount} reviews</Text>
                </TouchableOpacity>

                {live ? (
                  <>
                    <View style={styles.statBox}>
                      <Text style={styles.statValueBold} numberOfLines={1}>
                        {recycler.distanceKm === 0 ? 'Yes' : 'No'}
                      </Text>
                      <Text style={styles.statLabelMuted}>covers {sel.area}</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={styles.statValueBold}>{recycler.completedPickups}</Text>
                      <Text style={styles.statLabelMuted}>pickups done</Text>
                    </View>
                  </>
                ) : (
                  <>
                <View style={styles.statBox}>
                  <Text style={styles.statValueBold}>{recycler.distanceKm} km</Text>
                  <Text style={styles.statLabelMuted}>from you</Text>
                </View>

                <View style={styles.statBox}>
                  <Text style={styles.statValueBold}>{recycler.replyTime.split(' ')[0]} min</Text>
                  <Text style={styles.statLabelMuted}>usual reply</Text>
                </View>
                  </>
                )}
              </View>

              {/* Completed pickups social proof */}
              {!live && (
              <Text style={styles.completedProofText}>
                {recycler.completedPickups} pickups done on EcoSmart
              </Text>
              )}

              {/* Chat & Call Pill Buttons (live: open once they accept a request) */}
              {!live && (
              <View style={styles.contactRow}>
                <TouchableOpacity
                  style={styles.pillContactBtn}
                  activeOpacity={0.75}
                  onPress={() => router.push(`/chat/${recycler.id}`)}
                >
                  <MessageSquare size={17} color={colors.action} />
                  <Text style={styles.pillContactBtnText}>Chat</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.pillContactBtn}
                  activeOpacity={0.75}
                  onPress={() => router.push(`/call/${recycler.id}`)}
                >
                  <Phone size={17} color={colors.action} />
                  <Text style={styles.pillContactBtnText}>Call</Text>
                </TouchableOpacity>
              </View>

              )}

              {/* Private security note with lock */}
              <View style={styles.privacyRow}>
                <Lock size={12} color={colors.inkMuted} />
                <Text style={styles.privacyText}>
                  {live
                    ? 'You can chat with them once they accept your request. Your address is only shared then.'
                    : 'Chats and calls stay in EcoSmart. Your number stays private.'}
                </Text>
              </View>
            </View>
          </View>

          {/* Section: What they pay */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>What they pay</Text>

            {/* Highlighted PET row */}
            <View style={styles.rateHighlightRow}>
              <View style={{ flex: 1 }}>
                <View style={styles.rateNameRow}>
                  <Text style={styles.highlightName}>{live ? material.title : 'PET bottles'}</Text>
                  <View style={styles.yourItemTag}>
                    <Text style={styles.yourItemTagText}>Your item</Text>
                  </View>
                </View>
                <Text style={styles.highlightEstimate}>
                  {live && !(recycler.materialsBought || []).includes(material.id)
                    ? 'They don’t buy this'
                    : `Your ~${userWeightKg} kg ≈ ${priceAtPickup ? 'market ' : ''}₦${estimatedPay.toLocaleString()}`}
                </Text>
              </View>
              <Text style={styles.highlightRate}>
                {priceAtPickup ? 'At pickup' : `₦${recycler.rates.pet}/kg`}
              </Text>
            </View>

            {live &&
              (recycler.materialsBought || [])
                .filter((id) => id !== material.id)
                .map((id) => (
                  <View key={id} style={styles.otherRateRow}>
                    <Text style={styles.otherRateName}>{materialById(id).title}</Text>
                    <Text style={styles.otherRateValue}>
                      {recycler.ratesById?.[id] ? `₦${recycler.ratesById[id]}/kg` : 'At pickup'}
                    </Text>
                  </View>
                ))}

            {/* Other materials */}
            {!live && (<>
            <View style={styles.otherRateRow}>
              <Text style={styles.otherRateName}>HDPE plastic</Text>
              <Text style={styles.otherRateValue}>₦{recycler.rates.hdpe}/kg</Text>
            </View>

            <View style={styles.otherRateRow}>
              <Text style={styles.otherRateName}>Aluminium cans</Text>
              <Text style={styles.otherRateValue}>₦{recycler.rates.cans}/kg</Text>
            </View>

            <View style={styles.otherRateRow}>
              <Text style={styles.otherRateName}>Cardboard</Text>
              <Text style={styles.otherRateValue}>₦{recycler.rates.carton}/kg</Text>
            </View>
            </>)}

            <View style={styles.weighNotice}>
              <Info size={13} color={colors.inkMuted} />
              <Text style={styles.weighNoticeText}>
                Not final. They weigh your waste in front of you at handover.
              </Text>
            </View>
          </View>

          {/* Section: How they collect */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>How they collect</Text>

            {live ? (
              <>
                {recycler.pickupAvailable && (
                  <View style={styles.collectItem}>
                    <Text style={styles.collectTitle}>Home pickup</Text>
                    <Text style={styles.collectSub}>
                      {recycler.minPickupKg > 0 ? `From ${recycler.minPickupKg} kg` : 'Any amount'}
                      {row?.same_day_pickup ? ' · Same day possible' : ''}
                    </Text>
                  </View>
                )}
                {recycler.dropoffAvailable && (
                  <View style={styles.collectItem}>
                    <Text style={styles.collectTitle}>Drop-off at their yard</Text>
                    <Text style={styles.collectSub}>Any amount · Bring it clean and dry</Text>
                  </View>
                )}
                {!!recycler.serviceAreas.length && (
                  <Text style={styles.serviceAreasText}>
                    Works in {recycler.serviceAreas.join(', ')}.
                  </Text>
                )}
              </>
            ) : (
            <>
            <View style={styles.collectItem}>
              <Text style={styles.collectTitle}>Home pickup</Text>
              <Text style={styles.collectSub}>
                From {recycler.minPickupKg} kg · Available today
              </Text>
            </View>

            <View style={styles.collectItem}>
              <Text style={styles.collectTitle}>Drop-off at their yard</Text>
              <Text style={styles.collectSub}>
                From {recycler.minDropoffKg} kg · Bring clean, dry bottles
              </Text>
            </View>

            <Text style={styles.serviceAreasText}>
              Picks up in {recycler.serviceAreas.join(', ')}.
            </Text>
            </>
            )}
          </View>

          {/* Section: Opening hours */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Opening hours</Text>
            {live ? (
              ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => {
                const works = !row?.work_days?.length || row.work_days.includes(d);
                return (
                  <View key={d} style={styles.hoursRow}>
                    <Text style={styles.hoursDay}>{d}</Text>
                    <Text style={[styles.hoursTime, !works && { color: colors.disabled }]}>
                      {works
                        ? row?.opens_at && row?.closes_at
                          ? `${row.opens_at} – ${row.closes_at}`
                          : 'Open'
                        : 'Closed'}
                    </Text>
                  </View>
                );
              })
            ) : (
              <>
            <View style={styles.hoursRow}>
              <Text style={styles.hoursDay}>Monday – Saturday</Text>
              <Text style={styles.hoursTime}>6am – 6pm</Text>
            </View>
            <View style={styles.hoursRow}>
              <Text style={styles.hoursDay}>Sunday</Text>
              <Text style={[styles.hoursTime, { color: colors.disabled }]}>Closed</Text>
            </View>
              </>
            )}
          </View>

          {/* Section: Find the yard */}
          {(!live || (recycler.dropoffAvailable && !!row?.yard_address)) && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Find the yard</Text>
            <View style={styles.yardRow}>
              <MapPin size={18} color={colors.action} />
              <View style={{ flex: 1 }}>
                <Text style={styles.yardAddress}>{recycler.address}</Text>
                <Text style={styles.yardDistrict}>{recycler.name}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.openMapsBtn}
              activeOpacity={0.7}
              onPress={() => Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(recycler.address + ', Abuja'))}
            >
              <ExternalLink size={14} color={colors.ink} />
              <Text style={styles.openMapsBtnText}>Open in Maps</Text>
            </TouchableOpacity>
          </View>
          )}

          {/* Section: Reviews Snippet */}
          <View style={styles.sectionCard}>
            <View style={styles.reviewHeaderRow}>
              <Text style={styles.sectionTitle}>
                Reviews{recycler.reviewCount ? ` · ${recycler.rating}` : ''}
              </Text>
              {recycler.reviewCount > 2 && (
                <TouchableOpacity onPress={handleSeeAllReviews} activeOpacity={0.7}>
                  <Text style={styles.seeAllReviewsText}>
                    See all {recycler.reviewCount}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {live && !(liveReviews || []).length && (
              <Text style={styles.reviewComment}>No reviews yet. Be the first after your pickup.</Text>
            )}
            {live &&
              (liveReviews || []).slice(0, 3).map((rev, i) => (
                <View key={i} style={styles.reviewItem}>
                  <View style={styles.reviewTopRow}>
                    <Text style={styles.reviewerName}>
                      {rev.author} · {when(rev.created_at)}
                    </Text>
                    <View style={styles.ratingStars}>
                      <Star size={11} color={colors.rating} fill={colors.rating} />
                      <Text style={styles.ratingVal}>{rev.rating}.0</Text>
                    </View>
                  </View>
                  {!!rev.comment && <Text style={styles.reviewComment}>{rev.comment}</Text>}
                </View>
              ))}

            {recycler.reviews.slice(0, 2).map((rev) => (
              <View key={rev.id} style={styles.reviewItem}>
                <View style={styles.reviewTopRow}>
                  <Text style={styles.reviewerName}>
                    {rev.author} · {rev.activityType}
                  </Text>
                  <View style={styles.ratingStars}>
                    <Star size={11} color={colors.rating} fill={colors.rating} />
                    <Text style={styles.ratingVal}>{rev.rating}.0</Text>
                  </View>
                </View>
                <Text style={styles.reviewComment}>{rev.comment}</Text>
              </View>
            ))}
          </View>
        </ScrollView>

        {/* Bottom Sticky Action Bar */}
        <View style={styles.stickyFooter}>
          {live ? (
            <View>
              <Text style={styles.footerPickupText}>
                {!row
                  ? ' '
                  : recycler.pickupAvailable && !isBelowPickupMin
                  ? `${recycler.name} can come to you${
                      recycler.dropoffAvailable ? ', or you can drop it at their yard' : ''
                    }.`
                  : recycler.dropoffAvailable
                  ? recycler.pickupAvailable
                    ? `Your ~${userWeightKg} kg is below their ${recycler.minPickupKg} kg pickup minimum, so drop it at their yard.`
                    : `${recycler.name} takes drop-offs at their yard.`
                  : `Your ~${userWeightKg} kg is below their ${recycler.minPickupKg} kg pickup minimum. Try another recycler.`}
              </Text>
              <TouchableOpacity
                style={[styles.primaryActionBtn, !row && { opacity: 0.5 }]}
                disabled={!row || (isBelowPickupMin && !recycler.dropoffAvailable)}
                onPress={handleAction}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryActionBtnText}>
                  {isBelowPickupMin ? 'Drop off here' : 'Request pickup'}
                </Text>
              </TouchableOpacity>
              {!isBelowPickupMin && recycler.dropoffAvailable && (
                <TouchableOpacity
                  onPress={() => goRequest('dropoff')}
                  activeOpacity={0.7}
                  style={{ alignItems: 'center', paddingTop: 12 }}
                >
                  <Text style={styles.seeAllReviewsText}>I’ll drop it at their yard instead</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : isBelowPickupMin ? (
            <View>
              <Text style={styles.footerWarningText}>
                Your ~{userWeightKg} kg is below their {recycler.minPickupKg} kg pickup minimum, so drop-off is the best option.
              </Text>
              <TouchableOpacity
                style={styles.primaryActionBtn}
                onPress={handleAction}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryActionBtnText}>Drop off here</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <Text style={styles.footerPickupText}>
                {recycler.name} picks up from {recycler.minPickupKg} kg, so they can come to you.
              </Text>
              <TouchableOpacity
                style={styles.primaryActionBtn}
                onPress={handleAction}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryActionBtnText}>Request pickup</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      <BottomNavBar activeTab="requests" />

      {/* Drop-Off Bottom Sheet (G-F07) */}
      <DropOffBottomSheet
        visible={dropOffSheetVisible}
        recycler={recycler}
        onClose={() => setDropOffSheetVisible(false)}
        onSubmit={(data) => {
          showToast(`Drop-off booked with ${recycler.name}, ${data.day} (${data.timeSlot}).`);
        }}
        weightKg={userWeightKg}
      />

      {/* Language Switcher Sheet */}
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
  subHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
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
  subHeaderTitle: {
    fontFamily: fonts.interSemiBold,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 120,
  },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  yardImage: {
    width: '100%',
    height: 195,
  },
  heroBody: {
    padding: 16,
  },
  recyclerName: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 10,
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
    flexWrap: 'wrap',
  },
  lightGreenBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 16,
  },
  lightGreenBadgeText: {
    fontSize: 11.5,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.surfaceSunken,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  statValueBold: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  statLabelMuted: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  completedProofText: {
    fontSize: 12.5,
    color: colors.inkMuted,
    fontFamily: fonts.interMedium,
    marginBottom: 14,
  },
  contactRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  pillContactBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: colors.action,
    backgroundColor: colors.surface,
  },
  pillContactBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  privacyText: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    ...shadows.card,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 12,
  },
  rateHighlightRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.brandWash,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D5E8C8',
    marginBottom: 10,
  },
  rateNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  highlightName: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  yourItemTag: {
    backgroundColor: colors.action,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  yourItemTagText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  highlightEstimate: {
    fontSize: 12,
    color: colors.action,
    fontFamily: fonts.interSemiBold,
    marginTop: 2,
  },
  highlightRate: {
    fontSize: 17,
    fontFamily: fonts.manropeBold,
    color: colors.action,
  },
  otherRateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  otherRateName: {
    fontSize: 13,
    color: colors.neutralText,
    fontFamily: fonts.interMedium,
  },
  otherRateValue: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  weighNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  weighNoticeText: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    flex: 1,
  },
  collectItem: {
    marginBottom: 10,
  },
  collectTitle: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  collectSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  serviceAreasText: {
    fontSize: 12,
    color: colors.action,
    fontFamily: fonts.interSemiBold,
    marginTop: 6,
  },
  hoursRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  hoursDay: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.neutralText,
  },
  hoursTime: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  yardRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  yardAddress: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  yardDistrict: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  openMapsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: colors.ink,
    backgroundColor: colors.surface,
  },
  openMapsBtnText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  reviewHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  seeAllReviewsText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  reviewItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  reviewTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  reviewerName: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  ratingStars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ratingVal: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  reviewComment: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 16,
  },
  stickyFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 8,
  },
  footerWarningText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.pendingText,
    marginBottom: 8,
    textAlign: 'center',
  },
  footerPickupText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.action,
    marginBottom: 8,
    textAlign: 'center',
  },
  primaryActionBtn: {
    backgroundColor: colors.ink,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionBtnText: {
    color: colors.onAction,
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
  },
});
