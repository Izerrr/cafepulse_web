'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Coffee,
  Download,
  ExternalLink,
  LogOut,
  Pencil,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  adminApi,
  AdminAnalytics,
  AdminAuditLog,
  AdminAuditQueue,
  AdminHealth,
} from '@/lib/adminApi';
import { getAdminToken } from '@/lib/api';
import { Cafe, CafeReview, MapsPlaceCandidate } from '@/types/cafe';
import AdminEditDrawer from '@/components/admin/AdminEditDrawer';

type AdminTab = 'analytics' | 'queue' | 'directory' | 'settings';
type AdminReview = CafeReview & { cafe_name?: string };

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

export default function AdminDashboardPage() {
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Login form
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Tabs & data
  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [queue, setQueue] = useState<AdminAuditQueue>({ cafes: [], suggestions: [] });
  const [cafes, setCafes] = useState<Cafe[]>([]);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [editingCafe, setEditingCafe] = useState<Cafe | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [health, setHealth] = useState<AdminHealth | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);

  // Settings form
  const [publicReviewsEnabled, setPublicReviewsEnabled] = useState(true);
  const [publicMapScanEnabled, setPublicMapScanEnabled] = useState(true);
  const [defaultMapEngine, setDefaultMapEngine] = useState<'leaflet' | 'google'>('leaflet');
  const [maintenanceBanner, setMaintenanceBanner] = useState('');
  const [heroAnnouncement, setHeroAnnouncement] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  // Gmaps parser tool + full WFC audit form
  const [gmapsInput, setGmapsInput] = useState('');
  const [parsingGmaps, setParsingGmaps] = useState(false);
  const [parsedResult, setParsedResult] = useState<{
    already_synced: boolean;
    candidate: MapsPlaceCandidate;
  } | null>(null);
  const [activeSuggestionId, setActiveSuggestionId] = useState<number | null>(null);
  const [savingAuditCafe, setSavingAuditCafe] = useState(false);
  const [auditForm, setAuditForm] = useState({
    name: '',
    address: '',
    opening_hours: '08:00 - 22:00',
    cluster: 'SPECIALTY_COFFEE',
    crowd_density: 'MODERATE',
    wifi_speed_mbps: 50,
    wifi_stability: 'EXCELLENT',
    wifi_policy: 'FREE',
    plug_score: 'PLENTY',
    noise_level: 'MODERATE',
    seating_type: 'MIXED',
    price_tier: 'MID',
    air_conditioned: true,
    has_outdoor: false,
    has_prayer_room: false,
    moderation_status: 'audited',
  });

  const [cafeSearch, setCafeSearch] = useState('');

  const flash = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 3500);
  };

  const loadAll = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [ana, q, cafeList, revList, sett, logs, hl] = await Promise.all([
        adminApi.getAnalytics(),
        adminApi.getAuditQueue(),
        adminApi.listAllCafes(),
        adminApi.listReviews(),
        adminApi.getSettings(),
        adminApi.getAuditLogs(),
        adminApi.getHealth(),
      ]);
      setAnalytics(ana);
      setQueue(q);
      setCafes(cafeList);
      setReviews(revList);
      setAuditLogs(logs);
      setHealth(hl);

      const s = sett.data || {};
      if (s.public_reviews_enabled) setPublicReviewsEnabled(Boolean(s.public_reviews_enabled.value));
      if (s.public_map_scan_enabled) setPublicMapScanEnabled(Boolean(s.public_map_scan_enabled.value));
      if (s.default_map_engine?.value === 'google' || s.default_map_engine?.value === 'leaflet') {
        setDefaultMapEngine(s.default_map_engine.value);
      }
      if (typeof s.maintenance_banner?.value === 'string') {
        setMaintenanceBanner(s.maintenance_banner.value);
      }
      if (typeof s.hero_announcement?.value === 'string') {
        setHeroAnnouncement(s.hero_announcement.value);
      }
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Gagal memuat data admin.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const verifySession = async () => {
      const token = getAdminToken();
      if (!token) {
        if (active) setCheckingAuth(false);
        return;
      }
      try {
        const admin = await adminApi.me();
        if (!active) return;
        setAdminEmail(admin.email);
        await loadAll();
      } catch {
        adminApi.logout();
        if (active) setAdminEmail(null);
      } finally {
        if (active) setCheckingAuth(false);
      }
    };
    void verifySession();
    return () => {
      active = false;
    };
  }, [loadAll]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    try {
      const admin = await adminApi.login(emailInput, passwordInput);
      setAdminEmail(admin.email);
      setPasswordInput('');
      await loadAll();
    } catch (err: unknown) {
      setLoginError(err instanceof Error ? err.message : 'Login gagal.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    adminApi.logout();
    setAdminEmail(null);
  };

  const runParseGmaps = async (rawUrl: string, suggestionId: number | null = null) => {
    if (!rawUrl.trim()) return;
    setParsingGmaps(true);
    setDataError(null);
    setParsedResult(null);
    setGmapsInput(rawUrl.trim());
    setActiveSuggestionId(suggestionId);
    try {
      const res = await adminApi.parseGmapsUrl(rawUrl.trim());
      setParsedResult(res);
      setAuditForm((prev) => ({
        ...prev,
        name: res.candidate.name || prev.name,
        address: res.candidate.address || prev.address,
        opening_hours: res.candidate.opening_hours || prev.opening_hours,
      }));
      flash('Tautan Google Maps berhasil diurai lewat backend Flask.');
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Gagal mengurai tautan.');
    } finally {
      setParsingGmaps(false);
    }
  };

  const handleParseGmaps = async (e: React.FormEvent) => {
    e.preventDefault();
    await runParseGmaps(gmapsInput, null);
  };

  const handleSaveAuditedCafe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedResult || parsedResult.already_synced) return;
    setSavingAuditCafe(true);
    setDataError(null);
    try {
      await adminApi.createCafe({
        name: auditForm.name.trim(),
        address: auditForm.address.trim(),
        district: parsedResult.candidate.district || undefined,
        latitude: parsedResult.candidate.latitude,
        longitude: parsedResult.candidate.longitude,
        opening_hours: auditForm.opening_hours.trim() || '08:00 - 22:00',
        cluster: auditForm.cluster,
        crowd_density: auditForm.crowd_density,
        moderation_status: auditForm.moderation_status,
        google_place_id: parsedResult.candidate.place_id || undefined,
        google_maps_url: parsedResult.candidate.google_maps_url || undefined,
        amenities: {
          wifi_speed_mbps: Number(auditForm.wifi_speed_mbps) || 0,
          wifi_stability: auditForm.wifi_stability,
          wifi_policy: auditForm.wifi_policy,
          plug_score: auditForm.plug_score,
          noise_level: auditForm.noise_level,
          seating_type: auditForm.seating_type,
          price_tier: auditForm.price_tier,
          air_conditioned: auditForm.air_conditioned,
          has_outdoor: auditForm.has_outdoor,
          has_prayer_room: auditForm.has_prayer_room,
        },
      });
      if (activeSuggestionId !== null) {
        await adminApi.updateSuggestionStatus(activeSuggestionId, 'reviewed');
      }
      flash(`'${auditForm.name}' berhasil disimpan & tayang di peta publik.`);
      setParsedResult(null);
      setActiveSuggestionId(null);
      setGmapsInput('');
      await loadAll();
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Gagal menyimpan kafe.');
    } finally {
      setSavingAuditCafe(false);
    }
  };

  const handleExportCatalog = () => {
    const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), cafes }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cafepulse-catalog.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setDataError(null);
    try {
      await adminApi.updateSettings({
        public_reviews_enabled: publicReviewsEnabled,
        public_map_scan_enabled: publicMapScanEnabled,
        default_map_engine: defaultMapEngine,
        maintenance_banner: maintenanceBanner.trim(),
        hero_announcement: heroAnnouncement.trim(),
      });
      flash('Pengaturan web berhasil disimpan.');
      await loadAll();
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSavingSettings(false);
    }
  };

  if (checkingAuth) {
    return (
      <main className="min-h-screen bg-canvas-bg flex items-center justify-center p-6 text-sm text-roast-600">
        Memeriksa sesi admin...
        <AdminEditDrawer
        cafe={editingCafe}
        onClose={() => setEditingCafe(null)}
        onSaved={(msg) => {
          flash(msg);
          loadAll();
        }}
      />
    </main>
    );
  }

  if (!adminEmail) {
    return (
      <main className="min-h-screen bg-canvas-bg flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-canvas-border bg-white p-7 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-crema-500" />
              <h1 className="text-lg font-bold text-roast-900">Admin CafePulse</h1>
            </div>
            <Link href="/" className="text-xs font-medium text-roast-500 hover:text-crema-600">
              ← Peta Solo
            </Link>
          </div>

          <p className="text-xs text-roast-600 leading-relaxed">
            Masuk dengan email dan password admin yang dikonfigurasi pada environment backend Flask (`ADMIN_EMAIL` &amp; `ADMIN_PASSWORD_HASH`).
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="admin-email" className="text-xs font-semibold text-roast-800 block">
                Email Admin
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="admin@cafepulse.id"
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3.5 py-2.5 text-sm text-roast-900 focus:border-crema-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="admin-password" className="text-xs font-semibold text-roast-800 block">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3.5 py-2.5 text-sm text-roast-900 focus:border-crema-500 focus:outline-none"
              />
            </div>

            {loginError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-full bg-roast-900 py-2.5 text-xs font-semibold text-white hover:bg-crema-500 disabled:opacity-60 transition-colors"
            >
              {loggingIn ? 'Memverifikasi...' : 'Masuk ke Dashboard'}
            </button>
          </form>
        </div>
        <AdminEditDrawer
        cafe={editingCafe}
        onClose={() => setEditingCafe(null)}
        onSaved={(msg) => {
          flash(msg);
          loadAll();
        }}
      />
    </main>
    );
  }

  const filteredCafes = cafes.filter(
    (c) =>
      c.name.toLowerCase().includes(cafeSearch.toLowerCase()) ||
      c.address.toLowerCase().includes(cafeSearch.toLowerCase())
  );

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'queue', label: `Antrean (${queue.cafes.length + queue.suggestions.length})`, icon: ClipboardList },
    { id: 'directory', label: `Kafe & Ulasan`, icon: Coffee },
    { id: 'settings', label: 'Kontrol Web', icon: Settings },
  ];

  return (
    <main className="min-h-screen bg-canvas-bg text-roast-900">
      <header className="sticky top-0 z-30 border-b border-canvas-border bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8 gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-full border border-canvas-border px-3 py-1.5 text-xs font-medium text-roast-700 hover:border-crema-500"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Web Publik</span>
            </Link>
            <div>
              <h1 className="text-sm font-bold text-roast-900">Panel Admin CafePulse</h1>
              <p className="text-[11px] font-mono text-roast-400">{adminEmail}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadAll}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 rounded-full border border-canvas-border px-3 py-1.5 text-xs font-medium text-roast-700 hover:border-crema-500"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-roast-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-600 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {statusNotice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
            {statusNotice}
          </div>
        )}
        {dataError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
            {dataError}
          </div>
        )}

        <nav className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-canvas-border pb-3">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors shrink-0 whitespace-nowrap ${
                  active
                    ? 'bg-roast-900 text-white'
                    : 'border border-canvas-border bg-white text-roast-700 hover:border-crema-500'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* TAB 1: ANALYTICS */}
        {activeTab === 'analytics' && analytics && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('queue')}
                className="text-left rounded-2xl border border-crema-200 bg-crema-50 p-4 hover:border-crema-500 transition-colors"
              >
                <p className="text-[11px] font-mono font-bold text-crema-700 uppercase">Saran Menunggu</p>
                <p className="mt-1 text-2xl font-extrabold font-mono text-roast-900">
                  {analytics.pending_suggestions}
                </p>
                <p className="text-[11px] text-roast-600 mt-0.5">Klik untuk buka Antrean →</p>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('directory')}
                className="text-left rounded-2xl border border-amber-200 bg-amber-50 p-4 hover:border-amber-500 transition-colors"
              >
                <p className="text-[11px] font-mono font-bold text-amber-800 uppercase">Perlu Cek Ulang (&gt;90h)</p>
                <p className="mt-1 text-2xl font-extrabold font-mono text-roast-900">
                  {analytics.stale_cafes_over_90d}
                </p>
                <p className="text-[11px] text-roast-600 mt-0.5">Klik untuk buka Direktori →</p>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('directory')}
                className="text-left rounded-2xl border border-canvas-border bg-white p-4 hover:border-roast-900 transition-colors"
              >
                <p className="text-[11px] font-mono font-bold text-roast-600 uppercase">Kelengkapan &lt; 70%</p>
                <p className="mt-1 text-2xl font-extrabold font-mono text-roast-900">
                  {analytics.low_completeness_count ?? 0}
                </p>
                <p className="text-[11px] text-roast-500 mt-0.5">Lengkapi via Edit Drawer →</p>
              </button>
            </div>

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
                <p className="mt-1 text-[11px] text-roast-500">Rata-rata seluruh kafe</p>
              </div>
              <div className="rounded-2xl border border-canvas-border bg-white p-4">
                <p className="text-[11px] font-mono text-roast-400">Parser Gmaps Hari Ini</p>
                <p className="mt-1 text-2xl font-bold font-mono text-roast-900">
                  {analytics.gmaps_parses_today} / {analytics.gmaps_daily_limit}
                </p>
                <p className="mt-1 text-[11px] text-roast-500">Batas kuota harian</p>
              </div>
            </div>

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
        )}

        {/* TAB 2: AUDIT QUEUE & GMAPS PARSER */}
        {activeTab === 'queue' && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-canvas-border bg-white p-5 space-y-3">
              <h2 className="text-sm font-bold text-roast-900">Cek &amp; Urai Tautan Google Maps (Satu Pintu Flask)</h2>
              <form onSubmit={handleParseGmaps} className="flex flex-col sm:flex-row gap-2">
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
              {parsedResult && (
                <div className="rounded-xl border border-canvas-border bg-canvas-surface p-4 text-xs space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-roast-900">{parsedResult.candidate.name}</span>
                      <span className={parsedResult.already_synced ? 'text-amber-700 font-semibold' : 'text-emerald-700 font-semibold'}>
                        {parsedResult.already_synced ? 'Sudah ada di DB' : 'Kandidat baru'}
                      </span>
                    </div>
                    <p className="text-roast-600">{parsedResult.candidate.address}</p>
                    <p className="font-mono text-[11px] text-roast-500">
                      {parsedResult.candidate.latitude}, {parsedResult.candidate.longitude} · place_id: {parsedResult.candidate.place_id || '-'}
                    </p>
                  </div>

                  {!parsedResult.already_synced && (
                    <form onSubmit={handleSaveAuditedCafe} className="border-t border-canvas-border pt-3 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          required
                          value={auditForm.name}
                          onChange={(e) => setAuditForm({ ...auditForm, name: e.target.value })}
                          placeholder="Nama tempat"
                          className="rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          required
                          value={auditForm.opening_hours}
                          onChange={(e) => setAuditForm({ ...auditForm, opening_hours: e.target.value })}
                          placeholder="08:00 - 22:00 atau 24 Jam"
                          className="rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs font-mono"
                        />
                        <input
                          type="text"
                          required
                          value={auditForm.address}
                          onChange={(e) => setAuditForm({ ...auditForm, address: e.target.value })}
                          placeholder="Alamat lengkap"
                          className="rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs sm:col-span-2"
                        />
                        <select
                          value={auditForm.cluster}
                          onChange={(e) => setAuditForm({ ...auditForm, cluster: e.target.value })}
                          className="rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                        >
                          <option value="SPECIALTY_COFFEE">Specialty Coffee</option>
                          <option value="WARKOP_WEDANGAN">Warkop &amp; Wedangan</option>
                          <option value="COFFEE_EATERY">Coffee &amp; Eatery</option>
                          <option value="COWORKING_STUDY">Coworking / Study</option>
                        </select>
                        <select
                          value={auditForm.price_tier}
                          onChange={(e) => setAuditForm({ ...auditForm, price_tier: e.target.value })}
                          className="rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                        >
                          <option value="BUDGET">Harga Budget (&lt;20k)</option>
                          <option value="MID">Harga Menengah (20-35k)</option>
                          <option value="PREMIUM">Harga Premium (&gt;35k)</option>
                        </select>
                        <input
                          type="number"
                          min={0}
                          value={auditForm.wifi_speed_mbps}
                          onChange={(e) => setAuditForm({ ...auditForm, wifi_speed_mbps: Number(e.target.value) })}
                          placeholder="Wi-Fi Mbps"
                          className="rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs font-mono"
                        />
                        <select
                          value={auditForm.wifi_policy}
                          onChange={(e) => setAuditForm({ ...auditForm, wifi_policy: e.target.value })}
                          className="rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                        >
                          <option value="FREE">Wi-Fi Bebas</option>
                          <option value="VOUCHER">Voucher per Struk</option>
                          <option value="TIME_LIMITED">Batas Durasi</option>
                        </select>
                        <select
                          value={auditForm.plug_score}
                          onChange={(e) => setAuditForm({ ...auditForm, plug_score: e.target.value })}
                          className="rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                        >
                          <option value="PLENTY">Colokan Banyak</option>
                          <option value="LIMITED">Colokan Terbatas</option>
                          <option value="NONE">Tanpa Colokan</option>
                        </select>
                        <select
                          value={auditForm.noise_level}
                          onChange={(e) => setAuditForm({ ...auditForm, noise_level: e.target.value })}
                          className="rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                        >
                          <option value="QUIET">Tenang</option>
                          <option value="MODERATE">Sedang</option>
                          <option value="NOISY">Ramai</option>
                        </select>
                        <select
                          value={auditForm.seating_type}
                          onChange={(e) => setAuditForm({ ...auditForm, seating_type: e.target.value })}
                          className="rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                        >
                          <option value="MIXED">Kursi Campuran</option>
                          <option value="WOODEN">Meja Kayu</option>
                          <option value="SOFA">Sofa</option>
                          <option value="BAR">Bar</option>
                          <option value="OUTDOOR">Outdoor</option>
                        </select>
                        <select
                          value={auditForm.crowd_density}
                          onChange={(e) => setAuditForm({ ...auditForm, crowd_density: e.target.value })}
                          className="rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs"
                        >
                          <option value="LOW">Keramaian Sepi</option>
                          <option value="MODERATE">Keramaian Sedang</option>
                          <option value="FULL">Keramaian Ramai</option>
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-[11px]">
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={auditForm.air_conditioned}
                            onChange={(e) => setAuditForm({ ...auditForm, air_conditioned: e.target.checked })}
                            className="accent-crema-500"
                          />
                          <span>AC</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={auditForm.has_outdoor}
                            onChange={(e) => setAuditForm({ ...auditForm, has_outdoor: e.target.checked })}
                            className="accent-crema-500"
                          />
                          <span>Outdoor</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={auditForm.has_prayer_room}
                            onChange={(e) => setAuditForm({ ...auditForm, has_prayer_room: e.target.checked })}
                            className="accent-crema-500"
                          />
                          <span>Mushola</span>
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={savingAuditCafe}
                        className="rounded-full bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {savingAuditCafe ? 'Menyimpan...' : 'Simpan & Tayangkan Kafe'}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-canvas-border bg-white p-5 space-y-3">
              <h2 className="text-sm font-bold text-roast-900">
                Saran Tempat dari Pengunjung ({queue.suggestions.length})
              </h2>
              {queue.suggestions.length === 0 ? (
                <p className="text-xs text-roast-500">Tidak ada saran pending.</p>
              ) : (
                <div className="space-y-2.5">
                  {queue.suggestions.map((sug) => (
                    <div key={sug.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-canvas-border bg-canvas-surface p-3.5 text-xs">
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
                          onClick={() => runParseGmaps(sug.maps_url, sug.id)}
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
                            loadAll();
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
                            loadAll();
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
                Kafe Pending / Rejected ({queue.cafes.length})
              </h2>
              {queue.cafes.length === 0 ? (
                <p className="text-xs text-roast-500">Semua kafe sudah diaudit.</p>
              ) : (
                <div className="space-y-2.5">
                  {queue.cafes.map((c) => (
                    <div key={c.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-canvas-border bg-canvas-surface p-3.5 text-xs">
                      <div>
                        <p className="font-bold text-roast-900">{c.name}</p>
                        <p className="text-roast-600">{c.address}</p>
                        <p className="text-[11px] font-mono text-roast-400">
                          Status: {c.moderation_status} · Kelengkapan: {c.completeness_pct ?? 0}%
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminApi.moderateCafe(c.id, 'audited');
                            flash(`'${c.name}' disetujui dan tayang publik.`);
                            loadAll();
                          }}
                          className="rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                        >
                          Setujui
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminApi.moderateCafe(c.id, 'rejected');
                            flash(`'${c.name}' ditolak.`);
                            loadAll();
                          }}
                          className="rounded-full border border-rose-300 px-3 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Tolak
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: DIRECTORY & REVIEWS */}
        {activeTab === 'directory' && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-canvas-border bg-white p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-roast-900">Direktori Kafe ({filteredCafes.length})</h2>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-roast-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={cafeSearch}
                      onChange={(e) => setCafeSearch(e.target.value)}
                      placeholder="Cari nama/alamat..."
                      className="rounded-full border border-canvas-border bg-canvas-surface pl-8 pr-3 py-1.5 text-xs focus:border-crema-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleExportCatalog}
                    className="inline-flex items-center gap-1 rounded-full border border-canvas-border px-3 py-1.5 text-xs font-semibold text-roast-800 hover:border-crema-500"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export JSON</span>
                  </button>
                </div>
              </div>

              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-crema-200 bg-crema-50 px-3.5 py-2 text-xs">
                  <span className="font-semibold text-roast-900">
                    {selectedIds.length} kafe terpilih
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await adminApi.bulkModerate(selectedIds, 'audited');
                        setSelectedIds([]);
                        flash('Kafe terpilih disetujui & tayang.');
                        loadAll();
                      }}
                      className="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white"
                    >
                      Setujui
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminApi.bulkModerate(selectedIds, 'pending');
                        setSelectedIds([]);
                        flash('Kafe terpilih dipindah ke antrean audit.');
                        loadAll();
                      }}
                      className="rounded-full border border-canvas-border bg-white px-3 py-1 text-[11px] font-semibold text-roast-800"
                    >
                      Audit Ulang
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      className="text-[11px] text-roast-500 underline"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}

              {/* Mobile Card Stack */}
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {filteredCafes.map((c) => {
                  const checked = selectedIds.includes(c.id);
                  const isConfirming = confirmDeleteId === c.id;
                  return (
                    <div key={c.id} className="rounded-2xl border border-canvas-border bg-canvas-surface p-4 space-y-2.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <label className="flex items-start gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setSelectedIds((prev) =>
                                e.target.checked ? [...prev, c.id] : prev.filter((id) => id !== c.id)
                              )
                            }
                            className="mt-1 accent-crema-500"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-roast-900">{c.name}</p>
                            <p className="text-[11px] text-roast-500">{c.address}</p>
                          </div>
                        </label>
                        <span className="rounded-full border border-canvas-border bg-white px-2 py-0.5 font-mono text-[10px]">
                          {c.moderation_status || (c.is_active ? 'audited' : 'pending')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-mono text-roast-500">
                        <span>{c.cluster || '-'}</span>
                        <span>
                          {c.amenities?.has_wifi === false
                            ? 'Tanpa Wi-Fi'
                            : `${c.amenities?.wifi_speed_mbps ?? 0} Mbps`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingCafe(c)}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-roast-900 py-2 text-[11px] font-semibold text-white"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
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
                            loadAll();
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
                      <th className="py-2 pr-2 w-8"></th>
                      <th className="py-2 pr-3">Nama</th>
                      <th className="py-2 pr-3">Klaster</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3">Wi-Fi</th>
                      <th className="py-2 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCafes.map((c) => {
                      const checked = selectedIds.includes(c.id);
                      const isConfirming = confirmDeleteId === c.id;
                      return (
                        <tr key={c.id} className="border-b border-canvas-border/60">
                          <td className="py-2.5 pr-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setSelectedIds((prev) =>
                                  e.target.checked ? [...prev, c.id] : prev.filter((id) => id !== c.id)
                                )
                              }
                              className="accent-crema-500"
                            />
                          </td>
                          <td className="py-2.5 pr-3">
                            <div className="font-semibold text-roast-900">{c.name}</div>
                            <div className="text-[11px] text-roast-500 truncate max-w-xs">{c.address}</div>
                          </td>
                          <td className="py-2.5 pr-3 font-mono text-[11px] text-roast-600">{c.cluster || '-'}</td>
                          <td className="py-2.5 pr-3 font-mono text-[11px]">{c.moderation_status || (c.is_active ? 'audited' : 'pending')}</td>
                          <td className="py-2.5 pr-3 font-mono">
                            {c.amenities?.has_wifi === false
                              ? 'Tanpa Wi-Fi'
                              : `${c.amenities?.wifi_speed_mbps ?? 0} Mbps`}
                          </td>
                          <td className="py-2.5 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingCafe(c)}
                              className="inline-flex items-center gap-1 rounded-full bg-roast-900 px-3 py-1 text-[11px] font-semibold text-white hover:bg-crema-500"
                            >
                              <Pencil className="h-3 w-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await adminApi.moderateCafe(c.id, 'pending');
                                flash(`'${c.name}' dipindah ke antrean audit.`);
                                loadAll();
                              }}
                              className="rounded-full border border-canvas-border px-2.5 py-1 text-[11px] hover:border-crema-500"
                            >
                              Audit Ulang
                            </button>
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
                                loadAll();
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
            </section>

            <section className="rounded-2xl border border-canvas-border bg-white p-5 space-y-3">
              <h2 className="text-sm font-bold text-roast-900">Moderasi Ulasan Terbaru ({reviews.length})</h2>
              {reviews.length === 0 ? (
                <p className="text-xs text-roast-500">Belum ada ulasan.</p>
              ) : (
                <div className="space-y-2">
                  {reviews.map((r) => (
                    <div key={r.id} className="flex items-start justify-between gap-3 rounded-xl border border-canvas-border bg-canvas-surface p-3 text-xs">
                      <div className="space-y-0.5">
                        <p className="font-semibold text-roast-900">
                          {r.reviewer_name || 'Pengunjung'} · <span className="font-mono text-amber-700">★ {r.rating}/5</span> · {r.cafe_name || `Kafe #${r.cafe_id}`}
                        </p>
                        <p className="text-roast-700">{r.comment}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminApi.deleteReview(r.id);
                          flash('Ulasan dihapus.');
                          loadAll();
                        }}
                        className="rounded-full border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 shrink-0"
                        title="Hapus ulasan"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 4: WEB CONTROLS & HEALTH */}
        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleSaveSettings} className="rounded-2xl border border-canvas-border bg-white p-5 space-y-4">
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
                <label className="text-xs font-semibold text-roast-800 block">Banner maintenance (opsional)</label>
                <input
                  type="text"
                  value={maintenanceBanner}
                  onChange={(e) => setMaintenanceBanner(e.target.value)}
                  placeholder="Kosongkan jika normal"
                  className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-roast-800 block">Pengumuman singkat di atas hero</label>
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
                    <span>Kesehatan Server &amp; Keamanan</span>
                  </div>
                  <div className="flex justify-between border-b border-canvas-border pb-1.5">
                    <span>Database Supabase</span>
                    <span className="font-mono">{health.database_ok ? `OK (${health.db_latency_ms} ms)` : 'Error'}</span>
                  </div>
                  <div className="flex justify-between border-b border-canvas-border pb-1.5">
                    <span>REQUIRE_WRITE_AUTH</span>
                    <span className="font-mono">{String(health.require_write_auth)}</span>
                  </div>
                  <div className="flex justify-between border-b border-canvas-border pb-1.5">
                    <span>ALLOW_LEGACY_PIN</span>
                    <span className="font-mono">{String(health.allow_legacy_pin)}</span>
                  </div>
                  <div className="pt-1 text-[11px] font-mono text-roast-500">
                    Migrasi 002:{' '}
                    {Object.entries(health.migration_002_tables)
                      .map(([k, ok]) => `${k}=${ok ? 'ok' : 'belum'}`)
                      .join(', ')}
                  </div>
                </section>
              )}

              <section className="rounded-2xl border border-canvas-border bg-white p-5 space-y-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-roast-500">Log Aktivitas Admin</h2>
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-roast-500">Belum ada log aktivitas.</p>
                ) : (
                  <div className="space-y-1.5 max-h-60 overflow-y-auto text-[11px]">
                    {auditLogs.map((log) => (
                      <div key={log.id} className="border-b border-canvas-border/70 pb-1.5">
                        <span className="font-mono text-roast-400">{log.action}</span>{' '}
                        <span className="text-roast-800">{log.summary || `${log.entity_type} #${log.entity_id}`}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </div>
      <AdminEditDrawer
        cafe={editingCafe}
        onClose={() => setEditingCafe(null)}
        onSaved={(msg) => {
          flash(msg);
          loadAll();
        }}
      />
    </main>
  );
}
