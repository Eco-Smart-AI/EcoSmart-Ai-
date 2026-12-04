import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { supabase } from '@/lib/supabase';

/**
 * One list of materials for the whole app. The ids match market_rates.bucket_id
 * in the database, which admin edits under "Market rates".
 */
export interface Material {
  id: string;
  title: string; // short name for chips and cards
  sub: string; // everyday examples
  min: number; // fallback market range (₦/kg) if rates can't load
  max: number;
}

export const MATERIALS: Material[] = [
  { id: 'pet', title: 'PET bottles', sub: 'Water and soft drink bottles', min: 80, max: 150 },
  { id: 'hdpe', title: 'Hard plastic', sub: 'Jerrycans, detergent, caps', min: 90, max: 140 },
  { id: 'sachet', title: 'Sachets and nylon', sub: 'Pure water sachets, wrappers', min: 30, max: 70 },
  { id: 'cans', title: 'Cans and foil', sub: 'Drink cans, foil', min: 500, max: 800 },
  { id: 'carton', title: 'Cardboard', sub: 'Cartons, boxes', min: 40, max: 80 },
  { id: 'paper', title: 'Paper', sub: 'Office paper, newspapers', min: 50, max: 100 },
  { id: 'glass', title: 'Glass', sub: 'Bottles, jars', min: 20, max: 40 },
  { id: 'steel', title: 'Scrap metal', sub: 'Iron, pipes, old pots', min: 250, max: 450 },
  { id: 'electronics', title: 'Electronics', sub: 'Phones, laptops, fans', min: 300, max: 800 },
  { id: 'batteries', title: 'Batteries', sub: 'Phone, car, AA', min: 250, max: 600 },
  { id: 'textiles', title: 'Clothes and fabric', sub: 'Old clothes, shoes', min: 50, max: 120 },
];

export const ABUJA_AREAS = [
  'Kubwa', 'Dutse', 'Byazhin', 'Bwari', 'Gwarinpa', 'Dawaki', 'Mpape',
  'Gwagwalada', 'Lugbe', 'Wuse', 'Garki', 'Maitama', 'Jabi', 'Lokogoma',
];

export function materialById(id?: string | null): Material {
  return MATERIALS.find((m) => m.id === id) || MATERIALS[0];
}

/** Older pickups saved a label (e.g. "PET bottles"); map it back to an id. */
export function materialIdFromLabel(label?: string | null): string {
  const l = (label || '').toLowerCase();
  const hit = MATERIALS.find((m) => m.id === l || m.title.toLowerCase() === l);
  if (hit) return hit.id;
  if (l.includes('pet') || l.includes('bottle')) return 'pet';
  if (l.includes('card') || l.includes('carton')) return 'carton';
  if (l.includes('can') || l.includes('alumin')) return 'cans';
  return 'pet';
}

export type MarketRates = Record<string, { min: number; max: number; avg: number }>;

let cachedRates: MarketRates | null = null;

/** Market price ranges per kg, as set by EcoSmart admin. */
export function useMarketRates(): MarketRates {
  const fallback: MarketRates = Object.fromEntries(
    MATERIALS.map((m) => [m.id, { min: m.min, max: m.max, avg: Math.round((m.min + m.max) / 2) }])
  );
  const [rates, setRates] = useState<MarketRates>(cachedRates || fallback);
  useEffect(() => {
    let alive = true;
    supabase
      .from('market_rates')
      .select('bucket_id, min_rate_naira, max_rate_naira, avg_rate_naira')
      .then(({ data }) => {
        if (!alive || !data?.length) return;
        const next: MarketRates = { ...fallback };
        for (const r of data as any[]) {
          next[r.bucket_id] = {
            min: Number(r.min_rate_naira) || 0,
            max: Number(r.max_rate_naira) || 0,
            avg: Number(r.avg_rate_naira) || 0,
          };
        }
        cachedRates = next;
        setRates(next);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return rates;
}

/* ---------- What the household is recycling right now ---------- */

export interface Selection {
  materialId: string;
  kg: number;
  area: string;
  /** The Scan this choice came from (links the pickup to it). Cleared once a pickup is made. */
  scanId?: string | null;
}

const KEY = 'ecosmart_selection';
let memorySelection: Selection | null = null;

export function getSelection(): Selection {
  if (memorySelection) return memorySelection;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && typeof s.materialId === 'string') {
          memorySelection = {
            materialId: materialById(s.materialId).id,
            kg: Math.max(0.5, Number(s.kg) || 3),
            area: typeof s.area === 'string' && s.area ? s.area : 'Kubwa',
            scanId: typeof s.scanId === 'string' ? s.scanId : null,
          };
          return memorySelection;
        }
      }
    } catch {}
  }
  return { materialId: 'pet', kg: 3, area: 'Kubwa' };
}

export function setSelection(patch: Partial<Selection>): Selection {
  // A new choice made without Scan isn't linked to an older scan.
  const fresh = 'materialId' in patch && !('scanId' in patch) ? { scanId: null } : {};
  const next = { ...getSelection(), ...fresh, ...patch };
  memorySelection = next;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

/**
 * Rough weight of one everyday item, so people can picture "3 kg" (e.g. ≈ 120 water bottles).
 * Guides only; the recycler's scale decides. Materials that vary too much (scrap metal,
 * electronics) have none.
 */
const ITEM_GUIDE: Record<string, { kg: number; one: string; many: string }> = {
  pet: { kg: 0.025, one: 'plastic bottle (50cl–1L)', many: 'plastic bottles (50cl–1L)' },
  hdpe: { kg: 0.15, one: 'detergent bottle or small jerrycan', many: 'detergent bottles or small jerrycans' },
  sachet: { kg: 0.003, one: 'pure water sachet', many: 'pure water sachets' },
  cans: { kg: 0.015, one: 'drink can', many: 'drink cans' },
  carton: { kg: 0.25, one: 'Indomie-size carton', many: 'Indomie-size cartons' },
  paper: { kg: 0.15, one: 'newspaper', many: 'newspapers' },
  glass: { kg: 0.35, one: 'glass bottle', many: 'glass bottles' },
  batteries: { kg: 0.025, one: 'AA battery', many: 'AA batteries' },
  textiles: { kg: 0.25, one: 'shirt or trouser', many: 'shirts or trousers' },
};

/** "about 120 plastic bottles (50cl–1L)" for this weight, or null if there's no good guide. */
export function itemsForKg(materialId: string, kg: number): string | null {
  const g = ITEM_GUIDE[materialId];
  if (!g || !(kg > 0)) return null;
  const raw = kg / g.kg;
  const n = raw >= 100 ? Math.round(raw / 10) * 10 : raw >= 20 ? Math.round(raw / 5) * 5 : Math.max(1, Math.round(raw));
  return `about ${n.toLocaleString('en-NG')} ${n === 1 ? g.one : g.many}`;
}
