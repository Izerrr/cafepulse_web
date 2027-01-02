'use client';

import React from 'react';
import { Activity } from 'lucide-react';
import { AdminAuditLog, AdminHealth } from '@/lib/adminApi';
import { ChangelogEntry } from '@/lib/changelog';
import AdminChangelogSection from '@/components/admin/AdminChangelogSection';

interface AdminSettingsTabProps {
  publicReviewsEnabled: boolean;
  setPublicReviewsEnabled: (v: boolean) => void;
  publicMapScanEnabled: boolean;
  setPublicMapScanEnabled: (v: boolean) => void;
  defaultMapEngine: 'leaflet' | 'google';
  setDefaultMapEngine: (v: 'leaflet' | 'google') => void;
  maintenanceBanner: string;
  setMaintenanceBanner: (v: string) => void;
  heroAnnouncement: string;
  setHeroAnnouncement: (v: string) => void;
  savingSettings: boolean;
  onSaveSettings: (e: React.FormEvent) => void;
  changelogEntries: ChangelogEntry[];
  onSaveChangelog: (entries: ChangelogEntry[]) => Promise<void>;
  health: AdminHealth | null;
  auditLogs: AdminAuditLog[];
}

export default function AdminSettingsTab({
  publicReviewsEnabled,
  setPublicReviewsEnabled,
  publicMapScanEnabled,
  setPublicMapScanEnabled,
  defaultMapEngine,
  setDefaultMapEngine,
  maintenanceBanner,
  setMaintenanceBanner,
  heroAnnouncement,
  setHeroAnnouncement,
  savingSettings,
  onSaveSettings,
  changelogEntries,
  onSaveChangelog,
  health,
  auditLogs,
}: AdminSettingsTabProps) {
  return (
    <div className="space-y-6">
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <form
        onSubmit={onSaveSettings}
        className="rounded-2xl border border-canvas-border bg-white p-5 space-y-4"
      >
        <h2 className="text-sm font-bold text-roast-900">Kontrol Web (Runtime)</h2>

        <label className="flex items-center justify-between gap-3 text-xs">
          <span className="font-medium text-roast-800">Izinkan pengunjung kirim ulasan</span>
          <input
            type="checkbox"
            checked={publicReviewsEnabled}
            onChange={(e) => setPublicReviewsEnabled(e.target.checked)}
            className="h-4 w-4 accent-crema-500"
          />
        </label>

        <label className="flex items-center justify-between gap-3 text-xs">
          <span className="font-medium text-roast-800">Aktifkan scan area Overpass di peta</span>
          <input
            type="checkbox"
            checked={publicMapScanEnabled}
            onChange={(e) => setPublicMapScanEnabled(e.target.checked)}
            className="h-4 w-4 accent-crema-500"
          />
        </label>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-roast-800 block">Engine peta default</label>
          <select
            value={defaultMapEngine}
            onChange={(e) => setDefaultMapEngine(e.target.value as 'leaflet' | 'google')}
            className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 text-xs"
          >
            <option value="leaflet">Leaflet / OpenStreetMap</option>
            <option value="google">Google Maps JS API</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-roast-800 block">
            Banner maintenance (opsional)
          </label>
          <input
            type="text"
            value={maintenanceBanner}
            onChange={(e) => setMaintenanceBanner(e.target.value)}
            placeholder="Kosongkan jika normal"
            className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 text-xs"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-roast-800 block">
            Pengumuman singkat di atas hero
          </label>
          <input
            type="text"
            value={heroAnnouncement}
            onChange={(e) => setHeroAnnouncement(e.target.value)}
            placeholder="Mis. Batch kurasi 20 kafe area UNS & Laweyan"
            className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 text-xs"
          />
        </div>

        <button
          type="submit"
          disabled={savingSettings}
          className="rounded-full bg-roast-900 px-5 py-2 text-xs font-semibold text-white hover:bg-crema-500 disabled:opacity-60"
        >
          {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan'}
        </button>
      </form>

      <div className="space-y-6">
        {health && (
          <section className="rounded-2xl border border-canvas-border bg-white p-5 space-y-2.5 text-xs">
            <div className="flex items-center gap-2 font-bold text-roast-900">
              <Activity className="h-4 w-4 text-crema-500" />
              <span>Status Server &amp; Keamanan</span>
            </div>
            <div className="flex items-center justify-between border-b border-canvas-border pb-2">
              <span className="text-roast-700">Database Supabase</span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                  health.database_ok
                    ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border border-rose-200 bg-rose-50 text-rose-700'
                }`}
              >
                {health.database_ok ? `Terhubung · ${health.db_latency_ms} ms` : 'Terputus'}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-canvas-border pb-2">
              <span className="text-roast-700">Proteksi Login Admin</span>
              <span className="rounded-full border border-canvas-border bg-canvas-surface px-2.5 py-0.5 font-mono text-[11px] font-semibold text-roast-800">
                {health.require_write_auth ? 'Aktif (JWT)' : 'Nonaktif'}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-canvas-border pb-2">
              <span className="text-roast-700">Akses PIN Lama</span>
              <span className="rounded-full border border-canvas-border bg-canvas-surface px-2.5 py-0.5 font-mono text-[11px] font-semibold text-roast-800">
                {health.allow_legacy_pin ? 'Aktif' : 'Dimatikan'}
              </span>
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <span className="text-roast-700">Kelengkapan Tabel</span>
              <span className="font-mono text-[11px] font-semibold text-roast-800">
                {Object.values(health.migration_002_tables).every(Boolean)
                  ? 'Semua siap'
                  : 'Perlu cek skema'}
              </span>
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-canvas-border bg-white p-5 space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-roast-500">
            Log Aktivitas Admin
          </h2>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-roast-500">Belum ada log aktivitas.</p>
          ) : (
            <div className="space-y-1.5 max-h-72 overflow-y-auto text-[11px]">
              {auditLogs.map((log) => (
                <div key={log.id} className="border-b border-canvas-border/70 pb-1.5">
                  <span className="font-mono text-roast-400">{log.action}</span>{' '}
                  <span className="text-roast-800">
                    {log.summary || `${log.entity_type} #${log.entity_id}`}
                  </span>
                  {log.created_at && (
                    <span className="block font-mono text-[10px] text-roast-400">
                      {new Date(log.created_at).toLocaleString('id-ID')}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>

    <AdminChangelogSection entries={changelogEntries} onSave={onSaveChangelog} />
    </div>
  );
}
