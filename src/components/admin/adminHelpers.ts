import { Cafe } from '@/types/cafe';

export const DEFAULT_SOLO_LAT = -7.5694;
export const DEFAULT_SOLO_LNG = 110.8251;

export function getModerationStatus(c: Cafe): 'audited' | 'pending' | 'rejected' {
  const raw = (c.moderation_status || (c.is_active ? 'audited' : 'pending')).toLowerCase();
  if (raw === 'audited' || raw === 'rejected') return raw;
  return 'pending';
}

export function isLiveCafe(c: Cafe): boolean {
  return getModerationStatus(c) === 'audited';
}

export function isDefaultSoloPin(c: Cafe): boolean {
  if (!Number.isFinite(c.latitude) || !Number.isFinite(c.longitude)) return true;
  return (
    Math.abs(c.latitude - DEFAULT_SOLO_LAT) < 0.0005 &&
    Math.abs(c.longitude - DEFAULT_SOLO_LNG) < 0.0005
  );
}

export function isStaleOver90d(iso?: string | null): boolean {
  if (!iso) return true;
  const dt = new Date(iso).getTime();
  if (Number.isNaN(dt)) return true;
  return Date.now() - dt > 90 * 24 * 60 * 60 * 1000;
}

export interface CafeChecklist {
  pinOk: boolean;
  hoursOk: boolean;
  wifiOk: boolean;
  plugOk: boolean;
  completedCount: number;
  isComplete: boolean;
}

export function getCafeChecks(c: Cafe): CafeChecklist {
  const am = c.amenities;
  const pinOk = !isDefaultSoloPin(c);
  const hoursOk = Boolean(c.opening_hours && c.opening_hours.trim().length > 0);
  const wifiOk = Boolean(
    am && (am.has_wifi === false || (typeof am.wifi_speed_mbps === 'number' && am.wifi_speed_mbps > 0))
  );
  const plugOk = Boolean(am && am.plug_score);
  const completedCount = [pinOk, hoursOk, wifiOk, plugOk].filter(Boolean).length;
  return { pinOk, hoursOk, wifiOk, plugOk, completedCount, isComplete: completedCount === 4 };
}

export function formatWifiLabel(c: Cafe): string {
  const am = c.amenities;
  if (!am) return '—';
  if (am.has_wifi === false) return 'Tanpa Wi-Fi';
  if (typeof am.wifi_speed_mbps === 'number' && am.wifi_speed_mbps > 0) {
    return `${am.wifi_speed_mbps} Mbps`;
  }
  return 'Belum diuji';
}

export function formatShortDateId(iso?: string | null): string {
  if (!iso) return 'Belum tercatat';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Belum tercatat';
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export interface DistrictProgress {
  name: string;
  done: number;
  pending: number;
  total: number;
}

export function computeDistrictProgress(cafes: Cafe[]): DistrictProgress[] {
  const map = new Map<string, { done: number; pending: number }>();
  for (const c of cafes) {
    const status = getModerationStatus(c);
    if (status === 'rejected') continue;
    const key = (c.district || '').trim() || 'Belum diisi';
    const curr = map.get(key) || { done: 0, pending: 0 };
    if (status === 'audited') curr.done += 1;
    else curr.pending += 1;
    map.set(key, curr);
  }
  return Array.from(map.entries())
    .map(([name, v]) => ({ name, done: v.done, pending: v.pending, total: v.done + v.pending }))
    .sort((a, b) => {
      if (a.name === 'Belum diisi') return 1;
      if (b.name === 'Belum diisi') return -1;
      return b.total - a.total;
    });
}
