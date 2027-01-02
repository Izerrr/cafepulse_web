'use client';

import React, { useState, useRef, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useQuery } from '@tanstack/react-query';
import { api, isCafeLateNightOr24h, isCafeOpenNow } from '@/lib/api';
import {
  Cafe,
  CafeCluster,
  FilterState,
  MapsPlaceCandidate,
  PriceTier,
} from '@/types/cafe';
import Navbar from '@/components/navbar/Navbar';
import OnlinesHero from '@/components/hero/OnlinesHero';
import MoodSwitcher, { MoodMode } from '@/components/filters/MoodSwitcher';
import FilterBar from '@/components/filters/FilterBar';
import CafeCard from '@/components/cafes/CafeCard';
import CafeDetailModal from '@/components/cafes/CafeDetailModal';
import AddCafeModal from '@/components/cafes/AddCafeModal';
import EditCafeModal from '@/components/cafes/EditCafeModal';
import { AddReviewModal } from '@/components/cafes/AddReviewModal';
import SuggestCafeModal from '@/components/cafes/SuggestCafeModal';
import { UserAccessModal } from '@/components/auth/UserAccessModal';
import Footer from '@/components/footer/Footer';
import { useBookmarks } from '@/hooks/useBookmarks';
import { useUserRole } from '@/hooks/useUserRole';
import {
  Coffee,
  RefreshCw,
  AlertCircle,
  LayoutGrid,
  Map as MapIcon,
  Copy,
  Check,
  Download,
  Clock,
  Columns2,
} from 'lucide-react';

const CafeInteractiveMap = dynamic(
  () => import('@/components/map/CafeInteractiveMap'),
  {
    ssr: false,
    loading: () => (
      <div className="h-130 w-full rounded-3xl border border-canvas-border bg-canvas-surface flex flex-col items-center justify-center gap-3 text-roast-600 animate-pulse">
        <MapIcon className="w-8 h-8 text-crema-500" />
        <span className="font-mono text-xs uppercase tracking-widest">
          Memuat Peta Solo...
        </span>
      </div>
    ),
  }
);

const initialFilters: FilterState = {
  search: '',
  crowdDensity: 'ALL',
  minWifiSpeed: 0,
  plugScore: 'ALL',
  noiseLevel: 'ALL',
  acOnly: false,
  outdoorOnly: false,
  prayerRoomOnly: false,
};

type ViewMode = 'both' | 'map' | 'grid';

const GRID_PAGE_SIZE = 24;

export default function HomePage() {
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [currentMood, setCurrentMood] = useState<MoodMode>('ALL');
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [lateNightOnly, setLateNightOnly] = useState(false);
  const [wifiFilter, setWifiFilter] = useState<'ALL' | 'HAS_WIFI' | 'NO_WIFI'>('ALL');
  const [liveMusicFilter, setLiveMusicFilter] = useState<'ALL' | 'WITH' | 'WITHOUT'>('ALL');
  const [clusterFilter, setClusterFilter] = useState<'ALL' | CafeCluster>('ALL');
  const [priceFilter, setPriceFilter] = useState<'ALL' | PriceTier>('ALL');
  const [districtFilter, setDistrictFilter] = useState<string>('ALL');
  const [pagination, setPagination] = useState<{ key: string; count: number }>({
    key: '',
    count: GRID_PAGE_SIZE,
  });
  const [viewMode, setViewMode] = useState<ViewMode>('both');

  const [selectedCafe, setSelectedCafe] = useState<Cafe | null>(null);
  const [editingCafe, setEditingCafe] = useState<Cafe | null>(null);
  const [reviewingCafe, setReviewingCafe] = useState<Cafe | null>(null);
  const [auditCandidate, setAuditCandidate] = useState<MapsPlaceCandidate | null>(null);
  const [pendingEditCafe, setPendingEditCafe] = useState<Cafe | null>(null);
  const [pendingAuditCandidate, setPendingAuditCandidate] = useState<MapsPlaceCandidate | null>(
    null
  );
  const [pendingActionMessage, setPendingActionMessage] = useState<string | null>(null);
  const [pendingOpenAddModal, setPendingOpenAddModal] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSuggestModalOpen, setIsSuggestModalOpen] = useState(false);
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);

  const { isBookmarked, toggleBookmark, totalBookmarks, bookmarkedIds, buildBookmarksJson } =
    useBookmarks();
  const { role, isCurator, loginAsCurator, logoutToVisitor } = useUserRole();
  const [bookmarkCopied, setBookmarkCopied] = useState(false);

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
      setPendingOpenAddModal(false);
      setPendingActionMessage(
        `Akses kurator diperlukan untuk mengubah data "${cafe.name}".`
      );
      setIsAccessModalOpen(true);
      return;
    }
    setEditingCafe(cafe);
  };

  const handleAuditCandidate = (candidate: MapsPlaceCandidate) => {
    if (!isCurator) {
      setPendingAuditCandidate(candidate);
      setPendingEditCafe(null);
      setPendingOpenAddModal(false);
      setPendingActionMessage(
        `Akses kurator diperlukan untuk menambahkan "${candidate.name}" ke database.`
      );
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
    } else if (pendingOpenAddModal) {
      setPendingOpenAddModal(false);
      setAuditCandidate(null);
      setIsAddModalOpen(true);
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
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['cafes'],
    queryFn: () => api.getCafes(),
    staleTime: 60_000,
  });

  const allCafes = useMemo(() => cafeResponse?.data || [], [cafeResponse?.data]);

  const districtOptions = useMemo(() => {
    const seen = new Set<string>();
    for (const c of allCafes) {
      const d = c.district?.trim();
      if (d) seen.add(d);
    }
    return Array.from(seen).sort((a, b) => a.localeCompare(b, 'id'));
  }, [allCafes]);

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

  const handleExportBookmarksJson = () => {
    downloadBookmarksFile(buildBookmarksJson(allCafes));
  };

  const handleSelectMood = (mood: MoodMode) => {
    setCurrentMood(mood);
    if (mood === 'ALL') {
      setFilters(initialFilters);
      setOpenNowOnly(false);
      setLateNightOnly(false);
      setWifiFilter('ALL');
      setLiveMusicFilter('ALL');
      setClusterFilter('ALL');
      setPriceFilter('ALL');
      setDistrictFilter('ALL');
    } else if (mood === 'DEEP_WORK') {
      setFilters({
        ...initialFilters,
        minWifiSpeed: 50,
        plugScore: 'PLENTY',
        noiseLevel: 'QUIET',
      });
    } else if (mood === 'MEETING') {
      setFilters({
        ...initialFilters,
        acOnly: true,
      });
    }
  };

  const handleToggleFocusMode = (isFocus: boolean) => {
    setFilters((prev) => ({
      ...prev,
      crowdDensity: isFocus ? 'LOW' : 'ALL',
    }));
  };

  const handleSelectCafe = (cafe: Cafe) => {
    api.recordEvent({ event_type: 'open_cafe_detail', cafe_id: cafe.id });
    setSelectedCafe(cafe);
  };

  const filteredCafes = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return allCafes.filter((cafe) => {
      if (currentMood === 'BOOKMARKS' && !bookmarkedIds.includes(cafe.id)) {
        return false;
      }

      if (q) {
        const hay = `${cafe.name} ${cafe.address} ${cafe.district || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (filters.crowdDensity !== 'ALL') {
        const normCrowd = (cafe.crowd_density || '').toUpperCase();
        const mapped = normCrowd === 'HIGH' ? 'FULL' : normCrowd;
        if (mapped !== filters.crowdDensity) return false;
      }

      if (openNowOnly && isCafeOpenNow(cafe.opening_hours) !== true) {
        return false;
      }

      if (lateNightOnly && !isCafeLateNightOr24h(cafe.opening_hours)) {
        return false;
      }

      if (clusterFilter !== 'ALL' && cafe.cluster !== clusterFilter) {
        return false;
      }

      if (priceFilter !== 'ALL' && cafe.amenities?.price_tier !== priceFilter) {
        return false;
      }

      if (
        districtFilter !== 'ALL' &&
        (cafe.district || '').trim().toLowerCase() !== districtFilter.toLowerCase()
      ) {
        return false;
      }

      const amenities = cafe.amenities;
      if (wifiFilter === 'HAS_WIFI' && (!amenities || amenities.has_wifi === false)) return false;
      if (wifiFilter === 'NO_WIFI' && (!amenities || amenities.has_wifi !== false)) return false;
      if (liveMusicFilter === 'WITH' && !amenities?.has_live_music) return false;
      if (liveMusicFilter === 'WITHOUT' && (!amenities || amenities.has_live_music)) return false;

      const requiresAmenity =
        filters.minWifiSpeed > 0 ||
        filters.plugScore !== 'ALL' ||
        filters.noiseLevel !== 'ALL' ||
        filters.acOnly ||
        filters.outdoorOnly ||
        filters.prayerRoomOnly;
      if (!amenities) return !requiresAmenity;

      if (filters.minWifiSpeed > 0 && (amenities.has_wifi === false || amenities.wifi_speed_mbps < filters.minWifiSpeed)) {
        return false;
      }
      if (filters.plugScore !== 'ALL' && amenities.plug_score !== filters.plugScore) {
        return false;
      }
      if (filters.noiseLevel !== 'ALL' && amenities.noise_level !== filters.noiseLevel) {
        return false;
      }
      if (filters.acOnly && !amenities.air_conditioned) return false;
      if (filters.outdoorOnly && !amenities.has_outdoor) return false;
      if (filters.prayerRoomOnly && !amenities.has_prayer_room) return false;

      return true;
    });
  }, [allCafes, filters, currentMood, bookmarkedIds, openNowOnly, lateNightOnly, wifiFilter, liveMusicFilter, clusterFilter, priceFilter, districtFilter]);

  const filterKey = useMemo(
    () =>
      JSON.stringify([
        filters,
        currentMood,
        openNowOnly,
        lateNightOnly,
        wifiFilter,
        liveMusicFilter,
        clusterFilter,
        priceFilter,
        districtFilter,
      ]),
    [filters, currentMood, openNowOnly, lateNightOnly, wifiFilter, liveMusicFilter, clusterFilter, priceFilter, districtFilter]
  );
  const visibleCount = pagination.key === filterKey ? pagination.count : GRID_PAGE_SIZE;
  const visibleCafes = useMemo(
    () => filteredCafes.slice(0, visibleCount),
    [filteredCafes, visibleCount]
  );
  const remainingCafes = Math.max(0, filteredCafes.length - visibleCafes.length);

  const hasExtraFilters =
    openNowOnly ||
    lateNightOnly ||
    wifiFilter !== 'ALL' ||
    liveMusicFilter !== 'ALL' ||
    clusterFilter !== 'ALL' ||
    priceFilter !== 'ALL' ||
    districtFilter !== 'ALL' ||
    currentMood !== 'ALL';

  const resetAllFilters = () => {
    setFilters(initialFilters);
    setCurrentMood('ALL');
    setOpenNowOnly(false);
    setLateNightOnly(false);
    setWifiFilter('ALL');
    setLiveMusicFilter('ALL');
    setClusterFilter('ALL');
    setPriceFilter('ALL');
    setDistrictFilter('ALL');
  };

  const reviewsEnabled = publicSettings?.public_reviews_enabled !== false;

  const maintenanceBanner = publicSettings?.maintenance_banner?.trim() || '';
  const heroAnnouncement = publicSettings?.hero_announcement?.trim() || '';

  return (
    <main className="min-h-screen bg-canvas-bg text-roast-900">
      <Navbar
        totalBookmarks={totalBookmarks}
        isBookmarkActive={currentMood === 'BOOKMARKS'}
        onFilterBookmarks={() =>
          handleSelectMood(currentMood === 'BOOKMARKS' ? 'ALL' : 'BOOKMARKS')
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

      <div ref={exploreRef} className="scroll-mt-14">
        <MoodSwitcher
          currentMood={currentMood}
          onSelectMood={handleSelectMood}
          totalBookmarks={totalBookmarks}
        />

        <FilterBar
          filters={filters}
          onChange={setFilters}
          onReset={resetAllFilters}
          totalResults={filteredCafes.length}
          hasExtraFilters={hasExtraFilters}
        />

        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
          {/* Controls bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-canvas-border">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-roast-900">
                Peta Kafe Solo ({filteredCafes.length})
              </h2>

              <button
                type="button"
                onClick={() => setOpenNowOnly((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  openNowOnly
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-canvas-border bg-white text-roast-600 hover:border-canvas-border-hover'
                }`}
              >
                <Clock className="h-3 w-3" />
                <span>Buka sekarang</span>
              </button>

              <button
                type="button"
                onClick={() => setLateNightOnly((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  lateNightOnly
                    ? 'border-roast-900 bg-roast-900 text-white'
                    : 'border-canvas-border bg-white text-roast-600 hover:border-canvas-border-hover'
                }`}
              >
                <span>24 Jam / Malam</span>
              </button>

              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                aria-label="Filter kecamatan atau area"
                className="rounded-full border border-canvas-border bg-white px-3 py-1 text-xs font-medium text-roast-700 focus:border-crema-500 focus:outline-none"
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
                onChange={(e) => setClusterFilter(e.target.value as 'ALL' | CafeCluster)}
                aria-label="Filter klaster tempat"
                className="rounded-full border border-canvas-border bg-white px-3 py-1 text-xs font-medium text-roast-700 focus:border-crema-500 focus:outline-none"
              >
                <option value="ALL">Semua Klaster</option>
                <option value="COFFEE_SHOP">Kafe Umum / Nongkrong</option>
                <option value="SPECIALTY_COFFEE">Specialty / Slow Bar</option>
                <option value="WARKOP_WEDANGAN">Warkop / Wedangan</option>
                <option value="COFFEE_EATERY">Coffee &amp; Eatery</option>
                <option value="BAKERY_DESSERT">Bakery / Pastry / Non-Kopi</option>
                <option value="COWORKING_STUDY">Coworking / Study</option>
              </select>

              <select
                value={priceFilter}
                onChange={(e) => setPriceFilter(e.target.value as 'ALL' | PriceTier)}
                aria-label="Filter kisaran harga"
                className="rounded-full border border-canvas-border bg-white px-3 py-1 text-xs font-medium text-roast-700 focus:border-crema-500 focus:outline-none"
              >
                <option value="ALL">Semua Harga</option>
                <option value="BUDGET">Budget (&lt; 20k)</option>
                <option value="MID">Menengah (20–35k)</option>
                <option value="PREMIUM">Premium (&gt; 35k)</option>
              </select>

              <select
                value={wifiFilter}
                onChange={(e) => setWifiFilter(e.target.value as 'ALL' | 'HAS_WIFI' | 'NO_WIFI')}
                aria-label="Filter ketersediaan Wi-Fi"
                className="rounded-full border border-canvas-border bg-white px-3 py-1 text-xs font-medium text-roast-700 focus:border-crema-500 focus:outline-none"
              >
                <option value="ALL">Wi-Fi: Semua</option>
                <option value="HAS_WIFI">Ada Wi-Fi</option>
                <option value="NO_WIFI">Tanpa Wi-Fi</option>
              </select>

              <select
                value={liveMusicFilter}
                onChange={(e) => setLiveMusicFilter(e.target.value as 'ALL' | 'WITH' | 'WITHOUT')}
                aria-label="Filter live music"
                className="rounded-full border border-canvas-border bg-white px-3 py-1 text-xs font-medium text-roast-700 focus:border-crema-500 focus:outline-none"
              >
                <option value="ALL">Live Music: Semua</option>
                <option value="WITH">Ada Live Music</option>
                <option value="WITHOUT">Tanpa Live Music</option>
              </select>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
              {currentMood === 'BOOKMARKS' && totalBookmarks > 0 && (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopyBookmarksJson}
                    className="flex items-center gap-1.5 rounded-full border border-canvas-border bg-canvas-surface px-3 py-1.5 text-[11px] font-semibold text-roast-800 hover:border-crema-500 transition-colors"
                  >
                    {bookmarkCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>JSON Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-crema-500" />
                        <span>Salin JSON</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportBookmarksJson}
                    className="flex items-center gap-1.5 rounded-full border border-canvas-border bg-canvas-surface px-3 py-1.5 text-[11px] font-semibold text-roast-800 hover:border-crema-500 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-crema-500" />
                    <span>Ekspor</span>
                  </button>
                </div>
              )}

              <div className="inline-flex rounded-full border border-canvas-border bg-canvas-surface p-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setViewMode('both')}
                  className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                    viewMode === 'both'
                      ? 'bg-roast-900 text-white'
                      : 'text-roast-600 hover:text-roast-900'
                  }`}
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  <span>Peta + Daftar</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('map')}
                  className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                    viewMode === 'map'
                      ? 'bg-crema-500 text-white'
                      : 'text-roast-600 hover:text-roast-900'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>Peta</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                    viewMode === 'grid'
                      ? 'bg-roast-900 text-white'
                      : 'text-roast-600 hover:text-roast-900'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Daftar</span>
                </button>
              </div>
            </div>
          </div>

          {isLoading && (
            <div className="space-y-6">
              <div className="h-[58dvh] min-h-[320px] sm:h-115 rounded-3xl border border-canvas-border bg-white animate-pulse" />
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-64 rounded-2xl border border-canvas-border bg-white animate-pulse"
                  />
                ))}
              </div>
            </div>
          )}

          {isError && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-8 text-center text-xs">
              <AlertCircle className="mx-auto h-8 w-8 text-rose-500 mb-2.5" />
              <h3 className="text-sm font-semibold text-rose-900">
                Gagal memuat data kafe
              </h3>
              <p className="mt-1 text-rose-700">
                {(error as Error)?.message || 'Koneksi ke server terputus.'}
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 transition-colors"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Coba Lagi</span>
              </button>
            </div>
          )}

          {!isLoading && !isError && (
            <>
              {/* MAP FIRST */}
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

              {/* LIST BELOW MAP */}
              {(viewMode === 'both' || viewMode === 'grid') && (
                <section className="space-y-4 pt-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-roast-900">
                      Daftar Tempat ({filteredCafes.length})
                    </h3>
                  </div>

                  {filteredCafes.length === 0 ? (
                    <div className="rounded-2xl border border-canvas-border bg-white p-10 text-center shadow-xs">
                      <Coffee className="mx-auto h-9 w-9 text-roast-300 mb-3" />
                      <h4 className="text-sm font-bold text-roast-900">
                        {currentMood === 'BOOKMARKS'
                          ? 'Belum ada kafe yang kamu simpan'
                          : 'Belum ada tempat yang cocok dengan filter ini'}
                      </h4>
                      <p className="mt-1.5 text-xs text-roast-600 max-w-md mx-auto">
                        {currentMood === 'BOOKMARKS'
                          ? 'Tekan ikon bookmark pada kartu kafe untuk menyimpannya.'
                          : 'Coba reset filter atau sarankan tempat favoritmu di Solo lewat tautan Google Maps.'}
                      </p>
                      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={resetAllFilters}
                          className="rounded-full border border-canvas-border bg-white px-4 py-2 text-xs font-semibold text-roast-900 hover:border-canvas-border-hover transition-colors"
                        >
                          Reset Filter
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsSuggestModalOpen(true)}
                          className="rounded-full bg-roast-900 px-4 py-2 text-xs font-semibold text-white hover:bg-crema-500 transition-colors"
                        >
                          Saranin Tempat
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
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
                        <div className="flex flex-col items-center gap-2 pt-4">
                          <button
                            type="button"
                            onClick={() =>
                              setPagination({
                                key: filterKey,
                                count: visibleCount + GRID_PAGE_SIZE,
                              })
                            }
                            className="inline-flex items-center gap-2 rounded-full border border-canvas-border bg-white px-6 py-2.5 text-xs font-semibold text-roast-900 shadow-xs transition-all hover:border-crema-500 hover:bg-canvas-surface"
                          >
                            <span>Muat Lebih Banyak</span>
                            <span className="font-mono text-roast-500">
                              (sisa {remainingCafes})
                            </span>
                          </button>
                          <p className="text-[11px] font-mono text-roast-400">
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

      <EditCafeModal
        cafe={editingCafe}
        onClose={() => setEditingCafe(null)}
      />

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
          setPendingOpenAddModal(false);
        }}
        role={role}
        onLoginCurator={loginAsCurator}
        onLogoutVisitor={logoutToVisitor}
        pendingActionMessage={pendingActionMessage}
        onSuccessAuth={handleResumeAfterAuth}
      />

      <Footer />
    </main>
  );
}
