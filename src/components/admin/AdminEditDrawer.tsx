'use client';

import React, { useEffect, useState } from 'react';
import { X, Save, LocateFixed, ArrowRight, AlertTriangle } from 'lucide-react';
import { Cafe } from '@/types/cafe';
import { adminApi } from '@/lib/adminApi';
import MiniPinMap from '@/components/admin/MiniPinMap';
import { DEFAULT_SOLO_LAT, DEFAULT_SOLO_LNG } from '@/components/admin/adminHelpers';

interface AdminEditDrawerProps {
  cafe: Cafe | null;
  onClose: () => void;
  onSaved: (message: string, moveNext?: boolean) => void;
  hasNext?: boolean;
  variant?: 'drawer' | 'inline';
}

const SAFARI_NAME_KEY = 'cafepulse_safari_member_name';

function AdminEditDrawerContent({
  cafe,
  onClose,
  onSaved,
  hasNext = false,
  variant = 'drawer',
}: {
  cafe: Cafe;
  onClose: () => void;
  onSaved: (message: string, moveNext?: boolean) => void;
  hasNext?: boolean;
  variant?: 'drawer' | 'inline';
}) {
  const isInline = variant === 'inline';
  const [saving, setSaving] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [recordedBy, setRecordedBy] = useState(() => {
    if (typeof window === 'undefined') return '';
    try {
      return localStorage.getItem(SAFARI_NAME_KEY) || '';
    } catch {
      return '';
    }
  });
  const [pinLinkInput, setPinLinkInput] = useState('');
  const [pinParsing, setPinParsing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const am = cafe.amenities;

  const [form, setForm] = useState({
    name: cafe.name || '',
    address: cafe.address || '',
    district: cafe.district || '',
    latitude: String(cafe.latitude ?? ''),
    longitude: String(cafe.longitude ?? ''),
    opening_hours: cafe.opening_hours || '',
    cluster: (cafe.cluster || 'SPECIALTY_COFFEE') as string,
    crowd_density: (cafe.crowd_density as string) || 'MODERATE',
    moderation_status: (cafe.moderation_status || (cafe.is_active ? 'audited' : 'pending')) as string,
    has_wifi: am ? am.has_wifi !== false : true,
    wifi_speed_mbps: am?.wifi_speed_mbps ?? 0,
    wifi_stability: (am?.wifi_stability as string) || 'FAIR',
    wifi_policy: (am?.wifi_policy || '') as string,
    plug_score: (am?.plug_score as string) || 'LIMITED',
    noise_level: (am?.noise_level as string) || 'MODERATE',
    seating_type: (am?.seating_type || '') as string,
    price_tier: (am?.price_tier || '') as string,
    has_live_music: Boolean(am?.has_live_music),
    live_music_schedule: am?.live_music_schedule || '',
    smoking_area: am?.smoking_area || '',
    parking_info: am?.parking_info || '',
    air_conditioned: Boolean(am?.air_conditioned),
    has_outdoor: Boolean(am?.has_outdoor),
    has_prayer_room: Boolean(am?.has_prayer_room),
  });

  useEffect(() => {
    if (isInline) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, isInline]);

  const parsedLatNum = Number(form.latitude);
  const parsedLngNum = Number(form.longitude);
  const isDefaultPin =
    !Number.isFinite(parsedLatNum) ||
    !Number.isFinite(parsedLngNum) ||
    (Math.abs(parsedLatNum - DEFAULT_SOLO_LAT) < 0.0005 &&
      Math.abs(parsedLngNum - DEFAULT_SOLO_LNG) < 0.0005);
  const isWifiUnmeasured = form.has_wifi && (!Number(form.wifi_speed_mbps) || Number(form.wifi_speed_mbps) <= 0);
  const [confirmUnsafePublish, setConfirmUnsafePublish] = useState(false);

  const handleSave = async (moveNext = false, overrideStatus?: 'audited' | 'pending' | 'rejected') => {
    const targetStatus = overrideStatus || form.moderation_status;
    if (targetStatus === 'audited' && (isDefaultPin || isWifiUnmeasured) && !confirmUnsafePublish) {
      setConfirmUnsafePublish(true);
      setTimeout(() => setConfirmUnsafePublish(false), 5000);
      return;
    }
    setConfirmUnsafePublish(false);
    setSaving(true);
    setErrorMsg(null);
    try {
      const parsedLat = Number(form.latitude);
      const parsedLng = Number(form.longitude);
      if (!form.latitude.trim() || !form.longitude.trim() || !Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
        setErrorMsg('Latitude dan Longitude harus berupa angka yang valid.');
        setSaving(false);
        return;
      }
      const cleanRecorder = recordedBy.trim();
      if (cleanRecorder) {
        try {
          localStorage.setItem(SAFARI_NAME_KEY, cleanRecorder);
        } catch {
          // ignore storage errors
        }
      }
      await adminApi.updateCafe(cafe.id, {
        name: form.name.trim(),
        address: form.address.trim(),
        district: form.district.trim() || null,
        latitude: parsedLat,
        longitude: parsedLng,
        opening_hours: form.opening_hours.trim(),
        cluster: form.cluster,
        crowd_density: form.crowd_density,
        moderation_status: targetStatus,
        is_active: targetStatus === 'audited',
        recorded_by: cleanRecorder || undefined,
        amenities: {
          has_wifi: form.has_wifi,
          wifi_speed_mbps: form.has_wifi ? Number(form.wifi_speed_mbps) || 0 : 0,
          wifi_stability: form.wifi_stability,
          wifi_policy: form.has_wifi ? form.wifi_policy || null : null,
          plug_score: form.plug_score,
          noise_level: form.noise_level,
          seating_type: form.seating_type || null,
          price_tier: form.price_tier || null,
          has_live_music: form.has_live_music,
          live_music_schedule: form.has_live_music ? form.live_music_schedule.trim() || null : null,
          smoking_area: form.smoking_area || null,
          parking_info: form.parking_info || null,
          air_conditioned: form.air_conditioned,
          has_outdoor: form.has_outdoor,
          has_prayer_room: form.has_prayer_room,
        },
      });
      onSaved(
        targetStatus === 'audited'
          ? `"${form.name}" disimpan & tayang di peta publik.`
          : `"${form.name}" berhasil disimpan.`,
        moveNext
      );
      if (!moveNext && !isInline) onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan perubahan.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleSave(false);
  };

  const handleUseCurrentGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErrorMsg('Browser ini tidak mendukung GPS / Geolocation.');
      return;
    }
    setGpsLoading(true);
    setErrorMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setGpsLoading(false);
      },
      (err) => {
        setErrorMsg(`Gagal mengambil GPS: ${err.message}. Pastikan izin lokasi aktif.`);
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const panelBody = (
      <div
        role={isInline ? undefined : 'dialog'}
        aria-modal={isInline ? undefined : 'true'}
        className={
          isInline
            ? 'flex flex-col rounded-2xl border border-canvas-border bg-white shadow-xs overflow-hidden sticky top-20'
            : 'relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl'
        }
      >
        <div className="flex items-center justify-between border-b border-canvas-border bg-canvas-surface px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-roast-900 truncate">
              {isInline ? cafe.name : 'Edit Detail Kafe'}
            </h2>
            <p className="text-[11px] font-mono text-roast-500">
              ID #{cafe.id}
              {cafe.district ? ` · ${cafe.district}` : ''}
            </p>
          </div>
          {!isInline && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel edit"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-canvas-border bg-white text-roast-500 hover:text-roast-900"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {(isDefaultPin || isWifiUnmeasured) && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
              <div className="space-y-0.5">
                <p className="font-semibold">
                  {confirmUnsafePublish
                    ? 'Data belum lengkap — klik Tayangkan sekali lagi jika memang yakin.'
                    : 'Catatan sebelum ditayangkan:'}
                </p>
                <p className="text-amber-800">
                  {[
                    isDefaultPin ? 'Pin masih di titik tengah Solo (belum dikunci)' : '',
                    isWifiUnmeasured ? 'Kecepatan Wi-Fi belum diukur' : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-800">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 sm:col-span-2">
              <span className="font-semibold text-roast-800">Nama tempat</span>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2"
              />
            </label>

            <label className="space-y-1 sm:col-span-2">
              <span className="font-semibold text-roast-800">Alamat</span>
              <input
                type="text"
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-roast-800">Kecamatan</span>
              <input
                type="text"
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                placeholder="Mis. Banjarsari"
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-roast-800">Jam buka</span>
              <input
                type="text"
                value={form.opening_hours}
                onChange={(e) => setForm({ ...form, opening_hours: e.target.value })}
                placeholder="08:00 - 22:00 / 24 Jam"
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 font-mono"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-roast-800">Latitude</span>
              <input
                type="number"
                step="any"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 font-mono"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-roast-800">Longitude</span>
              <input
                type="number"
                step="any"
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 font-mono"
              />
            </label>

            <div className="sm:col-span-2 rounded-xl border border-canvas-border bg-canvas-surface p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-roast-800">
                  Safari Pin: GPS HP / Link Maps
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={gpsLoading}
                    onClick={handleUseCurrentGps}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                  >
                    <LocateFixed className="h-3 w-3" />
                    <span>{gpsLoading ? 'Mencari...' : 'Lokasi Saya'}</span>
                  </button>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${form.name} ${form.district || ''} Surakarta`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-crema-600 hover:underline"
                  >
                    Cari Maps ↗
                  </a>
                </div>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={pinLinkInput}
                  onChange={(e) => setPinLinkInput(e.target.value)}
                  placeholder="https://maps.app.goo.gl/... lalu klik Ambil Pin"
                  className="flex-1 rounded-lg border border-canvas-border bg-white px-2.5 py-1.5 text-[11px] font-mono focus:border-crema-500 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={pinParsing || !pinLinkInput.trim()}
                  onClick={async () => {
                    setPinParsing(true);
                    setErrorMsg(null);
                    try {
                      const res = await adminApi.parseGmapsUrl(pinLinkInput.trim());
                      const c = res.candidate;
                      setForm((prev) => ({
                        ...prev,
                        latitude: Number.isFinite(c.latitude) ? String(c.latitude) : prev.latitude,
                        longitude: Number.isFinite(c.longitude) ? String(c.longitude) : prev.longitude,
                        address: c.address && c.address !== 'Surakarta' ? c.address : prev.address,
                        district: c.district || prev.district,
                      }));
                      setPinLinkInput('');
                    } catch (err: unknown) {
                      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengurai tautan Maps.');
                    } finally {
                      setPinParsing(false);
                    }
                  }}
                  className="rounded-full bg-roast-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-crema-500 disabled:opacity-50 shrink-0"
                >
                  {pinParsing ? 'Mengurai...' : 'Ambil Pin'}
                </button>
              </div>
            </div>

            <div className="sm:col-span-2">
              <MiniPinMap
                latitude={Number(form.latitude)}
                longitude={Number(form.longitude)}
                heightClass="h-44"
                onChange={(lat, lng) =>
                  setForm((prev) => ({
                    ...prev,
                    latitude: String(lat),
                    longitude: String(lng),
                  }))
                }
              />
            </div>

            <label className="space-y-1">
              <span className="font-semibold text-roast-800">Klaster</span>
              <select
                value={form.cluster}
                onChange={(e) => setForm({ ...form, cluster: e.target.value })}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2"
              >
                <option value="SPECIALTY_COFFEE">Specialty Coffee</option>
                <option value="WARKOP_WEDANGAN">Warkop &amp; Wedangan</option>
                <option value="COFFEE_EATERY">Coffee &amp; Eatery</option>
                <option value="COWORKING_STUDY">Coworking / Study</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-roast-800">Status Tayang</span>
              <select
                value={form.moderation_status}
                onChange={(e) => setForm({ ...form, moderation_status: e.target.value })}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2"
              >
                <option value="audited">Tayang (Live)</option>
                <option value="pending">Antrean Safari</option>
                <option value="rejected">Arsip / Ditolak</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-roast-800">Harga</span>
              <select
                value={form.price_tier}
                onChange={(e) => setForm({ ...form, price_tier: e.target.value })}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2"
              >
                <option value="BUDGET">Budget (&lt; 20k)</option>
                <option value="MID">Menengah (20–35k)</option>
                <option value="PREMIUM">Premium (&gt; 35k)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-roast-800">Keramaian</span>
              <select
                value={form.crowd_density}
                onChange={(e) => setForm({ ...form, crowd_density: e.target.value })}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2"
              >
                <option value="LOW">Sepi</option>
                <option value="MODERATE">Sedang</option>
                <option value="FULL">Ramai</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-roast-800">Tipe duduk</span>
              <select
                value={form.seating_type}
                onChange={(e) => setForm({ ...form, seating_type: e.target.value })}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2"
              >
                <option value="">Belum dicek</option>
                <option value="MIXED">Campuran</option>
                <option value="WOODEN">Meja Kayu</option>
                <option value="SOFA">Sofa</option>
                <option value="BAR">Bar</option>
                <option value="OUTDOOR">Outdoor</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-roast-800">Stabilitas Wi-Fi</span>
              <select
                value={form.wifi_stability}
                onChange={(e) => setForm({ ...form, wifi_stability: e.target.value })}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2"
              >
                <option value="EXCELLENT">Sangat Stabil</option>
                <option value="FAIR">Cukup Stabil</option>
                <option value="POOR">Kurang Stabil</option>
              </select>
            </label>
          </div>

          {/* Wi-Fi section */}
          <div className="rounded-2xl border border-canvas-border bg-canvas-surface p-3.5 space-y-3">
            <label className="flex items-center justify-between font-semibold text-roast-900">
              <span>Tersedia Wi-Fi?</span>
              <input
                type="checkbox"
                checked={form.has_wifi}
                onChange={(e) => setForm({ ...form, has_wifi: e.target.checked })}
                className="h-4 w-4 accent-crema-500"
              />
            </label>

            {form.has_wifi && (
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  min={0}
                  value={form.wifi_speed_mbps}
                  onChange={(e) => setForm({ ...form, wifi_speed_mbps: Number(e.target.value) })}
                  placeholder="Mbps"
                  className="rounded-lg border border-canvas-border bg-white px-3 py-1.5 font-mono"
                />
                <select
                  value={form.wifi_policy}
                  onChange={(e) => setForm({ ...form, wifi_policy: e.target.value })}
                  className="rounded-lg border border-canvas-border bg-white px-3 py-1.5"
                >
                  <option value="">Belum dicek</option>
                  <option value="FREE">Bebas</option>
                  <option value="VOUCHER">Voucher per struk</option>
                  <option value="TIME_LIMITED">Batas durasi</option>
                </select>
              </div>
            )}
          </div>

          {/* Live Music & Extra WFC */}
          <div className="rounded-2xl border border-canvas-border bg-canvas-surface p-3.5 space-y-3">
            <label className="flex items-center justify-between font-semibold text-roast-900">
              <span>Ada Live Music?</span>
              <input
                type="checkbox"
                checked={form.has_live_music}
                onChange={(e) => setForm({ ...form, has_live_music: e.target.checked })}
                className="h-4 w-4 accent-crema-500"
              />
            </label>

            {form.has_live_music && (
              <input
                type="text"
                value={form.live_music_schedule}
                onChange={(e) => setForm({ ...form, live_music_schedule: e.target.value })}
                placeholder="Jadwal, mis. Jumat–Sabtu 19:30"
                className="w-full rounded-lg border border-canvas-border bg-white px-3 py-1.5"
              />
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={form.smoking_area}
                onChange={(e) => setForm({ ...form, smoking_area: e.target.value })}
                className="rounded-lg border border-canvas-border bg-white px-3 py-1.5"
              >
                <option value="">Area merokok: Belum dicek</option>
                <option value="NONE">Bebas asap</option>
                <option value="OUTDOOR">Outdoor saja</option>
                <option value="INDOOR_SEPARATED">Indoor terpisah</option>
                <option value="INDOOR_ALL">Indoor boleh</option>
              </select>
              <select
                value={form.parking_info}
                onChange={(e) => setForm({ ...form, parking_info: e.target.value })}
                className="rounded-lg border border-canvas-border bg-white px-3 py-1.5"
              >
                <option value="">Parkir: Belum dicek</option>
                <option value="MOTOR_ONLY">Motor saja</option>
                <option value="CAR_LIMITED">Mobil terbatas</option>
                <option value="CAR_SPACIOUS">Mobil luas</option>
              </select>
              <select
                value={form.plug_score}
                onChange={(e) => setForm({ ...form, plug_score: e.target.value })}
                className="rounded-lg border border-canvas-border bg-white px-3 py-1.5"
              >
                <option value="PLENTY">Colokan banyak</option>
                <option value="LIMITED">Colokan terbatas</option>
                <option value="NONE">Tanpa colokan</option>
              </select>
              <select
                value={form.noise_level}
                onChange={(e) => setForm({ ...form, noise_level: e.target.value })}
                className="rounded-lg border border-canvas-border bg-white px-3 py-1.5"
              >
                <option value="QUIET">Tenang</option>
                <option value="MODERATE">Sedang</option>
                <option value="NOISY">Ramai</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-[11px]">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={form.air_conditioned}
                  onChange={(e) => setForm({ ...form, air_conditioned: e.target.checked })}
                  className="accent-crema-500"
                />
                <span>AC</span>
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={form.has_outdoor}
                  onChange={(e) => setForm({ ...form, has_outdoor: e.target.checked })}
                  className="accent-crema-500"
                />
                <span>Outdoor</span>
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={form.has_prayer_room}
                  onChange={(e) => setForm({ ...form, has_prayer_room: e.target.checked })}
                  className="accent-crema-500"
                />
                <span>Mushola</span>
              </label>
            </div>
          </div>

          <label className="block space-y-1">
            <span className="font-semibold text-roast-700 text-[11px]">
              Dicatat oleh (opsional — tersimpan di audit log)
            </span>
            <input
              type="text"
              value={recordedBy}
              onChange={(e) => setRecordedBy(e.target.value)}
              placeholder="Mis. Raka / Tim Safari 1"
              className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-1.5 text-xs"
            />
          </label>

          <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-2 border-t border-canvas-border bg-white pt-3 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center gap-2">
              {!isInline && (
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full border border-canvas-border px-4 py-2 font-semibold text-roast-700"
                >
                  Batal
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-full border border-canvas-border bg-canvas-surface px-4 py-2 font-semibold text-roast-900 hover:border-crema-500 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? 'Menyimpan...' : isInline ? 'Simpan Draft' : 'Simpan'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {isInline && form.moderation_status !== 'audited' && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave(hasNext, 'audited')}
                  className="inline-flex items-center gap-1 rounded-full bg-crema-500 px-4 py-2 font-semibold text-white hover:bg-crema-600 disabled:opacity-60"
                >
                  <span>
                    {confirmUnsafePublish ? 'Tetap Tayangkan' : hasNext ? 'Simpan & Tayangkan' : 'Tayangkan'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
              {!isInline && hasNext && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave(true)}
                  className="inline-flex items-center gap-1 rounded-full bg-crema-500 px-4 py-2 font-semibold text-white hover:bg-crema-600 disabled:opacity-60"
                >
                  <span>Simpan &amp; Lanjut</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
  );

  if (isInline) return panelBody;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-roast-950/50 backdrop-blur-sm" onClick={onClose} />
      {panelBody}
    </div>
  );
}

export default function AdminEditDrawer({ cafe, onClose, onSaved, hasNext, variant = 'drawer' }: AdminEditDrawerProps) {
  if (!cafe) return null;
  return (
    <AdminEditDrawerContent
      key={cafe.id}
      cafe={cafe}
      onClose={onClose}
      onSaved={onSaved}
      hasNext={hasNext}
      variant={variant}
    />
  );
}
