'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  Download,
  Filter,
  Map as MapIcon,
  MapPin,
  Menu,
  MessageSquarePlus,
  Moon,
  Navigation,
  Plug,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Share2,
  Star,
  Trees,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { Cafe } from '@/types/cafe';
import { getGoogleMapsPlaceUrl, normalizeCrowdDensity } from '@/lib/api';
import { COMMUNITY_FORM_LINKS } from '@/lib/communityLinks';
import { GeoCoords, formatDistanceId, haversineKm } from '@/lib/geo';
import CafePulseLogoMark from '@/components/brand/CafePulseLogo';
import {
  ExplorerFilterState,
  countActiveExplorerFilters,
} from '@/components/filters/FilterSidebar';
import MobileSplashScreen from '@/components/mobile/MobileSplashScreen';

const MobileCafeMap = dynamic(() => import('@/components/mobile/MobileCafeMap'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-canvas-surface text-xs font-mono text-roast-500">
      Memuat peta Solo...
    </div>
  ),
});

type MobileTab = 'map' | 'explore' | 'saved' | 'more';
type SortMode = 'relevant' | 'wifi_desc' | 'audited_desc' | 'nearest';
type SheetSnap = 'peek' | 'half';

const NAV_HEIGHT_PX = 64;
const SHEET_HEIGHT_PX: Record<SheetSnap, number> = {
  peek: 210,
  half: 340,
};

interface MobileAppShellProps {
  cafes: Cafe[];
  allCafes: Cafe[];
  totalCafes: number;
  auditedCount: number;
  isLoading: boolean;
  isRefreshing?: boolean;
  isError: boolean;
  onRetry: () => void;
  userLocation: GeoCoords | null;
  onUserLocation: (coords: GeoCoords) => void;
  filters: ExplorerFilterState;
  onChangeFilters: (next: ExplorerFilterState) => void;
  onResetFilters: () => void;
  sortMode: SortMode;
  onChangeSortMode: (mode: SortMode) => void;
  onOpenFilterSheet: () => void;
  onOpenDetail: (cafe: Cafe) => void;
  onOpenReview?: (cafe: Cafe) => void;
  onOpenSuggest: () => void;
  totalBookmarks: number;
  bookmarkedIds: number[];
  isBookmarked: (id: number) => boolean;
  onToggleBookmark: (id: number) => void;
  onCopyBookmarksJson: () => void;
  onDownloadBookmarks: () => void;
  bookmarkCopied: boolean;
  maintenanceBanner?: string;
}

export default function MobileAppShell({
  cafes,
  allCafes,
  totalCafes,
  auditedCount,
  isLoading,
  isRefreshing = false,
  isError,
  onRetry,
  userLocation,
  onUserLocation,
  filters,
  onChangeFilters,
  onResetFilters,
  sortMode,
  onChangeSortMode,
  onOpenFilterSheet,
  onOpenDetail,
  onOpenReview,
  onOpenSuggest,
  totalBookmarks,
  bookmarkedIds,
  isBookmarked,
  onToggleBookmark,
  onCopyBookmarksJson,
  onDownloadBookmarks,
  bookmarkCopied,
  maintenanceBanner,
}: MobileAppShellProps) {
  const [activeTab, setActiveTab] = useState<MobileTab>('map');
  const [snap, setSnap] = useState<SheetSnap>('peek');
  const [selectedPin, setSelectedPin] = useState<Cafe | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(24);
  const [sharedId, setSharedId] = useState<number | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const touchStartY = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncOnline = () => setIsOffline(!navigator.onLine);
    const raf = window.requestAnimationFrame(syncOnline);
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const baseHeight = window.innerHeight;
    const handleResize = () => {
      setKeyboardOpen(baseHeight - vv.height > 140);
    };
    vv.addEventListener('resize', handleResize);
    return () => vv.removeEventListener('resize', handleResize);
  }, []);

  const getDistanceLabel = (cafe: Cafe): string | null => {
    if (!userLocation || cafe.latitude == null || cafe.longitude == null) return null;
    const km = haversineKm(userLocation, { lat: cafe.latitude, lng: cafe.longitude });
    return formatDistanceId(km) || null;
  };

  const activeFilterCount = countActiveExplorerFilters(filters);

  const savedCafes = useMemo(
    () => allCafes.filter((c) => bookmarkedIds.includes(c.id)),
    [allCafes, bookmarkedIds]
  );

  const handleSelectPin = (cafe: Cafe) => {
    setSelectedPin(cafe);
    setSnap('half');
  };

  const handleShareCafe = async (cafe: Cafe) => {
    const deepUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/?cafe=${cafe.id}`
        : getGoogleMapsPlaceUrl(cafe);
    const shareText = `${cafe.name} (${cafe.district || 'Surakarta'})\n${deepUrl}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${cafe.name} — cafepulse.`,
          text: `${cafe.name} (${cafe.district || 'Surakarta'})`,
          url: deepUrl,
        });
      } else {
        await navigator.clipboard.writeText(shareText);
      }
      setSharedId(cafe.id);
      window.setTimeout(() => setSharedId((prev) => (prev === cafe.id ? null : prev)), 2000);
    } catch {
      // User cancelled native share sheet
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const deltaY = touchStartY.current - e.changedTouches[0].clientY;
    touchStartY.current = null;
    if (deltaY > 36) setSnap('half');
    else if (deltaY < -36) setSnap('peek');
  };

  const quickChips = [
    {
      key: 'open',
      active: filters.openNow,
      label: 'Buka',
      icon: Clock,
      toggle: () => onChangeFilters({ ...filters, openNow: !filters.openNow }),
    },
    {
      key: 'quiet',
      active: filters.noiseLevel === 'QUIET',
      label: 'Tenang',
      icon: Trees,
      toggle: () =>
        onChangeFilters({
          ...filters,
          noiseLevel: filters.noiseLevel === 'QUIET' ? 'ALL' : 'QUIET',
        }),
    },
    {
      key: 'wifi',
      active: filters.wifiMode === 'FAST_50',
      label: 'Wi-Fi Cepat',
      icon: Wifi,
      toggle: () =>
        onChangeFilters({
          ...filters,
          wifiMode: filters.wifiMode === 'FAST_50' ? 'ALL' : 'FAST_50',
        }),
    },
    {
      key: 'plug',
      active: filters.plugPlenty,
      label: 'Colokan',
      icon: Plug,
      toggle: () => onChangeFilters({ ...filters, plugPlenty: !filters.plugPlenty }),
    },
    {
      key: 'night',
      active: filters.lateNight,
      label: '24 Jam / Malam',
      icon: Moon,
      toggle: () => onChangeFilters({ ...filters, lateNight: !filters.lateNight }),
    },
  ];

  const renderCafeListRow = (cafe: Cafe) => {
    const saved = isBookmarked(cafe.id);
    const isAudited = Boolean(cafe.amenities);
    const dist = getDistanceLabel(cafe);
    return (
      <div
        key={cafe.id}
        onClick={() => onOpenDetail(cafe)}
        className="flex items-center justify-between gap-3 rounded-2xl border border-canvas-border bg-white p-3.5 active:bg-canvas-surface cursor-pointer"
      >
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${
                isAudited ? 'bg-emerald-500' : 'bg-roast-300'
              }`}
            />
            <h3 className="truncate text-xs font-bold text-roast-900">{cafe.name}</h3>
            {dist && (
              <span className="shrink-0 rounded-full bg-crema-50 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-crema-700">
                {dist}
              </span>
            )}
          </div>
          <p className="truncate text-[11px] text-roast-500">
            {cafe.district || cafe.address}
          </p>
          <p className="font-mono text-[10px] text-roast-400">
            {isAudited
              ? cafe.amenities?.has_wifi === false
                ? 'Tanpa Wi-Fi'
                : cafe.amenities?.wifi_speed_mbps
                ? `Wi-Fi ${cafe.amenities.wifi_speed_mbps} Mbps`
                : 'Tersafari'
              : 'Terdaftar · Belum disafari'}
          </p>
        </div>

        <button
          type="button"
          onClick={(ev) => {
            ev.stopPropagation();
            onToggleBookmark(cafe.id);
          }}
          aria-label={saved ? 'Hapus dari tersimpan' : 'Simpan kafe'}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-canvas-border bg-canvas-surface text-roast-600"
        >
          <Bookmark
            className={`h-4 w-4 ${saved ? 'fill-crema-500 text-crema-500' : ''}`}
            strokeWidth={1.75}
          />
        </button>
      </div>
    );
  };

  const navItems: Array<{
    id: MobileTab;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    badge?: number;
  }> = [
    { id: 'map', label: 'Peta', icon: MapIcon },
    { id: 'explore', label: 'Jelajah', icon: Compass },
    {
      id: 'saved',
      label: 'Tersimpan',
      icon: Bookmark,
      badge: totalBookmarks > 0 ? totalBookmarks : undefined,
    },
    { id: 'more', label: 'Lainnya', icon: Menu },
  ];

  const currentMapSheetOffset =
    activeTab === 'map'
      ? SHEET_HEIGHT_PX[snap] + (keyboardOpen ? 0 : NAV_HEIGHT_PX)
      : NAV_HEIGHT_PX;

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-canvas-bg text-roast-900">
      <MobileSplashScreen />

      {/* Full-viewport interactive map (stays mounted underneath so switching back is instant) */}
      <div className="absolute inset-0 z-0">
        <MobileCafeMap
          cafes={cafes}
          selectedCafeId={selectedPin?.id ?? null}
          onSelectPin={handleSelectPin}
          onTapMap={() => {
            if (snap !== 'peek') setSnap('peek');
          }}
          onUserLocation={onUserLocation}
          activeFilterCount={activeFilterCount}
          onResetFilters={onResetFilters}
          sheetOffsetPx={currentMapSheetOffset}
          controlsHidden={activeTab !== 'map' || keyboardOpen}
        />
      </div>

      {/* Map Tab: Floating Top Brand Pill + Optional Maintenance Banner */}
      {activeTab === 'map' && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-col gap-2 px-3.5 pt-3.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedPin(null);
                setSnap('peek');
              }}
              className="pointer-events-auto inline-flex h-11 items-center gap-2 rounded-full border border-canvas-border bg-white/95 px-3.5 shadow-md backdrop-blur-md active:scale-95 transition-transform"
            >
              <CafePulseLogoMark className="h-5 w-5" />
              <span className="text-sm font-bold tracking-tight text-roast-900">
                cafepulse<span className="cafepulse-dot-pulse text-crema-500">.</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('explore')}
              className="pointer-events-auto inline-flex h-11 items-center gap-1.5 rounded-full border border-canvas-border bg-white/95 px-3.5 text-xs font-semibold text-roast-800 shadow-md backdrop-blur-md active:scale-95 transition-transform"
            >
              <Compass className="h-3.5 w-3.5 text-crema-600" strokeWidth={1.75} />
              <span>{cafes.length} tempat</span>
            </button>
          </div>

          {isOffline && (
            <div className="pointer-events-auto inline-flex items-center gap-1.5 self-start rounded-full border border-roast-200 bg-roast-900/92 px-3 py-1.5 text-[11px] font-medium text-white shadow-sm backdrop-blur-md">
              <WifiOff className="h-3.5 w-3.5 text-crema-300" strokeWidth={1.75} />
              <span>Sedang offline — menampilkan data terakhir</span>
            </div>
          )}

          {maintenanceBanner && (
            <div className="pointer-events-auto rounded-2xl border border-amber-300 bg-amber-50/95 px-3.5 py-2 text-[11px] font-medium text-amber-900 shadow-sm backdrop-blur-md">
              {maintenanceBanner}
            </div>
          )}
        </div>
      )}

      {/* Map Tab: Snappable Bottom Sheet above Bottom Navbar */}
      {activeTab === 'map' && (
        <section
          aria-label="Pencarian cepat peta"
          style={{
            bottom: keyboardOpen
              ? '0px'
              : `calc(${NAV_HEIGHT_PX}px + env(safe-area-inset-bottom))`,
            height: `${SHEET_HEIGHT_PX[snap]}px`,
          }}
          className="fixed inset-x-0 z-30 flex flex-col rounded-t-[26px] border-t border-canvas-border bg-canvas-bg shadow-[0_-12px_32px_rgba(30,23,20,0.12)] transition-[height,bottom] duration-300 ease-out"
        >
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onClick={() => setSnap((prev) => (prev === 'peek' ? 'half' : 'peek'))}
            className="cursor-pointer px-4 pt-2 pb-1.5 select-none"
          >
            <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-roast-200" />
            <div className="flex items-end justify-between gap-2">
              <div>
                <h1 className="text-[15px] font-bold tracking-tight text-roast-900">
                  Mau ngopi di mana hari ini?
                </h1>
                <p className="font-mono text-[10px] text-roast-500">
                  {isLoading
                    ? 'Memuat daftar Solo...'
                    : `${auditedCount} disafari · ${totalCafes} terdaftar di Solo`}
                </p>
              </div>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onResetFilters();
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-crema-200 bg-crema-50 px-2.5 py-1 text-[10px] font-semibold text-crema-700"
                >
                  <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                  <span>Reset ({activeFilterCount})</span>
                </button>
              )}
            </div>
          </div>

          {/* Search + Filter */}
          <div className="flex items-center gap-2 px-4 pb-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-roast-400"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={filters.search}
                onChange={(e) => {
                  onChangeFilters({ ...filters, search: e.target.value });
                  setSelectedPin(null);
                }}
                placeholder="Cari kafe atau area Solo..."
                aria-label="Cari kafe"
                className="h-10 w-full rounded-full border border-canvas-border bg-white pl-9 pr-8 text-xs text-roast-900 placeholder:text-roast-400 focus:border-crema-500 focus:outline-none"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, search: '' })}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-roast-400"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenFilterSheet}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-canvas-border bg-white px-3.5 text-xs font-semibold text-roast-900 active:scale-95"
            >
              <Filter className="h-3.5 w-3.5 text-crema-600" strokeWidth={1.75} />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-roast-900 px-1.5 py-0.5 font-mono text-[10px] text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* 1-tap mood chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar px-4 pb-2.5 shrink-0">
            {quickChips.map((chip) => {
              const Icon = chip.icon;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.toggle}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                    chip.active
                      ? 'border-roast-900 bg-roast-900 text-white'
                      : 'border-canvas-border bg-white text-roast-700'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>

          {/* Selected Pin Card inside Sheet */}
          {snap === 'half' && (
            <div className="flex-1 overflow-y-auto px-4 pb-3">
              {selectedPin ? (
                <div className="rounded-2xl border border-crema-200 bg-white p-3.5 shadow-xs space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${
                            selectedPin.amenities
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'bg-canvas-surface text-roast-600'
                          }`}
                        >
                          {selectedPin.amenities ? 'Tersafari' : 'Belum Disafari'}
                        </span>
                        {getDistanceLabel(selectedPin) && (
                          <span className="rounded-full bg-crema-50 px-2 py-0.5 font-mono text-[9px] font-semibold text-crema-700">
                            {getDistanceLabel(selectedPin)}
                          </span>
                        )}
                      </div>
                      <h2 className="mt-1 truncate text-sm font-bold text-roast-900">
                        {selectedPin.name}
                      </h2>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-roast-500">
                        <MapPin className="h-3 w-3 shrink-0 text-crema-500" strokeWidth={1.75} />
                        <span className="truncate">
                          {selectedPin.amenities
                            ? `${
                                selectedPin.amenities.has_wifi === false
                                  ? 'Tanpa Wi-Fi'
                                  : selectedPin.amenities.wifi_speed_mbps
                                  ? `${selectedPin.amenities.wifi_speed_mbps} Mbps`
                                  : 'Ada Wi-Fi'
                              } · ${
                                normalizeCrowdDensity(selectedPin.crowd_density) === 'LOW'
                                  ? 'Sepi'
                                  : normalizeCrowdDensity(selectedPin.crowd_density) === 'MODERATE'
                                  ? 'Sedang'
                                  : 'Ramai'
                              } · ${selectedPin.opening_hours || '-'}`
                            : selectedPin.address}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPin(null);
                        setSnap('peek');
                      }}
                      aria-label="Tutup kartu"
                      className="rounded-full bg-canvas-surface p-1.5 text-roast-500"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenDetail(selectedPin)}
                      className="flex-1 rounded-full bg-roast-900 py-2 text-xs font-semibold text-white"
                    >
                      Detail
                    </button>
                    {onOpenReview && (
                      <button
                        type="button"
                        onClick={() => onOpenReview(selectedPin)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-crema-500 py-2 text-xs font-semibold text-white"
                      >
                        <Star className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Ulas</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleShareCafe(selectedPin)}
                      aria-label="Bagikan tempat"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-canvas-border bg-canvas-surface text-roast-800"
                    >
                      {sharedId === selectedPin.id ? (
                        <Check className="h-4 w-4 text-emerald-600" strokeWidth={1.75} />
                      ) : (
                        <Share2 className="h-4 w-4" strokeWidth={1.75} />
                      )}
                    </button>
                    <a
                      href={getGoogleMapsPlaceUrl(selectedPin)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Rute Google Maps"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-canvas-border bg-canvas-surface text-crema-600"
                    >
                      <Navigation className="h-4 w-4" strokeWidth={1.75} />
                    </a>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab('explore')}
                  className="w-full rounded-2xl border border-canvas-border bg-white p-3.5 text-left text-xs text-roast-700 flex items-center justify-between"
                >
                  <span>Lihat semua {cafes.length} tempat dalam daftar</span>
                  <ChevronRight className="h-4 w-4 text-roast-400" strokeWidth={1.75} />
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {/* Tab: Jelajah (Full Scrollable List) */}
      {activeTab === 'explore' && (
        <div
          style={{ paddingBottom: `calc(${NAV_HEIGHT_PX + 20}px + env(safe-area-inset-bottom))` }}
          className="fixed inset-0 z-30 flex flex-col bg-canvas-bg overflow-y-auto px-4 pt-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-roast-900">
                Jelajah Kafe Solo
              </h1>
              <p className="font-mono text-[11px] text-roast-500">
                {cafes.length} tempat cocok
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex items-center gap-1 rounded-full border border-crema-200 bg-crema-50 px-3 py-1.5 text-[11px] font-semibold text-crema-700"
                >
                  <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                  <span>Reset ({activeFilterCount})</span>
                </button>
              )}
              <button
                type="button"
                onClick={onRetry}
                disabled={isRefreshing}
                aria-label="Muat ulang data kafe"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-canvas-border bg-white text-roast-700 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-crema-500' : ''}`}
                  strokeWidth={1.75}
                />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-roast-400"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={filters.search}
                onChange={(e) => onChangeFilters({ ...filters, search: e.target.value })}
                placeholder="Cari nama kafe atau jalan..."
                className="h-11 w-full rounded-full border border-canvas-border bg-white pl-9 pr-8 text-xs focus:border-crema-500 focus:outline-none"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, search: '' })}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-roast-400"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onOpenFilterSheet}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-canvas-border bg-white px-3.5 text-xs font-semibold text-roast-900"
            >
              <Filter className="h-3.5 w-3.5 text-crema-600" strokeWidth={1.75} />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-roast-900 px-1.5 py-0.5 font-mono text-[10px] text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
            {(
              [
                ['relevant', 'Relevan'],
                ...(userLocation ? [['nearest', 'Terdekat'] as [SortMode, string]] : []),
                ['wifi_desc', 'Wi-Fi Tercepat'],
                ['audited_desc', 'Terbaru Dicek'],
              ] as Array<[SortMode, string]>
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => onChangeSortMode(val)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                  sortMode === val
                    ? 'bg-roast-900 text-white'
                    : 'border border-canvas-border bg-white text-roast-700'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {isError && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center text-xs text-rose-800 space-y-2">
              <p className="font-semibold">Gagal memuat daftar kafe.</p>
              <button
                type="button"
                onClick={onRetry}
                className="rounded-full bg-rose-600 px-4 py-1.5 font-semibold text-white"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {!isLoading && !isError && cafes.length === 0 ? (
            <div className="rounded-2xl border border-canvas-border bg-white p-8 text-center space-y-2">
              <Compass className="mx-auto h-8 w-8 text-roast-300" strokeWidth={1.75} />
              <p className="text-sm font-bold text-roast-900">Belum ada tempat yang cocok</p>
              <p className="text-xs text-roast-500">Coba reset filter atau sarankan tempat baru.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {cafes.slice(0, visibleLimit).map(renderCafeListRow)}
              {cafes.length > visibleLimit && (
                <button
                  type="button"
                  onClick={() => setVisibleLimit((n) => n + 24)}
                  className="w-full rounded-full border border-canvas-border bg-white py-2.5 text-xs font-semibold text-roast-800"
                >
                  Muat lebih banyak ({cafes.length - visibleLimit} lagi)
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab: Tersimpan */}
      {activeTab === 'saved' && (
        <div
          style={{ paddingBottom: `calc(${NAV_HEIGHT_PX + 20}px + env(safe-area-inset-bottom))` }}
          className="fixed inset-0 z-30 flex flex-col bg-canvas-bg overflow-y-auto px-4 pt-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-roast-900">
                Tersimpan ({savedCafes.length})
              </h1>
              <p className="text-xs text-roast-500">Daftar kafe yang kamu simpan di perangkat ini.</p>
            </div>
            {savedCafes.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onCopyBookmarksJson}
                  aria-label="Salin JSON tersimpan"
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-canvas-border bg-white px-3 text-[11px] font-semibold text-roast-800"
                >
                  {bookmarkCopied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.75} />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-crema-600" strokeWidth={1.75} />
                  )}
                  <span>{bookmarkCopied ? 'Tersalin' : 'Salin'}</span>
                </button>
                <button
                  type="button"
                  onClick={onDownloadBookmarks}
                  aria-label="Ekspor JSON tersimpan"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-canvas-border bg-white text-crema-600"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            )}
          </div>

          {savedCafes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-canvas-border bg-white p-10 text-center space-y-2.5">
              <Bookmark className="mx-auto h-8 w-8 text-roast-300" strokeWidth={1.75} />
              <p className="text-sm font-bold text-roast-900">Belum ada tempat tersimpan</p>
              <p className="text-xs text-roast-500">
                Ketuk ikon bookmark pada kartu kafe untuk menyimpannya di sini.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('explore')}
                className="mt-1 rounded-full bg-roast-900 px-4 py-2 text-xs font-semibold text-white"
              >
                Cari Kafe
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">{savedCafes.map(renderCafeListRow)}</div>
          )}
        </div>
      )}

      {/* Tab: Lainnya */}
      {activeTab === 'more' && (
        <div
          style={{ paddingBottom: `calc(${NAV_HEIGHT_PX + 20}px + env(safe-area-inset-bottom))` }}
          className="fixed inset-0 z-30 flex flex-col bg-canvas-bg overflow-y-auto px-4 pt-5 space-y-5"
        >
          <div className="flex items-center gap-3 rounded-2xl border border-canvas-border bg-white p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-canvas-border bg-canvas-surface">
              <CafePulseLogoMark className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-base font-bold text-roast-900">
                cafepulse<span className="cafepulse-dot-pulse text-crema-500">.</span>
              </h1>
              <p className="text-xs text-roast-500">
                Direktori kafe &amp; ruang kerja Surakarta
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={onOpenSuggest}
              className="flex w-full items-center justify-between rounded-2xl bg-roast-900 px-4 py-3.5 text-sm font-semibold text-white"
            >
              <span className="inline-flex items-center gap-2.5">
                <PlusCircle className="h-4 w-4 text-crema-300" strokeWidth={1.75} />
                <span>Saranin Tempat Baru</span>
              </span>
              <ChevronRight className="h-4 w-4 text-roast-300" strokeWidth={1.75} />
            </button>
            <a
              href={COMMUNITY_FORM_LINKS.reviews}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-between rounded-2xl border border-canvas-border bg-white px-4 py-3.5 text-sm font-semibold text-roast-900"
            >
              <span className="inline-flex items-center gap-2.5">
                <MessageSquarePlus className="h-4 w-4 text-crema-600" strokeWidth={1.75} />
                <span>Lapor Ulasan &amp; Tes Wi-Fi</span>
              </span>
              <ArrowUpRight className="h-4 w-4 text-roast-400" strokeWidth={1.75} />
            </a>
          </div>

          <nav className="overflow-hidden rounded-2xl border border-canvas-border bg-white divide-y divide-canvas-border text-sm font-medium text-roast-800">
            {[
              { href: '/tentang', label: 'Tentang & Tim CafePulse' },
              { href: '/changelog', label: 'Catatan Pembaruan' },
              { href: '/syarat-ketentuan', label: 'Syarat & Ketentuan' },
              { href: '/privasi', label: 'Privasi' },
              { href: '/developers', label: 'API Publik' },
              { href: '/admin', label: 'Panel Admin' },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-between px-4 py-3.5 active:bg-canvas-surface"
              >
                <span>{item.label}</span>
                <ChevronRight className="h-4 w-4 text-roast-400" strokeWidth={1.75} />
              </Link>
            ))}
          </nav>

          <p className="text-center font-mono text-[10px] text-roast-400">
            Surakarta, Jawa Tengah
          </p>
        </div>
      )}

      {/* Fixed Bottom Navigation Bar (hidden while soft keyboard is open) */}
      {!keyboardOpen && (
      <nav
        aria-label="Navigasi utama mobile"
        style={{ height: `calc(${NAV_HEIGHT_PX}px + env(safe-area-inset-bottom))` }}
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-canvas-border bg-white/98 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors ${
                isActive ? 'text-crema-600' : 'text-roast-500'
              }`}
            >
              <Icon
                className={`h-5 w-5 ${isActive ? 'text-crema-600' : 'text-roast-500'}`}
                strokeWidth={1.75}
              />
              <span>{item.label}</span>
              {typeof item.badge === 'number' && (
                <span className="absolute right-4 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-roast-900 px-1 font-mono text-[9px] font-bold text-white">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
      )}
    </div>
  );
}
