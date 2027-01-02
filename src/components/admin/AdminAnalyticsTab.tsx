'use client';

import React from 'react';
import { AdminAnalytics } from '@/lib/adminApi';
import { Users, Target, Activity, Sparkles } from 'lucide-react';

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
  onOpenQueue: () => void;
  onOpenDirectory: (filter: DirectoryQuickFilter) => void;
}

function MiniBarList({
  data,
  emptyText = 'Belum ada data.',
  colorClass = 'bg-crema-500',
}: {
  data: Record<string, number>;
  emptyText?: string;
  colorClass?: string;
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
            <span className="font-mono text-roast-700 truncate">{k}</span>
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
  colorClass = 'bg-crema-500',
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
          {count}/{total} ({pct}%)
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
  onOpenQueue,
  onOpenDirectory,
}: AdminAnalyticsTabProps) {
  const target = analytics.mvp_target || 30;
  const progressPct = Math.min(100, Math.round((analytics.total_cafes / target) * 100));
  const cov = analytics.data_coverage;
  const crowd = analytics.crowd_reports_7d;

  return (
    <div className="space-y-6">
      {/* Actionable Cards with Deep-Link Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={onOpenQueue}
          className="text-left rounded-2xl border border-crema-200 bg-crema-50 p-4 hover:border-crema-500 transition-colors"
        >
          <p className="text-[11px] font-mono font-bold text-crema-700 uppercase">Saran Menunggu</p>
          <p className="mt-1 text-2xl font-extrabold font-mono text-roast-900">
            {analytics.pending_suggestions}
          </p>
          <p className="text-[11px] text-roast-600 mt-0.5">Buka Antrean &amp; Urai →</p>
        </button>
        <button
          type="button"
          onClick={() => onOpenDirectory('stale')}
          className="text-left rounded-2xl border border-amber-200 bg-amber-50 p-4 hover:border-amber-500 transition-colors"
        >
          <p className="text-[11px] font-mono font-bold text-amber-800 uppercase">Perlu Cek Ulang (&gt;90h)</p>
          <p className="mt-1 text-2xl font-extrabold font-mono text-roast-900">
            {analytics.stale_cafes_over_90d}
          </p>
          <p className="text-[11px] text-roast-600 mt-0.5">Langsung filter kafe lama →</p>
        </button>
        <button
          type="button"
          onClick={() => onOpenDirectory('unsafaried')}
          className="text-left rounded-2xl border border-canvas-border bg-white p-4 hover:border-roast-900 transition-colors"
        >
          <p className="text-[11px] font-mono font-bold text-roast-600 uppercase">Belum Disafari</p>
          <p className="mt-1 text-2xl font-extrabold font-mono text-roast-900">
            {analytics.unsafaried_count ?? analytics.low_completeness_count ?? 0}
          </p>
          <p className="text-[11px] text-roast-500 mt-0.5">Filter untuk tim safari →</p>
        </button>
      </div>

      {/* MVP Progress Bar */}
      <div className="rounded-2xl border border-canvas-border bg-white p-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-crema-500" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-roast-700">
              Progres Target Katalog MVP Solo
            </h2>
          </div>
          <span className="font-mono text-xs font-bold text-roast-900">
            {analytics.total_cafes} / {target} kafe ({progressPct}%)
          </span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-canvas-bg overflow-hidden">
          <div
            className="h-full rounded-full bg-crema-500 transition-all"
            style={{ width: `${Math.max(progressPct, analytics.total_cafes > 0 ? 4 : 0)}%` }}
          />
        </div>
        <p className="text-[11px] text-roast-500">
          {analytics.total_cafes >= target
            ? 'Target MVP tercapai! Fokus berikutnya: jaga akurasi & mulai distribusi konten per kawasan.'
            : `Kurang ${target - analytics.total_cafes} kafe lagi untuk menutup batch awal ${target} titik teraudit.`}
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-canvas-border bg-white p-4">
          <p className="text-[11px] font-mono text-roast-400">Total Kafe</p>
          <p className="mt-1 text-2xl font-bold font-mono text-roast-900">{analytics.total_cafes}</p>
          <p className="mt-1 text-[11px] text-roast-500">
            Audited: {analytics.by_moderation_status.audited ?? 0} · Pending: {analytics.by_moderation_status.pending ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-canvas-border bg-white p-4">
          <p className="text-[11px] font-mono text-roast-400">Rata-rata Wi-Fi</p>
          <p className="mt-1 text-2xl font-bold font-mono text-roast-900">
            {analytics.avg_wifi_mbps !== null ? `${analytics.avg_wifi_mbps} Mbps` : '-'}
          </p>
          <p className="mt-1 text-[11px] text-roast-500">{analytics.total_reviews} ulasan masuk</p>
        </div>
        <div className="rounded-2xl border border-canvas-border bg-white p-4">
          <p className="text-[11px] font-mono text-roast-400">Kelengkapan Data</p>
          <p className="mt-1 text-2xl font-bold font-mono text-roast-900">{analytics.avg_completeness_pct}%</p>
          <p className="mt-1 text-[11px] text-roast-500">Termasuk atribut migrasi 003</p>
        </div>
        <div className="rounded-2xl border border-canvas-border bg-white p-4">
          <p className="text-[11px] font-mono text-roast-400">Parser Gmaps Hari Ini</p>
          <p className="mt-1 text-2xl font-bold font-mono text-roast-900">
            {analytics.gmaps_parses_today} / {analytics.gmaps_daily_limit}
          </p>
          <p className="mt-1 text-[11px] text-roast-500">Batas kuota harian</p>
        </div>
      </div>

      {/* Data Coverage + CrowdPulse 7d */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-canvas-border bg-white p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-crema-500" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-roast-600">
              Cakupan Atribut WFC &amp; Malam
            </h2>
          </div>
          {cov ? (
            <div className="space-y-2.5">
              <CoverageRow
                label="Speedtest Wi-Fi terisi"
                count={cov.wifi_measured}
                total={analytics.total_cafes}
                colorClass="bg-crema-500"
              />
              <CoverageRow
                label="Tanpa Wi-Fi (terverifikasi)"
                count={cov.no_wifi}
                total={analytics.total_cafes}
                colorClass="bg-roast-400"
                onClick={() => onOpenDirectory('no_wifi')}
              />
              <CoverageRow
                label="Smoking area terisi"
                count={cov.smoking_area}
                total={analytics.total_cafes}
                colorClass="bg-emerald-600"
              />
              <CoverageRow
                label="Info parkir terisi"
                count={cov.parking_info}
                total={analytics.total_cafes}
                colorClass="bg-sky-600"
              />
              <CoverageRow
                label="Ada live music"
                count={cov.live_music}
                total={analytics.total_cafes}
                colorClass="bg-amber-500"
                onClick={() => onOpenDirectory('live_music')}
              />
              <CoverageRow
                label="Buka 24 Jam / Dini Hari"
                count={cov.late_night_or_24h}
                total={analytics.total_cafes}
                colorClass="bg-roast-900"
                onClick={() => onOpenDirectory('late_night')}
              />
              <CoverageRow
                label="Kecamatan terisi"
                count={cov.district_filled}
                total={analytics.total_cafes}
                colorClass="bg-teal-600"
              />
            </div>
          ) : (
            <p className="text-xs text-roast-500">Data cakupan belum tersedia.</p>
          )}
        </div>

        <div className="rounded-2xl border border-canvas-border bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-600" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-roast-600">
                CrowdPulse Check-in (7 Hari)
              </h2>
            </div>
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-800">
              {crowd?.total ?? 0} laporan
            </span>
          </div>

          {crowd && crowd.total > 0 ? (
            <>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5">
                  <p className="text-[10px] font-mono text-emerald-700">SEPI</p>
                  <p className="font-mono text-lg font-bold text-emerald-900">{crowd.by_status.LOW}</p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5">
                  <p className="text-[10px] font-mono text-amber-700">SEDANG</p>
                  <p className="font-mono text-lg font-bold text-amber-900">{crowd.by_status.MODERATE}</p>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5">
                  <p className="text-[10px] font-mono text-rose-700">RAMAI</p>
                  <p className="font-mono text-lg font-bold text-rose-900">{crowd.by_status.FULL}</p>
                </div>
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-roast-600">Kafe Paling Aktif Di-check-in:</p>
                {crowd.top_cafes.map((item) => (
                  <div
                    key={item.cafe_id}
                    className="flex items-center justify-between text-xs rounded-lg bg-canvas-surface px-3 py-1.5 border border-canvas-border/60"
                  >
                    <span className="truncate font-medium text-roast-800">{item.name}</span>
                    <span className="font-mono font-bold text-roast-900 shrink-0">{item.count}x</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-canvas-border bg-canvas-surface p-4 text-xs text-roast-500 flex items-center gap-2">
              <Activity className="h-4 w-4 text-roast-400 shrink-0" />
              <span>Belum ada check-in keramaian dalam 7 hari terakhir.</span>
            </div>
          )}
        </div>
      </div>

      {/* Distributions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-canvas-border bg-white p-5 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-roast-500">Distribusi Klaster</h2>
          <MiniBarList data={analytics.by_cluster} colorClass="bg-crema-500" />
        </div>
        <div className="rounded-2xl border border-canvas-border bg-white p-5 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-roast-500">Sebaran Kecamatan</h2>
          <MiniBarList data={analytics.by_district} colorClass="bg-roast-900" />
        </div>
        <div className="rounded-2xl border border-canvas-border bg-white p-5 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-roast-500">Event Web (30 Hari)</h2>
          <MiniBarList
            data={analytics.events_last_30d}
            colorClass="bg-emerald-600"
            emptyText="Belum ada event tercatat."
          />
        </div>
      </div>
    </div>
  );
}
