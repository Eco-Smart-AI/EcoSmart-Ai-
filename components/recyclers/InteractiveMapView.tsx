import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ShieldCheck, Star, MapPin, ChevronRight, Clock } from 'lucide-react-native';
import { Recycler } from '../../types/recycler';
import { colors, fonts } from '@/theme';
import { OsmLeafletMap, type MapMarkerItem } from '../maps/OsmLeafletMap';

const ABUJA_AREA_COORDS: Record<string, { lat: number; lng: number }> = {
  kubwa: { lat: 9.1538, lng: 7.3220 },
  dutse: { lat: 9.1422, lng: 7.3670 },
  byazhin: { lat: 9.1670, lng: 7.3160 },
  gwarinpa: { lat: 9.1099, lng: 7.4042 },
  wuse: { lat: 9.0765, lng: 7.4820 },
  maitama: { lat: 9.0882, lng: 7.4934 },
  garki: { lat: 9.0331, lng: 7.4860 },
  lugbe: { lat: 8.9850, lng: 7.3720 },
  bwari: { lat: 9.2833, lng: 7.3833 },
  jabi: { lat: 9.0643, lng: 7.4250 },
};

function resolveRecyclerCoords(r: Recycler, idx: number): { lat: number; lng: number } {
  if (
    r.coordinates &&
    Number.isFinite(r.coordinates.lat) &&
    Number.isFinite(r.coordinates.lng) &&
    r.coordinates.lat !== 0 &&
    r.coordinates.lng !== 0
  ) {
    return { lat: r.coordinates.lat, lng: r.coordinates.lng };
  }
  const areaKey = (r.serviceAreas?.[0] || r.address || 'kubwa').toLowerCase();
  const match = Object.keys(ABUJA_AREA_COORDS).find((k) => areaKey.includes(k));
  const base = match ? ABUJA_AREA_COORDS[match] : ABUJA_AREA_COORDS.kubwa;
  // Deterministic tiny offset so multiple recyclers in the same area don't stack on 1 pixel
  const offsetLat = ((idx % 5) - 2) * 0.0035;
  const offsetLng = ((Math.floor(idx / 5) % 5) - 1) * 0.004;
  return { lat: base.lat + offsetLat, lng: base.lng + offsetLng };
}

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

  const mapMarkers: MapMarkerItem[] = useMemo(
    () =>
      recyclers.map((recycler, idx) => {
        const coords = resolveRecyclerCoords(recycler, idx);
        return {
          id: recycler.id,
          lat: coords.lat,
          lng: coords.lng,
          label: `₦${recycler.rates.pet}/kg`,
          active: selectedRecycler.id === recycler.id,
          muted: !recycler.openToday,
          kind: 'price',
          onPress: () => onSelectRecycler(recycler),
        };
      }),
    [recyclers, selectedRecycler.id, onSelectRecycler]
  );

  const selectedCenter = useMemo(() => {
    const idx = recyclers.findIndex((r) => r.id === selectedRecycler.id);
    return resolveRecyclerCoords(selectedRecycler, Math.max(0, idx));
  }, [recyclers, selectedRecycler]);

  return (
    <View style={styles.container}>
      {/* Map Header Instruction */}
      <View style={styles.mapHeaderBanner}>
        <Text style={styles.mapHeaderText}>
          Live Abuja map — tap any price pin to view that recycler.
        </Text>
      </View>

      {/* Real OpenStreetMap (Leaflet) Canvas */}
      <View style={styles.mapCanvasContainer}>
        <OsmLeafletMap
          center={selectedCenter}
          zoom={13}
          height={320}
          markers={mapMarkers}
          showLocateButton={true}
        />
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
