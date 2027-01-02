"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Compass,
  Inbox,
  LogOut,
  RefreshCw,
  Settings,
  Users,
} from "lucide-react";
import { AdminAnalytics, AdminAuditLog, AdminHealth, CafeSuggestion, adminApi } from "@/lib/adminApi";
import { getAdminToken } from "@/lib/api";
import { Cafe } from "@/types/cafe";
import { TeamMember } from "@/lib/team";
import { ChangelogEntry } from "@/lib/changelog";
import AdminEditDrawer from "@/components/admin/AdminEditDrawer";
import AdminAnalyticsTab from "@/components/admin/AdminAnalyticsTab";
import AdminLiveTab, { LiveFilter } from "@/components/admin/AdminLiveTab";
import AdminSafariTab, { SafariFilter } from "@/components/admin/AdminSafariTab";
import AdminQueueTab from "@/components/admin/AdminQueueTab";
import { AdminReview } from "@/components/admin/AdminDirectoryTab";
import AdminTeamTab from "@/components/admin/AdminTeamTab";
import AdminSettingsTab from "@/components/admin/AdminSettingsTab";
import CafePulseLogoMark from "@/components/brand/CafePulseLogo";
import { getModerationStatus, isLiveCafe } from "@/components/admin/adminHelpers";

type AdminTab = "analytics" | "live" | "safari" | "intake" | "team" | "settings";

export default function AdminDashboardPage() {
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Login form
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Navigation & cross-tab deep-link state
  const [activeTab, setActiveTab] = useState<AdminTab>("analytics");
  const [liveInitialFilter, setLiveInitialFilter] = useState<LiveFilter>("all");
  const [liveKey, setLiveKey] = useState(0);
  const [safariInitialDistrict, setSafariInitialDistrict] = useState<string>("ALL");
  const [safariInitialFilter, setSafariInitialFilter] = useState<SafariFilter>("pending");
  const [safariKey, setSafariKey] = useState(0);

  // Data (single fetch for all cafes — no double-fetch!)
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [suggestions, setSuggestions] = useState<CafeSuggestion[]>([]);
  const [cafes, setCafes] = useState<Cafe[]>([]);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [editingCafe, setEditingCafe] = useState<Cafe | null>(null);
  const [editQueueIds, setEditQueueIds] = useState<number[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [health, setHealth] = useState<AdminHealth | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [teamMigrated, setTeamMigrated] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);

  // Settings form
  const [publicReviewsEnabled, setPublicReviewsEnabled] = useState(true);
  const [publicMapScanEnabled, setPublicMapScanEnabled] = useState(true);
  const [defaultMapEngine, setDefaultMapEngine] = useState<"leaflet" | "google">("leaflet");
  const [maintenanceBanner, setMaintenanceBanner] = useState("");
  const [heroAnnouncement, setHeroAnnouncement] = useState("");
  const [changelogEntries, setChangelogEntries] = useState<ChangelogEntry[]>([]);
  const [savingSettings, setSavingSettings] = useState(false);

  const flash = useCallback((msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 3500);
  }, []);

  const refreshData = useCallback(
    async (scope: "all" | "queue" | "directory" | "reviews" | "settings" | "team" = "all") => {
      setLoadingData(true);
      setDataError(null);
      try {
        if (scope === "team") {
          const teamRes = await adminApi.listTeam();
          setTeamMembers(teamRes.data || []);
          setTeamMigrated(teamRes.migrated !== false);
          return;
        }
        if (scope === "queue") {
          const [q, ana] = await Promise.all([adminApi.getAuditQueue(), adminApi.getAnalytics()]);
          setSuggestions(q.suggestions || []);
          setAnalytics(ana);
          return;
        }
        if (scope === "reviews") {
          const [revList, ana] = await Promise.all([adminApi.listReviews(), adminApi.getAnalytics()]);
          setReviews(revList);
          setAnalytics(ana);
          return;
        }
        if (scope === "directory") {
          const [cafeList, ana] = await Promise.all([adminApi.listAllCafes(), adminApi.getAnalytics()]);
          setCafes(cafeList);
          setAnalytics(ana);
          return;
        }
        if (scope === "settings") {
          const [sett, logs] = await Promise.all([adminApi.getSettings(), adminApi.getAuditLogs()]);
          setAuditLogs(logs);
          const s = sett.data || {};
          if (s.public_reviews_enabled) setPublicReviewsEnabled(Boolean(s.public_reviews_enabled.value));
          if (s.public_map_scan_enabled) setPublicMapScanEnabled(Boolean(s.public_map_scan_enabled.value));
          if (s.default_map_engine?.value === "google" || s.default_map_engine?.value === "leaflet") {
            setDefaultMapEngine(s.default_map_engine.value);
          }
          if (typeof s.maintenance_banner?.value === "string") setMaintenanceBanner(s.maintenance_banner.value);
          if (typeof s.hero_announcement?.value === "string") setHeroAnnouncement(s.hero_announcement.value);
          if (Array.isArray(s.changelog_entries?.value)) {
            setChangelogEntries(s.changelog_entries.value as ChangelogEntry[]);
          }
          return;
        }

        const [ana, q, cafeList, revList, sett, logs, hl, teamRes] = await Promise.all([
          adminApi.getAnalytics(),
          adminApi.getAuditQueue(),
          adminApi.listAllCafes(),
          adminApi.listReviews(),
          adminApi.getSettings(),
          adminApi.getAuditLogs(),
          adminApi.getHealth(),
          adminApi.listTeam(),
        ]);
        setAnalytics(ana);
        setSuggestions(q.suggestions || []);
        setCafes(cafeList);
        setReviews(revList);
        setAuditLogs(logs);
        setHealth(hl);
        setTeamMembers(teamRes.data || []);
        setTeamMigrated(teamRes.migrated !== false);

        const s = sett.data || {};
        if (s.public_reviews_enabled) setPublicReviewsEnabled(Boolean(s.public_reviews_enabled.value));
        if (s.public_map_scan_enabled) setPublicMapScanEnabled(Boolean(s.public_map_scan_enabled.value));
        if (s.default_map_engine?.value === "google" || s.default_map_engine?.value === "leaflet") {
          setDefaultMapEngine(s.default_map_engine.value);
        }
        if (typeof s.maintenance_banner?.value === "string") setMaintenanceBanner(s.maintenance_banner.value);
        if (typeof s.hero_announcement?.value === "string") setHeroAnnouncement(s.hero_announcement.value);
        if (Array.isArray(s.changelog_entries?.value)) {
          setChangelogEntries(s.changelog_entries.value as ChangelogEntry[]);
        }
      } catch (err: unknown) {
        setDataError(err instanceof Error ? err.message : "Gagal memuat data admin.");
      } finally {
        setLoadingData(false);
      }
    },
    []
  );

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
        await refreshData("all");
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
  }, [refreshData]);

  const liveCafes = useMemo(() => cafes.filter(isLiveCafe), [cafes]);
  const pendingCount = useMemo(
    () => cafes.filter((c) => getModerationStatus(c) === "pending").length,
    [cafes]
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    try {
      const admin = await adminApi.login(emailInput, passwordInput);
      setAdminEmail(admin.email);
      setPasswordInput("");
      await refreshData("all");
    } catch (err: unknown) {
      setLoginError(err instanceof Error ? err.message : "Login gagal.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    adminApi.logout();
    setAdminEmail(null);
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
      flash("Pengaturan web sudah disimpan.");
      await refreshData("settings");
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : "Gagal menyimpan pengaturan.");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveChangelog = async (nextEntries: ChangelogEntry[]) => {
    setDataError(null);
    try {
      await adminApi.updateSettings({ changelog_entries: nextEntries });
      setChangelogEntries(nextEntries);
      flash("Catatan pembaruan berhasil disimpan.");
      await refreshData("settings");
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : "Gagal menyimpan catatan pembaruan.");
    }
  };

  const openLive = (filter: LiveFilter = "all") => {
    setLiveInitialFilter(filter);
    setLiveKey((k) => k + 1);
    setActiveTab("live");
  };

  const openSafari = (district = "ALL", filter: SafariFilter = "pending") => {
    setSafariInitialDistrict(district);
    setSafariInitialFilter(filter);
    setSafariKey((k) => k + 1);
    setActiveTab("safari");
  };

  if (checkingAuth) {
    return (
      <main className="min-h-screen bg-canvas-bg flex items-center justify-center p-6 text-sm text-roast-600">
        Memeriksa sesi admin...
      </main>
    );
  }

  if (!adminEmail) {
    return (
      <main className="min-h-screen bg-canvas-bg flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-canvas-border bg-white p-7 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CafePulseLogoMark className="h-6 w-6" />
              <h1 className="text-lg font-bold text-roast-900">Admin CafePulse</h1>
            </div>
            <Link href="/" className="text-xs font-medium text-roast-500 hover:text-crema-600">
              ← Peta Solo
            </Link>
          </div>

          <p className="text-xs text-roast-600 leading-relaxed">
            Silakan masuk dengan email dan password admin untuk mengelola katalog CafePulse Solo.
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
              {loggingIn ? "Memeriksa..." : "Masuk ke Dashboard"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const tabs: Array<{
    id: AdminTab;
    label: string;
    badge?: number;
    badgeTone?: "green" | "crema" | "neutral";
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "live", label: "Live", badge: liveCafes.length, badgeTone: "green", icon: CheckCircle2 },
    { id: "safari", label: "Safari", badge: pendingCount, badgeTone: "crema", icon: Compass },
    {
      id: "intake",
      label: "Intake & Ulasan",
      badge: suggestions.length + reviews.length,
      badgeTone: "neutral",
      icon: Inbox,
    },
    {
      id: "team",
      label: "Tim",
      badge: teamMembers.filter((m) => m.is_active).length,
      badgeTone: "neutral",
      icon: Users,
    },
    { id: "settings", label: "Kontrol", icon: Settings },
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
              onClick={() => void refreshData("all")}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 rounded-full border border-canvas-border px-3 py-1.5 text-xs font-medium text-roast-700 hover:border-crema-500"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`} />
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
            const badgeClass = active
              ? "bg-white/20 text-white"
              : tab.badgeTone === "green"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : tab.badgeTone === "crema"
              ? "bg-crema-50 text-crema-700 border border-crema-200"
              : "bg-canvas-surface text-roast-600";
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors shrink-0 whitespace-nowrap ${
                  active
                    ? "bg-roast-900 text-white"
                    : "border border-canvas-border bg-white text-roast-700 hover:border-crema-500"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {typeof tab.badge === "number" && (
                  <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${badgeClass}`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {activeTab === "analytics" && analytics && (
          <AdminAnalyticsTab
            analytics={analytics}
            cafes={cafes}
            onOpenLive={openLive}
            onOpenSafari={(district) => openSafari(district || "ALL", "pending")}
            onOpenIntake={() => setActiveTab("intake")}
          />
        )}

        {activeTab === "live" && (
          <AdminLiveTab
            key={liveKey}
            cafes={liveCafes}
            initialFilter={liveInitialFilter}
            onEditCafe={(cafe, queueIds) => {
              setEditQueueIds(queueIds || []);
              setEditingCafe(cafe);
            }}
            onRefresh={refreshData}
            flash={flash}
          />
        )}

        {activeTab === "safari" && (
          <AdminSafariTab
            key={safariKey}
            allCafes={cafes}
            initialDistrict={safariInitialDistrict}
            initialFilter={safariInitialFilter}
            onEditCafeMobile={(cafe, queueIds) => {
              setEditQueueIds(queueIds || []);
              setEditingCafe(cafe);
            }}
            onRefresh={refreshData}
            flash={flash}
          />
        )}

        {activeTab === "intake" && (
          <AdminQueueTab
            queue={{ cafes: [], suggestions }}
            reviews={reviews}
            onRefresh={refreshData}
            flash={flash}
            setDataError={setDataError}
          />
        )}

        {activeTab === "team" && (
          <AdminTeamTab
            members={teamMembers}
            migrated={teamMigrated}
            onRefresh={() => refreshData("team")}
            flash={flash}
            setDataError={setDataError}
          />
        )}

        {activeTab === "settings" && (
          <AdminSettingsTab
            publicReviewsEnabled={publicReviewsEnabled}
            setPublicReviewsEnabled={setPublicReviewsEnabled}
            publicMapScanEnabled={publicMapScanEnabled}
            setPublicMapScanEnabled={setPublicMapScanEnabled}
            defaultMapEngine={defaultMapEngine}
            setDefaultMapEngine={setDefaultMapEngine}
            maintenanceBanner={maintenanceBanner}
            setMaintenanceBanner={setMaintenanceBanner}
            heroAnnouncement={heroAnnouncement}
            setHeroAnnouncement={setHeroAnnouncement}
            savingSettings={savingSettings}
            onSaveSettings={handleSaveSettings}
            changelogEntries={changelogEntries}
            onSaveChangelog={handleSaveChangelog}
            health={health}
            auditLogs={auditLogs}
          />
        )}
      </div>

      <AdminEditDrawer
        cafe={editingCafe}
        hasNext={
          Boolean(editingCafe) &&
          editQueueIds.length > 1 &&
          editQueueIds.indexOf(editingCafe!.id) >= 0 &&
          editQueueIds.indexOf(editingCafe!.id) < editQueueIds.length - 1
        }
        onClose={() => setEditingCafe(null)}
        onSaved={(msg, moveNext) => {
          flash(msg);
          if (moveNext && editingCafe) {
            const idx = editQueueIds.indexOf(editingCafe.id);
            const nextId = idx >= 0 ? editQueueIds[idx + 1] : undefined;
            const nextCafe = nextId !== undefined ? cafes.find((c) => c.id === nextId) || null : null;
            setEditingCafe(nextCafe);
          }
          void refreshData("directory");
        }}
      />
    </main>
  );
}
