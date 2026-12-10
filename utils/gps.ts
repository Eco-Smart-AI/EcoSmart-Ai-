import { Platform } from 'react-native';
import { supabase } from '@/lib/supabase';

export interface GpsCoords {
  lat: number;
  lng: number;
}

export interface PickupGpsState {
  household: GpsCoords | null;
  driver: GpsCoords | null;
  updatedAt: string | null;
}

/** Grab one-shot GPS coordinates from the browser/device (returns null if unavailable or denied). */
export function getCurrentGps(timeoutMs = 8000): Promise<GpsCoords | null> {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: Number(pos.coords.latitude.toFixed(6)), lng: Number(pos.coords.longitude.toFixed(6)) }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: timeoutMs }
    );
  });
}

/** Real straight-line distance in km between two GPS coordinates (Haversine). */
export function haversineKm(a: GpsCoords, b: GpsCoords): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const km = 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  return Math.round(km * 10) / 10;
}

/** Rough Abuja city driving ETA in minutes (~24 km/h average). */
export function estimateEtaMinutes(distanceKm: number): number {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) return 3;
  return Math.max(2, Math.round((distanceKm / 24) * 60));
}

/** Fetch yard GPS coordinates for all approved recyclers. */
export async function fetchRecyclerCoordsMap(): Promise<Record<string, GpsCoords>> {
  try {
    const { data, error } = await supabase.rpc('get_recycler_coords');
    if (error || !Array.isArray(data)) return {};
    const out: Record<string, GpsCoords> = {};
    data.forEach((r: any) => {
      if (r.user_id && Number.isFinite(r.yard_lat) && Number.isFinite(r.yard_lng)) {
        out[r.user_id] = { lat: Number(r.yard_lat), lng: Number(r.yard_lng) };
      }
    });
    return out;
  } catch {
    return {};
  }
}

/** Recycler sends live GPS while heading to a pickup. */
export async function updateDriverLocation(pickupId: string, coords: GpsCoords): Promise<boolean> {
  try {
    const { error } = await supabase.rpc('update_driver_location', {
      p_pickup_id: pickupId,
      p_lat: coords.lat,
      p_lng: coords.lng,
    });
    return !error;
  } catch {
    return false;
  }
}

/** Household / Recycler reads live GPS coordinates for an active pickup. */
export async function fetchPickupGps(pickupId: string): Promise<PickupGpsState | null> {
  try {
    const { data, error } = await supabase.rpc('get_pickup_gps', { p_pickup_id: pickupId });
    if (error || !Array.isArray(data) || !data.length) return null;
    const row = data[0];
    return {
      household:
        Number.isFinite(row.household_lat) && Number.isFinite(row.household_lng)
          ? { lat: Number(row.household_lat), lng: Number(row.household_lng) }
          : null,
      driver:
        Number.isFinite(row.driver_lat) && Number.isFinite(row.driver_lng)
          ? { lat: Number(row.driver_lat), lng: Number(row.driver_lng) }
          : null,
      updatedAt: row.driver_location_updated_at || null,
    };
  } catch {
    return null;
  }
}
