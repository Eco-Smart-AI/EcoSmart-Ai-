import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MapPin, Navigation } from 'lucide-react-native';
import { colors, fonts } from '@/theme';

export interface MapMarkerItem {
  id: string;
  lat: number;
  lng: number;
  label: string;
  active?: boolean;
  muted?: boolean;
  kind?: 'price' | 'user' | 'driver' | 'home';
  onPress?: () => void;
}

interface OsmLeafletMapProps {
  center?: { lat: number; lng: number };
  zoom?: number;
  height?: number;
  markers?: MapMarkerItem[];
  routePoints?: Array<{ lat: number; lng: number }>;
  showLocateButton?: boolean;
  onUserLocation?: (coords: { lat: number; lng: number }) => void;
}

const DEFAULT_ABUJA_CENTER = { lat: 9.1538, lng: 7.3220 }; // Kubwa, Abuja

let leafletLoaderPromise: Promise<any> | null = null;

function ensureLeafletLoaded(): Promise<any> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  const w = window as any;
  if (w.L) return Promise.resolve(w.L);
  if (leafletLoaderPromise) return leafletLoaderPromise;

  leafletLoaderPromise = new Promise((resolve) => {
    if (!document.getElementById('leaflet-css-cdn')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css-cdn';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    if (!document.getElementById('leaflet-js-cdn')) {
      const script = document.createElement('script');
      script.id = 'leaflet-js-cdn';
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.async = true;
      script.onload = () => resolve((window as any).L || null);
      script.onerror = () => resolve(null);
      document.body.appendChild(script);
    } else {
      const check = setInterval(() => {
        if ((window as any).L) {
          clearInterval(check);
          resolve((window as any).L);
        }
      }, 100);
      setTimeout(() => {
        clearInterval(check);
        resolve((window as any).L || null);
      }, 8000);
    }
  });

  return leafletLoaderPromise;
}

function buildMarkerHtml(m: MapMarkerItem): string {
  if (m.kind === 'user') {
    return `<div style="width:18px;height:18px;border-radius:999px;background:#2563EB;border:3px solid #FFFFFF;box-shadow:0 0 0 6px rgba(37,99,235,0.22);"></div>`;
  }
  if (m.kind === 'driver') {
    return `<div style="padding:4px 9px;border-radius:999px;background:#166534;color:#FFFFFF;font-size:11px;font-weight:800;border:2px solid #FFFFFF;box-shadow:0 2px 8px rgba(0,0,0,0.25);white-space:nowrap;">🚚 ${m.label}</div>`;
  }
  if (m.kind === 'home') {
    return `<div style="padding:4px 9px;border-radius:999px;background:#0F172A;color:#FFFFFF;font-size:11px;font-weight:800;border:2px solid #FFFFFF;box-shadow:0 2px 8px rgba(0,0,0,0.25);white-space:nowrap;">📍 ${m.label}</div>`;
  }
  const bg = m.active ? '#2D6A2E' : m.muted ? '#E2E8F0' : '#FFFFFF';
  const fg = m.active ? '#FFFFFF' : m.muted ? '#64748B' : '#0F172A';
  const border = m.active ? '#1B4332' : '#CBD5E1';
  const scale = m.active ? 'transform:scale(1.1);z-index:999;' : '';
  return `<div style="padding:5px 10px;border-radius:999px;background:${bg};color:${fg};border:2px solid ${border};font-size:12px;font-weight:800;font-family:Inter,sans-serif;box-shadow:0 3px 10px rgba(0,0,0,0.18);white-space:nowrap;cursor:pointer;${scale}">${m.label}</div>`;
}

export const OsmLeafletMap: React.FC<OsmLeafletMapProps> = ({
  center = DEFAULT_ABUJA_CENTER,
  zoom = 13,
  height = 300,
  markers = [],
  routePoints,
  showLocateButton = false,
  onUserLocation,
}) => {
  const containerRef = useRef<any>(null);
  const mapRef = useRef<any>(null);
  const layerGroupRef = useRef<any>(null);
  const [ready, setReady] = useState(false);
  const [locating, setLocating] = useState(false);
  const [userGps, setUserGps] = useState<{ lat: number; lng: number } | null>(null);

  // Initialize Leaflet map once on web
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let cancelled = false;

    ensureLeafletLoaded().then((L) => {
      if (cancelled || !L || !containerRef.current || mapRef.current) return;

      const map = L.map(containerRef.current, {
        center: [center.lat, center.lng],
        zoom,
        zoomControl: true,
        attributionControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);

      layerGroupRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      setReady(true);

      setTimeout(() => {
        try {
          map.invalidateSize();
        } catch {}
      }, 200);
    });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch {}
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  // Update markers & route polyline when props change
  useEffect(() => {
    if (Platform.OS !== 'web' || !ready || !mapRef.current || !layerGroupRef.current) return;
    const L = (window as any).L;
    if (!L) return;

    const group = layerGroupRef.current;
    group.clearLayers();

    const allMarkers = [...markers];
    if (userGps) {
      allMarkers.push({
        id: '__user_gps__',
        lat: userGps.lat,
        lng: userGps.lng,
        label: 'You',
        kind: 'user',
      });
    }

    const boundsCoords: Array<[number, number]> = [];

    allMarkers.forEach((m) => {
      if (!Number.isFinite(m.lat) || !Number.isFinite(m.lng)) return;
      const icon = L.divIcon({
        className: 'ecosmart-osm-pin',
        html: buildMarkerHtml(m),
        iconSize: [0, 0],
        iconAnchor: [28, 16],
      });
      const marker = L.marker([m.lat, m.lng], { icon }).addTo(group);
      if (m.onPress) {
        marker.on('click', () => m.onPress && m.onPress());
      }
      boundsCoords.push([m.lat, m.lng]);
    });

    if (routePoints && routePoints.length >= 2) {
      const latlngs = routePoints.map((p) => [p.lat, p.lng]);
      L.polyline(latlngs, {
        color: '#2D6A2E',
        weight: 4,
        dashArray: '8, 6',
        opacity: 0.9,
      }).addTo(group);
      routePoints.forEach((p) => boundsCoords.push([p.lat, p.lng]));
    }

    if (boundsCoords.length >= 2) {
      try {
        mapRef.current.fitBounds(boundsCoords, { padding: [36, 36], maxZoom: 15 });
      } catch {}
    } else if (boundsCoords.length === 1) {
      try {
        mapRef.current.setView(boundsCoords[0], zoom);
      } catch {}
    }
  }, [ready, markers, routePoints, userGps, zoom]);

  const handleLocateMe = () => {
    if (Platform.OS !== 'web' || typeof navigator === 'undefined' || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserGps(coords);
        setLocating(false);
        onUserLocation?.(coords);
        if (mapRef.current) {
          mapRef.current.setView([coords.lat, coords.lng], 14);
        }
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  if (Platform.OS !== 'web') {
    return (
      <View style={[styles.nativeFallback, { height }]}>
        <MapPin size={24} color={colors.action} />
        <Text style={styles.nativeTitle}>Abuja Live Map (OpenStreetMap)</Text>
        <Text style={styles.nativeSub}>
          {markers.length} location{markers.length === 1 ? '' : 's'} mapped near Kubwa, Abuja
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.webWrap, { height }]}>
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 12,
          overflow: 'hidden',
          zIndex: 1,
        }}
      />
      {showLocateButton && (
        <TouchableOpacity
          style={styles.locateBtn}
          onPress={handleLocateMe}
          activeOpacity={0.85}
        >
          <Navigation size={13} color={colors.action} />
          <Text style={styles.locateBtnText}>{locating ? 'Locating…' : 'My GPS'}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  webWrap: {
    width: '100%',
    position: 'relative',
    backgroundColor: colors.brandTint,
    overflow: 'hidden',
  },
  locateBtn: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    zIndex: 400,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 4,
  },
  locateBtnText: {
    fontFamily: fonts.interBold,
    fontSize: 12,
    color: colors.ink,
  },
  nativeFallback: {
    width: '100%',
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 6,
  },
  nativeTitle: {
    fontFamily: fonts.interBold,
    fontSize: 14,
    color: colors.ink,
  },
  nativeSub: {
    fontFamily: fonts.interRegular,
    fontSize: 12,
    color: colors.inkMuted,
  },
});
