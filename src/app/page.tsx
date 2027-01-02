'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Check,
  Clock,
  Coffee,
  Columns2,
  Copy,
  Download,
  Filter,
  LayoutGrid,
  Map as MapIcon,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { api, isCafeLateNightOr24h, isCafeOpenNow } from '@/lib/api';
import { Cafe, MapsPlaceCandidate } from '@/types/cafe';
import Navbar from '@/components/navbar/Navbar';
import OnlinesHero from '@/components/hero/OnlinesHero';
import FilterSidebar, {
  ExplorerFilterState,
  INITIAL_EXPLORER_FILTERS,
  countActiveExplorerFilters,
} from '@/components/filters/FilterSidebar';
import CafeCard from '@/components/cafes/CafeCard';
import CafeDetailModal from '@/components/cafes/CafeDetailModal';
import AddCafeModal from '@/components/cafes/AddCafeModal';
import EditCafeModal from '@/components/cafes/EditCafeModal';
import { AddReviewModal } from '@/components/cafes/AddReviewModal';
import SuggestCafeModal from '@/components/cafes/SuggestCafeModal';
import AboutSection from '@/components/about/AboutSection';
import MobileAppShell from '@/components/mobile/MobileAppShell';
import { UserAccessModal } from '@/components/auth/UserAccessModal';
import Footer from '@/components/footer/Footer';
import { useBookmarks } from '@/hooks/useBookmarks';
import { useUserRole } from '@/hooks/useUserRole';
import { useIsMobile } from '@/hooks/useIsMobile';
import { GeoCoords, haversineKm } from '@/lib/geo';

const CafeInteractiveMap = dynamic(
  () => import('@/components/map/CafeInteractiveMap'),
  {
    ssr: false,
    loading: () => (
      <div className="h-[520px] w-full rounded-2xl border border-canvas-border bg-canvas-surface flex flex-col items-center justify-center gap-3 text-roast-600 animate-pulse">
        <MapIcon className="h-7 w-7 text-crema-500" strokeWidth={1.75} />
        <span className="font-mono text-xs uppercase tracking-widest">
          Memuat Peta Solo...
        </span>
      </div>
    ),
  }
);

type ViewMode = 'both' | 'map' | 'grid';
type SortMode = 'relevant' | 'wifi_desc' | 'audited_desc' | 'nearest';

const GRID_PAGE_SIZE = 24;

function getEstimatedDrinkMaxRp(cafe: Cafe): number | null {
  const drink = cafe.amenities?.specs_detail?.price?.drink;
  if (drink && typeof drink.max === 'number') return drink.max;
  const tier = cafe.amenities?.price_tier;
  if (tier === 'BUDGET') return 20000;
  if (tier === 'MID') return 35000;
  if (tier === 'PREMIUM') return 55000;
  return null;
}

export default function HomePage() {
  const [filters, setFilters] = useState<ExplorerFilterState>(INITIAL_EXPLORER_FILTERS);
  const [sortMode, setSortMode] = useState<SortMode>('relevant');
  const [viewMode, setViewMode] = useState<ViewMode>('both');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [pagination, setPagination] = useState<{ key: string; count: number }>({
    key: '',
    count: GRID_PAGE_SIZE,
  });

  const [selectedCafe, setSelectedCafe] = useState<Cafe | null>(null);
  const [userLocation, setUserLocation] = useState<GeoCoords | null>(null);
  const handledDeepLinkRef = useRef(false);
  const [editingCafe, setEditingCafe] = useState<Cafe | null>(null);
  const [reviewingCafe, setReviewingCafe] = useState<Cafe | null>(null);
  const [auditCandidate, setAuditCandidate] = useState<MapsPlaceCandidate | null>(null);
  const [pendingEditCafe, setPendingEditCafe] = useState<Cafe | null>(null);
  const [pendingAuditCandidate, setPendingAuditCandidate] = useState<MapsPlaceCandidate | null>(null);
  const [pendingActionMessage, setPendingActionMessage] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSuggestModalOpen, setIsSuggestModalOpen] = useState(false);
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);
  const [bookmarkCopied, setBookmarkCopied] = useState(false);

  const { isBookmarked, toggleBookmark, totalBookmarks, bookmarkedIds, buildBookmarksJson } =
    useBookmarks();
  const { role, isCurator, loginAsCurator, logoutToVisitor } = useUserRole();
  const isMobile = useIsMobile();

  const exploreRef = useRef<HTMLDivElement>(null);

  const scrollToExplore = () => {
    exploreRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleOpenMapView = () => {
    if (viewMode === 'grid') setViewMode('both');
    exploreRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleRequestEdit = (cafe: Cafe) => {
    if (!isCurator) {
      setPendingEditCafe(cafe);
      setPendingAuditCandidate(null);
      setPendingActionMessage(`Masuk sebagai admin untuk mengubah data "${cafe.name}".`);
      setIsAccessModalOpen(true);
      return;
    }
    setEditingCafe(cafe);
  };

  const handleAuditCandidate = (candidate: MapsPlaceCandidate) => {
    if (!isCurator) {
      setPendingAuditCandidate(candidate);
      setPendingEditCafe(null);
      setPendingActionMessage(`Masuk sebagai admin untuk menambahkan "${candidate.name}".`);
      setIsAccessModalOpen(true);
      return;
    }
    setAuditCandidate(candidate);
    setIsAddModalOpen(true);
  };

  const handleResumeAfterAuth = () => {
    setIsAccessModalOpen(false);
    setPendingActionMessage(null);
    if (pendingAuditCandidate) {
      setAuditCandidate(pendingAuditCandidate);
      setPendingAuditCandidate(null);
      setIsAddModalOpen(true);
    } else if (pendingEditCafe) {
      setEditingCafe(pendingEditCafe);
      setPendingEditCafe(null);
    }
  };

  const { data: publicSettings } = useQuery({
    queryKey: ['public-settings'],
    queryFn: () => api.getPublicSettings(),
    staleTime: 60_000,
  });

  const {
    data: cafeResponse,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['cafes'],
    queryFn: () => api.getCafes(),
    staleTime: 60_000,
  });

  const allCafes = useMemo(() => cafeResponse?.data || [], [cafeResponse?.data]);

  // Open cafe detail modal automatically when shared via /?cafe=<id>
  useEffect(() => {
    if (handledDeepLinkRef.current || allCafes.length === 0 || typeof window === 'undefined') return;
    const rawId = new URLSearchParams(window.location.search).get('cafe');
    if (!rawId) {
      handledDeepLinkRef.current = true;
      return;
    }
    const targetId = Number(rawId);
    handledDeepLinkRef.current = true;
    const found = allCafes.find((c) => c.id === targetId);
    if (found) {
      const raf = window.requestAnimationFrame(() => setSelectedCafe(found));
      return () => window.cancelAnimationFrame(raf);
    }
  }, [allCafes]);
  const auditedCount = useMemo(
    () => allCafes.filter((c) => Boolean(c.amenities)).length,
    [allCafes]
  );

  const districtCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of allCafes) {
      const d = c.district?.trim();
      if (d) map.set(d, (map.get(d) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'id'));
  }, [allCafes]);

  const handleToggleFocusMode = (isFocus: boolean) => {
    setFilters((prev) => ({
      ...prev,
      noiseLevel: isFocus ? 'QUIET' : 'ALL',
    }));
  };

  const handleSelectCafe = (cafe: Cafe) => {
    api.recordEvent({ event_type: 'open_cafe_detail', cafe_id: cafe.id });
    setSelectedCafe(cafe);
  };

  const filteredCafes = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const list = allCafes.filter((cafe) => {
      if (filters.bookmarksOnly && !bookmarkedIds.includes(cafe.id)) return false;

      if (q) {
        const hay = `${cafe.name} ${cafe.address} ${cafe.district || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (filters.openNow && isCafeOpenNow(cafe.opening_hours) !== true) return false;
      if (filters.lateNight && !isCafeLateNightOr24h(cafe.opening_hours)) return false;

      if (filters.districts.length > 0) {
        const d = (cafe.district || '').trim();
        if (!filters.districts.includes(d)) return false;
      }

      if (filters.clusters.length > 0) {
        if (!cafe.cluster || !filters.clusters.includes(cafe.cluster)) return false;
      }

      const am = cafe.amenities;
      if (filters.maxDrinkPriceK < 60) {
        const est = getEstimatedDrinkMaxRp(cafe);
        if (est === null || est > filters.maxDrinkPriceK * 1000) return false;
      }

      const requiresAmenity =
        filters.noiseLevel !== 'ALL' ||
        filters.wifiMode !== 'ALL' ||
        filters.plugPlenty ||
        filters.acOnly ||
        filters.outdoorOnly ||
        filters.prayerRoomOnly ||
        filters.liveMusicOnly ||
        filters.carParkOnly;

      if (!am) return !requiresAmenity;

      if (filters.noiseLevel !== 'ALL' && am.noise_level !== filters.noiseLevel) return false;
      if (filters.wifiMode === 'FAST_50' && (am.has_wifi === false || am.wifi_speed_mbps < 50)) {
        return false;
      }
      if (filters.wifiMode === 'NO_WIFI' && am.has_wifi !== false) return false;
      if (filters.plugPlenty && am.plug_score !== 'PLENTY') return false;
      if (filters.acOnly && !am.air_conditioned) return false;
      if (filters.outdoorOnly && !am.has_outdoor) return false;
      if (filters.prayerRoomOnly && !am.has_prayer_room) return false;
      if (filters.liveMusicOnly && !am.has_live_music) return false;
      if (filters.carParkOnly) {
        const carDetail = am.specs_detail?.parking?.car;
        const hasCar =
          carDetail === 'LIMITED' ||
          carDetail === 'SPACIOUS' ||
          am.parking_info === 'CAR_LIMITED' ||
          am.parking_info === 'CAR_SPACIOUS';
        if (!hasCar) return false;
      }

      return true;
    });

    if (sortMode === 'wifi_desc') {
      return [...list].sort((a, b) => {
        const wa = a.amenities && a.amenities.has_wifi !== false ? a.amenities.wifi_speed_mbps || 0 : -1;
        const wb = b.amenities && b.amenities.has_wifi !== false ? b.amenities.wifi_speed_mbps || 0 : -1;
        return wb - wa;
      });
    }
    if (sortMode === 'audited_desc') {
      return [...list].sort((a, b) => {
        const ta = a.last_audited_at ? new Date(a.last_audited_at).getTime() : 0;
        const tb = b.last_audited_at ? new Date(b.last_audited_at).getTime() : 0;
        return tb - ta;
      });
    }
    if (sortMode === 'nearest' && userLocation) {
      return [...list].sort((a, b) => {
        const da =
          a.latitude != null && a.longitude != null
            ? haversineKm(userLocation, { lat: a.latitude, lng: a.longitude })
            : Number.POSITIVE_INFINITY;
        const db =
          b.latitude != null && b.longitude != null
            ? haversineKm(userLocation, { lat: b.latitude, lng: b.longitude })
            : Number.POSITIVE_INFINITY;
        return da - db;
      });
    }
    return list;
  }, [allCafes, filters, bookmarkedIds, sortMode, userLocation]);

  const filterKey = useMemo(
    () => JSON.stringify([filters, sortMode]),
    [filters, sortMode]
  );
  const visibleCount = pagination.key === filterKey ? pagination.count : GRID_PAGE_SIZE;
  const visibleCafes = useMemo(
    () => filteredCafes.slice(0, visibleCount),
    [filteredCafes, visibleCount]
  );
  const remainingCafes = Math.max(0, filteredCafes.length - visibleCafes.length);
  const activeFilterCount = countActiveExplorerFilters(filters);

  const resetAllFilters = () => {
    setFilters(INITIAL_EXPLORER_FILTERS);
    setSortMode('relevant');
  };

  const downloadBookmarksFile = (json: string) => {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cafepulse-bookmarks.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyBookmarksJson = async () => {
    const json = buildBookmarksJson(allCafes);
    try {
      await navigator.clipboard.writeText(json);
      setBookmarkCopied(true);
      setTimeout(() => setBookmarkCopied(false), 2000);
    } catch {
      downloadBookmarksFile(json);
    }
  };

  const reviewsEnabled = publicSettings?.public_reviews_enabled !== false;
  const maintenanceBanner = publicSettings?.maintenance_banner?.trim() || '';
  const heroAnnouncement = publicSettings?.hero_announcement?.trim() || '';

  return (
    <main className="min-h-screen bg-canvas-bg text-roast-900">
      {isMobile === null ? (
        <div className="min-h-[100dvh] bg-canvas-bg" aria-hidden="true" />
      ) : isMobile ? (
        <>
          <MobileAppShell
            cafes={filteredCafes}
            allCafes={allCafes}
            totalCafes={allCafes.length}
            auditedCount={auditedCount}
            isLoading={isLoading}
            isRefreshing={isFetching}
            isError={isError}
            onRetry={() => void refetch()}
            userLocation={userLocation}
            onUserLocation={setUserLocation}
            filters={filters}
            onChangeFilters={setFilters}
            onResetFilters={resetAllFilters}
            sortMode={sortMode}
            onChangeSortMode={setSortMode}
            onOpenFilterSheet={() => setMobileFilterOpen(true)}
            onOpenDetail={handleSelectCafe}
            onOpenReview={reviewsEnabled ? (c) => setReviewingCafe(c) : undefined}
            onOpenSuggest={() => setIsSuggestModalOpen(true)}
            totalBookmarks={totalBookmarks}
            bookmarkedIds={bookmarkedIds}
            isBookmarked={isBookmarked}
            onToggleBookmark={toggleBookmark}
            onCopyBookmarksJson={() => void handleCopyBookmarksJson()}
            onDownloadBookmarks={() => downloadBookmarksFile(buildBookmarksJson(allCafes))}
            bookmarkCopied={bookmarkCopied}
            maintenanceBanner={maintenanceBanner}
          />
          <FilterSidebar
            filters={filters}
            onChange={setFilters}
            onReset={resetAllFilters}
            districtCounts={districtCounts}
            totalBookmarks={totalBookmarks}
            totalResults={filteredCafes.length}
            mobileOpen={mobileFilterOpen}
            onCloseMobile={() => setMobileFilterOpen(false)}
          />
        </>
      ) : (
      <>
      <Navbar
        totalBookmarks={totalBookmarks}
        isBookmarkActive={filters.bookmarksOnly}
        onFilterBookmarks={() =>
          setFilters((prev) => ({ ...prev, bookmarksOnly: !prev.bookmarksOnly }))
        }
        onOpenMapView={handleOpenMapView}
        onOpenSuggestModal={() => setIsSuggestModalOpen(true)}
      />

      {maintenanceBanner && (
        <div className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900">
          {maintenanceBanner}
        </div>
      )}

      {heroAnnouncement && (
        <div className="border-b border-crema-200 bg-crema-50 px-4 py-2 text-center text-xs font-medium text-crema-700">
          {heroAnnouncement}
        </div>
      )}

      <OnlinesHero
        onScrollToExplore={scrollToExplore}
        onOpenMapView={handleOpenMapView}
        totalCafes={allCafes.length}
        cafes={allCafes}
        onToggleFocusMode={handleToggleFocusMode}
      />

      {/* Explorer Workspace: rounded sheet right below the 100svh hero (zero peek on initial load) */}
      <div
        ref={exploreRef}
        className="relative z-10 mt-0 scroll-mt-14 rounded-t-[32px] border-t border-canvas-border bg-canvas-surface shadow-[0_-12px_36px_rgba(30,23,20,0.05)]"
      >
        <div className="mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-crema-600">
                Surakarta &middot; Direktori Peta
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-roast-900 sm:text-2xl">
                Jelajahi Kafe di Surakarta
              </h2>
            </div>
            <p className="text-xs text-roast-500">
              Saring jam buka, area, dan fasilitas kerja dari panel filter.
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-[264px_1fr] gap-6 items-start">
          <FilterSidebar
            filters={filters}
            onChange={setFilters}
            onReset={resetAllFilters}
            districtCounts={districtCounts}
            totalBookmarks={totalBookmarks}
            totalResults={filteredCafes.length}
            mobileOpen={mobileFilterOpen}
            onCloseMobile={() => setMobileFilterOpen(false)}
          />

          <div className="min-w-0 space-y-5">
            {/* Clean 1-row Search, Sort & View Controls */}
            <div className="rounded-2xl border border-canvas-border bg-white p-3.5 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="relative flex-1 min-w-0">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-roast-400"
                    strokeWidth={1.75}
                  />
                  <input
                    type="search"
                    value={filters.search}
                    onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                    placeholder="Cari nama kafe, jalan, atau kawasan di Solo..."
                    aria-label="Cari kafe"
                    className="w-full rounded-full border border-canvas-border bg-canvas-surface py-2 pl-10 pr-8 text-xs text-roast-900 placeholder:text-roast-400 focus:border-crema-500 focus:bg-white focus:outline-none"
                  />
                  {filters.search && (
                    <button
                      type="button"
                      onClick={() => setFilters((prev) => ({ ...prev, search: '' }))}
                      aria-label="Hapus pencarian"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-roast-400 hover:text-roast-900"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                  {/* Mobile Filter Sheet Trigger */}
                  <button
                    type="button"
                    onClick={() => setMobileFilterOpen(true)}
                    className="lg:hidden inline-flex items-center gap-1.5 rounded-full border border-canvas-border bg-canvas-surface px-3.5 py-2 text-xs font-semibold text-roast-900 hover:border-roast-900 shrink-0"
                  >
                    <Filter className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Filter</span>
                    {activeFilterCount > 0 && (
                      <span className="rounded-full bg-roast-900 px-1.5 py-0.5 font-mono text-[10px] text-white">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>

                  {/* Mobile 1-click Buka Sekarang shortcut */}
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, openNow: !prev.openNow }))}
                    className={`lg:hidden inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold shrink-0 transition-colors ${
                      filters.openNow
                        ? 'border-roast-900 bg-roast-900 text-white'
                        : 'border-canvas-border bg-white text-roast-700'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Buka</span>
                  </button>

                  {/* View mode segmented toggle (always single-line) */}
                  <div className="inline-flex rounded-full border border-canvas-border bg-canvas-surface p-0.5 shrink-0 ml-auto sm:ml-0">
                    <button
                      type="button"
                      onClick={() => setViewMode('both')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                        viewMode === 'both'
                          ? 'bg-roast-900 text-white'
                          : 'text-roast-600 hover:text-roast-900'
                      }`}
                    >
                      <Columns2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span className="hidden sm:inline">Peta + Daftar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('map')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                        viewMode === 'map'
                          ? 'bg-roast-900 text-white'
                          : 'text-roast-600 hover:text-roast-900'
                      }`}
                    >
                      <MapIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Peta</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                        viewMode === 'grid'
                          ? 'bg-roast-900 text-white'
                          : 'text-roast-600 hover:text-roast-900'
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Daftar</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-canvas-border pt-2.5 text-[11px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-roast-900">
                    Menampilkan {filteredCafes.length} tempat
                  </span>
                  <span className="text-roast-300">|</span>
                  <span className="text-roast-500">Urutkan:</span>
                  {(
                    [
                      ['relevant', 'Relevan'],
                      ['wifi_desc', 'Wi-Fi Tercepat'],
                      ['audited_desc', 'Terbaru Dicek'],
                    ] as Array<[SortMode, string]>
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setSortMode(val)}
                      className={`rounded-full px-2.5 py-1 font-semibold transition-colors ${
                        sortMode === val
                          ? 'bg-roast-900 text-white'
                          : 'border border-canvas-border bg-canvas-surface text-roast-700 hover:border-roast-900'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                {filters.bookmarksOnly && totalBookmarks > 0 && (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleCopyBookmarksJson}
                      className="inline-flex items-center gap-1 rounded-full border border-canvas-border bg-canvas-surface px-2.5 py-1 font-semibold text-roast-800 hover:border-crema-500"
                    >
                      {bookmarkCopied ? (
                        <Check className="h-3 w-3 text-emerald-600" strokeWidth={1.75} />
                      ) : (
                        <Copy className="h-3 w-3 text-crema-500" strokeWidth={1.75} />
                      )}
                      <span>{bookmarkCopied ? 'Tersalin' : 'Salin JSON'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadBookmarksFile(buildBookmarksJson(allCafes))}
                      className="inline-flex items-center gap-1 rounded-full border border-canvas-border bg-canvas-surface px-2.5 py-1 font-semibold text-roast-800 hover:border-crema-500"
                    >
                      <Download className="h-3 w-3 text-crema-500" strokeWidth={1.75} />
                      <span>Ekspor</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {isLoading && (
              <div className="space-y-5">
                <div className="h-[52dvh] min-h-[320px] rounded-2xl border border-canvas-border bg-white animate-pulse" />
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-56 rounded-2xl border border-canvas-border bg-white animate-pulse"
                    />
                  ))}
                </div>
              </div>
            )}

            {isError && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-8 text-center text-xs">
                <AlertCircle className="mx-auto mb-2.5 h-8 w-8 text-rose-500" strokeWidth={1.75} />
                <h3 className="text-sm font-semibold text-rose-900">
                  Gagal memuat daftar kafe
                </h3>
                <p className="mt-1 text-rose-700">
                  {(error as Error)?.message || 'Koneksi ke server sedang terputus.'}
                </p>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 transition-colors"
                >
                  <RefreshCw className="h-3 w-3" strokeWidth={1.75} />
                  <span>Coba Lagi</span>
                </button>
              </div>
            )}

            {!isLoading && !isError && (
              <>
                {(viewMode === 'both' || viewMode === 'map') && (
                  <CafeInteractiveMap
                    cafes={filteredCafes}
                    allCafes={allCafes}
                    onSelectCafe={handleSelectCafe}
                    onReviewCafe={(cafe) => setReviewingCafe(cafe)}
                    onAuditCandidate={handleAuditCandidate}
                    isCurator={isCurator}
                    onRequestCuratorAccess={(reason) => {
                      setPendingActionMessage(reason);
                      setIsAccessModalOpen(true);
                    }}
                  />
                )}

                {(viewMode === 'both' || viewMode === 'grid') && (
                  <section className="space-y-4 pt-1">
                    <h2 className="text-sm font-bold text-roast-900">
                      Daftar Tempat ({filteredCafes.length})
                    </h2>

                    {filteredCafes.length === 0 ? (
                      <div className="rounded-2xl border border-canvas-border bg-white p-10 text-center shadow-xs">
                        <Coffee className="mx-auto mb-3 h-9 w-9 text-roast-300" strokeWidth={1.75} />
                        <h3 className="text-sm font-bold text-roast-900">
                          {filters.bookmarksOnly
                            ? 'Belum ada kafe yang kamu simpan'
                            : 'Belum ada tempat yang cocok dengan filter ini'}
                        </h3>
                        <p className="mx-auto mt-1.5 max-w-md text-xs text-roast-600">
                          {filters.bookmarksOnly
                            ? 'Tekan ikon bookmark pada kartu kafe untuk menyimpannya.'
                            : 'Coba reset sebagian filter atau sarankan tempat favoritmu di Solo.'}
                        </p>
                        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                          <button
                            type="button"
                            onClick={resetAllFilters}
                            className="rounded-full border border-canvas-border bg-white px-4 py-2 text-xs font-semibold text-roast-900 hover:border-roast-900"
                          >
                            Reset Filter
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsSuggestModalOpen(true)}
                            className="rounded-full bg-roast-900 px-4 py-2 text-xs font-semibold text-white hover:bg-crema-500"
                          >
                            Saranin Tempat
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                          {visibleCafes.map((cafe) => (
                            <CafeCard
                              key={cafe.id}
                              cafe={cafe}
                              onExplore={handleSelectCafe}
                              onEdit={handleRequestEdit}
                              onReview={reviewsEnabled ? (c) => setReviewingCafe(c) : undefined}
                              isBookmarked={isBookmarked(cafe.id)}
                              onToggleBookmark={toggleBookmark}
                              isCurator={isCurator}
                            />
                          ))}
                        </div>

                        {remainingCafes > 0 && (
                          <div className="flex flex-col items-center gap-2 pt-3">
                            <button
                              type="button"
                              onClick={() =>
                                setPagination({
                                  key: filterKey,
                                  count: visibleCount + GRID_PAGE_SIZE,
                                })
                              }
                              className="inline-flex items-center gap-2 rounded-full border border-canvas-border bg-white px-6 py-2.5 text-xs font-semibold text-roast-900 shadow-xs hover:border-crema-500"
                            >
                              <span>Muat Lebih Banyak</span>
                              <span className="font-mono text-roast-500">(sisa {remainingCafes})</span>
                            </button>
                            <p className="font-mono text-[11px] text-roast-400">
                              Menampilkan {visibleCafes.length} dari {filteredCafes.length} tempat
                            </p>
                          </div>
                        )}
                      </>
                    )}
                  </section>
                )}
              </>
            )}
          </div>
        </div>
        </div>
      </div>

      <AboutSection
        totalCafes={allCafes.length}
        auditedCount={auditedCount}
      />

      <Footer onOpenSuggestModal={() => setIsSuggestModalOpen(true)} />
      </>
      )}

      <CafeDetailModal
        cafe={selectedCafe}
        onClose={() => setSelectedCafe(null)}
        onEdit={(cafe) => {
          setSelectedCafe(null);
          handleRequestEdit(cafe);
        }}
        onReview={
          reviewsEnabled
            ? (cafe) => {
                setSelectedCafe(null);
                setReviewingCafe(cafe);
              }
            : undefined
        }
        isCurator={isCurator}
      />

      <AddCafeModal
        key={auditCandidate?.id || 'new-cafe'}
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setAuditCandidate(null);
        }}
        initialCandidate={auditCandidate}
      />

      <EditCafeModal cafe={editingCafe} onClose={() => setEditingCafe(null)} />

      <AddReviewModal
        key={reviewingCafe?.id ?? 'no-review'}
        cafe={reviewingCafe}
        onClose={() => setReviewingCafe(null)}
      />

      <SuggestCafeModal
        isOpen={isSuggestModalOpen}
        onClose={() => setIsSuggestModalOpen(false)}
      />

      <UserAccessModal
        isOpen={isAccessModalOpen}
        onClose={() => {
          setIsAccessModalOpen(false);
          setPendingActionMessage(null);
          setPendingAuditCandidate(null);
          setPendingEditCafe(null);
        }}
        role={role}
        onLoginCurator={loginAsCurator}
        onLogoutVisitor={logoutToVisitor}
        pendingActionMessage={pendingActionMessage}
        onSuccessAuth={handleResumeAfterAuth}
      />
    </main>
  );
}
