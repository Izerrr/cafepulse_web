'use client';

import React, { useMemo } from 'react';
import { AdminAnalytics } from '@/lib/adminApi';
import { Cafe } from '@/types/cafe';
import { CLUSTER_LABELS, formatEnumLabel } from '@/lib/labels';
import { Users, Target, Activity, Sparkles } from 'lucide-react';
import {
  computeDistrictProgress,
  getCafeChecks,
  isLiveCafe,
  isStaleOver90d,
} from '@/components/admin/adminHelpers';
import { LiveFilter } from '@/components/admin/AdminLiveTab';

export type DirectoryQuickFilter =
  | 'all'
  | 'unsafaried'
  | 'default_pin'
  | 'low_completeness'
  | 'stale'
  | 'pending'
  | 'rejected'
  | 'no_wifi'
  | 'live_music'
  | 'late_night';

interface AdminAnalyticsTabProps {
  analytics: AdminAnalytics;
  cafes: Cafe[];
  onOpenLive: (filter?: LiveFilter) => void;
  onOpenSafari: (district?: string) => void;
  onOpenIntake: () => void;
}

function MiniBarList({
  data,
  emptyText = 'Belum ada data.',
  colorClass = 'bg-crema-500',
  labelMap,
}: {
  data: Record<string, number>;
  emptyText?: string;
  colorClass?: string;
  labelMap?: Record<string, string>;
}) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) {
    return <p className="text-xs text-roast-500">{emptyText}</p>;
  }
  const max = Math.max(...entries.map(([, v]) => v), 1);
  return (
    <div className="space-y-2.5">
      {entries.map(([k, v]) => (
        <div key={k} className="space-y-1">
          <div className="flex items-center justify-between text-xs gap-2">
            <span className="text-roast-700 truncate font-medium">
              {labelMap ? formatEnumLabel(labelMap, k) : k}
            </span>
            <span className="font-bold font-mono text-roast-900 shrink-0">{v}</span>
          </div>
          <div className="h-2 w-full rounded-full bg-canvas-bg overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${colorClass}`}
              style={{ width: `${Math.max(6, Math.round((v / max) * 100))}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function CoverageRow({
  label,
  count,
  total,
  colorClass = 'bg-emerald-600',
  onClick,
}: {
  label: string;
  count: number;
  total: number;
  colorClass?: string;
  onClick?: () => void;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  const content = (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs gap-2">
        <span className="text-roast-700 truncate">{label}</span>
        <span className="font-mono text-[11px] font-semibold text-roast-900 shrink-0">
          {count} / {total} ({pct}%)
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-canvas-bg overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${colorClass}`}
          style={{ width: `${pct > 0 ? Math.max(4, pct) : 0}%` }}
        />
      </div>
    </div>
  );
  if (!onClick) return content;
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left rounded-lg hover:bg-canvas-surface px-1.5 py-1 -mx-1.5 transition-colors"
    >
      {content}
    </button>
  );
}

export default function AdminAnalyticsTab({
  analytics,
  cafes,
  onOpenLive,
  onOpenSafari,
  onOpenIntake,
}: AdminAnalyticsTabProps) {
  const target = analytics.mvp_target || 30;
  const liveCafes = useMemo(() => cafes.filter(isLiveCafe), [cafes]);
  const liveCount = liveCafes.length;
  const pendingCount = analytics.by_moderation_status.pending ?? cafes.filter((c) => c.moderation_status === 'pending').length;
  const staleLiveCount = useMemo(
    () => liveCafes.filter((c) => isStaleOver90d(c.last_audited_at)).length,
    [liveCafes]
  );

  const progressPct = Math.min(100, Math.round((liveCount / target) * 100));
  const districtProgress = useMemo(() => computeDistrictProgress(cafes), [cafes]);

  const liveQuality = useMemo(() => {
    let pinValid = 0;
    let wifiMeasured = 0;
    let clusterFilled = 0;
    let districtFilled = 0;
    let extraFilled = 0;
    for (const c of liveCafes) {
      const checks = getCafeChecks(c);
      if (checks.pinOk) pinValid += 1;
      if (checks.wifiOk) wifiMeasured += 1;
      if (c.cluster) clusterFilled += 1;
      if (c.district && c.district.trim()) districtFilled += 1;
      if (c.amenities?.parking_info || c.amenities?.smoking_area) extraFilled += 1;
    }
    return { pinValid, wifiMeasured, clusterFilled, districtFilled, extraFilled };
  }, [liveCafes]);

  const crowd = analytics.crowd_reports_7d;

  return (
    <div className="space-y-6">
      {/* Top 4 Actionable Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onOpenLive('all')}
          className="text-left rounded-2xl border border-emerald-200 bg-emerald-50 p-4 hover:border-emerald-500 transition-colors"
        >
          <p className="text-[11px] font-mono font-bold text-emerald-800 uppercase">Kafe Live</p>
          <p className="mt-1 text-2xl font-extrabold font-mono text-roast-900">{liveCount}</p>
          <p className="text-[11px] text-roast-600 mt-0.5">Kelola kafe tayang →</p>
        </button>

        <button
          type="button"
          onClick={() => onOpenSafari('ALL')}
          className="text-left rounded-2xl border border-crema-200 bg-crema-50 p-4 hover:border-crema-500 transition-colors"
        >
          <p className="text-[11px] font-mono font-bold text-crema-700 uppercase">Antrean Safari</p>
          <p className="mt-1 text-2xl font-extrabold font-mono text-roast-900">{pendingCount}</p>
          <p className="text-[11px] text-roast-600 mt-0.5">Lanjut per kecamatan →</p>
        </button>

        <button
          type="button"
          onClick={onOpenIntake}
          className="text-left rounded-2xl border border-canvas-border bg-white p-4 hover:border-roast-900 transition-colors"
        >
          <p className="text-[11px] font-mono font-bold text-roast-600 uppercase">Saran Masuk</p>
          <p className="mt-1 text-2xl font-extrabold font-mono text-roast-900">
            {analytics.pending_suggestions}
          </p>
          <p className="text-[11px] text-roast-500 mt-0.5">Buka Intake &amp; Ulasan →</p>
        </button>

        <button
          type="button"
          onClick={() => onOpenLive('stale')}
          className="text-left rounded-2xl border border-amber-200 bg-amber-50 p-4 hover:border-amber-500 transition-colors"
        >
          <p className="text-[11px] font-mono font-bold text-amber-800 uppercase">Cek Ulang (&gt;90h)</p>
          <p className="mt-1 text-2xl font-extrabold font-mono text-roast-900">{staleLiveCount}</p>
          <p className="text-[11px] text-roast-600 mt-0.5">
            {staleLiveCount === 0 ? 'Semua kafe live masih baru' : 'Cek ulang kafe lama →'}
          </p>
        </button>
      </div>

      {/* Honest MVP Target Progress */}
      <div className="rounded-2xl border border-canvas-border bg-white p-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-crema-500" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-roast-700">
              Progres Target Katalog Solo (Hanya Kafe Tayang)
            </h2>
          </div>
          <span className="font-mono text-xs font-bold text-roast-900">
            {liveCount} / {target} kafe tayang ({progressPct}%)
          </span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-canvas-bg overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all"
            style={{ width: `${Math.max(progressPct, liveCount > 0 ? 4 : 0)}%` }}
          />
        </div>
        <p className="text-[11px] text-roast-500">
          {liveCount >= target
            ? `Target awal ${target} kafe tayang sudah tercapai.`
            : `Kurang ${target - liveCount} kafe lagi yang siap tayang untuk menutup batch awal ${target} titik Solo.`}
        </p>
      </div>

      {/* District Safari Progress + Live Data Quality */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-canvas-border bg-white p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-roast-600">
              Progres Safari per Kecamatan
            </h2>
            <span className="text-[11px] text-roast-400">Klik untuk buka antrean</span>
          </div>
          <div className="space-y-1.5">
            {districtProgress.map((d) => {
              const pct = d.total > 0 ? Math.round((d.done / d.total) * 100) : 0;
              return (
                <button
                  key={d.name}
                  type="button"
                  onClick={() => onOpenSafari(d.name)}
                  className="grid w-full grid-cols-[120px_1fr_64px] items-center gap-3 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-canvas-surface transition-colors"
                >
                  <span className="font-semibold text-roast-800 truncate">{d.name}</span>
                  <div className="h-2 rounded-full bg-canvas-bg overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] text-roast-500 text-right">
                    {d.done}/{d.total}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-canvas-border bg-white p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-crema-500" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-roast-600">
                Kualitas Data Kafe Live ({liveCount})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenLive('incomplete')}
              className="text-[11px] font-semibold text-crema-600 hover:underline"
            >
              Lengkapi →
            </button>
          </div>
          {liveCount > 0 ? (
            <div className="space-y-2.5">
              <CoverageRow label="Koordinat pin akurat" count={liveQuality.pinValid} total={liveCount} />
              <CoverageRow label="Wi-Fi terukur / terkonfirmasi" count={liveQuality.wifiMeasured} total={liveCount} />
              <CoverageRow
                label="Klaster terisi"
                count={liveQuality.clusterFilled}
                total={liveCount}
                colorClass="bg-crema-500"
                onClick={() => onOpenLive('incomplete')}
              />
              <CoverageRow
                label="Parkir atau smoking area terisi"
                count={liveQuality.extraFilled}
                total={liveCount}
                colorClass="bg-sky-600"
              />
              <CoverageRow
                label="Kecamatan terisi"
                count={liveQuality.districtFilled}
                total={liveCount}
                colorClass="bg-amber-500"
                onClick={() => onOpenLive('incomplete')}
              />
            </div>
          ) : (
            <p className="text-xs text-roast-500">Belum ada kafe tayang untuk dievaluasi.</p>
          )}
        </div>
      </div>

      {/* CrowdPulse 7d + Distributions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-canvas-border bg-white p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-600" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-roast-500">
                Laporan Keramaian (7 Hari)
              </h2>
            </div>
            <span className="font-mono text-[11px] font-bold text-roast-700">
              {crowd?.total ?? 0}
            </span>
          </div>
          {crowd && crowd.total > 0 ? (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 py-2">
                  <p className="text-[10px] font-mono text-emerald-700">Sepi</p>
                  <p className="font-mono font-bold text-emerald-900">{crowd.by_status.LOW}</p>
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50 py-2">
                  <p className="text-[10px] font-mono text-amber-700">Sedang</p>
                  <p className="font-mono font-bold text-amber-900">{crowd.by_status.MODERATE}</p>
                </div>
                <div className="rounded-lg border border-rose-200 bg-rose-50 py-2">
                  <p className="text-[10px] font-mono text-rose-700">Ramai</p>
                  <p className="font-mono font-bold text-rose-900">{crowd.by_status.FULL}</p>
                </div>
              </div>
              {crowd.top_cafes.slice(0, 3).map((item) => (
                <div
                  key={item.cafe_id}
                  className="flex items-center justify-between rounded-lg bg-canvas-surface px-2.5 py-1.5 text-xs"
                >
                  <span className="truncate text-roast-800">{item.name}</span>
                  <span className="font-mono font-bold text-roast-900">{item.count}x</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-canvas-border bg-canvas-surface p-4 text-xs text-roast-500 flex items-center gap-2">
              <Activity className="h-4 w-4 text-roast-400 shrink-0" />
              <span>Belum ada laporan keramaian 7 hari terakhir.</span>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-canvas-border bg-white p-5 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-roast-500">
            Distribusi Klaster
          </h2>
          <MiniBarList data={analytics.by_cluster} colorClass="bg-crema-500" labelMap={CLUSTER_LABELS} />
        </div>

        <div className="rounded-2xl border border-canvas-border bg-white p-5 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-roast-500">
            Aktivitas Web (30 Hari)
          </h2>
          <MiniBarList
            data={analytics.events_last_30d}
            colorClass="bg-roast-900"
            emptyText="Belum ada aktivitas tercatat."
          />
          <p className="text-[11px] font-mono text-roast-400 pt-1">
            Urai Link Maps hari ini: {analytics.gmaps_parses_today} / {analytics.gmaps_daily_limit}
          </p>
        </div>
      </div>
    </div>
  );
}
