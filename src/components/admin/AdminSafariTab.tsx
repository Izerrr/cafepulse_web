'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Search, Trash2 } from 'lucide-react';
import { Cafe } from '@/types/cafe';
import { adminApi } from '@/lib/adminApi';
import { CLUSTER_LABELS, formatEnumLabel } from '@/lib/labels';
import AdminEditDrawer from '@/components/admin/AdminEditDrawer';
import {
  computeDistrictProgress,
  formatWifiLabel,
  getCafeChecks,
  getModerationStatus,
  isDefaultSoloPin,
} from '@/components/admin/adminHelpers';

export type SafariFilter = 'pending' | 'default_pin' | 'unsafaried' | 'rejected';

interface AdminSafariTabProps {
  allCafes: Cafe[];
  initialDistrict?: string;
  initialFilter?: SafariFilter;
  onEditCafeMobile: (cafe: Cafe, queueIds?: number[]) => void;
  onRefresh: (scope?: 'directory' | 'all') => Promise<void>;
  flash: (msg: string) => void;
}

const PAGE_SIZE = 30;

export default function AdminSafariTab({
  allCafes,
  initialDistrict = 'ALL',
  initialFilter = 'pending',
  onEditCafeMobile,
  onRefresh,
  flash,
}: AdminSafariTabProps) {
  const [districtFilter, setDistrictFilter] = useState<string>(initialDistrict);
  const [safariFilter, setSafariFilter] = useState<SafariFilter>(initialFilter);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedCafeId, setSelectedCafeId] = useState<number | null>(null);
  const [checkedIds, setCheckedIds] = useState<number[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [confirmBulk, setConfirmBulk] = useState<'rejected' | 'pending' | 'delete' | null>(null);

  const districtStats = useMemo(() => computeDistrictProgress(allCafes), [allCafes]);

  const queueCafes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allCafes.filter((c) => {
      const status = getModerationStatus(c);
      if (safariFilter === 'rejected') {
        if (status !== 'rejected') return false;
      } else {
        if (status !== 'pending') return false;
      }
      if (districtFilter !== 'ALL') {
        const d = (c.district || '').trim() || 'Belum diisi';
        if (d !== districtFilter) return false;
      }
      if (safariFilter === 'default_pin' && !isDefaultSoloPin(c)) return false;
      if (safariFilter === 'unsafaried' && c.amenities) return false;
      if (q) {
        const hay = `${c.name} ${c.address} ${c.district || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allCafes, districtFilter, safariFilter, search]);

  const counts = useMemo(() => {
    let pending = 0;
    let defaultPin = 0;
    let unsafaried = 0;
    let rejected = 0;
    for (const c of allCafes) {
      const status = getModerationStatus(c);
      if (status === 'rejected') rejected += 1;
      if (status === 'pending') {
        pending += 1;
        if (isDefaultSoloPin(c)) defaultPin += 1;
        if (!c.amenities) unsafaried += 1;
      }
    }
    return { pending, defaultPin, unsafaried, rejected };
  }, [allCafes]);

  const totalPages = Math.max(1, Math.ceil(queueCafes.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedCafes = useMemo(
    () => queueCafes.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [queueCafes, safePage]
  );

  const activeCafe = useMemo(() => {
    if (selectedCafeId !== null) {
      const found = queueCafes.find((c) => c.id === selectedCafeId);
      if (found) return found;
    }
    return pagedCafes[0] || queueCafes[0] || null;
  }, [selectedCafeId, queueCafes, pagedCafes]);

  const queueIds = useMemo(() => queueCafes.map((c) => c.id), [queueCafes]);

  // Keyboard shortcuts J/K for fast desktop triage
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(tag)) return;
      if (!activeCafe || queueCafes.length === 0) return;
      const idx = queueCafes.findIndex((c) => c.id === activeCafe.id);
      if (e.key.toLowerCase() === 'j' && idx >= 0 && idx < queueCafes.length - 1) {
        setSelectedCafeId(queueCafes[idx + 1].id);
      } else if (e.key.toLowerCase() === 'k' && idx > 0) {
        setSelectedCafeId(queueCafes[idx - 1].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCafe, queueCafes]);

  const pageIds = pagedCafes.map((c) => c.id);
  const allPageChecked =
    pageIds.length > 0 && pageIds.every((id) => checkedIds.includes(id));

  const togglePageAll = () => {
    if (allPageChecked) {
      setCheckedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setCheckedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleOne = (id: number) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const runBulkAction = async (action: 'rejected' | 'pending' | 'delete') => {
    if (checkedIds.length === 0) return;
    if (confirmBulk !== action) {
      setConfirmBulk(action);
      setTimeout(() => setConfirmBulk((curr) => (curr === action ? null : curr)), 4000);
      return;
    }
    setBulkBusy(true);
    setConfirmBulk(null);
    try {
      const CHUNK = 80;
      let done = 0;
      for (let i = 0; i < checkedIds.length; i += CHUNK) {
        const slice = checkedIds.slice(i, i + CHUNK);
        if (action === 'delete') {
          const res = await adminApi.bulkDelete(slice);
          done += res.deleted || 0;
        } else {
          const res = await adminApi.bulkModerate(slice, action);
          done += res.updated || 0;
        }
      }
      setCheckedIds([]);
      flash(
        action === 'delete'
          ? `${done} kafe dihapus permanen.`
          : action === 'rejected'
          ? `${done} kafe dipindahkan ke arsip ditolak.`
          : `${done} kafe dikembalikan ke antrean pending.`
      );
      await onRefresh('all');
    } catch (err: unknown) {
      flash(err instanceof Error ? err.message : 'Gagal menjalankan aksi massal.');
    } finally {
      setBulkBusy(false);
    }
  };

  const exportCsv = () => {
    const headers = ['id', 'name', 'district', 'address', 'cluster', 'latitude', 'longitude', 'google_maps_url'];
    const esc = (v: unknown) => `"${String(v ?? '').replaceAll('"', '""')}"`;
    const rows = queueCafes.map((c) => headers.map((h) => esc((c as unknown as Record<string, unknown>)[h])).join(','));
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cafepulse-safari-${districtFilter.toLowerCase().replaceAll(' ', '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filterChips: Array<{ id: SafariFilter; label: string; count: number }> = [
    { id: 'pending', label: 'Semua Pending', count: counts.pending },
    { id: 'default_pin', label: 'Pin Default', count: counts.defaultPin },
    { id: 'unsafaried', label: 'Belum Disafari', count: counts.unsafaried },
    { id: 'rejected', label: 'Ditolak', count: counts.rejected },
  ];

  const activeIdx = activeCafe ? queueCafes.findIndex((c) => c.id === activeCafe.id) : -1;
  const hasNext = activeIdx >= 0 && activeIdx < queueCafes.length - 1;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <h2 className="text-sm font-bold text-roast-900 mr-1">
            Antrean Safari ({queueCafes.length})
          </h2>
          {filterChips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => {
                setSafariFilter(chip.id);
                setPage(1);
                setCheckedIds([]);
              }}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                safariFilter === chip.id
                  ? 'bg-roast-900 text-white'
                  : 'border border-canvas-border bg-white text-roast-700 hover:border-crema-500'
              }`}
            >
              {chip.label} ({chip.count})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-[11px] text-roast-500">
          <span className="hidden lg:inline font-mono">
            <kbd className="rounded border border-canvas-border bg-canvas-surface px-1.5 py-0.5 text-[10px]">J</kbd>
            {' / '}
            <kbd className="rounded border border-canvas-border bg-canvas-surface px-1.5 py-0.5 text-[10px]">K</kbd>
            {' pindah cepat'}
          </span>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1 rounded-full border border-canvas-border bg-white px-3 py-1 font-semibold text-roast-700 hover:border-crema-500"
          >
            <Download className="h-3 w-3" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Clickable district progress pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => {
            setDistrictFilter('ALL');
            setPage(1);
          }}
          className={`shrink-0 min-w-[108px] rounded-xl border p-2.5 text-left transition-colors ${
            districtFilter === 'ALL'
              ? 'border-crema-500 bg-crema-50'
              : 'border-canvas-border bg-white hover:border-canvas-border-hover'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-roast-900">
            <span>Semua</span>
            <span className="font-mono text-[10px] text-roast-500">{counts.pending}</span>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-canvas-surface overflow-hidden">
            <div
              className="h-full rounded-full bg-crema-500"
              style={{
                width: `${
                  allCafes.length > 0
                    ? Math.round(
                        ((allCafes.length - counts.pending - counts.rejected) /
                          Math.max(1, allCafes.length - counts.rejected)) *
                          100
                      )
                    : 0
                }%`,
              }}
            />
          </div>
        </button>

        {districtStats.map((d) => {
          const pct = d.total > 0 ? Math.round((d.done / d.total) * 100) : 0;
          const active = districtFilter === d.name;
          return (
            <button
              key={d.name}
              type="button"
              onClick={() => {
                setDistrictFilter(d.name);
                setPage(1);
              }}
              className={`shrink-0 min-w-[118px] rounded-xl border p-2.5 text-left transition-colors ${
                active
                  ? 'border-crema-500 bg-crema-50'
                  : 'border-canvas-border bg-white hover:border-canvas-border-hover'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-roast-900">
                <span className="truncate">{d.name}</span>
                <span className="font-mono text-[10px] text-roast-500 shrink-0">
                  {d.done}/{d.total}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-canvas-surface overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Split View: Desktop side-by-side / Mobile 1-column */}
      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-4 items-start">
        {/* Left List */}
        <div className="rounded-2xl border border-canvas-border bg-white overflow-hidden">
          <div className="border-b border-canvas-border p-3 space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-roast-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nama atau alamat di antrean..."
                className="w-full rounded-full border border-canvas-border bg-canvas-surface py-2 pl-9 pr-3 text-xs focus:border-crema-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-roast-500 px-1">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allPageChecked}
                  onChange={togglePageAll}
                  className="accent-crema-500"
                />
                <span>Pilih halaman ini</span>
              </label>
              <span className="font-mono">
                Hal {safePage}/{totalPages}
              </span>
            </div>
          </div>

          {/* Contextual bulk bar — ONLY visible when >=1 item checked */}
          {checkedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-roast-900 px-3 py-2 text-[11px] text-white">
              <span className="font-mono font-bold">{checkedIds.length} dipilih</span>
              <div className="flex items-center gap-1.5">
                {safariFilter === 'rejected' ? (
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => void runBulkAction('pending')}
                    className="rounded-full bg-white px-2.5 py-1 font-semibold text-roast-900 hover:bg-crema-100 disabled:opacity-50"
                  >
                    {confirmBulk === 'pending' ? 'Yakin?' : 'Kembalikan'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => void runBulkAction('rejected')}
                    className="rounded-full bg-amber-500 px-2.5 py-1 font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
                  >
                    {confirmBulk === 'rejected' ? 'Yakin?' : 'Tolak'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => void runBulkAction('delete')}
                  className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>{confirmBulk === 'delete' ? 'Yakin Hapus?' : 'Hapus'}</span>
                </button>
              </div>
            </div>
          )}

          {pagedCafes.length === 0 ? (
            <div className="p-8 text-center text-xs text-roast-500 space-y-2">
              <p className="font-semibold text-roast-800">
                {districtFilter !== 'ALL'
                  ? `Semua antrean di ${districtFilter} sudah beres.`
                  : 'Tidak ada antrean yang cocok dengan filter ini.'}
              </p>
              {districtFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setDistrictFilter('ALL')}
                  className="rounded-full border border-canvas-border px-3 py-1 text-[11px] font-semibold text-roast-700 hover:border-crema-500"
                >
                  Lihat semua kecamatan
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-canvas-border max-h-[68vh] overflow-y-auto">
              {pagedCafes.map((c) => {
                const checks = getCafeChecks(c);
                const isActive = activeCafe?.id === c.id;
                return (
                  <div
                    key={c.id}
                    onClick={() => {
                      setSelectedCafeId(c.id);
                      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                        onEditCafeMobile(c, queueIds);
                      }
                    }}
                    className={`flex items-start gap-2.5 p-3 cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-crema-50 lg:shadow-[inset_3px_0_0_#C86237]'
                        : 'hover:bg-canvas-surface'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checkedIds.includes(c.id)}
                      onChange={() => toggleOne(c.id)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Pilih ${c.name}`}
                      className="mt-1 accent-crema-500"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-xs font-bold text-roast-900 truncate">{c.name}</p>
                      <p className="text-[11px] text-roast-500 truncate">
                        {c.district || 'Area belum diisi'}
                        {c.cluster ? ` · ${formatEnumLabel(CLUSTER_LABELS, c.cluster)}` : ''}
                      </p>
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        <span
                          className={`rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            checks.pinOk
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-amber-200 bg-amber-50 text-amber-800'
                          }`}
                        >
                          {checks.pinOk ? 'Pin OK' : 'Pin?'}
                        </span>
                        <span
                          className={`rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            checks.hoursOk
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-canvas-border bg-canvas-surface text-roast-400'
                          }`}
                        >
                          Jam
                        </span>
                        <span
                          className={`rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            checks.wifiOk
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-canvas-border bg-canvas-surface text-roast-400'
                          }`}
                        >
                          {checks.wifiOk ? formatWifiLabel(c) : 'Wi-Fi —'}
                        </span>
                        <span
                          className={`rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            checks.plugOk
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-canvas-border bg-canvas-surface text-roast-400'
                          }`}
                        >
                          Colokan
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-canvas-border bg-canvas-surface px-3 py-2 text-[11px]">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-full border border-canvas-border bg-white px-2.5 py-1 font-semibold text-roast-700 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Sebelumnya</span>
              </button>
              <span className="font-mono text-roast-500">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-full border border-canvas-border bg-white px-2.5 py-1 font-semibold text-roast-700 disabled:opacity-40"
              >
                <span>Berikutnya</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Right Inline Editor (Desktop only) */}
        <div className="hidden lg:block">
          {activeCafe ? (
            <AdminEditDrawer
              variant="inline"
              cafe={activeCafe}
              hasNext={hasNext}
              onClose={() => {}}
              onSaved={(msg, moveNext) => {
                flash(msg);
                if (moveNext && hasNext) {
                  setSelectedCafeId(queueCafes[activeIdx + 1].id);
                }
                void onRefresh('directory');
              }}
            />
          ) : (
            <div className="rounded-2xl border border-dashed border-canvas-border bg-white p-10 text-center text-xs text-roast-500">
              Pilih salah satu kafe di sebelah kiri untuk mulai melengkapi pin dan fasilitasnya.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
