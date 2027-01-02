'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  ListPlus,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { AdminAuditQueue, adminApi } from '@/lib/adminApi';
import { MapsPlaceCandidate } from '@/types/cafe';
import MiniPinMap from '@/components/admin/MiniPinMap';
import AdminBulkImportPanel from '@/components/admin/AdminBulkImportPanel';
import { AdminReview } from '@/components/admin/AdminDirectoryTab';

interface AdminQueueTabProps {
  queue: AdminAuditQueue;
  reviews?: AdminReview[];
  onRefresh: (scope?: 'all' | 'queue' | 'directory' | 'reviews') => Promise<void>;
  flash: (msg: string) => void;
  setDataError: (msg: string | null) => void;
}

const DEFAULT_AUDIT_FORM = {
  name: '',
  address: '',
  district: '',
  latitude: -7.5694,
  longitude: 110.8251,
  opening_hours: '08:00 - 22:00',
  cluster: 'SPECIALTY_COFFEE',
  crowd_density: 'MODERATE',
  has_wifi: true,
  wifi_speed_mbps: 50,
  wifi_stability: 'EXCELLENT',
  wifi_policy: 'FREE',
  plug_score: 'PLENTY',
  noise_level: 'MODERATE',
  seating_type: 'MIXED',
  price_tier: 'MID',
  has_live_music: false,
  live_music_schedule: '',
  smoking_area: 'OUTDOOR',
  parking_info: 'CAR_LIMITED',
  air_conditioned: true,
  has_outdoor: true,
  has_prayer_room: false,
};

const PRESETS: Array<{
  label: string;
  patch: Partial<typeof DEFAULT_AUDIT_FORM>;
}> = [
  {
    label: 'Specialty WFC',
    patch: {
      cluster: 'SPECIALTY_COFFEE',
      price_tier: 'MID',
      has_wifi: true,
      wifi_policy: 'FREE',
      plug_score: 'PLENTY',
      noise_level: 'QUIET',
      seating_type: 'MIXED',
      air_conditioned: true,
      has_outdoor: true,
      smoking_area: 'OUTDOOR',
    },
  },
  {
    label: 'Warkop / Wedangan',
    patch: {
      cluster: 'WARKOP_WEDANGAN',
      price_tier: 'BUDGET',
      plug_score: 'LIMITED',
      noise_level: 'MODERATE',
      seating_type: 'OUTDOOR',
      air_conditioned: false,
      has_outdoor: true,
      smoking_area: 'INDOOR_ALL',
      parking_info: 'MOTOR_ONLY',
    },
  },
  {
    label: 'Coffee & Eatery',
    patch: {
      cluster: 'COFFEE_EATERY',
      price_tier: 'MID',
      has_wifi: true,
      plug_score: 'LIMITED',
      noise_level: 'MODERATE',
      seating_type: 'MIXED',
      air_conditioned: true,
      has_outdoor: true,
      smoking_area: 'OUTDOOR',
      parking_info: 'CAR_SPACIOUS',
    },
  },
  {
    label: 'Coworking / Study',
    patch: {
      cluster: 'COWORKING_STUDY',
      price_tier: 'MID',
      has_wifi: true,
      wifi_stability: 'EXCELLENT',
      plug_score: 'PLENTY',
      noise_level: 'QUIET',
      seating_type: 'WOODEN',
      air_conditioned: true,
      has_outdoor: false,
      smoking_area: 'NONE',
    },
  },
];

export default function AdminQueueTab({
  queue,
  reviews = [],
  onRefresh,
  flash,
  setDataError,
}: AdminQueueTabProps) {
  const [confirmDeleteReviewId, setConfirmDeleteReviewId] = useState<number | null>(null);
  const [inputMode, setInputMode] = useState<'single' | 'import'>('single');
  const [gmapsInput, setGmapsInput] = useState('');
  const [batchText, setBatchText] = useState('');
  const [batchQueue, setBatchQueue] = useState<string[]>([]);
  const [showBatchBox, setShowBatchBox] = useState(false);

  const [parsingGmaps, setParsingGmaps] = useState(false);
  const [parsedResult, setParsedResult] = useState<{
    already_synced: boolean;
    candidate: MapsPlaceCandidate;
  } | null>(null);
  const [activeSuggestionId, setActiveSuggestionId] = useState<number | null>(null);
  const [activeBatchUrl, setActiveBatchUrl] = useState<string | null>(null);
  const [savingAuditCafe, setSavingAuditCafe] = useState(false);
  const [auditForm, setAuditForm] = useState(DEFAULT_AUDIT_FORM);

  const runParseGmaps = async (
    rawUrl: string,
    suggestionId: number | null = null,
    batchUrl: string | null = null
  ) => {
    const trimmed = rawUrl.trim();
    if (!trimmed) return;
    setInputMode('single');
    setParsingGmaps(true);
    setDataError(null);
    setParsedResult(null);
    setGmapsInput(trimmed);
    setActiveSuggestionId(suggestionId);
    setActiveBatchUrl(batchUrl);
    try {
      const res = await adminApi.parseGmapsUrl(trimmed);
      setParsedResult(res);
      // Reset cleanly to DEFAULT_AUDIT_FORM so previous cafe data never bleeds into the next parse
      setAuditForm({
        ...DEFAULT_AUDIT_FORM,
        name: res.candidate.name || '',
        address: res.candidate.address || '',
        district: res.candidate.district || '',
        latitude: Number.isFinite(res.candidate.latitude)
          ? res.candidate.latitude
          : DEFAULT_AUDIT_FORM.latitude,
        longitude: Number.isFinite(res.candidate.longitude)
          ? res.candidate.longitude
          : DEFAULT_AUDIT_FORM.longitude,
        opening_hours: res.candidate.opening_hours || DEFAULT_AUDIT_FORM.opening_hours,
      });
      flash('Link Google Maps berhasil dibaca. Cek detailnya di bawah ya.');
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Gagal mengurai tautan.');
    } finally {
      setParsingGmaps(false);
    }
  };

  const handleAddBatchUrls = () => {
    const lines = batchText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.startsWith('http'));
    if (lines.length === 0) {
      setDataError('Tempel minimal satu URL valid (diawali http:// atau https://).');
      return;
    }
    setBatchQueue((prev) => Array.from(new Set([...prev, ...lines])));
    setBatchText('');
    setShowBatchBox(false);
    flash(`${lines.length} tautan ditambahkan ke antrean lokal.`);
  };

  const submitAuditCafe = async (moderationStatus: 'audited' | 'pending') => {
    if (!parsedResult || parsedResult.already_synced) return;
    setSavingAuditCafe(true);
    setDataError(null);
    try {
      await adminApi.createCafe({
        name: auditForm.name.trim(),
        address: auditForm.address.trim(),
        district: auditForm.district.trim() || undefined,
        latitude: Number(auditForm.latitude),
        longitude: Number(auditForm.longitude),
        opening_hours: auditForm.opening_hours.trim() || '08:00 - 22:00',
        cluster: auditForm.cluster,
        crowd_density: auditForm.crowd_density,
        moderation_status: moderationStatus,
        is_active: moderationStatus === 'audited',
        google_place_id: parsedResult.candidate.place_id || undefined,
        google_maps_url: parsedResult.candidate.google_maps_url || undefined,
        amenities: {
          has_wifi: auditForm.has_wifi,
          wifi_speed_mbps: auditForm.has_wifi ? Number(auditForm.wifi_speed_mbps) || 0 : 0,
          wifi_stability: auditForm.wifi_stability,
          wifi_policy: auditForm.has_wifi ? auditForm.wifi_policy : null,
          plug_score: auditForm.plug_score,
          noise_level: auditForm.noise_level,
          seating_type: auditForm.seating_type,
          price_tier: auditForm.price_tier,
          has_live_music: auditForm.has_live_music,
          live_music_schedule: auditForm.has_live_music
            ? auditForm.live_music_schedule.trim() || null
            : null,
          smoking_area: auditForm.smoking_area || null,
          parking_info: auditForm.parking_info || null,
          air_conditioned: auditForm.air_conditioned,
          has_outdoor: auditForm.has_outdoor,
          has_prayer_room: auditForm.has_prayer_room,
        },
      });

      if (activeSuggestionId !== null) {
        await adminApi.updateSuggestionStatus(activeSuggestionId, 'reviewed');
      }
      if (activeBatchUrl) {
        setBatchQueue((prev) => prev.filter((u) => u !== activeBatchUrl));
      }

      flash(
        moderationStatus === 'audited'
          ? `'${auditForm.name}' disimpan & tayang di peta publik.`
          : `'${auditForm.name}' disimpan sebagai Draft (pending).`
      );
      setParsedResult(null);
      setActiveSuggestionId(null);
      setActiveBatchUrl(null);
      setGmapsInput('');
      setAuditForm(DEFAULT_AUDIT_FORM);
      await onRefresh('all');
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Gagal menyimpan kafe.');
    } finally {
      setSavingAuditCafe(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-mode switcher: Single/Batch URL vs Bulk CSV/XLSX */}
      <div className="inline-flex rounded-full border border-canvas-border bg-white p-1 text-xs shadow-xs">
        <button
          type="button"
          onClick={() => setInputMode('single')}
          className={`rounded-full px-4 py-1.5 font-semibold transition-colors ${
            inputMode === 'single'
              ? 'bg-roast-900 text-white'
              : 'text-roast-600 hover:text-roast-900'
          }`}
        >
          1-Link / Batch URL
        </button>
        <button
          type="button"
          onClick={() => setInputMode('import')}
          className={`rounded-full px-4 py-1.5 font-semibold transition-colors ${
            inputMode === 'import'
              ? 'bg-roast-900 text-white'
              : 'text-roast-600 hover:text-roast-900'
          }`}
        >
          Import CSV / XLSX
        </button>
      </div>

      {inputMode === 'import' && (
        <AdminBulkImportPanel
          onRefresh={onRefresh}
          flash={flash}
          setDataError={setDataError}
        />
      )}

      {inputMode === 'single' && (
      <section className="rounded-2xl border border-canvas-border bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-roast-900">
            Tambah Kafe lewat Link Google Maps
          </h2>
          <button
            type="button"
            onClick={() => setShowBatchBox((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-canvas-border px-3 py-1.5 text-[11px] font-semibold text-roast-700 hover:border-crema-500"
          >
            <ListPlus className="h-3.5 w-3.5" />
            <span>{showBatchBox ? 'Tutup Batch' : 'Paste Multi-Link'}</span>
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runParseGmaps(gmapsInput, null, null);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={gmapsInput}
            onChange={(e) => setGmapsInput(e.target.value)}
            placeholder="https://maps.app.goo.gl/... atau https://www.google.com/maps/place/..."
            className="flex-1 rounded-xl border border-canvas-border bg-canvas-surface px-3.5 py-2 text-xs text-roast-900 focus:border-crema-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={parsingGmaps}
            className="rounded-full bg-roast-900 px-5 py-2 text-xs font-semibold text-white hover:bg-crema-500 disabled:opacity-60"
          >
            {parsingGmaps ? 'Mengurai...' : 'Urai Link'}
          </button>
        </form>

        {showBatchBox && (
          <div className="rounded-xl border border-canvas-border bg-canvas-surface p-3.5 space-y-2.5">
            <p className="text-[11px] text-roast-600">
              Tempel beberapa tautan Google Maps (satu per baris) untuk diantrekan di browser dan diproses satu per satu.
            </p>
            <textarea
              rows={4}
              value={batchText}
              onChange={(e) => setBatchText(e.target.value)}
              placeholder={'https://maps.app.goo.gl/...\nhttps://maps.app.goo.gl/...'}
              className="w-full rounded-lg border border-canvas-border bg-white p-2.5 text-xs font-mono focus:border-crema-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddBatchUrls}
              className="rounded-full bg-crema-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-crema-600"
            >
              Tambahkan ke Antrean Lokal
            </button>
          </div>
        )}

        {batchQueue.length > 0 && (
          <div className="rounded-xl border border-crema-200 bg-crema-50 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-roast-900">
                Antrean Batch Lokal ({batchQueue.length})
              </span>
              <button
                type="button"
                onClick={() => setBatchQueue([])}
                className="text-[11px] text-roast-500 underline"
              >
                Kosongkan
              </button>
            </div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {batchQueue.map((url) => (
                <div
                  key={url}
                  className="flex items-center justify-between gap-2 rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-[11px]"
                >
                  <span className="font-mono text-roast-700 truncate">{url}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={parsingGmaps}
                      onClick={() => void runParseGmaps(url, null, url)}
                      className="rounded-full bg-roast-900 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-crema-500 disabled:opacity-60"
                    >
                      Urai
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBatchQueue((prev) => prev.filter((item) => item !== url))
                      }
                      className="rounded-full border border-rose-200 p-1 text-rose-600 hover:bg-rose-50"
                      title="Hapus dari antrean"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {parsedResult && (
          <div className="rounded-xl border border-canvas-border bg-canvas-surface p-4 text-xs space-y-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-roast-900">{parsedResult.candidate.name}</span>
                <span
                  className={
                    parsedResult.already_synced
                      ? 'rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-800 font-semibold'
                      : 'rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-800 font-semibold'
                  }
                >
                  {parsedResult.already_synced ? 'Sudah ada di DB' : 'Kandidat baru'}
                </span>
              </div>
              <p className="text-roast-600">{parsedResult.candidate.address}</p>
              <p className="font-mono text-[11px] text-roast-500">
                place_id: {parsedResult.candidate.place_id || '-'}
              </p>
            </div>

            {!parsedResult.already_synced && (
              <div className="border-t border-canvas-border pt-3 space-y-4">
                {/* 1-click Presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-roast-500 mr-1">
                    <Sparkles className="h-3 w-3 text-crema-500" />
                    Preset:
                  </span>
                  {PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setAuditForm((prev) => ({ ...prev, ...preset.patch }))
                      }
                      className="rounded-full border border-canvas-border bg-white px-2.5 py-1 text-[11px] font-medium text-roast-700 hover:border-crema-500 hover:text-crema-600"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* MiniPinMap */}
                <MiniPinMap
                  latitude={Number(auditForm.latitude)}
                  longitude={Number(auditForm.longitude)}
                  onChange={(lat, lng) =>
                    setAuditForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
                  }
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-roast-700">Nama tempat</span>
                    <input
                      type="text"
                      required
                      value={auditForm.name}
                      onChange={(e) => setAuditForm({ ...auditForm, name: e.target.value })}
                      className="w-full rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-roast-700">Jam buka</span>
                    <input
                      type="text"
                      required
                      value={auditForm.opening_hours}
                      onChange={(e) =>
                        setAuditForm({ ...auditForm, opening_hours: e.target.value })
                      }
                      placeholder="08:00 - 22:00 atau 24 Jam"
                      className="w-full rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="space-y-1 sm:col-span-2">
                    <span className="text-[11px] font-semibold text-roast-700">Alamat lengkap</span>
                    <input
                      type="text"
                      required
                      value={auditForm.address}
                      onChange={(e) => setAuditForm({ ...auditForm, address: e.target.value })}
                      className="w-full rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-roast-700">Kecamatan</span>
                    <input
                      type="text"
                      value={auditForm.district}
                      onChange={(e) => setAuditForm({ ...auditForm, district: e.target.value })}
                      placeholder="Banjarsari / Laweyan / Jebres"
                      className="w-full rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-roast-700">Klaster</span>
                    <select
                      value={auditForm.cluster}
                      onChange={(e) => setAuditForm({ ...auditForm, cluster: e.target.value })}
                      className="w-full rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                    >
                      <option value="COFFEE_SHOP">Kafe Umum / Nongkrong</option>
                      <option value="SPECIALTY_COFFEE">Specialty / Slow Bar</option>
                      <option value="WARKOP_WEDANGAN">Warkop / Wedangan</option>
                      <option value="COFFEE_EATERY">Coffee &amp; Eatery</option>
                      <option value="BAKERY_DESSERT">Bakery / Pastry / Non-Kopi</option>
                      <option value="COWORKING_STUDY">Coworking / Study</option>
                    </select>
                  </label>

                  {/* Wi-Fi toggle */}
                  <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-1">
                    <label className="inline-flex items-center gap-2 font-semibold text-roast-800">
                      <input
                        type="checkbox"
                        checked={auditForm.has_wifi}
                        onChange={(e) =>
                          setAuditForm({ ...auditForm, has_wifi: e.target.checked })
                        }
                        className="accent-crema-500"
                      />
                      <span>Tersedia Wi-Fi</span>
                    </label>
                    <label className="inline-flex items-center gap-2 font-semibold text-roast-800">
                      <input
                        type="checkbox"
                        checked={auditForm.has_live_music}
                        onChange={(e) =>
                          setAuditForm({ ...auditForm, has_live_music: e.target.checked })
                        }
                        className="accent-crema-500"
                      />
                      <span>Ada live music</span>
                    </label>
                  </div>

                  {auditForm.has_wifi && (
                    <>
                      <label className="space-y-1">
                        <span className="text-[11px] font-semibold text-roast-700">
                          Kecepatan Wi-Fi (Mbps)
                        </span>
                        <input
                          type="number"
                          min={0}
                          value={auditForm.wifi_speed_mbps}
                          onChange={(e) =>
                            setAuditForm({
                              ...auditForm,
                              wifi_speed_mbps: Number(e.target.value),
                            })
                          }
                          className="w-full rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs font-mono"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] font-semibold text-roast-700">
                          Kebijakan Wi-Fi
                        </span>
                        <select
                          value={auditForm.wifi_policy}
                          onChange={(e) =>
                            setAuditForm({ ...auditForm, wifi_policy: e.target.value })
                          }
                          className="w-full rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                        >
                          <option value="FREE">Wi-Fi Bebas</option>
                          <option value="VOUCHER">Voucher per Struk</option>
                          <option value="TIME_LIMITED">Batas Durasi</option>
                        </select>
                      </label>
                    </>
                  )}

                  {auditForm.has_live_music && (
                    <label className="space-y-1 sm:col-span-2">
                      <span className="text-[11px] font-semibold text-roast-700">
                        Jadwal live music
                      </span>
                      <input
                        type="text"
                        value={auditForm.live_music_schedule}
                        onChange={(e) =>
                          setAuditForm({
                            ...auditForm,
                            live_music_schedule: e.target.value,
                          })
                        }
                        placeholder="Mis. Jumat & Sabtu, 20:00 - 22:30"
                        className="w-full rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                      />
                    </label>
                  )}

                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-roast-700">Kisaran harga</span>
                    <select
                      value={auditForm.price_tier}
                      onChange={(e) =>
                        setAuditForm({ ...auditForm, price_tier: e.target.value })
                      }
                      className="w-full rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                    >
                      <option value="BUDGET">Budget (&lt;20k)</option>
                      <option value="MID">Menengah (20-35k)</option>
                      <option value="PREMIUM">Premium (&gt;35k)</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-roast-700">Colokan</span>
                    <select
                      value={auditForm.plug_score}
                      onChange={(e) =>
                        setAuditForm({ ...auditForm, plug_score: e.target.value })
                      }
                      className="w-full rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                    >
                      <option value="PLENTY">Colokan Banyak</option>
                      <option value="LIMITED">Colokan Terbatas</option>
                      <option value="NONE">Tanpa Colokan</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-roast-700">Kebisingan</span>
                    <select
                      value={auditForm.noise_level}
                      onChange={(e) =>
                        setAuditForm({ ...auditForm, noise_level: e.target.value })
                      }
                      className="w-full rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                    >
                      <option value="QUIET">Tenang</option>
                      <option value="MODERATE">Sedang</option>
                      <option value="NOISY">Ramai</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-roast-700">Tipe duduk</span>
                    <select
                      value={auditForm.seating_type}
                      onChange={(e) =>
                        setAuditForm({ ...auditForm, seating_type: e.target.value })
                      }
                      className="w-full rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                    >
                      <option value="MIXED">Kursi Campuran</option>
                      <option value="WOODEN">Meja Kayu</option>
                      <option value="SOFA">Sofa</option>
                      <option value="BAR">Bar</option>
                      <option value="OUTDOOR">Outdoor</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-roast-700">Smoking area</span>
                    <select
                      value={auditForm.smoking_area}
                      onChange={(e) =>
                        setAuditForm({ ...auditForm, smoking_area: e.target.value })
                      }
                      className="w-full rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                    >
                      <option value="">Belum dicek</option>
                      <option value="NONE">Bebas Rokok</option>
                      <option value="OUTDOOR">Outdoor Saja</option>
                      <option value="INDOOR_SEPARATED">Ruang Terpisah</option>
                      <option value="INDOOR_ALL">Indoor Bebas Merokok</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-roast-700">Parkir</span>
                    <select
                      value={auditForm.parking_info}
                      onChange={(e) =>
                        setAuditForm({ ...auditForm, parking_info: e.target.value })
                      }
                      className="w-full rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                    >
                      <option value="">Belum dicek</option>
                      <option value="MOTOR_ONLY">Motor Saja</option>
                      <option value="CAR_LIMITED">Mobil Terbatas</option>
                      <option value="CAR_SPACIOUS">Mobil Luas</option>
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-[11px]">
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={auditForm.air_conditioned}
                      onChange={(e) =>
                        setAuditForm({ ...auditForm, air_conditioned: e.target.checked })
                      }
                      className="accent-crema-500"
                    />
                    <span>AC</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={auditForm.has_outdoor}
                      onChange={(e) =>
                        setAuditForm({ ...auditForm, has_outdoor: e.target.checked })
                      }
                      className="accent-crema-500"
                    />
                    <span>Outdoor</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={auditForm.has_prayer_room}
                      onChange={(e) =>
                        setAuditForm({ ...auditForm, has_prayer_room: e.target.checked })
                      }
                      className="accent-crema-500"
                    />
                    <span>Mushola</span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={savingAuditCafe || !auditForm.name.trim() || !auditForm.address.trim()}
                    onClick={() => {
                      if (!auditForm.name.trim() || !auditForm.address.trim()) {
                        setDataError('Nama tempat dan alamat wajib diisi.');
                        return;
                      }
                      void submitAuditCafe('audited');
                    }}
                    className="rounded-full bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {savingAuditCafe ? 'Menyimpan...' : 'Simpan & Tayangkan Kafe'}
                  </button>
                  <button
                    type="button"
                    disabled={savingAuditCafe || !auditForm.name.trim() || !auditForm.address.trim()}
                    onClick={() => {
                      if (!auditForm.name.trim() || !auditForm.address.trim()) {
                        setDataError('Nama tempat dan alamat wajib diisi.');
                        return;
                      }
                      void submitAuditCafe('pending');
                    }}
                    className="rounded-full border border-canvas-border bg-white px-4 py-2 text-xs font-semibold text-roast-800 hover:border-crema-500 disabled:opacity-60"
                  >
                    Simpan Draft (Pending)
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
      )}

      <section className="rounded-2xl border border-canvas-border bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-roast-900">
          Saran Tempat dari Pengunjung ({queue.suggestions.length})
        </h2>
        {queue.suggestions.length === 0 ? (
          <p className="text-xs text-roast-500">Tidak ada saran pending.</p>
        ) : (
          <div className="space-y-2.5">
            {queue.suggestions.map((sug) => (
              <div
                key={sug.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-canvas-border bg-canvas-surface p-3.5 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <a
                    href={sug.maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-crema-600 hover:underline break-all"
                  >
                    <span>{sug.maps_url}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                  {sug.note && <p className="text-roast-700">{sug.note}</p>}
                  <p className="text-[11px] text-roast-400">
                    Pengirim: {sug.submitter_name || 'Anonim'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void runParseGmaps(sug.maps_url, sug.id, null)}
                    disabled={parsingGmaps}
                    className="inline-flex items-center gap-1 rounded-full bg-roast-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-crema-500 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Urai &amp; Audit</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.updateSuggestionStatus(sug.id, 'reviewed');
                      flash('Saran ditandai arsip (tidak membuat kafe baru).');
                      await onRefresh('queue');
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-canvas-border px-3 py-1.5 text-[11px] font-semibold text-roast-700 hover:border-roast-500"
                  >
                    <span>Arsipkan</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.updateSuggestionStatus(sug.id, 'rejected');
                      flash('Saran ditolak.');
                      await onRefresh('queue');
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-300 px-3 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <XCircle className="h-3 w-3" />
                    <span>Tolak</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-canvas-border bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-roast-900">
          Moderasi Ulasan Pengunjung ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="text-xs text-roast-500">
            Belum ada ulasan baru yang masuk. Ulasan dari pengunjung akan muncul di sini supaya mudah dicek.
          </p>
        ) : (
          <div className="space-y-2.5">
            {reviews.map((r) => (
              <div
                key={r.id}
                className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 rounded-xl border border-canvas-border bg-canvas-surface p-3.5 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-roast-900">
                      {r.cafe_name || `Kafe #${r.cafe_id}`}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-amber-700">
                      ★ {r.rating}/5
                    </span>
                    {typeof r.verified_wifi_speed === 'number' && r.verified_wifi_speed > 0 && (
                      <span className="rounded-full bg-white border border-canvas-border px-2 py-0.5 font-mono text-[10px] text-roast-700">
                        {r.verified_wifi_speed} Mbps
                      </span>
                    )}
                  </div>
                  <p className="text-roast-700 leading-relaxed">{r.comment}</p>
                  <p className="text-[11px] text-roast-400">
                    Oleh {r.reviewer_name || 'Pengunjung'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (confirmDeleteReviewId !== r.id) {
                      setConfirmDeleteReviewId(r.id);
                      setTimeout(
                        () => setConfirmDeleteReviewId((curr) => (curr === r.id ? null : curr)),
                        3500
                      );
                      return;
                    }
                    await adminApi.deleteReview(r.id);
                    setConfirmDeleteReviewId(null);
                    flash('Ulasan berhasil dihapus.');
                    await onRefresh('reviews');
                  }}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-semibold shrink-0 transition-colors ${
                    confirmDeleteReviewId === r.id
                      ? 'border-rose-600 bg-rose-600 text-white'
                      : 'border-rose-200 bg-white text-rose-700 hover:bg-rose-50'
                  }`}
                >
                  <Trash2 className="h-3 w-3" />
                  <span>{confirmDeleteReviewId === r.id ? 'Yakin hapus?' : 'Hapus'}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
