'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowDownToLine, CheckCircle2, ExternalLink, Pencil, Search } from 'lucide-react';
import { Cafe } from '@/types/cafe';
import { adminApi } from '@/lib/adminApi';
import { CLUSTER_LABELS, formatEnumLabel } from '@/lib/labels';
import {
  formatShortDateId,
  formatWifiLabel,
  getCafeChecks,
  isStaleOver90d,
} from '@/components/admin/adminHelpers';

export type LiveFilter = 'all' | 'incomplete' | 'stale' | 'no_wifi' | 'live_music';

interface AdminLiveTabProps {
  cafes: Cafe[];
  initialFilter?: LiveFilter;
  onEditCafe: (cafe: Cafe, queueIds?: number[]) => void;
  onRefresh: (scope?: 'directory' | 'all') => Promise<void>;
  flash: (msg: string) => void;
}

function CheckBadge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
        ok
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border-canvas-border bg-canvas-surface text-roast-400'
      }`}
    >
      {label}
    </span>
  );
}

export default function AdminLiveTab({
  cafes,
  initialFilter = 'all',
  onEditCafe,
  onRefresh,
  flash,
}: AdminLiveTabProps) {
  const [filter, setFilter] = useState<LiveFilter>(initialFilter);
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const counts = useMemo(() => {
    let incomplete = 0;
    let stale = 0;
    let noWifi = 0;
    let liveMusic = 0;
    for (const c of cafes) {
      const checks = getCafeChecks(c);
      if (!checks.isComplete || !c.cluster || !c.district) incomplete += 1;
      if (isStaleOver90d(c.last_audited_at)) stale += 1;
      if (c.amenities?.has_wifi === false) noWifi += 1;
      if (c.amenities?.has_live_music) liveMusic += 1;
    }
    return { all: cafes.length, incomplete, stale, noWifi, liveMusic };
  }, [cafes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cafes.filter((c) => {
      if (q) {
        const hay = `${c.name} ${c.address} ${c.district || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filter === 'incomplete') {
        const checks = getCafeChecks(c);
        return !checks.isComplete || !c.cluster || !c.district;
      }
      if (filter === 'stale') return isStaleOver90d(c.last_audited_at);
      if (filter === 'no_wifi') return c.amenities?.has_wifi === false;
      if (filter === 'live_music') return Boolean(c.amenities?.has_live_music);
      return true;
    });
  }, [cafes, filter, search]);

  const queueIds = useMemo(() => filtered.map((c) => c.id), [filtered]);

  const handleVerifyNow = async (c: Cafe) => {
    setBusyId(c.id);
    try {
      await adminApi.verifyCafeNow(c.id);
      flash(`Tanggal cek "${c.name}" sudah diperbarui ke hari ini.`);
      await onRefresh('directory');
    } catch (err: unknown) {
      flash(err instanceof Error ? err.message : 'Gagal memperbarui status cek.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDemoteToPending = async (c: Cafe) => {
    setBusyId(c.id);
    try {
      await adminApi.moderateCafe(c.id, 'pending');
      flash(`"${c.name}" dipindahkan kembali ke antrean Safari.`);
      await onRefresh('all');
    } catch (err: unknown) {
      flash(err instanceof Error ? err.message : 'Gagal menurunkan status kafe.');
    } finally {
      setBusyId(null);
    }
  };

  const filterChips: Array<{ id: LiveFilter; label: string; count: number }> = [
    { id: 'all', label: 'Semua Live', count: counts.all },
    { id: 'incomplete', label: 'Perlu Dilengkapi', count: counts.incomplete },
    { id: 'stale', label: 'Cek Ulang >90h', count: counts.stale },
    { id: 'no_wifi', label: 'Tanpa Wi-Fi', count: counts.noWifi },
    { id: 'live_music', label: 'Live Music', count: counts.liveMusic },
  ];

  return (
    <div className="rounded-2xl border border-canvas-border bg-white p-5 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-roast-900">
            Kafe Live / Sudah Tayang ({cafes.length})
          </h2>
          <p className="text-xs text-roast-500 mt-0.5">
            Daftar kafe yang tampil untuk pengunjung, terpisah dari antrean Safari supaya gampang dirawat.
          </p>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-roast-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kafe yang sudah tayang..."
            className="w-full rounded-full border border-canvas-border bg-canvas-surface py-2 pl-9 pr-3.5 text-xs text-roast-900 focus:border-crema-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {filterChips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setFilter(chip.id)}
            className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
              filter === chip.id
                ? 'bg-roast-900 text-white'
                : 'border border-canvas-border bg-canvas-surface text-roast-700 hover:border-crema-500'
            }`}
          >
            {chip.label} ({chip.count})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-canvas-border bg-canvas-surface p-8 text-center text-xs text-roast-500">
          {cafes.length === 0
            ? 'Belum ada kafe yang tayang. Mulai dari tab Safari untuk menayangkan kafe pertama.'
            : 'Tidak ada kafe live yang cocok dengan filter ini.'}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-canvas-border text-left font-mono text-[10px] uppercase tracking-wider text-roast-400">
                  <th className="py-2.5 pr-3">Kafe</th>
                  <th className="py-2.5 px-2">Klaster</th>
                  <th className="py-2.5 px-2">Ceklist Data</th>
                  <th className="py-2.5 px-2">Wi-Fi</th>
                  <th className="py-2.5 px-2">Terakhir Dicek</th>
                  <th className="py-2.5 pl-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const checks = getCafeChecks(c);
                  const isBusy = busyId === c.id;
                  const stale = isStaleOver90d(c.last_audited_at);
                  return (
                    <tr
                      key={c.id}
                      className="border-b border-canvas-border/70 last:border-b-0 hover:bg-canvas-surface/60 transition-colors"
                    >
                      <td className="py-3 pr-3 min-w-[200px]">
                        <div className="font-bold text-roast-900">{c.name}</div>
                        <div className="text-[11px] text-roast-500 truncate max-w-[280px]">
                          {c.district ? `${c.district} · ` : ''}
                          {c.address}
                        </div>
                      </td>
                      <td className="py-3 px-2 whitespace-nowrap">
                        {c.cluster ? (
                          <span className="rounded-full border border-canvas-border bg-canvas-surface px-2.5 py-0.5 text-[11px] font-medium text-roast-700">
                            {formatEnumLabel(CLUSTER_LABELS, c.cluster)}
                          </span>
                        ) : (
                          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                            Belum diisi
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-2">
                        <div className="flex flex-wrap gap-1">
                          <CheckBadge ok={checks.pinOk} label="Pin" />
                          <CheckBadge ok={checks.hoursOk} label="Jam" />
                          <CheckBadge ok={checks.wifiOk} label="Wi-Fi" />
                          <CheckBadge ok={checks.plugOk} label="Colokan" />
                        </div>
                      </td>
                      <td className="py-3 px-2 font-mono font-semibold text-roast-800 whitespace-nowrap">
                        {formatWifiLabel(c)}
                      </td>
                      <td className="py-3 px-2 font-mono text-[11px] whitespace-nowrap">
                        <span className={stale ? 'text-amber-700 font-semibold' : 'text-roast-500'}>
                          {formatShortDateId(c.last_audited_at)}
                        </span>
                      </td>
                      <td className="py-3 pl-2 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEditCafe(c, queueIds)}
                            className="inline-flex items-center gap-1 rounded-full bg-roast-900 px-3 py-1 text-[11px] font-semibold text-white hover:bg-crema-500 transition-colors"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleVerifyNow(c)}
                            title="Perbarui tanggal pengecekan ke hari ini"
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Verifikasi</span>
                          </button>
                          <Link
                            href={`/cafe/${encodeURIComponent(c.slug || String(c.id))}`}
                            target="_blank"
                            className="inline-flex items-center justify-center rounded-full border border-canvas-border p-1.5 text-roast-600 hover:border-crema-500 hover:text-crema-600"
                            title="Lihat halaman publik"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDemoteToPending(c)}
                            className="inline-flex items-center justify-center rounded-full border border-canvas-border p-1.5 text-roast-500 hover:border-amber-400 hover:text-amber-700 disabled:opacity-50"
                            title="Turunkan ke antrean Safari"
                          >
                            <ArrowDownToLine className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-2.5">
            {filtered.map((c) => {
              const checks = getCafeChecks(c);
              const isBusy = busyId === c.id;
              return (
                <div
                  key={c.id}
                  className="rounded-xl border border-canvas-border bg-canvas-surface p-3.5 space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-roast-900">{c.name}</p>
                      <p className="text-[11px] text-roast-500 truncate">
                        {c.district ? `${c.district} · ` : ''}
                        {c.address}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-roast-700 shrink-0">
                      {formatWifiLabel(c)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    {c.cluster ? (
                      <span className="rounded-full border border-canvas-border bg-white px-2 py-0.5 text-[10px] font-medium text-roast-700">
                        {formatEnumLabel(CLUSTER_LABELS, c.cluster)}
                      </span>
                    ) : (
                      <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                        Klaster kosong
                      </span>
                    )}
                    <CheckBadge ok={checks.pinOk} label="Pin" />
                    <CheckBadge ok={checks.hoursOk} label="Jam" />
                    <CheckBadge ok={checks.wifiOk} label="Wi-Fi" />
                    <CheckBadge ok={checks.plugOk} label="Colokan" />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onEditCafe(c, queueIds)}
                      className="inline-flex items-center gap-1 rounded-full bg-roast-900 px-3.5 py-1.5 text-[11px] font-semibold text-white"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleVerifyNow(c)}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Verifikasi</span>
                    </button>
                    <Link
                      href={`/cafe/${encodeURIComponent(c.slug || String(c.id))}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-full border border-canvas-border bg-white px-3 py-1.5 text-[11px] font-semibold text-roast-700"
                    >
                      <span>Web</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
