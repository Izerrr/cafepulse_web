'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Pencil,
  Search,
  Trash2,
  Wifi,
} from 'lucide-react';
import { adminApi } from '@/lib/adminApi';
import { getGoogleMapsPlaceUrl, isCafeLateNightOr24h } from '@/lib/api';
import { Cafe, CafeReview } from '@/types/cafe';
import { DirectoryQuickFilter } from '@/components/admin/AdminAnalyticsTab';

export type AdminReview = CafeReview & { cafe_name?: string };

interface AdminDirectoryTabProps {
  cafes: Cafe[];
  reviews: AdminReview[];
  completenessMap: Record<string, number>;
  initialFilter: DirectoryQuickFilter;
  onClearInitialFilter?: () => void;
  onEditCafe: (cafe: Cafe, queueIds?: number[]) => void;
  onRefresh: (scope?: 'directory' | 'reviews' | 'all') => Promise<void>;
  flash: (msg: string) => void;
}

const PAGE_SIZE = 30;
const DEFAULT_SOLO_LAT = -7.5694;
const DEFAULT_SOLO_LNG = 110.8251;

function isDefaultSoloPin(c: Cafe): boolean {
  if (!Number.isFinite(c.latitude) || !Number.isFinite(c.longitude)) return true;
  return (
    Math.abs(c.latitude - DEFAULT_SOLO_LAT) < 0.0005 &&
    Math.abs(c.longitude - DEFAULT_SOLO_LNG) < 0.0005
  );
}

type SortKey = 'name' | 'completeness_asc' | 'audit_oldest' | 'reviews_desc';

function isLateNight(hours?: string | null): boolean {
  return isCafeLateNightOr24h(hours);
}

function isStaleOver90d(iso?: string | null): boolean {
  if (!iso) return true;
  const dt = new Date(iso).getTime();
  if (Number.isNaN(dt)) return true;
  return Date.now() - dt > 90 * 24 * 60 * 60 * 1000;
}

function completenessBadgeClass(pct: number): string {
  if (pct >= 80) return 'border-emerald-200 bg-emerald-50 text-emerald-800';
  if (pct >= 50) return 'border-amber-200 bg-amber-50 text-amber-800';
  return 'border-rose-200 bg-rose-50 text-rose-800';
}

export default function AdminDirectoryTab({
  cafes,
  reviews,
  completenessMap,
  initialFilter,
  onClearInitialFilter,
  onEditCafe,
  onRefresh,
  flash,
}: AdminDirectoryTabProps) {
  const [search, setSearch] = useState('');
  const [quickFilter, setQuickFilter] = useState<DirectoryQuickFilter>(initialFilter);
  const [clusterFilter, setClusterFilter] = useState<string>('ALL');
  const [districtFilter, setDistrictFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<SortKey>('name');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [confirmBulkAction, setConfirmBulkAction] = useState<'audited' | 'rejected' | 'pending' | 'delete' | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [confirmDeleteReviewId, setConfirmDeleteReviewId] = useState<number | null>(null);
  const [reviewCafeFilter, setReviewCafeFilter] = useState<string>('ALL');

  const districtOptions = useMemo(() => {
    const uniq = new Set<string>();
    for (const c of cafes) {
      if (c.district && c.district.trim()) uniq.add(c.district.trim());
    }
    return Array.from(uniq).sort((a, b) => a.localeCompare(b, 'id'));
  }, [cafes]);

  const runBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (confirmBulkAction !== 'delete') {
      setConfirmBulkAction('delete');
      setTimeout(() => {
        setConfirmBulkAction((curr) => (curr === 'delete' ? null : curr));
      }, 4000);
      return;
    }
    setBulkBusy(true);
    setConfirmBulkAction(null);
    try {
      const CHUNK = 80;
      let totalDeleted = 0;
      for (let i = 0; i < selectedIds.length; i += CHUNK) {
        const res = await adminApi.bulkDelete(selectedIds.slice(i, i + CHUNK));
        totalDeleted += res.deleted || 0;
      }
      setSelectedIds([]);
      flash(`${totalDeleted} kafe dihapus permanen.`);
      await onRefresh('all');
    } catch (err: unknown) {
      flash(err instanceof Error ? err.message : 'Gagal menghapus bulk kafe.');
    } finally {
      setBulkBusy(false);
    }
  };

  const runBulkModerate = async (targetStatus: 'audited' | 'rejected' | 'pending') => {
    if (selectedIds.length === 0) return;
    if (selectedIds.length >= 10 && confirmBulkAction !== targetStatus) {
      setConfirmBulkAction(targetStatus);
      setTimeout(() => {
        setConfirmBulkAction((curr) => (curr === targetStatus ? null : curr));
      }, 4000);
      return;
    }
    setBulkBusy(true);
    setConfirmBulkAction(null);
    try {
      const CHUNK = 80;
      let totalUpdated = 0;
      for (let i = 0; i < selectedIds.length; i += CHUNK) {
        const res = await adminApi.bulkModerate(selectedIds.slice(i, i + CHUNK), targetStatus);
        totalUpdated += res.updated || 0;
      }
      setSelectedIds([]);
      const label =
        targetStatus === 'audited'
          ? 'disetujui & tayang'
          : targetStatus === 'rejected'
          ? 'ditolak'
          : 'dipindah ke antrean pending';
      flash(`${totalUpdated} kafe ${label}.`);
      await onRefresh('all');
    } catch (err: unknown) {
      flash(err instanceof Error ? err.message : 'Gagal menjalankan aksi bulk.');
    } finally {
      setBulkBusy(false);
    }
  };

  const activeFilter = quickFilter;

  const setFilter = (f: DirectoryQuickFilter) => {
    setQuickFilter(f);
    setPage(1);
    if (f !== initialFilter) onClearInitialFilter?.();
  };

  const getComp = (c: Cafe) => completenessMap[String(c.id)] ?? 0;

  const filteredCafes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = cafes.filter((c) => {
      if (q && !c.name.toLowerCase().includes(q) && !c.address.toLowerCase().includes(q) && !(c.district || '').toLowerCase().includes(q)) {
        return false;
      }
      if (clusterFilter !== 'ALL' && (c.cluster || 'UNASSIGNED') !== clusterFilter) {
        return false;
      }
      if (districtFilter !== 'ALL' && (c.district || '').trim().toLowerCase() !== districtFilter.toLowerCase()) {
        return false;
      }
      const status = c.moderation_status || (c.is_active ? 'audited' : 'pending');
      if (activeFilter === 'pending' && status !== 'pending') return false;
      if (activeFilter === 'rejected' && status !== 'rejected') return false;
      if (activeFilter === 'unsafaried' && Boolean(c.amenities)) return false;
      if (activeFilter === 'default_pin' && !isDefaultSoloPin(c)) return false;
      if (activeFilter === 'low_completeness' && (completenessMap[String(c.id)] ?? 0) >= 70) return false;
      if (activeFilter === 'stale' && !isStaleOver90d(c.last_audited_at)) return false;
      if (activeFilter === 'no_wifi' && c.amenities?.has_wifi !== false) return false;
      if (activeFilter === 'live_music' && !c.amenities?.has_live_music) return false;
      if (activeFilter === 'late_night' && !isLateNight(c.opening_hours)) return false;
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'completeness_asc') return (completenessMap[String(a.id)] ?? 0) - (completenessMap[String(b.id)] ?? 0);
      if (sortBy === 'reviews_desc') return (b.total_reviews || 0) - (a.total_reviews || 0);
      if (sortBy === 'audit_oldest') {
        const ta = a.last_audited_at ? new Date(a.last_audited_at).getTime() : 0;
        const tb = b.last_audited_at ? new Date(b.last_audited_at).getTime() : 0;
        return ta - tb;
      }
      return a.name.localeCompare(b.name, 'id');
    });
    return list;
  }, [cafes, search, clusterFilter, districtFilter, activeFilter, sortBy, completenessMap]);

  const totalPages = Math.max(1, Math.ceil(filteredCafes.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedCafes = useMemo(
    () => filteredCafes.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredCafes, safePage]
  );
  const filteredQueueIds = useMemo(() => filteredCafes.map((c) => c.id), [filteredCafes]);

  const filteredReviews = useMemo(() => {
    if (reviewCafeFilter === 'ALL') return reviews;
    return reviews.filter((r) => String(r.cafe_id) === reviewCafeFilter);
  }, [reviews, reviewCafeFilter]);

  const handleExportJson = () => {
    const blob = new Blob(
      [JSON.stringify({ exported_at: new Date().toISOString(), cafes: filteredCafes }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cafepulse-catalog.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const headers = [
      'id',
      'name',
      'district',
      'address',
      'cluster',
      'status',
      'completeness_pct',
      'opening_hours',
      'has_wifi',
      'wifi_mbps',
      'wifi_policy',
      'plug_score',
      'noise_level',
      'price_tier',
      'smoking_area',
      'parking_info',
      'has_live_music',
      'latitude',
      'longitude',
    ];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredCafes.map((c) =>
      [
        c.id,
        c.name,
        c.district || '',
        c.address,
        c.cluster || '',
        c.moderation_status || (c.is_active ? 'audited' : 'pending'),
        completenessMap[String(c.id)] ?? 0,
        c.opening_hours,
        c.amenities?.has_wifi === false ? 'false' : 'true',
        c.amenities?.wifi_speed_mbps ?? 0,
        c.amenities?.wifi_policy || '',
        c.amenities?.plug_score || '',
        c.amenities?.noise_level || '',
        c.amenities?.price_tier || '',
        c.amenities?.smoking_area || '',
        c.amenities?.parking_info || '',
        c.amenities?.has_live_music ? 'true' : 'false',
        c.latitude,
        c.longitude,
      ]
        .map(esc)
        .join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cafepulse-catalog.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const filterChips: Array<{ id: DirectoryQuickFilter; label: string }> = [
    { id: 'all', label: 'Semua' },
    { id: 'unsafaried', label: 'Belum Disafari' },
    { id: 'default_pin', label: 'Pin Default' },
    { id: 'pending', label: 'Pending' },
    { id: 'low_completeness', label: 'Data <70%' },
    { id: 'stale', label: 'Stale >90h' },
    { id: 'rejected', label: 'Rejected' },
    { id: 'no_wifi', label: 'Tanpa Wi-Fi' },
    { id: 'live_music', label: 'Live Music' },
    { id: 'late_night', label: '24 Jam / Malam' },
  ];

  const handleVerifyNow = async (c: Cafe) => {
    await adminApi.verifyCafeNow(c.id);
    flash(`'${c.name}' ditandai terverifikasi hari ini.`);
    await onRefresh('all');
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-canvas-border bg-white p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-roast-900">
            Direktori Kafe ({filteredCafes.length} / {cafes.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-roast-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nama/alamat/kecamatan..."
                className="rounded-full border border-canvas-border bg-canvas-surface pl-8 pr-3 py-1.5 text-xs focus:border-crema-500 focus:outline-none"
              />
            </div>
            <select
              value={districtFilter}
              onChange={(e) => {
                setDistrictFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-full border border-canvas-border bg-canvas-surface px-3 py-1.5 text-xs"
            >
              <option value="ALL">Semua Kecamatan</option>
              {districtOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              value={clusterFilter}
              onChange={(e) => {
                setClusterFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-full border border-canvas-border bg-canvas-surface px-3 py-1.5 text-xs"
            >
              <option value="ALL">Semua Klaster</option>
              <option value="SPECIALTY_COFFEE">Specialty Coffee</option>
              <option value="WARKOP_WEDANGAN">Warkop &amp; Wedangan</option>
              <option value="COFFEE_EATERY">Coffee &amp; Eatery</option>
              <option value="COWORKING_STUDY">Coworking / Study</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="rounded-full border border-canvas-border bg-canvas-surface px-3 py-1.5 text-xs"
            >
              <option value="name">Urut: Nama A–Z</option>
              <option value="completeness_asc">Urut: Data Terendah</option>
              <option value="audit_oldest">Urut: Audit Terlama</option>
              <option value="reviews_desc">Urut: Ulasan Terbanyak</option>
            </select>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1 rounded-full border border-canvas-border px-3 py-1.5 text-xs font-semibold text-roast-800 hover:border-crema-500"
            >
              <Download className="h-3.5 w-3.5" />
              <span>JSON</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1 rounded-full border border-canvas-border px-3 py-1.5 text-xs font-semibold text-roast-800 hover:border-crema-500"
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {filterChips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold shrink-0 whitespace-nowrap transition-colors ${
                activeFilter === chip.id
                  ? 'bg-roast-900 text-white'
                  : 'border border-canvas-border bg-canvas-surface text-roast-700 hover:border-crema-500'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {filteredCafes.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-canvas-border bg-canvas-surface px-3.5 py-2 text-xs">
            <label className="inline-flex items-center gap-2 font-medium text-roast-800 cursor-pointer">
              <input
                type="checkbox"
                checked={
                  filteredCafes.length > 0 &&
                  filteredCafes.every((c) => selectedIds.includes(c.id))
                }
                onChange={(e) => {
                  if (e.target.checked) {
                    setSelectedIds(filteredCafes.map((c) => c.id));
                  } else {
                    setSelectedIds([]);
                    setConfirmBulkAction(null);
                  }
                }}
                className="accent-crema-500"
              />
              <span>Pilih semua ({filteredCafes.length})</span>
            </label>
            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-bold text-roast-900">
                  {selectedIds.length} terpilih
                </span>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => void runBulkModerate('audited')}
                  className="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {confirmBulkAction === 'audited'
                    ? `Yakin Setujui ${selectedIds.length}?`
                    : 'Setujui Semua'}
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => void runBulkModerate('pending')}
                  className="rounded-full border border-canvas-border bg-white px-3 py-1 text-[11px] font-semibold text-roast-800 hover:border-crema-500 disabled:opacity-50"
                >
                  {confirmBulkAction === 'pending'
                    ? `Yakin Pending ${selectedIds.length}?`
                    : 'Pending'}
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => void runBulkModerate('rejected')}
                  className="rounded-full border border-rose-300 bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-600 hover:text-white disabled:opacity-50"
                >
                  {confirmBulkAction === 'rejected'
                    ? `Yakin Tolak ${selectedIds.length}?`
                    : 'Tolak Semua'}
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => void runBulkDelete()}
                  className={`rounded-full border px-3 py-1 text-[11px] font-semibold disabled:opacity-50 ${
                    confirmBulkAction === 'delete'
                      ? 'border-rose-700 bg-rose-700 text-white'
                      : 'border-rose-200 text-rose-600 hover:bg-rose-50'
                  }`}
                >
                  {confirmBulkAction === 'delete'
                    ? `Yakin Hapus ${selectedIds.length}?`
                    : 'Hapus'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIds([]);
                    setConfirmBulkAction(null);
                  }}
                  className="text-[11px] text-roast-500 underline"
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        )}

        {filteredCafes.length === 0 ? (
          <p className="text-xs text-roast-500 py-4 text-center">
            Tidak ada kafe yang cocok dengan filter saat ini.
          </p>
        ) : (
          <>
            {/* Mobile Card Stack */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {pagedCafes.map((c) => {
                const checked = selectedIds.includes(c.id);
                const isConfirming = confirmDeleteId === c.id;
                const comp = getComp(c);
                const mapsUrl = getGoogleMapsPlaceUrl(c);
                return (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-canvas-border bg-canvas-surface p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex items-start gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked
                                ? [...prev, c.id]
                                : prev.filter((id) => id !== c.id)
                            )
                          }
                          className="mt-1 accent-crema-500"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-roast-900">{c.name}</p>
                          <p className="text-[11px] text-roast-500">{c.address}</p>
                        </div>
                      </label>
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold shrink-0 ${completenessBadgeClass(comp)}`}
                      >
                        {comp}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-roast-500">
                      <span>{c.moderation_status || (c.is_active ? 'audited' : 'pending')}</span>
                      <span>
                        {c.amenities?.has_wifi === false
                          ? 'Tanpa Wi-Fi'
                          : `${c.amenities?.wifi_speed_mbps ?? 0} Mbps`}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onEditCafe(c, filteredQueueIds)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-roast-900 py-2 text-[11px] font-semibold text-white"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleVerifyNow(c)}
                        className="inline-flex items-center justify-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800"
                        title="Tandai terverifikasi hari ini"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Cek</span>
                      </button>
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full border border-canvas-border bg-white p-2 text-roast-700"
                        title="Buka Google Maps"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!isConfirming) {
                            setConfirmDeleteId(c.id);
                            setTimeout(() => setConfirmDeleteId(null), 3000);
                            return;
                          }
                          await adminApi.deleteCafe(c.id);
                          setConfirmDeleteId(null);
                          flash(`'${c.name}' dihapus.`);
                          await onRefresh('all');
                        }}
                        className={`rounded-full border px-3 py-2 text-[11px] font-semibold ${
                          isConfirming
                            ? 'border-rose-600 bg-rose-600 text-white'
                            : 'border-rose-200 text-rose-600'
                        }`}
                      >
                        {isConfirming ? 'Yakin?' : 'Hapus'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-canvas-border text-[11px] font-mono text-roast-500">
                    <th className="py-2 pr-2 w-8">
                      <input
                        type="checkbox"
                        aria-label="Pilih semua kafe terfilter"
                        checked={
                          filteredCafes.length > 0 &&
                          filteredCafes.every((c) => selectedIds.includes(c.id))
                        }
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedIds(filteredCafes.map((c) => c.id));
                          } else {
                            setSelectedIds([]);
                            setConfirmBulkAction(null);
                          }
                        }}
                        className="accent-crema-500"
                      />
                    </th>
                    <th className="py-2 pr-3">Nama</th>
                    <th className="py-2 pr-3">Klaster</th>
                    <th className="py-2 pr-3">Data</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Wi-Fi</th>
                    <th className="py-2 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedCafes.map((c) => {
                    const checked = selectedIds.includes(c.id);
                    const isConfirming = confirmDeleteId === c.id;
                    const comp = getComp(c);
                    const mapsUrl = getGoogleMapsPlaceUrl(c);
                    return (
                      <tr key={c.id} className="border-b border-canvas-border/60">
                        <td className="py-2.5 pr-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setSelectedIds((prev) =>
                                e.target.checked
                                  ? [...prev, c.id]
                                  : prev.filter((id) => id !== c.id)
                              )
                            }
                            className="accent-crema-500"
                          />
                        </td>
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-roast-900">{c.name}</span>
                            {c.slug && (
                              <Link
                                href={`/cafe/${c.slug}`}
                                target="_blank"
                                className="text-[10px] font-mono text-crema-600 hover:underline"
                                title="Lihat halaman publik"
                              >
                                ↗
                              </Link>
                            )}
                          </div>
                          <div className="text-[11px] text-roast-500 truncate max-w-xs">
                            {c.district ? `${c.district} · ` : ''}
                            {c.address}
                          </div>
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[11px] text-roast-600">
                          {c.cluster || '-'}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${completenessBadgeClass(comp)}`}
                          >
                            {comp}%
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[11px]">
                          {c.moderation_status || (c.is_active ? 'audited' : 'pending')}
                        </td>
                        <td className="py-2.5 pr-3 font-mono">
                          {c.amenities?.has_wifi === false
                            ? 'Tanpa Wi-Fi'
                            : `${c.amenities?.wifi_speed_mbps ?? 0} Mbps`}
                        </td>
                        <td className="py-2.5 text-right whitespace-nowrap space-x-1.5">
                          <button
                            type="button"
                            onClick={() => onEditCafe(c, filteredQueueIds)}
                            className="inline-flex items-center gap-1 rounded-full bg-roast-900 px-3 py-1 text-[11px] font-semibold text-white hover:bg-crema-500"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleVerifyNow(c)}
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                            title="Tandai terverifikasi hari ini"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Cek</span>
                          </button>
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center rounded-full border border-canvas-border p-1 text-roast-600 hover:border-crema-500"
                            title="Buka Google Maps"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!isConfirming) {
                                setConfirmDeleteId(c.id);
                                setTimeout(() => setConfirmDeleteId(null), 3000);
                                return;
                              }
                              await adminApi.deleteCafe(c.id);
                              setConfirmDeleteId(null);
                              flash(`'${c.name}' dihapus.`);
                              await onRefresh('all');
                            }}
                            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                              isConfirming
                                ? 'border-rose-600 bg-rose-600 text-white'
                                : 'border-rose-200 text-rose-600 hover:bg-rose-50'
                            }`}
                            title="Klik 2x untuk hapus"
                          >
                            {isConfirming ? 'Yakin?' : <Trash2 className="h-3.5 w-3.5" />}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-canvas-border pt-3 text-xs">
                <span className="font-mono text-[11px] text-roast-500">
                  Menampilkan {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, filteredCafes.length)} dari {filteredCafes.length} kafe
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-full border border-canvas-border bg-white px-3 py-1 text-[11px] font-semibold text-roast-800 disabled:opacity-40"
                  >
                    ← Prev
                  </button>
                  <span className="font-mono text-[11px] text-roast-700 px-2">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-full border border-canvas-border bg-white px-3 py-1 text-[11px] font-semibold text-roast-800 disabled:opacity-40"
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      <section className="rounded-2xl border border-canvas-border bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-roast-900">
            Moderasi Ulasan Terbaru ({filteredReviews.length})
          </h2>
          <select
            value={reviewCafeFilter}
            onChange={(e) => setReviewCafeFilter(e.target.value)}
            className="rounded-full border border-canvas-border bg-canvas-surface px-3 py-1 text-xs"
          >
            <option value="ALL">Semua Kafe</option>
            {cafes.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {filteredReviews.length === 0 ? (
          <p className="text-xs text-roast-500">Belum ada ulasan.</p>
        ) : (
          <div className="space-y-2">
            {filteredReviews.map((r) => (
              <div
                key={r.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-canvas-border bg-canvas-surface p-3 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="font-semibold text-roast-900 flex flex-wrap items-center gap-1.5">
                    <span>{r.reviewer_name || 'Pengunjung'}</span>
                    <span className="font-mono text-amber-700">★ {r.rating}/5</span>
                    <span className="text-roast-500">· {r.cafe_name || `Kafe #${r.cafe_id}`}</span>
                    {r.verified_wifi_speed && r.verified_wifi_speed > 0 && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 font-mono text-[10px] text-emerald-700">
                        <Wifi className="h-2.5 w-2.5" />
                        {r.verified_wifi_speed} Mbps
                      </span>
                    )}
                  </p>
                  <p className="text-roast-700">{r.comment}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (confirmDeleteReviewId !== r.id) {
                      setConfirmDeleteReviewId(r.id);
                      setTimeout(() => {
                        setConfirmDeleteReviewId((curr) => (curr === r.id ? null : curr));
                      }, 3000);
                      return;
                    }
                    try {
                      await adminApi.deleteReview(r.id);
                      setConfirmDeleteReviewId(null);
                      flash('Ulasan dihapus.');
                      await onRefresh('reviews');
                    } catch (err: unknown) {
                      flash(err instanceof Error ? err.message : 'Gagal menghapus ulasan.');
                    }
                  }}
                  className={`rounded-full border px-2 py-1 text-[10px] font-semibold shrink-0 transition-colors ${
                    confirmDeleteReviewId === r.id
                      ? 'border-rose-600 bg-rose-600 text-white'
                      : 'border-rose-200 text-rose-600 hover:bg-rose-50'
                  }`}
                  title="Klik 2x untuk hapus ulasan"
                >
                  {confirmDeleteReviewId === r.id ? 'Yakin?' : <Trash2 className="h-3.5 w-3.5" />}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
