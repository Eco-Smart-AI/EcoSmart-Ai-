import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Navigation } from 'lucide-react-native';
import { colors, fonts } from '@/theme';
import { OsmLeafletMap, type MapMarkerItem } from '../maps/OsmLeafletMap';

interface Props {
  distanceKm?: number;
  etaMinutes?: number;
  driverCoords?: { lat: number; lng: number };
  householdCoords?: { lat: number; lng: number };
  driverLabel?: string;
}

const DEFAULT_HOUSEHOLD = { lat: 9.1538, lng: 7.3220 }; // Kubwa, Abuja
const DEFAULT_DRIVER = { lat: 9.1586, lng: 7.3168 };

export const LiveDriverMap: React.FC<Props> = ({
  distanceKm = 0.6,
  etaMinutes = 8,
  driverCoords = DEFAULT_DRIVER,
  householdCoords = DEFAULT_HOUSEHOLD,
  driverLabel = 'Recycler',
}) => {
  const markers: MapMarkerItem[] = useMemo(
    () => [
      {
        id: 'driver',
        lat: driverCoords.lat,
        lng: driverCoords.lng,
        label: driverLabel,
        kind: 'driver',
      },
      {
        id: 'household',
        lat: householdCoords.lat,
        lng: householdCoords.lng,
        label: 'Your pickup',
        kind: 'home',
      },
    ],
    [driverCoords.lat, driverCoords.lng, householdCoords.lat, householdCoords.lng, driverLabel]
  );

  const routePoints = useMemo(
    () => [driverCoords, householdCoords],
    [driverCoords, householdCoords]
  );

  return (
    <View style={styles.cardContainer}>
      {/* Top Banner with Distance Pill */}
      <View style={styles.mapTopBar}>
        <View style={styles.etaBox}>
          <Text style={styles.etaText}>About {etaMinutes} minutes</Text>
          <Text style={styles.etaSubText}>Get your recyclables ready by the gate</Text>
        </View>
        <View style={styles.distanceBadge}>
          <Navigation size={12} color={colors.action} />
          <Text style={styles.distanceBadgeText}>{distanceKm} km away</Text>
        </View>
      </View>

      {/* Real OpenStreetMap (Leaflet) Driver Tracking Map */}
      <View style={styles.mapCanvas}>
        <OsmLeafletMap
          center={householdCoords}
          zoom={14}
          height={210}
          markers={markers}
          routePoints={routePoints}
          showLocateButton={true}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: 14,
  },
  mapTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  etaBox: {
    flex: 1,
  },
  etaText: {
    fontFamily: fonts.interBold,
    fontSize: 15,
    color: colors.ink,
  },
  etaSubText: {
    fontFamily: fonts.interRegular,
    fontSize: 12,
    color: colors.inkMuted,
    marginTop: 2,
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  distanceBadgeText: {
    fontFamily: fonts.interBold,
    fontSize: 12,
    color: colors.action,
  },
  mapCanvas: {
    width: '100%',
    height: 210,
    backgroundColor: colors.brandTint,
  },
});
