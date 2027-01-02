'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  ImagePlus,
  LocateFixed,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  Cafe,
  CafePhoto,
  CapacityTier,
  CrowdDensity,
  ParkLevel,
  PriceRange,
} from '@/types/cafe';
import { adminApi } from '@/lib/adminApi';
import { api } from '@/lib/api';
import {
  CLUSTER_OPTIONS,
  SOLO_DISTRICTS,
  SOLO_RAYA_DISTRICTS,
  detectSoloDistrict,
} from '@/lib/labels';
import MiniPinMap from '@/components/admin/MiniPinMap';
import PriceRangeSlider from '@/components/admin/PriceRangeSlider';
import { DEFAULT_SOLO_LAT, DEFAULT_SOLO_LNG } from '@/components/admin/adminHelpers';

interface AdminEditDrawerProps {
  cafe: Cafe | null;
  onClose: () => void;
  onSaved: (message: string, moveNext?: boolean) => void;
  hasNext?: boolean;
  variant?: 'drawer' | 'inline';
}

const SAFARI_NAME_KEY = 'cafepulse_safari_member_name';
const KNOWN_DISTRICTS = [...SOLO_DISTRICTS, ...SOLO_RAYA_DISTRICTS];

const SEATING_OPTIONS = [
  'Indoor AC',
  'Indoor Non-AC',
  'Outdoor / Teras',
  'Rooftop',
  'Lesehan',
  'Meja Panjang',
  'Bar / Solo',
  'Sofa',
];

const PLUG_DETAIL_OPTIONS = [
  'Stopkontak tiap meja',
  'Hanya di dinding',
  'Sedia kabel roll',
  'Bawa kabel roll sendiri',
];

const SMOKING_OPTIONS = [
  'Bebas asap indoor',
  'Indoor terpisah (AC)',
  'Outdoor boleh',
  'IQOS / Vape friendly',
];

const HOUR_PRESETS = [
  { label: '24 Jam', value: '24 Jam' },
  { label: '08–22', value: '08:00 - 22:00' },
  { label: '09–23', value: '09:00 - 23:00' },
  { label: '10–24', value: '10:00 - 24:00' },
];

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
  const am = cafe.amenities;
  const sd = am?.specs_detail || {};

  const initialDistrict = (cafe.district || '').trim();
  const isKnownDistrict = KNOWN_DISTRICTS.includes(initialDistrict);

  const [saving, setSaving] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [pinLinkInput, setPinLinkInput] = useState('');
  const [pinParsing, setPinParsing] = useState(false);
  const [liveCrowdBusy, setLiveCrowdBusy] = useState(false);
  const [liveCrowdNotice, setLiveCrowdNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmUnsafePublish, setConfirmUnsafePublish] = useState(false);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newPhotoCaption, setNewPhotoCaption] = useState('');

  const [recordedBy, setRecordedBy] = useState(() => {
    if (typeof window === 'undefined') return '';
    try {
      return localStorage.getItem(SAFARI_NAME_KEY) || '';
    } catch {
      return '';
    }
  });

  const [districtSelect, setDistrictSelect] = useState<string>(
    !initialDistrict ? '' : isKnownDistrict ? initialDistrict : '__CUSTOM__'
  );
  const [customDistrict, setCustomDistrict] = useState<string>(
    isKnownDistrict ? '' : initialDistrict
  );

  const [form, setForm] = useState({
    name: cafe.name || '',
    address: cafe.address || '',
    latitude: String(cafe.latitude ?? ''),
    longitude: String(cafe.longitude ?? ''),
    opening_hours: cafe.opening_hours || '',
    cluster: (cafe.cluster || 'COFFEE_SHOP') as string,
    moderation_status: (cafe.moderation_status || (cafe.is_active ? 'audited' : 'pending')) as string,
    has_wifi: am ? am.has_wifi !== false : true,
    wifi_speed_mbps: am?.wifi_speed_mbps ?? 0,
    wifi_stability: (am?.wifi_stability as string) || 'FAIR',
    wifi_policy: (am?.wifi_policy || '') as string,
    plug_score: (am?.plug_score as string) || 'LIMITED',
    noise_level: (am?.noise_level as string) || 'MODERATE',
    has_live_music: Boolean(am?.has_live_music),
    live_music_schedule: am?.live_music_schedule || '',
    air_conditioned: Boolean(am?.air_conditioned),
    has_outdoor: Boolean(am?.has_outdoor),
    has_prayer_room: Boolean(am?.has_prayer_room),
    has_toilet_clean: Boolean(sd.has_toilet_clean),
    capacity_tier: (sd.capacity_tier || '') as '' | CapacityTier,
    zone_notes: sd.zone_notes || '',
    park_motor: (sd.parking?.motor || '') as '' | ParkLevel,
    park_car: (sd.parking?.car || '') as '' | ParkLevel,
  });

  const [seatingZones, setSeatingZones] = useState<string[]>(sd.seating_zones || []);
  const [plugDetails, setPlugDetails] = useState<string[]>(sd.plug_details || []);
  const [smokingAreas, setSmokingAreas] = useState<string[]>(sd.smoking_areas || []);
  const [photos, setPhotos] = useState<CafePhoto[]>(sd.photos || []);

  const [drinkPrice, setDrinkPrice] = useState<PriceRange | null>(sd.price?.drink || null);
  const [foodAvailable, setFoodAvailable] = useState<boolean>(sd.price?.food !== null);
  const [foodPrice, setFoodPrice] = useState<PriceRange | null>(sd.price?.food || null);
  const [pastryAvailable, setPastryAvailable] = useState<boolean>(sd.price?.pastry !== null);
  const [pastryPrice, setPastryPrice] = useState<PriceRange | null>(sd.price?.pastry || null);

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

  const toggleArr = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const parsedLatNum = Number(form.latitude);
  const parsedLngNum = Number(form.longitude);
  const isDefaultPin =
    !Number.isFinite(parsedLatNum) ||
    !Number.isFinite(parsedLngNum) ||
    (Math.abs(parsedLatNum - DEFAULT_SOLO_LAT) < 0.0005 &&
      Math.abs(parsedLngNum - DEFAULT_SOLO_LNG) < 0.0005);
  const isWifiUnmeasured =
    form.has_wifi && (!Number(form.wifi_speed_mbps) || Number(form.wifi_speed_mbps) <= 0);

  const deriveLegacySmoking = (): string | null => {
    if (smokingAreas.length === 0) return null;
    if (smokingAreas.includes('Indoor terpisah (AC)')) return 'INDOOR_SEPARATED';
    if (smokingAreas.includes('Outdoor boleh')) return 'OUTDOOR';
    if (smokingAreas.includes('Bebas asap indoor')) return 'NONE';
    return null;
  };

  const deriveLegacyParking = (): string | null => {
    if (form.park_car === 'SPACIOUS') return 'CAR_SPACIOUS';
    if (form.park_car === 'LIMITED') return 'CAR_LIMITED';
    if (form.park_motor === 'LIMITED' || form.park_motor === 'SPACIOUS') return 'MOTOR_ONLY';
    return null;
  };

  const handleSave = async (
    moveNext = false,
    overrideStatus?: 'audited' | 'pending' | 'rejected'
  ) => {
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
      if (
        !form.latitude.trim() ||
        !form.longitude.trim() ||
        !Number.isFinite(parsedLatNum) ||
        !Number.isFinite(parsedLngNum)
      ) {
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
      const finalDistrict =
        districtSelect === '__CUSTOM__' ? customDistrict.trim() || null : districtSelect || null;

      await adminApi.updateCafe(cafe.id, {
        name: form.name.trim(),
        address: form.address.trim(),
        district: finalDistrict,
        latitude: parsedLatNum,
        longitude: parsedLngNum,
        opening_hours: form.opening_hours.trim(),
        cluster: form.cluster,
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
          has_live_music: form.has_live_music,
          live_music_schedule: form.has_live_music
            ? form.live_music_schedule.trim() || null
            : null,
          smoking_area: deriveLegacySmoking(),
          parking_info: deriveLegacyParking(),
          air_conditioned: form.air_conditioned || seatingZones.includes('Indoor AC'),
          has_outdoor: form.has_outdoor || seatingZones.includes('Outdoor / Teras'),
          has_prayer_room: form.has_prayer_room,
          specs_detail: {
            price: {
              drink: drinkPrice,
              food: foodAvailable ? foodPrice : null,
              pastry: pastryAvailable ? pastryPrice : null,
            },
            seating_zones: seatingZones,
            capacity_tier: form.capacity_tier || null,
            zone_notes: form.zone_notes.trim() || null,
            plug_details: plugDetails,
            smoking_areas: smokingAreas,
            parking: {
              motor: form.park_motor || null,
              car: form.park_car || null,
            },
            has_toilet_clean: form.has_toilet_clean,
            photos,
          },
        },
      });
      onSaved(
        targetStatus === 'audited'
          ? `"${form.name}" disimpan & tayang di peta publik.`
          : targetStatus === 'rejected'
          ? `"${form.name}" dipindahkan ke arsip.`
          : `"${form.name}" berhasil disimpan sebagai draft.`,
        moveNext
      );
      if (!moveNext && !isInline) onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan perubahan.');
    } finally {
      setSaving(false);
    }
  };

  const handleUseCurrentGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErrorMsg('Browser ini belum mendukung GPS / Geolocation.');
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
        setErrorMsg(`Gagal mengambil lokasi GPS: ${err.message}. Pastikan izin lokasi aktif.`);
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleParseGmapsLink = async () => {
    if (!pinLinkInput.trim()) return;
    setPinParsing(true);
    setErrorMsg(null);
    try {
      const res = await adminApi.parseGmapsUrl(pinLinkInput.trim());
      const c = res.candidate;
      const detectedDist = detectSoloDistrict(c.district || c.address);
      setForm((prev) => ({
        ...prev,
        name: c.name && c.name.trim() ? c.name.trim() : prev.name,
        address: c.address && c.address !== 'Surakarta' ? c.address : prev.address,
        latitude: Number.isFinite(c.latitude) ? String(c.latitude) : prev.latitude,
        longitude: Number.isFinite(c.longitude) ? String(c.longitude) : prev.longitude,
      }));
      if (detectedDist) {
        setDistrictSelect(detectedDist);
        setCustomDistrict('');
      } else if (c.district) {
        setDistrictSelect('__CUSTOM__');
        setCustomDistrict(c.district);
      }
      setPinLinkInput('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membaca link Google Maps.');
    } finally {
      setPinParsing(false);
    }
  };

  const handleLiveCrowdCheckin = async (status: CrowdDensity) => {
    setLiveCrowdBusy(true);
    setLiveCrowdNotice(null);
    try {
      await api.submitCrowdPulse(cafe.id, status);
      const lbl = status === 'LOW' ? 'Sepi' : status === 'MODERATE' ? 'Sedang' : 'Ramai';
      setLiveCrowdNotice(`Laporan live tercatat: ${lbl} sekarang.`);
    } catch (err: unknown) {
      setLiveCrowdNotice(err instanceof Error ? err.message : 'Gagal mencatat keramaian live.');
    } finally {
      setLiveCrowdBusy(false);
    }
  };

  const handleAddPhoto = () => {
    const cleanUrl = newPhotoUrl.trim();
    if (!cleanUrl || (!cleanUrl.startsWith('https://') && !cleanUrl.startsWith('http://'))) {
      setErrorMsg('URL foto harus diawali https:// atau http://.');
      return;
    }
    setPhotos((prev) => [
      ...prev,
      { url: cleanUrl, caption: newPhotoCaption.trim() || null, credit: recordedBy.trim() || 'Tim Safari' },
    ]);
    setNewPhotoUrl('');
    setNewPhotoCaption('');
    setErrorMsg(null);
  };

  const statusMeta =
    form.moderation_status === 'audited'
      ? { label: 'Tayang Live', cls: 'border-emerald-200 bg-emerald-50 text-emerald-800' }
      : form.moderation_status === 'rejected'
      ? { label: 'Arsip / Ditolak', cls: 'border-rose-200 bg-rose-50 text-rose-700' }
      : { label: 'Antrean Safari', cls: 'border-amber-200 bg-amber-50 text-amber-800' };

  const panelBody = (
    <div
      role={isInline ? undefined : 'dialog'}
      aria-modal={isInline ? undefined : 'true'}
      className={
        isInline
          ? 'flex flex-col rounded-2xl border border-canvas-border bg-white shadow-xs overflow-hidden'
          : 'relative z-10 flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl'
      }
    >
      {/* Header — Status badge only (no dropdown in the middle of the form!) */}
      <div className="flex items-start justify-between gap-3 border-b border-canvas-border bg-canvas-surface px-5 py-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${statusMeta.cls}`}>
              {statusMeta.label}
            </span>
            <span className="font-mono text-[10px] text-roast-400">ID #{cafe.id}</span>
          </div>
          <h2 className="text-sm sm:text-base font-bold text-roast-900 truncate">
            {form.name || cafe.name}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              `${form.name} ${districtSelect && districtSelect !== '__CUSTOM__' ? districtSelect : ''} Surakarta`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-canvas-border bg-white px-3 py-1.5 text-[11px] font-semibold text-roast-700 hover:border-crema-500"
          >
            <span>Cek Maps</span>
            <ExternalLink className="h-3 w-3" />
          </a>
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
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSave(false);
        }}
        className="flex-1 overflow-y-auto p-5 space-y-4 text-xs pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        {(isDefaultPin || isWifiUnmeasured) && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <p className="font-semibold">
                {confirmUnsafePublish
                  ? 'Data belum lengkap — klik Tayangkan sekali lagi kalau memang yakin.'
                  : 'Catatan sebelum ditayangkan:'}
              </p>
              <p className="text-amber-800">
                {[
                  isDefaultPin ? 'Pin masih di titik tengah Solo' : '',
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

        {/* 0. AUTO-FILL FROM GOOGLE MAPS / GPS AT THE VERY TOP */}
        <section className="rounded-2xl border border-canvas-border bg-canvas-surface p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-roast-900">0. Isi Cepat dari Link Google Maps / GPS</h3>
            <button
              type="button"
              disabled={gpsLoading}
              onClick={handleUseCurrentGps}
              className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              <span>{gpsLoading ? 'Mencari GPS...' : 'Lokasi Saya (GPS)'}</span>
            </button>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={pinLinkInput}
              onChange={(e) => setPinLinkInput(e.target.value)}
              placeholder="Tempel link share Google Maps (maps.app.goo.gl/...)"
              className="flex-1 rounded-xl border border-canvas-border bg-white px-3 py-2 text-xs focus:border-crema-500 focus:outline-none"
            />
            <button
              type="button"
              disabled={pinParsing || !pinLinkInput.trim()}
              onClick={() => void handleParseGmapsLink()}
              className="rounded-full bg-roast-900 px-4 py-2 text-[11px] font-semibold text-white hover:bg-crema-500 disabled:opacity-50 shrink-0"
            >
              {pinParsing ? 'Membaca...' : 'Ambil Data'}
            </button>
          </div>
          <p className="text-[11px] text-roast-500">
            Mengisi koordinat pin, nama, alamat, dan kecamatan otomatis. Jam buka tidak tersedia di URL Maps — pakai tombol cepat di bawah atau cek di Google Maps.
          </p>
        </section>

        {/* 1. IDENTITAS, KECAMATAN DROPDOWN, JAM & PETA */}
        <section className="rounded-2xl border border-canvas-border bg-white p-4 space-y-3">
          <h3 className="font-bold text-roast-900">1. Identitas, Lokasi &amp; Jam Buka</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 sm:col-span-2">
              <span className="font-semibold text-roast-700">Nama tempat</span>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 focus:border-crema-500 focus:bg-white focus:outline-none"
              />
            </label>

            <label className="space-y-1 sm:col-span-2">
              <span className="font-semibold text-roast-700">Alamat</span>
              <input
                type="text"
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 focus:border-crema-500 focus:bg-white focus:outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-roast-700">Kecamatan / Area</span>
              <select
                value={districtSelect}
                onChange={(e) => setDistrictSelect(e.target.value)}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 focus:border-crema-500 focus:bg-white focus:outline-none"
              >
                <option value="">— Pilih kecamatan —</option>
                <optgroup label="Kota Surakarta">
                  {SOLO_DISTRICTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </optgroup>
                <optgroup label="Solo Raya (Perbatasan)">
                  {SOLO_RAYA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </optgroup>
                <option value="__CUSTOM__">Lainnya (ketik manual)...</option>
              </select>
            </label>

            {districtSelect === '__CUSTOM__' && (
              <label className="space-y-1">
                <span className="font-semibold text-roast-700">Tulis kecamatan / area lain</span>
                <input
                  type="text"
                  value={customDistrict}
                  onChange={(e) => setCustomDistrict(e.target.value)}
                  placeholder="Mis. Ngemplak, Boyolali"
                  className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 focus:border-crema-500 focus:bg-white focus:outline-none"
                />
              </label>
            )}

            <div className="space-y-1.5">
              <label className="block space-y-1">
                <span className="font-semibold text-roast-700">Jam buka</span>
                <input
                  type="text"
                  value={form.opening_hours}
                  onChange={(e) => setForm({ ...form, opening_hours: e.target.value })}
                  placeholder="Mis. 08:00 - 23:00"
                  className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 font-mono focus:border-crema-500 focus:bg-white focus:outline-none"
                />
              </label>
              <div className="flex flex-wrap gap-1">
                {HOUR_PRESETS.map((hp) => (
                  <button
                    key={hp.label}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, opening_hours: hp.value }))}
                    className="rounded-full border border-canvas-border bg-canvas-surface px-2.5 py-0.5 text-[10px] font-semibold text-roast-700 hover:border-crema-500"
                  >
                    {hp.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <MiniPinMap
            latitude={parsedLatNum}
            longitude={parsedLngNum}
            heightClass="h-44"
            onChange={(lat, lng) =>
              setForm((prev) => ({ ...prev, latitude: String(lat), longitude: String(lng) }))
            }
          />
          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-roast-500">Latitude</span>
              <input
                type="number"
                step="any"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-1.5 font-mono text-[11px]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-roast-500">Longitude</span>
              <input
                type="number"
                step="any"
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-1.5 font-mono text-[11px]"
              />
            </label>
          </div>
        </section>

        {/* 2. 6 KLASTER TEGAS */}
        <section className="rounded-2xl border border-canvas-border bg-white p-4 space-y-2.5">
          <h3 className="font-bold text-roast-900">2. Jenis Tempat (Klaster)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {CLUSTER_OPTIONS.map((opt) => {
              const active = form.cluster === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, cluster: opt.value }))}
                  className={`rounded-xl border p-2.5 text-left transition-colors ${
                    active
                      ? 'border-crema-500 bg-crema-50 shadow-[inset_0_0_0_1px_#C86237]'
                      : 'border-canvas-border bg-canvas-surface hover:border-canvas-border-hover'
                  }`}
                >
                  <span className="block font-bold text-roast-900">{opt.label}</span>
                  <span className="block text-[10px] text-roast-500 mt-0.5 leading-snug">
                    {opt.description}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. HARGA (CHIP + DUAL-THUMB SLIDER + INPUT MANUAL) */}
        <section className="rounded-2xl border border-canvas-border bg-white p-4 space-y-3">
          <div>
            <h3 className="font-bold text-roast-900">3. Kisaran Harga</h3>
            <p className="text-[11px] text-roast-500">
              Pilih chip cepat, geser slider dua ujung, atau ketik nominal langsung.
            </p>
          </div>
          <PriceRangeSlider
            label="Minuman"
            value={drinkPrice}
            available={true}
            maxBound={100000}
            step={1000}
            presets={[
              { label: '<15k', min: 8000, max: 15000 },
              { label: '15–25k', min: 15000, max: 25000 },
              { label: '25–35k', min: 25000, max: 35000 },
              { label: '35k+', min: 35000, max: 65000 },
            ]}
            onChange={setDrinkPrice}
          />
          <PriceRangeSlider
            label="Makanan Berat"
            value={foodPrice}
            available={foodAvailable}
            toggleable
            maxBound={150000}
            step={5000}
            presets={[
              { label: '<25k', min: 10000, max: 25000 },
              { label: '25–45k', min: 25000, max: 45000 },
              { label: '45k+', min: 45000, max: 95000 },
            ]}
            onToggleAvailable={(avail) => {
              setFoodAvailable(avail);
              if (!avail) setFoodPrice(null);
            }}
            onChange={setFoodPrice}
          />
          <PriceRangeSlider
            label="Pastry / Snack / Dessert"
            value={pastryPrice}
            available={pastryAvailable}
            toggleable
            maxBound={100000}
            step={5000}
            presets={[
              { label: '<20k', min: 10000, max: 20000 },
              { label: '20–35k', min: 20000, max: 35000 },
              { label: '35k+', min: 35000, max: 65000 },
            ]}
            onToggleAvailable={(avail) => {
              setPastryAvailable(avail);
              if (!avail) setPastryPrice(null);
            }}
            onChange={setPastryPrice}
          />
        </section>

        {/* 4. KARAKTER SUASANA (STATIS) */}
        <section className="rounded-2xl border border-canvas-border bg-white p-4 space-y-2.5">
          <h3 className="font-bold text-roast-900">4. Karakter Suasana (Akustik Tetap)</h3>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'QUIET', label: 'Tenang (fokus kerja/baca)' },
              { id: 'MODERATE', label: 'Sedang (musik santai & ngobrol)' },
              { id: 'NOISY', label: 'Ramai (bising / musik kencang)' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, noise_level: opt.id }))}
                className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-colors ${
                  form.noise_level === opt.id
                    ? 'bg-roast-900 text-white'
                    : 'border border-canvas-border bg-canvas-surface text-roast-700 hover:border-crema-500'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        {/* 4b. KERAMAIAN LIVE (TERPISAH!) */}
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-roast-900 flex items-center gap-2">
              <span className="rounded-full bg-emerald-600 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                LIVE
              </span>
              <span>Update Keramaian Saat Ini</span>
            </h3>
            <span className="text-[11px] text-roast-500">Terpisah dari data statis</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['LOW', 'Sepi sekarang'],
                ['MODERATE', 'Sedang sekarang'],
                ['FULL', 'Ramai / Penuh'],
              ] as Array<[CrowdDensity, string]>
            ).map(([status, lbl]) => (
              <button
                key={status}
                type="button"
                disabled={liveCrowdBusy}
                onClick={() => void handleLiveCrowdCheckin(status)}
                className="rounded-full border border-emerald-300 bg-white px-3.5 py-1.5 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-600 hover:text-white disabled:opacity-50 transition-colors"
              >
                {lbl}
              </button>
            ))}
          </div>
          {liveCrowdNotice && <p className="text-[11px] font-medium text-emerald-800">{liveCrowdNotice}</p>}
        </section>

        {/* 5. AREA DUDUK & KAPASITAS */}
        <section className="rounded-2xl border border-canvas-border bg-white p-4 space-y-3">
          <h3 className="font-bold text-roast-900">5. Area Duduk &amp; Kapasitas</h3>
          <div className="flex flex-wrap gap-2">
            {SEATING_OPTIONS.map((item) => (
              <label
                key={item}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold cursor-pointer ${
                  seatingZones.includes(item)
                    ? 'border-crema-500 bg-crema-50 text-roast-900'
                    : 'border-canvas-border bg-canvas-surface text-roast-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={seatingZones.includes(item)}
                  onChange={() => toggleArr(seatingZones, setSeatingZones, item)}
                  className="accent-crema-500"
                />
                <span>{item}</span>
              </label>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="font-semibold text-roast-700">Skala kapasitas</span>
              <select
                value={form.capacity_tier}
                onChange={(e) => setForm({ ...form, capacity_tier: e.target.value as '' | CapacityTier })}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2"
              >
                <option value="">— Belum dicek —</option>
                <option value="SMALL">Kecil (&lt; 20 kursi)</option>
                <option value="MEDIUM">Sedang (20–50 kursi)</option>
                <option value="LARGE">Besar (50+ kursi)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-roast-700">Jumlah ruangan / lantai</span>
              <input
                type="text"
                value={form.zone_notes}
                onChange={(e) => setForm({ ...form, zone_notes: e.target.value })}
                placeholder="Mis. 2 lantai, 3 zona"
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2"
              />
            </label>
          </div>
        </section>

        {/* 6. WI-FI */}
        <section className="rounded-2xl border border-canvas-border bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-roast-900">6. Wi-Fi</h3>
            <label className="inline-flex items-center gap-2 font-semibold text-roast-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.has_wifi}
                onChange={(e) => setForm({ ...form, has_wifi: e.target.checked })}
                className="h-4 w-4 accent-crema-500"
              />
              <span>Tersedia Wi-Fi</span>
            </label>
          </div>
          {form.has_wifi && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <label className="space-y-1">
                <span className="font-semibold text-roast-700">Kecepatan (Mbps)</span>
                <input
                  type="number"
                  min={0}
                  value={form.wifi_speed_mbps}
                  onChange={(e) => setForm({ ...form, wifi_speed_mbps: Number(e.target.value) })}
                  className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-roast-700">Kebijakan</span>
                <select
                  value={form.wifi_policy}
                  onChange={(e) => setForm({ ...form, wifi_policy: e.target.value })}
                  className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2"
                >
                  <option value="">Belum dicek</option>
                  <option value="FREE">Bebas</option>
                  <option value="VOUCHER">Voucher per struk</option>
                  <option value="TIME_LIMITED">Batas durasi</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-roast-700">Stabilitas</span>
                <select
                  value={form.wifi_stability}
                  onChange={(e) => setForm({ ...form, wifi_stability: e.target.value })}
                  className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2"
                >
                  <option value="EXCELLENT">Sangat stabil</option>
                  <option value="FAIR">Cukup stabil</option>
                  <option value="POOR">Kurang stabil</option>
                </select>
              </label>
            </div>
          )}
        </section>

        {/* 7. COLOKAN */}
        <section className="rounded-2xl border border-canvas-border bg-white p-4 space-y-2.5">
          <h3 className="font-bold text-roast-900">7. Colokan Listrik</h3>
          <div className="flex flex-wrap gap-1.5">
            {[
              ['PLENTY', 'Banyak'],
              ['LIMITED', 'Terbatas'],
              ['NONE', 'Tidak ada'],
            ].map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, plug_score: val }))}
                className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold ${
                  form.plug_score === val
                    ? 'bg-crema-500 text-white'
                    : 'border border-canvas-border bg-canvas-surface text-roast-700'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {PLUG_DETAIL_OPTIONS.map((item) => (
              <label
                key={item}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold cursor-pointer ${
                  plugDetails.includes(item)
                    ? 'border-crema-500 bg-crema-50 text-roast-900'
                    : 'border-canvas-border bg-canvas-surface text-roast-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={plugDetails.includes(item)}
                  onChange={() => toggleArr(plugDetails, setPlugDetails, item)}
                  className="accent-crema-500"
                />
                <span>{item}</span>
              </label>
            ))}
          </div>
        </section>

        {/* 8. AREA MEROKOK */}
        <section className="rounded-2xl border border-canvas-border bg-white p-4 space-y-2.5">
          <h3 className="font-bold text-roast-900">8. Area Merokok (bisa pilih lebih dari satu)</h3>
          <div className="flex flex-wrap gap-2">
            {SMOKING_OPTIONS.map((item) => (
              <label
                key={item}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold cursor-pointer ${
                  smokingAreas.includes(item)
                    ? 'border-crema-500 bg-crema-50 text-roast-900'
                    : 'border-canvas-border bg-canvas-surface text-roast-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={smokingAreas.includes(item)}
                  onChange={() => toggleArr(smokingAreas, setSmokingAreas, item)}
                  className="accent-crema-500"
                />
                <span>{item}</span>
              </label>
            ))}
          </div>
        </section>

        {/* 9. PARKIR (PISAH MOTOR & MOBIL) */}
        <section className="rounded-2xl border border-canvas-border bg-white p-4 space-y-2.5">
          <h3 className="font-bold text-roast-900">9. Parkir (Motor &amp; Mobil Terpisah)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="font-semibold text-roast-700">Parkir Motor</span>
              <select
                value={form.park_motor}
                onChange={(e) => setForm({ ...form, park_motor: e.target.value as '' | ParkLevel })}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2"
              >
                <option value="">— Belum dicek —</option>
                <option value="NONE">Tidak ada</option>
                <option value="LIMITED">Terbatas (pinggir jalan)</option>
                <option value="SPACIOUS">Lega (halaman khusus)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-roast-700">Parkir Mobil</span>
              <select
                value={form.park_car}
                onChange={(e) => setForm({ ...form, park_car: e.target.value as '' | ParkLevel })}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2"
              >
                <option value="">— Belum dicek —</option>
                <option value="NONE">Tidak ada</option>
                <option value="LIMITED">Terbatas (1–4 mobil)</option>
                <option value="SPACIOUS">Lega (5+ mobil)</option>
              </select>
            </label>
          </div>
        </section>

        {/* 10. LIVE MUSIC & FASILITAS */}
        <section className="rounded-2xl border border-canvas-border bg-white p-4 space-y-3">
          <h3 className="font-bold text-roast-900">10. Live Music &amp; Fasilitas Lain</h3>
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2 rounded-xl border border-canvas-border bg-canvas-surface px-3 py-1.5 font-semibold text-roast-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.has_live_music}
                onChange={(e) => setForm({ ...form, has_live_music: e.target.checked })}
                className="accent-crema-500"
              />
              <span>Ada Live Music</span>
            </label>
            {form.has_live_music && (
              <input
                type="text"
                value={form.live_music_schedule}
                onChange={(e) => setForm({ ...form, live_music_schedule: e.target.value })}
                placeholder="Jadwal, mis. Jumat–Sabtu 19:30"
                className="flex-1 min-w-[180px] rounded-xl border border-canvas-border bg-canvas-surface px-3 py-1.5"
              />
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'air_conditioned', label: 'Ruang AC' },
              { key: 'has_outdoor', label: 'Area Outdoor' },
              { key: 'has_prayer_room', label: 'Mushola' },
              { key: 'has_toilet_clean', label: 'Toilet bersih' },
            ].map((item) => {
              const checked = Boolean(form[item.key as keyof typeof form]);
              return (
                <label
                  key={item.key}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold cursor-pointer ${
                    checked
                      ? 'border-crema-500 bg-crema-50 text-roast-900'
                      : 'border-canvas-border bg-canvas-surface text-roast-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => setForm({ ...form, [item.key]: e.target.checked })}
                    className="accent-crema-500"
                  />
                  <span>{item.label}</span>
                </label>
              );
            })}
          </div>
        </section>

        {/* 11. SLOT FOTO (SIAP UNTUK UPLOAD MANDIRI NANTI) */}
        <section className="rounded-2xl border border-dashed border-canvas-border bg-canvas-surface/60 p-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <ImagePlus className="h-4 w-4 text-roast-500" />
            <h3 className="font-bold text-roast-900">11. Foto Kafe (Opsional · Siap Upload Nanti)</h3>
          </div>
          <p className="text-[11px] text-roast-500">
            Simpan URL foto milik tim sendiri (bukan hasil scrape Google Maps) agar aman dipasang di peta.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={newPhotoUrl}
              onChange={(e) => setNewPhotoUrl(e.target.value)}
              placeholder="https://... (link foto WebP/JPG)"
              className="flex-1 rounded-xl border border-canvas-border bg-white px-3 py-1.5 text-[11px]"
            />
            <input
              type="text"
              value={newPhotoCaption}
              onChange={(e) => setNewPhotoCaption(e.target.value)}
              placeholder="Keterangan singkat"
              className="sm:w-44 rounded-xl border border-canvas-border bg-white px-3 py-1.5 text-[11px]"
            />
            <button
              type="button"
              onClick={handleAddPhoto}
              className="rounded-full border border-canvas-border bg-white px-3 py-1.5 text-[11px] font-semibold text-roast-800 hover:border-crema-500 shrink-0"
            >
              Tambah
            </button>
          </div>
          {photos.length > 0 && (
            <div className="space-y-1.5 pt-1">
              {photos.map((p, idx) => (
                <div
                  key={`${p.url}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-[11px]"
                >
                  <span className="truncate font-mono text-roast-700">
                    {p.caption ? `${p.caption} · ` : ''}
                    {p.url}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-rose-600 hover:text-rose-800 shrink-0"
                    aria-label="Hapus foto"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* PENCATAT */}
        <section className="rounded-2xl border border-canvas-border bg-canvas-surface p-3.5">
          <label className="block space-y-1">
            <span className="font-semibold text-roast-700 text-[11px]">
              Dicatat oleh (tersimpan otomatis di perangkat ini)
            </span>
            <input
              type="text"
              value={recordedBy}
              onChange={(e) => setRecordedBy(e.target.value)}
              placeholder="Mis. Izer / Tim Safari 1"
              className="w-full rounded-xl border border-canvas-border bg-white px-3 py-1.5 text-xs"
            />
          </label>
        </section>

        {/* STICKY FOOTER */}
        <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-2 border-t border-canvas-border bg-white/95 backdrop-blur-sm -mx-5 px-5 pt-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-2">
            {form.moderation_status !== 'rejected' && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave(false, 'rejected')}
                className="rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-[11px] font-semibold text-rose-700 hover:bg-rose-600 hover:text-white disabled:opacity-50"
              >
                Arsipkan
              </button>
            )}
            {!isInline && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-canvas-border px-3.5 py-2 font-semibold text-roast-700"
              >
                Batal
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full border border-canvas-border bg-canvas-surface px-4 py-2 font-semibold text-roast-900 hover:border-crema-500 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>
                {saving
                  ? 'Menyimpan...'
                  : form.moderation_status === 'audited'
                  ? 'Simpan'
                  : 'Simpan Draft'}
              </span>
            </button>
            {(form.moderation_status !== 'audited' || hasNext) && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave(hasNext, 'audited')}
                className="inline-flex items-center gap-1 rounded-full bg-crema-500 px-4 py-2 font-semibold text-white hover:bg-crema-600 disabled:opacity-60"
              >
                <span>
                  {confirmUnsafePublish
                    ? 'Tetap Tayangkan'
                    : form.moderation_status === 'audited'
                    ? 'Simpan & Lanjut'
                    : hasNext
                    ? 'Simpan & Tayangkan'
                    : 'Tayangkan'}
                </span>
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

export default function AdminEditDrawer({
  cafe,
  onClose,
  onSaved,
  hasNext,
  variant = 'drawer',
}: AdminEditDrawerProps) {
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
