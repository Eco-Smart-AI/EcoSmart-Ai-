import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import Svg, {
  Rect,
  Circle,
  Path,
  G,
  Text as SvgText,
  Defs,
  LinearGradient,
  Stop,
} from 'react-native-svg';
import { ShieldCheck, Star, MapPin, ChevronRight, Clock, Navigation } from 'lucide-react-native';
import { Recycler } from '../../types/recycler';
import { colors, fonts } from '@/theme';

interface Props {
  recyclers: Recycler[];
  selectedRecycler: Recycler;
  onSelectRecycler: (recycler: Recycler) => void;
  onViewDetails: (recycler: Recycler) => void;
  userWeightKg?: number;
}

export const InteractiveMapView: React.FC<Props> = ({
  recyclers,
  selectedRecycler,
  onSelectRecycler,
  onViewDetails,
  userWeightKg = 3,
}) => {
  const estimatedPay = Math.round(selectedRecycler.rates.pet * userWeightKg);
  const belowPickupMin = userWeightKg < selectedRecycler.minPickupKg;

  return (
    <View style={styles.container}>
      {/* Map Header Instruction */}
      <View style={styles.mapHeaderBanner}>
        <Text style={styles.mapHeaderText}>
          Pins show what each recycler pays per kg for PET.
        </Text>
      </View>

      {/* Interactive Graphic Map Canvas */}
      <View style={styles.mapCanvasContainer}>
        <Svg width="100%" height={320} viewBox="0 0 380 320">
          <Defs>
            <LinearGradient id="mapBgGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={colors.brandTint} stopOpacity="1" />
              <Stop offset="50%" stopColor={colors.brandTint} stopOpacity="1" />
              <Stop offset="100%" stopColor={colors.brandTint} stopOpacity="1" />
            </LinearGradient>
            <LinearGradient id="riverGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#C4E0E5" stopOpacity="0.8" />
              <Stop offset="100%" stopColor="#A8D0D9" stopOpacity="0.9" />
            </LinearGradient>
          </Defs>

          {/* Background Landmass */}
          <Rect width="380" height="320" fill="url(#mapBgGrad)" />

          {/* District Greenery / Parks */}
          <Path
            d="M 20,40 Q 60,10 110,35 Q 160,60 140,110 Q 110,140 50,120 Z"
            fill="#D5E8C8"
            opacity={0.7}
          />
          <Path
            d="M 260,180 Q 320,160 360,200 Q 380,260 320,290 Q 270,300 250,240 Z"
            fill="#D5E8C8"
            opacity={0.7}
          />

          {/* Waterway / Stream */}
          <Path
            d="M 0,160 Q 80,180 160,130 T 300,160 T 380,120"
            stroke="url(#riverGrad)"
            strokeWidth="12"
            fill="none"
            opacity={0.6}
          />

          {/* Road Network (Kubwa / Abuja expressway & grid) */}
          {/* Main Expressway (Bwari - Kubwa Expressway) */}
          <Path
            d="M 30,0 L 350,320"
            stroke={colors.surface}
            strokeWidth="10"
            fill="none"
          />
          <Path
            d="M 30,0 L 350,320"
            stroke={colors.border}
            strokeWidth="2"
            strokeDasharray="6,6"
            fill="none"
          />

          {/* Gado Nasko Road */}
          <Path
            d="M 0,120 Q 180,100 380,140"
            stroke={colors.surface}
            strokeWidth="8"
            fill="none"
          />
          <Path
            d="M 0,120 Q 180,100 380,140"
            stroke={colors.border}
            strokeWidth="1.5"
            fill="none"
          />

          {/* Byazhin Road */}
          <Path
            d="M 120,320 Q 160,200 200,40"
            stroke={colors.surface}
            strokeWidth="7"
            fill="none"
          />

          {/* Arab Road / Inner Arteries */}
          <Path
            d="M 60,260 L 280,240"
            stroke={colors.surface}
            strokeWidth="5"
            fill="none"
          />
          <Path
            d="M 220,20 L 360,80"
            stroke={colors.surface}
            strokeWidth="5"
            fill="none"
          />

          {/* Road Labels */}
          <SvgText x="190" y="98" fill={colors.inkMuted} fontSize="9" fontWeight="600">
            GADO NASKO ROAD
          </SvgText>
          <SvgText x="60" y="190" fill={colors.inkMuted} fontSize="9" fontWeight="600">
            KUBWA DISTRICT
          </SvgText>
          <SvgText x="270" y="60" fill={colors.inkMuted} fontSize="9" fontWeight="600">
            BWARI WAY
          </SvgText>

          {/* User Location Pulse Indicator (Home · Kubwa) */}
          <G x="145" y="160">
            <Circle r="18" fill={colors.action} opacity={0.15} />
            <Circle r="10" fill={colors.action} opacity={0.35} />
            <Circle r="5" fill={colors.action} />
            <Circle r="2.5" fill={colors.surface} />
          </G>
          <SvgText x="130" y="190" fill={colors.action} fontSize="10" fontWeight="700">
            You (Kubwa)
          </SvgText>
        </Svg>

        {/* Floating Interactive Price Pins overlay */}
        {recyclers.map((recycler) => {
          const isSelected = selectedRecycler.id === recycler.id;
          return (
            <TouchableOpacity
              key={recycler.id}
              style={[
                styles.mapPin,
                {
                  left: `${recycler.coordinates.x}%`,
                  top: `${recycler.coordinates.y}%`,
                },
                isSelected && styles.mapPinActive,
                !recycler.openToday && styles.mapPinClosed,
              ]}
              onPress={() => onSelectRecycler(recycler)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.mapPinPrice,
                  isSelected && styles.mapPinPriceActive,
                  !recycler.openToday && styles.mapPinPriceClosed,
                ]}
              >
                ₦{recycler.rates.pet}
              </Text>
              {isSelected && <View style={styles.pinArrow} />}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Selected Recycler Sliding Preview Card (matching G-F01m) */}
      <View style={styles.previewCard}>
        {selectedRecycler.id === 'kubwa-green-hub' && (
          <View style={styles.bestMatchTag}>
            <Text style={styles.bestMatchTagText}>Best match for you</Text>
          </View>
        )}

        <View style={styles.previewHeaderRow}>
          <View style={{ flex: 1 }}>
            <View style={styles.titleRow}>
              <Text style={styles.recyclerName}>{selectedRecycler.name}</Text>
              {selectedRecycler.verified && (
                <View style={styles.verifiedBadge}>
                  <ShieldCheck size={13} color={colors.action} />
                  <Text style={styles.verifiedText}>Verified</Text>
                </View>
              )}
            </View>

            <View style={styles.metaRow}>
              <View style={styles.ratingBadge}>
                <Star size={12} color={colors.rating} fill={colors.rating} />
                <Text style={styles.ratingText}>
                  {selectedRecycler.rating} ({selectedRecycler.reviewCount})
                </Text>
              </View>
              <Text style={styles.metaDot}>•</Text>
              <Text style={styles.metaText}>{selectedRecycler.distanceKm} km</Text>
              <Text style={styles.metaDot}>•</Text>
              <Text style={styles.metaText}>{selectedRecycler.replyTime}</Text>
            </View>
          </View>

          {/* Price Tag */}
          <View style={styles.priceContainer}>
            <Text style={styles.rateHighlight}>
              ₦{selectedRecycler.rates.pet}/kg
            </Text>
            <Text style={styles.estimatedTotal}>
              ~₦{estimatedPay} for {userWeightKg} kg
            </Text>
          </View>
        </View>

        {/* Feature Badges */}
        <View style={styles.badgeRow}>
          {selectedRecycler.pickupAvailable && (
            <View style={styles.pillBadge}>
              <Text style={styles.pillBadgeText}>
                Home pickup from {selectedRecycler.minPickupKg} kg
              </Text>
            </View>
          )}
          {selectedRecycler.dropoffAvailable && (
            <View style={styles.pillBadge}>
              <Text style={styles.pillBadgeText}>
                Drop-off from {selectedRecycler.minDropoffKg} kg
              </Text>
            </View>
          )}
          {selectedRecycler.openToday ? (
            <View style={styles.openBadge}>
              <Clock size={11} color={colors.action} />
              <Text style={styles.openBadgeText}>Available today</Text>
            </View>
          ) : (
            <View style={styles.closedBadge}>
              <Text style={styles.closedBadgeText}>
                {selectedRecycler.openingHours.split('\n')[0]}
              </Text>
            </View>
          )}
        </View>

        {/* Minimum Alert if applicable */}
        {belowPickupMin && (
          <View style={styles.belowMinNotice}>
            <Text style={styles.belowMinNoticeText}>
              Your ~{userWeightKg} kg is below their {selectedRecycler.minPickupKg} kg
              pickup minimum. You can drop it off at their yard instead.
            </Text>
          </View>
        )}

        {/* Action Button */}
        <TouchableOpacity
          style={styles.viewDetailsBtn}
          onPress={() => onViewDetails(selectedRecycler)}
          activeOpacity={0.85}
        >
          <Text style={styles.viewDetailsBtnText}>View details</Text>
          <ChevronRight size={17} color={colors.ink} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  mapHeaderBanner: {
    backgroundColor: colors.brandWash,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  mapHeaderText: {
    fontSize: 13,
    color: colors.action,
    fontFamily: fonts.interSemiBold,
    textAlign: 'center',
  },
  mapCanvasContainer: {
    height: 320,
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: colors.brandTint,
  },
  mapPin: {
    position: 'absolute',
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.ink,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 5,
    elevation: 4,
    transform: [{ translateX: -24 }, { translateY: -16 }],
  },
  mapPinActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
    transform: [{ translateX: -28 }, { translateY: -22 }, { scale: 1.15 }],
    zIndex: 10,
  },
  mapPinClosed: {
    backgroundColor: colors.surfaceSunken,
    borderColor: colors.disabled,
    opacity: 0.85,
  },
  mapPinPrice: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  mapPinPriceActive: {
    color: colors.onAction,
  },
  mapPinPriceClosed: {
    color: colors.inkMuted,
  },
  pinArrow: {
    position: 'absolute',
    bottom: -6,
    left: '50%',
    marginLeft: -4,
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: colors.ink,
  },
  previewCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
    borderTopWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 6,
  },
  bestMatchTag: {
    alignSelf: 'flex-start',
    backgroundColor: colors.brandTint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
  },
  bestMatchTagText: {
    color: colors.action,
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
  },
  previewHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  recyclerName: {
    fontSize: 17,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 12,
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
    flexWrap: 'wrap',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  metaDot: {
    marginHorizontal: 5,
    color: colors.disabled,
    fontSize: 13,
    fontFamily: fonts.interRegular,
  },
  metaText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  rateHighlight: {
    fontSize: 18,
    fontFamily: fonts.manropeBold,
    color: colors.action,
  },
  estimatedTotal: {
    fontSize: 11,
    color: colors.inkMuted,
    fontFamily: fonts.interMedium,
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  pillBadge: {
    backgroundColor: colors.border,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pillBadgeText: {
    fontSize: 11,
    color: colors.neutralText,
    fontFamily: fonts.interSemiBold,
  },
  openBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 8,
    paddingVertical: 4,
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
    paddingVertical: 4,
    borderRadius: 12,
  },
  closedBadgeText: {
    fontSize: 11,
    color: colors.errorText,
    fontFamily: fonts.interSemiBold,
  },
  belowMinNotice: {
    backgroundColor: colors.pendingBg,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.pendingBg,
    marginBottom: 12,
  },
  belowMinNoticeText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.pendingText,
    lineHeight: 16,
  },
  viewDetailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brandWash,
    borderWidth: 1.2,
    borderColor: colors.ink,
    paddingVertical: 12,
    borderRadius: 16,
    gap: 6,
  },
  viewDetailsBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
});
