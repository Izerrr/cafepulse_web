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
type SheetSnap = 'peek' | 'mid' | 'full';

const NAV_HEIGHT_PX = 64;
// Sheet container is fixed height (76dvh) and slides via GPU transform: translateY(...) for silky 60fps motion
const SHEET_PEEK_VISIBLE_PX = 252;
const SHEET_HEIGHT_VH = 76;
const SNAP_LABEL_HEIGHT_PX: Record<SheetSnap, number> = {
  peek: SHEET_PEEK_VISIBLE_PX,
  mid: 380,
  full: 540,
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
  const [snap, setSnap] = useState<SheetSnap>('mid');
  const [selectedPin, setSelectedPin] = useState<Cafe | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(24);
  const [sharedId, setSharedId] = useState<number | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const touchStartY = useRef<number | null>(null);
  const [dragDeltaPx, setDragDeltaPx] = useState(0);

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

  // Honest recommendation list from real cafes (audited first, then nearest GPS or fastest Wi-Fi)
  const recommendedCafes = useMemo(() => {
    const pool = cafes.length > 0 ? cafes : allCafes;
    return [...pool]
      .sort((a, b) => {
        const aAudited = a.amenities ? 1 : 0;
        const bAudited = b.amenities ? 1 : 0;
        if (aAudited !== bAudited) return bAudited - aAudited;
        if (userLocation) {
          const da =
            a.latitude != null && a.longitude != null
              ? haversineKm(userLocation, { lat: a.latitude, lng: a.longitude })
              : Number.POSITIVE_INFINITY;
          const db =
            b.latitude != null && b.longitude != null
              ? haversineKm(userLocation, { lat: b.latitude, lng: b.longitude })
              : Number.POSITIVE_INFINITY;
          if (Math.abs(da - db) > 0.2) return da - db;
        }
        const wa =
          a.amenities && a.amenities.has_wifi !== false
            ? a.amenities.wifi_speed_mbps || 0
            : -1;
        const wb =
          b.amenities && b.amenities.has_wifi !== false
            ? b.amenities.wifi_speed_mbps || 0
            : -1;
        return wb - wa;
      })
      .slice(0, 6);
  }, [cafes, allCafes, userLocation]);

  const handleSelectPin = (cafe: Cafe) => {
    setSelectedPin(cafe);
    setSnap('mid');
  };

  const handleFocusRecommended = (cafe: Cafe) => {
    setSelectedPin(cafe);
    setSnap('mid');
  };

  const cycleSnap = () => {
    setSnap((prev) => (prev === 'peek' ? 'mid' : prev === 'mid' ? 'full' : 'peek'));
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
    setDragDeltaPx(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const rawDelta = e.touches[0].clientY - touchStartY.current;
    // Dampened drag feedback (negative = pulling up, positive = pulling down)
    setDragDeltaPx(Math.max(-90, Math.min(180, rawDelta)));
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const deltaUp = touchStartY.current - e.changedTouches[0].clientY;
    touchStartY.current = null;
    setDragDeltaPx(0);
    if (deltaUp > 45) {
      setSnap((prev) => (prev === 'peek' ? 'mid' : 'full'));
    } else if (deltaUp < -45) {
      setSnap((prev) => (prev === 'full' ? 'mid' : 'peek'));
    }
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
      ? SNAP_LABEL_HEIGHT_PX[snap] + (keyboardOpen ? 0 : NAV_HEIGHT_PX)
      : NAV_HEIGHT_PX;

  const sheetTranslateY =
    snap === 'full'
      ? '0px'
      : snap === 'mid'
      ? `calc(${SHEET_HEIGHT_VH}dvh - 380px)`
      : `calc(${SHEET_HEIGHT_VH}dvh - ${SHEET_PEEK_VISIBLE_PX}px)`;

  const isDragging = dragDeltaPx !== 0;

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
        <div
          style={{ paddingTop: 'max(0.875rem, env(safe-area-inset-top))' }}
          className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-col gap-2 px-4"
        >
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

      {/* Map Tab: GPU-accelerated Bottom Sheet above Bottom Navbar */}
      {activeTab === 'map' && (
        <section
          aria-label="Pencarian cepat peta"
          style={{
            bottom: keyboardOpen
              ? '0px'
              : `calc(${NAV_HEIGHT_PX}px + env(safe-area-inset-bottom))`,
            height: `${SHEET_HEIGHT_VH}dvh`,
            transform: `translate3d(0, calc(${sheetTranslateY} + ${dragDeltaPx}px), 0)`,
            transition: isDragging
              ? 'none'
              : 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1), bottom 220ms ease',
            willChange: 'transform',
          }}
          className="fixed inset-x-0 z-30 flex flex-col rounded-t-[30px] border-t border-canvas-border bg-canvas-bg shadow-[0_-14px_40px_rgba(30,23,20,0.12)]"
        >
          {/* Touch Drag Handle + Greeting Header */}
          <div
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onClick={cycleSnap}
            style={{ touchAction: 'none' }}
            className="cursor-pointer px-5 pt-3 pb-2.5 select-none shrink-0"
          >
            <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-roast-200" />
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <h1 className="text-[17px] font-bold leading-snug tracking-tight text-roast-900">
                  Mau ngopi di mana hari ini?
                </h1>
                <p className="font-mono text-[11px] text-roast-500">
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
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-crema-200 bg-crema-50 px-3 py-1.5 text-[11px] font-semibold text-crema-700"
                >
                  <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                  <span>Reset ({activeFilterCount})</span>
                </button>
              )}
            </div>
          </div>

          {/* Search + Filter */}
          <div className="flex items-center gap-2.5 px-5 pb-3 shrink-0">
            <div className="relative flex-1 min-w-0">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-roast-400"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={filters.search}
                onChange={(e) => {
                  onChangeFilters({ ...filters, search: e.target.value });
                  setSelectedPin(null);
                }}
                placeholder="Cari kafe, jalan, atau area..."
                aria-label="Cari kafe"
                className="h-11 w-full rounded-full border border-canvas-border bg-white pl-10 pr-9 text-[13px] text-roast-900 placeholder:text-roast-400 focus:border-crema-500 focus:outline-none"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, search: '' })}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-roast-400"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenFilterSheet}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-canvas-border bg-white px-4 text-xs font-semibold text-roast-900 active:scale-95 transition-transform"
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
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar px-5 pb-3.5 shrink-0">
            {quickChips.map((chip) => {
              const Icon = chip.icon;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.toggle}
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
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

          {/* Scrollable Body: Selected Pin Card + Real Recommendations */}
          <div className="flex-1 overflow-y-auto px-5 pb-6 space-y-4 border-t border-canvas-border pt-3.5">
            {selectedPin && (
              <div className="rounded-2xl border border-crema-200 bg-white p-4 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          selectedPin.amenities
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-canvas-surface text-roast-600'
                        }`}
                      >
                        {selectedPin.amenities ? 'Tersafari' : 'Belum Disafari'}
                      </span>
                      {getDistanceLabel(selectedPin) && (
                        <span className="rounded-full bg-crema-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-crema-700">
                          {getDistanceLabel(selectedPin)}
                        </span>
                      )}
                    </div>
                    <h2 className="truncate text-[15px] font-bold text-roast-900">
                      {selectedPin.name}
                    </h2>
                    <p className="flex items-center gap-1 truncate text-xs text-roast-500">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-crema-500" strokeWidth={1.75} />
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
                    onClick={() => setSelectedPin(null)}
                    aria-label="Tutup kartu"
                    className="rounded-full bg-canvas-surface p-2 text-roast-500"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenDetail(selectedPin)}
                    className="flex-1 rounded-full bg-roast-900 py-2.5 text-xs font-semibold text-white"
                  >
                    Detail
                  </button>
                  {onOpenReview && (
                    <button
                      type="button"
                      onClick={() => onOpenReview(selectedPin)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-crema-500 py-2.5 text-xs font-semibold text-white"
                    >
                      <Star className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Ulas</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleShareCafe(selectedPin)}
                    aria-label="Bagikan tempat"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-canvas-border bg-canvas-surface text-roast-800"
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
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-canvas-border bg-canvas-surface text-crema-600"
                  >
                    <Navigation className="h-4 w-4" strokeWidth={1.75} />
                  </a>
                </div>
              </div>
            )}

            {/* Rekomendasi Horizontal Carousel (real data from DB) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-roast-500 font-mono">
                  {userLocation ? 'Rekomendasi Terdekat' : 'Pilihan Tersafari'}
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('explore')}
                  className="inline-flex items-center gap-0.5 text-xs font-semibold text-crema-600"
                >
                  <span>Lihat semua</span>
                  <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>

              {isLoading ? (
                <div className="flex gap-3 overflow-hidden">
                  {[1, 2].map((n) => (
                    <div
                      key={n}
                      className="h-28 w-[224px] shrink-0 rounded-2xl border border-canvas-border bg-white animate-pulse"
                    />
                  ))}
                </div>
              ) : recommendedCafes.length === 0 ? (
                <div className="rounded-2xl border border-canvas-border bg-white p-4 text-center text-xs text-roast-500">
                  Belum ada tempat yang cocok dengan filter ini.
                </div>
              ) : (
                <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 snap-x snap-mandatory -mx-5 px-5">
                  {recommendedCafes.map((cafe) => {
                    const isAudited = Boolean(cafe.amenities);
                    const dist = getDistanceLabel(cafe);
                    const isSelected = selectedPin?.id === cafe.id;
                    const wifiText = !isAudited
                      ? 'Belum disafari'
                      : cafe.amenities?.has_wifi === false
                      ? 'Tanpa Wi-Fi'
                      : cafe.amenities?.wifi_speed_mbps
                      ? `Wi-Fi ${cafe.amenities.wifi_speed_mbps} Mbps`
                      : 'Ada Wi-Fi';
                    return (
                      <button
                        key={cafe.id}
                        type="button"
                        onClick={() => handleFocusRecommended(cafe)}
                        className={`snap-start w-[224px] shrink-0 rounded-2xl border p-3.5 text-left transition-colors space-y-2 ${
                          isSelected
                            ? 'border-crema-500 bg-crema-50/60'
                            : 'border-canvas-border bg-white active:bg-canvas-surface'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${
                              isAudited
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-canvas-surface text-roast-600'
                            }`}
                          >
                            {isAudited ? 'Tersafari' : 'Terdaftar'}
                          </span>
                          {dist && (
                            <span className="font-mono text-[10px] font-semibold text-crema-600">
                              {dist}
                            </span>
                          )}
                        </div>
                        <div className="space-y-0.5">
                          <h3 className="truncate text-[13px] font-bold text-roast-900">
                            {cafe.name}
                          </h3>
                          <p className="truncate text-[11px] text-roast-500">
                            {cafe.district || cafe.address}
                          </p>
                        </div>
                        <div className="flex items-center justify-between border-t border-canvas-border pt-2 font-mono text-[10px] text-roast-600">
                          <span>{wifiText}</span>
                          <span className="text-crema-600 font-semibold">Lihat</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Extra compact list preview inside Full snap */}
            {snap === 'full' && cafes.length > 0 && (
              <div className="space-y-2.5 pt-1">
                <h2 className="text-xs font-bold uppercase tracking-wider text-roast-500 font-mono">
                  Daftar Tempat ({cafes.length})
                </h2>
                {cafes.slice(0, 8).map(renderCafeListRow)}
                {cafes.length > 8 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('explore')}
                    className="w-full rounded-full border border-canvas-border bg-white py-2.5 text-xs font-semibold text-roast-800"
                  >
                    Buka semua di Jelajah ({cafes.length})
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Tab: Jelajah (Full Scrollable List) */}
      {activeTab === 'explore' && (
        <div
          style={{
            paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
            paddingBottom: `calc(${NAV_HEIGHT_PX + 24}px + env(safe-area-inset-bottom))`,
          }}
          className="fixed inset-0 z-30 flex flex-col bg-canvas-bg overflow-y-auto px-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-roast-900">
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
          style={{
            paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
            paddingBottom: `calc(${NAV_HEIGHT_PX + 24}px + env(safe-area-inset-bottom))`,
          }}
          className="fixed inset-0 z-30 flex flex-col bg-canvas-bg overflow-y-auto px-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-roast-900">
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
          style={{
            paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
            paddingBottom: `calc(${NAV_HEIGHT_PX + 24}px + env(safe-area-inset-bottom))`,
          }}
          className="fixed inset-0 z-30 flex flex-col bg-canvas-bg overflow-y-auto px-5 space-y-5"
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
