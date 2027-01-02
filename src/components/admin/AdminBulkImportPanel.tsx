'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Upload,
} from 'lucide-react';
import {
  ImportMode,
  ImportParseResult,
  ImportPreviewResult,
  adminApi,
} from '@/lib/adminApi';

interface FieldSpec {
  key: string;
  label: string;
  required?: boolean;
  hints: string[];
}

const CAFE_FIELDS: FieldSpec[] = [
  { key: 'name', label: 'Nama Kafe', required: true, hints: ['nama', 'name', 'tempat', 'kafe'] },
  { key: 'maps_url', label: 'Link Google Maps', hints: ['maps', 'link', 'url', 'tautan', 'gmaps'] },
  { key: 'address', label: 'Alamat', hints: ['alamat', 'address', 'lokasi', 'jalan'] },
  { key: 'district', label: 'Kecamatan / Area', hints: ['kecamatan', 'district', 'area', 'wilayah'] },
  { key: 'cluster', label: 'Klaster', hints: ['klaster', 'cluster', 'kategori', 'category'] },
  { key: 'opening_hours', label: 'Jam Buka', hints: ['jam', 'hours', 'buka', 'operasional'] },
  { key: 'has_wifi', label: 'Ada Wi-Fi?', hints: ['has_wifi', 'ada wifi', 'wifi tersedia'] },
  { key: 'wifi_mbps', label: 'Wi-Fi (Mbps)', hints: ['mbps', 'kecepatan', 'speed', 'wifi_speed'] },
  { key: 'wifi_policy', label: 'Kebijakan Wi-Fi', hints: ['kebijakan', 'policy', 'voucher'] },
  { key: 'plug_score', label: 'Colokan', hints: ['colokan', 'plug', 'stopkontak', 'socket'] },
  { key: 'noise_level', label: 'Kebisingan', hints: ['bising', 'noise', 'suasana', 'tenang'] },
  { key: 'price_tier', label: 'Kisaran Harga', hints: ['harga', 'price', 'budget'] },
  { key: 'seating_type', label: 'Tipe Duduk', hints: ['duduk', 'seat', 'kursi'] },
  { key: 'smoking_area', label: 'Smoking Area', hints: ['smoking', 'rokok', 'merokok'] },
  { key: 'parking_info', label: 'Info Parkir', hints: ['parkir', 'parking'] },
  { key: 'has_live_music', label: 'Live Music?', hints: ['live music', 'musik'] },
  { key: 'live_music_schedule', label: 'Jadwal Live Music', hints: ['jadwal live', 'schedule', 'jadwal musik'] },
  { key: 'crowd_density', label: 'Keramaian Awal', hints: ['keramaian', 'crowd', 'kondisi ramai'] },
  { key: 'air_conditioned', label: 'AC?', hints: ['ada ac', 'ruangan ac', 'ber-ac', 'air_con', 'air conditioned'] },
  { key: 'has_outdoor', label: 'Outdoor?', hints: ['area outdoor', 'outdoor', 'luar'] },
  { key: 'has_prayer_room', label: 'Mushola?', hints: ['mushola', 'prayer', 'masjid'] },
  { key: 'google_place_id', label: 'Google Place ID', hints: ['place_id', 'place id'] },
  { key: 'latitude', label: 'Latitude', hints: ['latitude', 'lat '] },
  { key: 'longitude', label: 'Longitude', hints: ['longitude', 'lng', 'lon'] },
];

const REVIEW_FIELDS: FieldSpec[] = [
  { key: 'cafe_name', label: 'Nama Kafe / Warkop', required: true, hints: ['nama kafe', 'nama tempat', 'kafe', 'cafe', 'tempat'] },
  { key: 'maps_url', label: 'Link Google Maps', hints: ['maps', 'link', 'url', 'tautan', 'gmaps'] },
  { key: 'reviewer_name', label: 'Nama Pengulas', hints: ['nama kamu', 'reviewer', 'pengulas', 'nama'] },
  { key: 'rating', label: 'Rating (1–5)', required: true, hints: ['rating', 'bintang', 'skor', 'nilai'] },
  { key: 'verified_wifi_speed', label: 'Kecepatan Wi-Fi (Mbps)', hints: ['wifi', 'mbps', 'kecepatan', 'speedtest'] },
  { key: 'verified_crowd', label: 'Kondisi Ramai', hints: ['ramai', 'rame', 'crowd', 'kondisi'] },
  { key: 'comment', label: 'Komentar / Cerita', hints: ['komentar', 'comment', 'ulasan', 'review', 'cerita', 'catatan'] },
];

function autoDetectMap(headers: string[], fields: FieldSpec[]): Record<string, string> {
  const result: Record<string, string> = {};
  const usedHeaders = new Set<string>();
  const lowerHeaders = headers.map((h) => ({ raw: h, low: h.toLowerCase().trim() }));

  for (const field of fields) {
    const exact = lowerHeaders.find(
      (h) => !usedHeaders.has(h.raw) && h.low === field.key.toLowerCase()
    );
    if (exact) {
      result[field.key] = exact.raw;
      usedHeaders.add(exact.raw);
      continue;
    }
    const matched = lowerHeaders.find(
      (h) => !usedHeaders.has(h.raw) && field.hints.some((hint) => h.low.includes(hint))
    );
    if (matched) {
      result[field.key] = matched.raw;
      usedHeaders.add(matched.raw);
    }
  }
  return result;
}

function downloadTemplate(mode: ImportMode) {
  const csv =
    mode === 'cafes'
      ? [
          'name,maps_url,district,cluster,opening_hours,has_wifi,wifi_mbps,wifi_policy,plug_score,noise_level,price_tier,smoking_area,parking_info,has_live_music,air_conditioned,has_outdoor,has_prayer_room',
          'Contoh Kopi Solo,https://maps.app.goo.gl/xxx,Banjarsari,SPECIALTY_COFFEE,08:00 - 23:00,YA,45,FREE,PLENTY,QUIET,MID,OUTDOOR,CAR_LIMITED,TIDAK,YA,YA,TIDAK',
        ].join('\n')
      : [
          'reviewer_name,cafe_name,maps_url,rating,verified_wifi_speed,verified_crowd,comment',
          'Budi,Contoh Kopi Solo,https://maps.app.goo.gl/xxx,5,45,Sedang,Enak buat nugas dan colokan banyak',
        ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = mode === 'cafes' ? 'cafepulse_cafes_template.csv' : 'cafepulse_reviews_gform_template.csv';
  a.click();
  URL.revokeObjectURL(url);
}

interface AdminBulkImportPanelProps {
  onRefresh: (scope?: 'all' | 'queue' | 'directory' | 'reviews') => Promise<void>;
  flash: (msg: string) => void;
  setDataError: (msg: string | null) => void;
}

export default function AdminBulkImportPanel({
  onRefresh,
  flash,
  setDataError,
}: AdminBulkImportPanelProps) {
  const [mode, setMode] = useState<ImportMode>('reviews');
  const [parsed, setParsed] = useState<ImportParseResult | null>(null);
  const [columnMap, setColumnMap] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<ImportPreviewResult | null>(null);
  const [uploading, setUploading] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [commitProgress, setCommitProgress] = useState<string | null>(null);

  const [defaultStatus, setDefaultStatus] = useState<'pending' | 'audited'>('pending');
  const [createSuggestions, setCreateSuggestions] = useState(true);

  const fields = mode === 'cafes' ? CAFE_FIELDS : REVIEW_FIELDS;

  const switchMode = (nextMode: ImportMode) => {
    setMode(nextMode);
    setPreview(null);
    if (parsed) {
      setColumnMap(autoDetectMap(parsed.headers, nextMode === 'cafes' ? CAFE_FIELDS : REVIEW_FIELDS));
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setDataError(null);
    setPreview(null);
    try {
      const res = await adminApi.parseImportFile(file);
      setParsed(res);
      setColumnMap(autoDetectMap(res.headers, fields));
      flash(`Berhasil membaca ${res.total_rows} baris dari '${res.filename}'.`);
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Gagal membaca file.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handlePreview = async () => {
    if (!parsed) return;
    setPreviewing(true);
    setDataError(null);
    try {
      const res = await adminApi.previewImport(mode, parsed.rows, columnMap);
      setPreview(res);
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Gagal memvalidasi data import.');
    } finally {
      setPreviewing(false);
    }
  };

  const handleCommit = async () => {
    if (!preview) return;
    setCommitting(true);
    setDataError(null);
    const actionable = preview.rows.filter(
      (r) =>
        r.status === 'ready' ||
        (mode === 'reviews' && createSuggestions && r.status === 'unmatched')
    );
    const CHUNK_SIZE = 40;
    let totalInserted = 0;
    let totalSuggestions = 0;
    let totalSkipped = preview.rows.length - actionable.length;
    try {
      for (let i = 0; i < actionable.length; i += CHUNK_SIZE) {
        const chunk = actionable.slice(i, i + CHUNK_SIZE);
        setCommitProgress(`Mengimpor ${Math.min(i + chunk.length, actionable.length)} / ${actionable.length}...`);
        const res = await adminApi.commitImport({
          mode,
          items: chunk,
          default_status: defaultStatus,
          create_suggestions_for_unmatched: createSuggestions,
        });
        totalInserted += res.data.inserted || 0;
        totalSuggestions += res.data.suggestions_created || 0;
        totalSkipped += res.data.skipped || 0;
      }
      flash(
        `Import selesai: ${totalInserted} masuk, ${totalSuggestions} saran baru, ${totalSkipped} dilewati.`
      );
      setParsed(null);
      setPreview(null);
      setColumnMap({});
      await onRefresh('all');
    } catch (err: unknown) {
      setDataError(
        err instanceof Error
          ? `${err.message} (Berhasil sementara: ${totalInserted} baris — aman diulang tanpa duplikat.)`
          : 'Gagal menyimpan data import.'
      );
    } finally {
      setCommitting(false);
      setCommitProgress(null);
    }
  };

  const statusBadge = (st: string) => {
    if (st === 'ready') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    if (st === 'duplicate') return 'bg-amber-50 text-amber-800 border-amber-200';
    if (st === 'unmatched') return 'bg-sky-50 text-sky-800 border-sky-200';
    return 'bg-rose-50 text-rose-800 border-rose-200';
  };

  const statusLabel = (st: string) => {
    if (st === 'ready') return 'Siap';
    if (st === 'duplicate') return 'Duplikat';
    if (st === 'unmatched') return 'Belum Ada Kafe';
    return 'Error';
  };

  return (
    <section className="rounded-2xl border border-canvas-border bg-white p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-roast-900 flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-crema-500" />
            <span>Import Bulk CSV / XLSX (Katalog &amp; Google Form)</span>
          </h2>
          <p className="text-[11px] text-roast-500 mt-0.5">
            Unggah file spreadsheet atau hasil Google Form. Data bakal dicek dulu lewat pratinjau sebelum benar-benar masuk.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadTemplate('reviews')}
            className="inline-flex items-center gap-1 rounded-full border border-canvas-border px-3 py-1.5 text-[11px] font-semibold text-roast-700 hover:border-crema-500"
          >
            <Download className="h-3 w-3" />
            <span>Template Ulasan</span>
          </button>
          <button
            type="button"
            onClick={() => downloadTemplate('cafes')}
            className="inline-flex items-center gap-1 rounded-full border border-canvas-border px-3 py-1.5 text-[11px] font-semibold text-roast-700 hover:border-crema-500"
          >
            <Download className="h-3 w-3" />
            <span>Template Kafe</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="inline-flex rounded-full border border-canvas-border bg-canvas-surface p-1 text-xs">
        <button
          type="button"
          onClick={() => switchMode('reviews')}
          className={`rounded-full px-4 py-1.5 font-semibold transition-colors ${
            mode === 'reviews' ? 'bg-roast-900 text-white' : 'text-roast-600 hover:text-roast-900'
          }`}
        >
          Ulasan / Rating (GForm)
        </button>
        <button
          type="button"
          onClick={() => switchMode('cafes')}
          className={`rounded-full px-4 py-1.5 font-semibold transition-colors ${
            mode === 'cafes' ? 'bg-roast-900 text-white' : 'text-roast-600 hover:text-roast-900'
          }`}
        >
          Katalog Kafe Baru
        </button>
      </div>

      {/* File Uploader */}
      <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-canvas-border bg-canvas-surface p-6 text-center cursor-pointer hover:border-crema-500 transition-colors">
        <Upload className="h-6 w-6 text-crema-500" />
        <div className="text-xs">
          <span className="font-semibold text-roast-900">
            {uploading
              ? 'Membaca file...'
              : parsed
              ? `File aktif: ${parsed.filename} (${parsed.total_rows} baris) — klik untuk ganti`
              : 'Klik untuk pilih file .csv atau .xlsx (maks. 5 MB / 500 baris)'}
          </span>
        </div>
        <input
          type="file"
          accept=".csv,.xlsx"
          onChange={handleFileChange}
          disabled={uploading}
          className="hidden"
        />
      </label>

      {/* Column Mapper */}
      {parsed && (
        <div className="rounded-xl border border-canvas-border bg-canvas-surface p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-roast-900">
              1. Cocokkan Kolom File → Field CafePulse
            </h3>
            <span className="font-mono text-[10px] text-roast-500">
              {parsed.headers.length} kolom terdeteksi
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {fields.map((field) => (
              <label key={field.key} className="space-y-1">
                <span className="text-[11px] font-semibold text-roast-700">
                  {field.label} {field.required && <span className="text-rose-600">*</span>}
                </span>
                <select
                  value={columnMap[field.key] || ''}
                  onChange={(e) => {
                    setPreview(null);
                    setColumnMap((prev) => ({ ...prev, [field.key]: e.target.value }));
                  }}
                  className="w-full rounded-lg border border-canvas-border bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="">-- Abaikan --</option>
                  {parsed.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => void handlePreview()}
              disabled={previewing}
              className="inline-flex items-center gap-1.5 rounded-full bg-roast-900 px-5 py-2 text-xs font-semibold text-white hover:bg-crema-500 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${previewing ? 'animate-spin' : ''}`} />
              <span>{previewing ? 'Memvalidasi...' : 'Cek & Preview Dry-Run'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Dry-Run Preview */}
      {preview && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center text-xs">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5">
              <p className="text-[10px] font-mono text-emerald-700">SIAP MASUK</p>
              <p className="font-mono text-lg font-bold text-emerald-900">{preview.counts.ready}</p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5">
              <p className="text-[10px] font-mono text-amber-700">DUPLIKAT</p>
              <p className="font-mono text-lg font-bold text-amber-900">{preview.counts.duplicate}</p>
            </div>
            <div className="rounded-xl border border-sky-200 bg-sky-50 p-2.5">
              <p className="text-[10px] font-mono text-sky-700">BELUM ADA KAFE</p>
              <p className="font-mono text-lg font-bold text-sky-900">{preview.counts.unmatched}</p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5">
              <p className="text-[10px] font-mono text-rose-700">ERROR</p>
              <p className="font-mono text-lg font-bold text-rose-900">{preview.counts.error}</p>
            </div>
          </div>

          <div className="overflow-x-auto max-h-72 overflow-y-auto rounded-xl border border-canvas-border">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-canvas-surface border-b border-canvas-border text-[11px] font-mono text-roast-500">
                <tr>
                  <th className="py-2 px-3">#</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Ringkasan</th>
                  <th className="py-2 px-3">Catatan Validasi</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((r) => (
                  <tr key={r.row_index} className="border-b border-canvas-border/60">
                    <td className="py-2 px-3 font-mono text-roast-400">{r.row_index}</td>
                    <td className="py-2 px-3">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${statusBadge(r.status)}`}
                      >
                        {statusLabel(r.status)}
                      </span>
                    </td>
                    <td className="py-2 px-3">
                      {mode === 'cafes' ? (
                        <div>
                          <span className="font-semibold text-roast-900">
                            {String(r.data.name || '-')}
                          </span>
                          <span className="block text-[11px] font-mono text-roast-500">
                            {String(r.data.cluster || '')} · {r.data.has_wfc_specs ? (r.data.has_wifi === false ? 'Tanpa Wi-Fi' : `${r.data.wifi_speed_mbps ?? '—'} Mbps`) : 'Belum disafari'}
                          </span>
                        </div>
                      ) : (
                        <div>
                          <span className="font-semibold text-roast-900">
                            {String(r.data.cafe_name || '-')}
                          </span>{' '}
                          <span className="font-mono text-amber-700">
                            ★ {String(r.data.rating || '-')}
                          </span>
                          <span className="block text-[11px] text-roast-500 truncate max-w-xs">
                            {String(r.data.reviewer_name || '')}: {String(r.data.comment || '')}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="py-2 px-3 text-[11px] text-roast-600">{r.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-canvas-border bg-canvas-surface p-3.5 text-xs">
            {mode === 'cafes' ? (
              <label className="flex items-center gap-2 font-medium text-roast-800">
                <span>Status default kafe baru:</span>
                <select
                  value={defaultStatus}
                  onChange={(e) => setDefaultStatus(e.target.value as 'pending' | 'audited')}
                  className="rounded-lg border border-canvas-border bg-white px-2.5 py-1 text-xs"
                >
                  <option value="pending">Draft (Pending — aman dicek dulu)</option>
                  <option value="audited">Langsung Tayang</option>
                </select>
              </label>
            ) : (
              <label className="inline-flex items-center gap-2 font-medium text-roast-800">
                <input
                  type="checkbox"
                  checked={createSuggestions}
                  onChange={(e) => setCreateSuggestions(e.target.checked)}
                  className="accent-crema-500"
                />
                <span>
                  Jadikan saran di Antrean untuk kafe yang belum ada (jika ada link Maps)
                </span>
              </label>
            )}

            <button
              type="button"
              disabled={
                committing ||
                (preview.counts.ready === 0 &&
                  !(mode === 'reviews' && createSuggestions && preview.counts.unmatched > 0))
              }
              onClick={() => void handleCommit()}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>
                {committing
                  ? commitProgress || 'Mengimpor...'
                  : `Import ${preview.counts.ready} Baris Siap`}
              </span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
