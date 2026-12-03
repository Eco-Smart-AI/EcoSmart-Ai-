import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ShieldCheck, Star, Clock, ChevronRight } from 'lucide-react-native';
import { Recycler } from '../../types/recycler';
import { colors, fonts } from '@/theme';

interface Props {
  recycler: Recycler;
  isBestMatch?: boolean;
  userWeightKg?: number;
  /** Market average ₦/kg, used when the recycler agrees prices at pickup. */
  marketAvg?: number;
  onViewDetails: (recycler: Recycler) => void;
}

export const RecyclerCard: React.FC<Props> = ({
  recycler,
  isBestMatch = false,
  userWeightKg = 3,
  marketAvg = 0,
  onViewDetails,
}) => {
  const priceAtPickup = !!recycler.live && !recycler.rates.pet;
  const estimatedPayout = Math.round((priceAtPickup ? marketAvg : recycler.rates.pet) * userWeightKg);
  const whereText = recycler.live
    ? recycler.distanceKm === 0
      ? 'Covers your area'
      : recycler.serviceAreas.slice(0, 2).join(', ') || 'Abuja'
    : `${recycler.distanceKm} km`;
  const isBelowPickupMin = userWeightKg < recycler.minPickupKg;

  return (
    <View style={[styles.card, isBestMatch && styles.bestMatchCard]}>
      {/* Best match flag */}
      {isBestMatch && (
        <View style={styles.bestMatchHeader}>
          <Text style={styles.bestMatchHeaderText}>Best match for you</Text>
        </View>
      )}

      {/* Main card info */}
      <View style={styles.cardBody}>
        {/* Top row: Name & Payout */}
        <View style={styles.topRow}>
          <View style={styles.nameBlock}>
            <View style={styles.titleWithBadge}>
              <Text style={styles.recyclerName}>{recycler.name}</Text>
              {recycler.verified && (
                <View style={styles.verifiedTag}>
                  <ShieldCheck size={12} color={colors.action} />
                  <Text style={styles.verifiedText}>Verified</Text>
                </View>
              )}
            </View>

            <View style={styles.metaRow}>
              <View style={styles.ratingBox}>
                <Star size={11} color={colors.rating} fill={colors.rating} />
                <Text style={styles.ratingNumber}>{recycler.rating}</Text>
                <Text style={styles.reviewCount}>({recycler.reviewCount})</Text>
              </View>
              <Text style={styles.dot}>•</Text>
              <Text style={styles.distanceText}>{whereText}</Text>
            </View>
          </View>

          {/* Pricing Box */}
          <View style={styles.pricingBox}>
            <Text style={styles.rateValue}>
              {priceAtPickup ? 'Price at pickup' : `₦${recycler.rates.pet}/kg`}
            </Text>
            {estimatedPayout > 0 && (
              <Text style={styles.totalEstimate}>
                {priceAtPickup ? 'Market ' : ''}~₦{estimatedPayout.toLocaleString()} for {userWeightKg} kg
              </Text>
            )}
          </View>
        </View>

        {/* Collection & Availability badges */}
        <View style={styles.badgesRow}>
          {recycler.pickupAvailable && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Home pickup</Text>
            </View>
          )}
          {recycler.dropoffAvailable && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Drop-off</Text>
            </View>
          )}
          {recycler.openToday ? (
            <View style={styles.openBadge}>
              <Clock size={11} color={colors.action} />
              <Text style={styles.openBadgeText}>
                {recycler.live ? 'Working today' : 'Available today'}
              </Text>
            </View>
          ) : (
            <View style={styles.closedBadge}>
              <Text style={styles.closedBadgeText}>
                {recycler.live ? 'Not working today' : recycler.openingHours.split('\n')[0]}
              </Text>
            </View>
          )}
        </View>

        {/* Pickup minimum detail */}
        <Text style={styles.minDetailText}>
          {recycler.pickupAvailable &&
            (recycler.minPickupKg > 0
              ? `Picks up from ${recycler.minPickupKg} kg`
              : 'Picks up any amount')}
          {recycler.pickupAvailable && recycler.dropoffAvailable && ' · '}
          {recycler.dropoffAvailable &&
            (recycler.minDropoffKg > 0
              ? `Drop-off from ${recycler.minDropoffKg} kg`
              : 'Drop-off any amount')}
        </Text>

        {/* Warning if below pickup min */}
        {recycler.pickupAvailable && isBelowPickupMin && recycler.dropoffAvailable && (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>
              Your ~{userWeightKg} kg is below their {recycler.minPickupKg} kg pickup
              minimum. You can drop it off at their yard instead.
            </Text>
          </View>
        )}

        {/* View Details Button */}
        <TouchableOpacity
          style={styles.detailsBtn}
          onPress={() => onViewDetails(recycler)}
          activeOpacity={0.8}
        >
          <Text style={styles.detailsBtnText}>View details</Text>
          <ChevronRight size={16} color={colors.ink} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  bestMatchCard: {
    borderColor: colors.brandTint,
    backgroundColor: colors.surfaceSunken,
    borderWidth: 1.5,
  },
  bestMatchHeader: {
    backgroundColor: colors.brandTint,
    paddingVertical: 5,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#D5E8C8',
  },
  bestMatchHeaderText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
    letterSpacing: 0.3,
  },
  cardBody: {
    padding: 16,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  nameBlock: {
    flex: 1,
    paddingRight: 8,
  },
  titleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  recyclerName: {
    fontSize: 16,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  verifiedText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ratingNumber: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginLeft: 2,
  },
  reviewCount: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  dot: {
    marginHorizontal: 5,
    color: colors.disabled,
  },
  distanceText: {
    fontSize: 12,
    color: colors.inkMuted,
    fontFamily: fonts.interMedium,
  },
  pricingBox: {
    alignItems: 'flex-end',
  },
  rateValue: {
    fontSize: 17,
    fontFamily: fonts.manropeBold,
    color: colors.action,
  },
  totalEstimate: {
    fontSize: 11,
    color: colors.inkMuted,
    fontFamily: fonts.interMedium,
    marginTop: 2,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  badge: {
    backgroundColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 11,
    color: colors.neutralText,
    fontFamily: fonts.interSemiBold,
  },
  openBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  openBadgeText: {
    fontSize: 11,
    color: colors.action,
    fontFamily: fonts.interSemiBold,
  },
  closedBadge: {
    backgroundColor: colors.errorBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  closedBadgeText: {
    fontSize: 11,
    color: colors.errorText,
    fontFamily: fonts.interSemiBold,
  },
  minDetailText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginBottom: 8,
  },
  warningBox: {
    backgroundColor: colors.pendingBg,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.pendingBg,
    marginBottom: 10,
  },
  warningText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.pendingText,
    lineHeight: 16,
  },
  detailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brandWash,
    borderWidth: 1.2,
    borderColor: colors.ink,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 4,
  },
  detailsBtnText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
});
