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
  History,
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
  Shuffle,
  Smartphone,
  Sparkles,
  Star,
  Trees,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { Cafe, CrowdDensity } from '@/types/cafe';
import { api, getGoogleMapsPlaceUrl, normalizeCrowdDensity } from '@/lib/api';
import { COMMUNITY_FORM_LINKS } from '@/lib/communityLinks';
import { GeoCoords, formatDistanceId, formatMotorEta, haversineKm } from '@/lib/geo';
import CafePulseLogoMark from '@/components/brand/CafePulseLogo';
import {
  ExplorerFilterState,
  INITIAL_EXPLORER_FILTERS,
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

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NAV_HEIGHT_PX = 64;
const RECENT_STORAGE_KEY = 'cafepulse_recent_cafes';
const MAX_RECENT = 4;

// Dynamic viewport-relative sheet heights (zero clipped scroll bottom!)
const SHEET_HEIGHT_CLASS: Record<SheetSnap, string> = {
  peek: 'h-[248px]',
  mid: 'h-[50dvh] min-h-[340px]',
  full: 'h-[82dvh]',
};

const SHEET_OFFSET_ESTIMATE: Record<SheetSnap, number> = {
  peek: 248,
  mid: 380,
  full: 560,
};

function hapticTap(ms = 10) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(ms);
    } catch {
      // ignore unsupported browsers
    }
  }
}

function getWibGreeting(): string {
  const now = new Date();
  const wibHour = (now.getUTCHours() + 7) % 24;
  if (wibHour >= 5 && wibHour < 11) return 'Ngopi pagi di mana?';
  if (wibHour >= 11 && wibHour < 15) return 'Cari tempat nugas siang ini?';
  if (wibHour >= 15 && wibHour < 18) return 'Santai sore di mana?';
  return 'Nongkrong malam ini?';
}

function readRecentIds(): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_STORAGE_KEY) || '[]');
    return Array.isArray(raw) ? raw.map(Number).filter(Number.isFinite).slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

function pushRecentId(id: number): number[] {
  const next = [id, ...readRecentIds().filter((x) => x !== id)].slice(0, MAX_RECENT);
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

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
  const [greeting, setGreeting] = useState('Mau ngopi di mana hari ini?');
  const [recentIds, setRecentIds] = useState<number[]>([]);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [pulseFeedback, setPulseFeedback] = useState<string | null>(null);
  const [pulseBusy, setPulseBusy] = useState(false);

  const sheetBodyRef = useRef<HTMLDivElement | null>(null);
  const touchStartY = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const raf = window.requestAnimationFrame(() => {
      setGreeting(getWibGreeting());
      setRecentIds(readRecentIds());
      setIsOffline(!navigator.onLine);
      setIsStandalone(window.matchMedia('(display-mode: standalone)').matches);
    });
    const syncOnline = () => setIsOffline(!navigator.onLine);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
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

  const getDistanceInfo = (cafe: Cafe): { dist: string; eta: string } | null => {
    if (!userLocation || cafe.latitude == null || cafe.longitude == null) return null;
    const km = haversineKm(userLocation, { lat: cafe.latitude, lng: cafe.longitude });
    const dist = formatDistanceId(km);
    const eta = formatMotorEta(km);
    return dist ? { dist, eta } : null;
  };

  const activeFilterCount = countActiveExplorerFilters(filters);

  const savedCafes = useMemo(
    () => allCafes.filter((c) => bookmarkedIds.includes(c.id)),
    [allCafes, bookmarkedIds]
  );

  const recentCafes = useMemo(() => {
    const map = new Map(allCafes.map((c) => [c.id, c]));
    return recentIds.map((id) => map.get(id)).filter((c): c is Cafe => Boolean(c));
  }, [allCafes, recentIds]);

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

  const scrollSheetTop = () => {
    if (sheetBodyRef.current) {
      sheetBodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openCafeDetailTracked = (cafe: Cafe) => {
    setRecentIds(pushRecentId(cafe.id));
    onOpenDetail(cafe);
  };

  const handleSelectPin = (cafe: Cafe) => {
    setPulseFeedback(null);
    setSelectedPin(cafe);
    setSnap('mid');
    scrollSheetTop();
  };

  const handlePickRandom = () => {
    const pool = cafes.length > 0 ? cafes : allCafes;
    if (pool.length === 0) return;
    const auditedPool = pool.filter((c) => Boolean(c.amenities));
    const source = auditedPool.length > 0 ? auditedPool : pool;
    const candidates =
      source.length > 1 && selectedPin
        ? source.filter((c) => c.id !== selectedPin.id)
        : source;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    if (!picked) return;
    hapticTap(14);
    setPulseFeedback(null);
    setSelectedPin(picked);
    setSnap('mid');
    scrollSheetTop();
  };

  const handleQuickPulse = async (cafeId: number, status: CrowdDensity) => {
    if (pulseBusy) return;
    setPulseBusy(true);
    setPulseFeedback(null);
    hapticTap(10);
    try {
      await api.submitCrowdPulse(cafeId, status);
      const label = status === 'LOW' ? 'Sepi' : status === 'MODERATE' ? 'Sedang' : 'Ramai';
      setPulseFeedback(`Tercatat: ${label}`);
      window.setTimeout(() => setPulseFeedback(null), 2600);
    } catch (err) {
      setPulseFeedback(
        err instanceof Error ? err.message : 'Belum bisa mengirim laporan.'
      );
      window.setTimeout(() => setPulseFeedback(null), 3200);
    } finally {
      setPulseBusy(false);
    }
  };

  const handleShareCafe = async (cafe: Cafe) => {
    const deepUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/?cafe=${cafe.id}`
        : getGoogleMapsPlaceUrl(cafe);
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${cafe.name} — cafepulse.`,
          text: `${cafe.name} (${cafe.district || 'Surakarta'})`,
          url: deepUrl,
        });
      } else {
        await navigator.clipboard.writeText(`${cafe.name} — ${deepUrl}`);
      }
      hapticTap(8);
      setSharedId(cafe.id);
      window.setTimeout(() => setSharedId((prev) => (prev === cafe.id ? null : prev)), 2000);
    } catch {
      // cancelled share
    }
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const res = await installPrompt.userChoice;
    if (res.outcome === 'accepted') {
      setInstallPrompt(null);
      setIsStandalone(true);
    }
  };

  const cycleSnap = () => {
    setSnap((prev) => (prev === 'peek' ? 'mid' : prev === 'mid' ? 'full' : 'peek'));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const deltaUp = touchStartY.current - e.changedTouches[0].clientY;
    touchStartY.current = null;
    if (deltaUp > 42) {
      setSnap((prev) => (prev === 'peek' ? 'mid' : 'full'));
    } else if (deltaUp < -42) {
      setSnap((prev) => (prev === 'full' ? 'mid' : 'peek'));
    }
  };

  const isFocusPresetActive =
    filters.noiseLevel === 'QUIET' &&
    filters.wifiMode === 'FAST_50' &&
    filters.plugPlenty;

  const scenarios = [
    {
      key: 'focus',
      label: 'Fokus Nugas',
      icon: Sparkles,
      active: isFocusPresetActive,
      onClick: () => {
        hapticTap(8);
        onChangeFilters(
          isFocusPresetActive
            ? { ...filters, noiseLevel: 'ALL', wifiMode: 'ALL', plugPlenty: false }
            : { ...INITIAL_EXPLORER_FILTERS, noiseLevel: 'QUIET', wifiMode: 'FAST_50', plugPlenty: true }
        );
      },
    },
    {
      key: 'open',
      label: 'Buka Sekarang',
      icon: Clock,
      active: filters.openNow,
      onClick: () => {
        hapticTap(8);
        onChangeFilters({ ...filters, openNow: !filters.openNow });
      },
    },
    {
      key: 'night',
      label: 'Nongkrong Malam',
      icon: Moon,
      active: filters.lateNight,
      onClick: () => {
        hapticTap(8);
        onChangeFilters({ ...filters, lateNight: !filters.lateNight });
      },
    },
    {
      key: 'quiet',
      label: 'Tenang',
      icon: Trees,
      active: filters.noiseLevel === 'QUIET' && !isFocusPresetActive,
      onClick: () => {
        hapticTap(8);
        onChangeFilters({
          ...filters,
          noiseLevel: filters.noiseLevel === 'QUIET' ? 'ALL' : 'QUIET',
        });
      },
    },
    {
      key: 'wifi',
      label: 'Wi-Fi Cepat',
      icon: Wifi,
      active: filters.wifiMode === 'FAST_50' && !isFocusPresetActive,
      onClick: () => {
        hapticTap(8);
        onChangeFilters({
          ...filters,
          wifiMode: filters.wifiMode === 'FAST_50' ? 'ALL' : 'FAST_50',
        });
      },
    },
    {
      key: 'plug',
      label: 'Colokan',
      icon: Plug,
      active: filters.plugPlenty && !isFocusPresetActive,
      onClick: () => {
        hapticTap(8);
        onChangeFilters({ ...filters, plugPlenty: !filters.plugPlenty });
      },
    },
  ];

  const renderCafeListRow = (cafe: Cafe) => {
    const saved = isBookmarked(cafe.id);
    const isAudited = Boolean(cafe.amenities);
    const distInfo = getDistanceInfo(cafe);
    return (
      <div
        key={cafe.id}
        className="flex items-center justify-between gap-2 rounded-2xl border border-canvas-border bg-white p-2.5 pl-4"
      >
        <button
          type="button"
          onClick={() => openCafeDetailTracked(cafe)}
          className="min-w-0 flex-1 space-y-0.5 py-1 text-left"
        >
          <div className="flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${
                isAudited ? 'bg-emerald-500' : 'bg-roast-300'
              }`}
            />
            <span className="truncate text-[13px] font-bold text-roast-900">
              {cafe.name}
            </span>
          </div>
          <p className="truncate text-xs text-roast-500">
            {cafe.district || cafe.address}
          </p>
          <p className="font-mono text-[11px] text-roast-500">
            {isAudited
              ? cafe.amenities?.has_wifi === false
                ? 'Tanpa Wi-Fi'
                : cafe.amenities?.wifi_speed_mbps
                ? `Wi-Fi ${cafe.amenities.wifi_speed_mbps} Mbps`
                : 'Tersafari'
              : 'Belum disafari'}
            {distInfo ? ` · ${distInfo.eta} (${distInfo.dist})` : ''}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            hapticTap(8);
            onToggleBookmark(cafe.id);
          }}
          aria-label={saved ? 'Hapus dari tersimpan' : 'Simpan kafe'}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-canvas-border bg-canvas-surface text-roast-700"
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

  const hasSearchQuery = filters.search.trim().length > 0;
  const currentMapSheetOffset =
    activeTab === 'map'
      ? SHEET_OFFSET_ESTIMATE[snap] + (keyboardOpen ? 0 : NAV_HEIGHT_PX)
      : NAV_HEIGHT_PX;

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-canvas-bg text-roast-900">
      <MobileSplashScreen />

      {/* Full-viewport interactive map */}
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
          controlsHidden={activeTab !== 'map' || keyboardOpen || snap === 'full'}
        />
      </div>

      {/* Map Tab: Floating Top Brand Pill */}
      {activeTab === 'map' && (
        <div
          style={{ paddingTop: 'max(0.875rem, env(safe-area-inset-top))' }}
          className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-col gap-2 px-4"
        >
          <div className="mx-auto flex w-full max-w-xl items-center justify-between gap-2">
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
              onClick={() => {
                hapticTap(8);
                setActiveTab('explore');
              }}
              className="pointer-events-auto inline-flex h-11 items-center gap-1.5 rounded-full border border-canvas-border bg-white/95 px-3.5 text-xs font-semibold text-roast-800 shadow-md backdrop-blur-md active:scale-95 transition-transform"
            >
              <Compass className="h-4 w-4 text-crema-600" strokeWidth={1.75} />
              <span>{cafes.length} tempat</span>
            </button>
          </div>

          {isOffline && (
            <div className="pointer-events-auto mx-auto inline-flex items-center gap-1.5 rounded-full border border-roast-200 bg-roast-900/95 px-3.5 py-1.5 text-[11px] font-medium text-white shadow-sm">
              <WifiOff className="h-3.5 w-3.5 text-crema-300" strokeWidth={1.75} />
              <span>Sedang offline — menampilkan data terakhir</span>
            </div>
          )}

          {maintenanceBanner && (
            <div className="pointer-events-auto mx-auto w-full max-w-xl rounded-2xl border border-amber-300 bg-amber-50/95 px-3.5 py-2 text-[11px] font-medium text-amber-900 shadow-sm">
              {maintenanceBanner}
            </div>
          )}
        </div>
      )}

      {/* Map Tab: Accessible Bottom Sheet with proper inner scroll clearance */}
      {activeTab === 'map' && (
        <section
          aria-label="Pencarian cepat peta"
          style={{
            bottom: keyboardOpen
              ? '0px'
              : `calc(${NAV_HEIGHT_PX}px + env(safe-area-inset-bottom))`,
          }}
          className={`fixed inset-x-0 z-30 mx-auto flex w-full max-w-xl flex-col rounded-t-[30px] border-t border-canvas-border bg-canvas-bg shadow-[0_-14px_40px_rgba(30,23,20,0.12)] transition-[height,bottom] duration-300 ease-out overscroll-contain ${SHEET_HEIGHT_CLASS[snap]}`}
        >
          {/* Accessible Drag Handle */}
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            style={{ touchAction: 'none' }}
            className="px-5 pt-2.5 pb-2 shrink-0"
          >
            <button
              type="button"
              onClick={cycleSnap}
              aria-expanded={snap !== 'peek'}
              aria-label={
                snap === 'full' ? 'Kecilkan panel peta' : 'Perluas panel pencarian kafe'
              }
              className="mx-auto mb-2.5 flex h-5 w-16 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-crema-500"
            >
              <span className="h-1.5 w-11 rounded-full bg-roast-200" />
            </button>

            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-0.5">
                <h1 className="text-[17px] font-bold leading-snug tracking-tight text-roast-900">
                  {greeting}
                </h1>
                <p className="font-mono text-[11px] text-roast-500">
                  {isLoading
                    ? 'Memuat daftar Solo...'
                    : `${auditedCount} disafari · ${totalCafes} terdaftar`}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handlePickRandom}
                  disabled={allCafes.length === 0}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-crema-200 bg-crema-50 px-3 text-[11px] font-semibold text-crema-700 active:scale-95 disabled:opacity-50"
                >
                  <Shuffle className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Pilihkan</span>
                </button>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap(8);
                      onResetFilters();
                    }}
                    aria-label={`Reset ${activeFilterCount} filter`}
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-canvas-border bg-white px-2.5 text-[11px] font-semibold text-roast-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>{activeFilterCount}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Search + Filter (text-base = 16px prevents iOS Safari auto-zoom!) */}
          <div className="flex items-center gap-2.5 px-5 pb-3 shrink-0">
            <div className="relative flex-1 min-w-0">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-roast-500"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={filters.search}
                onFocus={() => {
                  if (snap === 'peek') setSnap('mid');
                }}
                onChange={(e) => {
                  onChangeFilters({ ...filters, search: e.target.value });
                  setSelectedPin(null);
                  if (e.target.value.trim() && snap === 'peek') setSnap('mid');
                }}
                placeholder="Cari kafe, jalan, atau area..."
                aria-label="Cari kafe"
                className="h-11 w-full rounded-full border border-canvas-border bg-white pl-10 pr-10 text-base text-roast-900 placeholder:text-roast-400 focus:border-crema-500 focus:outline-none"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, search: '' })}
                  aria-label="Hapus pencarian"
                  className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-roast-500"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenFilterSheet}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-canvas-border bg-white px-4 text-xs font-semibold text-roast-900 active:scale-95"
            >
              <Filter className="h-3.5 w-3.5 text-crema-600" strokeWidth={1.75} />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-roast-900 px-1.5 py-0.5 font-mono text-[11px] text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* 1-tap Scenario & Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar px-5 pb-3 shrink-0">
            {scenarios.map((chip) => {
              const Icon = chip.icon;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onClick}
                  className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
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

          {/* Scrollable Body (overscroll-contain traps scroll inside sheet!) */}
          <div
            ref={sheetBodyRef}
            className="flex-1 overflow-y-auto overscroll-contain border-t border-canvas-border px-5 pt-3.5 pb-6 space-y-4"
          >
            {/* Selected Pin Preview + 1-Tap CrowdPulse Check-In */}
            {selectedPin && (
              <div className="rounded-2xl border border-crema-200 bg-white p-4 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${
                          selectedPin.amenities
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-canvas-surface text-roast-600'
                        }`}
                      >
                        {selectedPin.amenities ? 'Tersafari' : 'Belum Disafari'}
                      </span>
                      {getDistanceInfo(selectedPin) && (
                        <span className="rounded-full bg-crema-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-crema-700">
                          {getDistanceInfo(selectedPin)!.eta} · {getDistanceInfo(selectedPin)!.dist}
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
                    aria-label="Tutup pratinjau kafe"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-canvas-surface text-roast-600"
                  >
                    <X className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>

                {/* 1-Tap CrowdPulse Check-In */}
                <div className="rounded-xl border border-canvas-border bg-canvas-surface p-2.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-roast-700">
                      Rame gak sekarang?
                    </span>
                    {pulseFeedback && (
                      <span className="font-mono font-semibold text-emerald-700">
                        {pulseFeedback}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['LOW', 'Sepi'],
                        ['MODERATE', 'Sedang'],
                        ['FULL', 'Ramai'],
                      ] as Array<[CrowdDensity, string]>
                    ).map(([code, lbl]) => (
                      <button
                        key={code}
                        type="button"
                        disabled={pulseBusy}
                        onClick={() => void handleQuickPulse(selectedPin.id, code)}
                        className="h-9 rounded-full border border-canvas-border bg-white text-xs font-semibold text-roast-800 active:scale-95 disabled:opacity-50"
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openCafeDetailTracked(selectedPin)}
                    className="h-11 flex-1 rounded-full bg-roast-900 text-xs font-semibold text-white"
                  >
                    Detail
                  </button>
                  {onOpenReview && (
                    <button
                      type="button"
                      onClick={() => onOpenReview(selectedPin)}
                      className="inline-flex h-11 flex-1 items-center justify-center gap-1 rounded-full bg-crema-500 text-xs font-semibold text-white"
                    >
                      <Star className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Ulas</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleShareCafe(selectedPin)}
                    aria-label="Bagikan tempat"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-canvas-border bg-canvas-surface text-roast-800"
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
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-canvas-border bg-canvas-surface text-crema-600"
                  >
                    <Navigation className="h-4 w-4" strokeWidth={1.75} />
                  </a>
                </div>
              </div>
            )}

            {/* Inline Live Search Results inside Map Tab */}
            {hasSearchQuery ? (
              <div className="space-y-2.5">
                <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-roast-500">
                  Hasil Pencarian ({cafes.length})
                </h2>
                {cafes.length === 0 ? (
                  <div className="rounded-2xl border border-canvas-border bg-white p-5 text-center text-xs text-roast-500">
                    Tidak ditemukan untuk &ldquo;{filters.search}&rdquo;.
                  </div>
                ) : (
                  cafes.slice(0, 12).map(renderCafeListRow)
                )}
              </div>
            ) : (
              /* Rekomendasi Carousel */
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-roast-500">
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
                        className="h-28 w-[228px] shrink-0 rounded-2xl border border-canvas-border bg-white animate-pulse"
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
                      const distInfo = getDistanceInfo(cafe);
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
                          onClick={() => {
                            hapticTap(6);
                            setSelectedPin(cafe);
                            setSnap('mid');
                            scrollSheetTop();
                          }}
                          className={`snap-start w-[228px] shrink-0 rounded-2xl border p-3.5 text-left transition-colors space-y-2 ${
                            isSelected
                              ? 'border-crema-500 bg-crema-50/60'
                              : 'border-canvas-border bg-white active:bg-canvas-surface'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                isAudited
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : 'bg-canvas-surface text-roast-600'
                              }`}
                            >
                              {isAudited ? 'Tersafari' : 'Terdaftar'}
                            </span>
                            {distInfo && (
                              <span className="font-mono text-[11px] font-semibold text-crema-700">
                                {distInfo.eta}
                              </span>
                            )}
                          </div>
                          <div className="space-y-0.5">
                            <h3 className="truncate text-[13px] font-bold text-roast-900">
                              {cafe.name}
                            </h3>
                            <p className="truncate text-xs text-roast-500">
                              {cafe.district || cafe.address}
                              {distInfo ? ` · ${distInfo.dist}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center justify-between border-t border-canvas-border pt-2 font-mono text-[11px] text-roast-600">
                            <span>{wifiText}</span>
                            <span className="font-semibold text-crema-600">Lihat</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {snap === 'full' && !hasSearchQuery && cafes.length > 0 && (
              <div className="space-y-2.5 pt-1">
                <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-roast-500">
                  Daftar Tempat ({cafes.length})
                </h2>
                {cafes.slice(0, 8).map(renderCafeListRow)}
                {cafes.length > 8 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('explore')}
                    className="h-11 w-full rounded-full border border-canvas-border bg-white text-xs font-semibold text-roast-800"
                  >
                    Buka semua di Jelajah ({cafes.length})
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Tab: Jelajah */}
      {activeTab === 'explore' && (
        <div
          style={{
            paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
            paddingBottom: `calc(${NAV_HEIGHT_PX + 24}px + env(safe-area-inset-bottom))`,
          }}
          className="fixed inset-0 z-30 bg-canvas-bg overflow-y-auto overscroll-contain px-5"
        >
          <div className="mx-auto w-full max-w-xl space-y-4">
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
                    className="inline-flex h-10 items-center gap-1 rounded-full border border-crema-200 bg-crema-50 px-3 text-[11px] font-semibold text-crema-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Reset ({activeFilterCount})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRetry}
                  disabled={isRefreshing}
                  aria-label="Muat ulang data kafe"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-canvas-border bg-white text-roast-700 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-crema-500' : ''}`}
                    strokeWidth={1.75}
                  />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-roast-500"
                  strokeWidth={1.75}
                />
                <input
                  type="search"
                  value={filters.search}
                  onChange={(e) => onChangeFilters({ ...filters, search: e.target.value })}
                  placeholder="Cari nama kafe atau jalan..."
                  aria-label="Cari nama kafe"
                  className="h-11 w-full rounded-full border border-canvas-border bg-white pl-10 pr-10 text-base focus:border-crema-500 focus:outline-none"
                />
                {filters.search && (
                  <button
                    type="button"
                    onClick={() => onChangeFilters({ ...filters, search: '' })}
                    aria-label="Hapus pencarian"
                    className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-roast-500"
                  >
                    <X className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={onOpenFilterSheet}
                className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-canvas-border bg-white px-4 text-xs font-semibold text-roast-900"
              >
                <Filter className="h-3.5 w-3.5 text-crema-600" strokeWidth={1.75} />
                <span>Filter</span>
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-roast-900 px-1.5 py-0.5 font-mono text-[11px] text-white">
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
                  onClick={() => {
                    hapticTap(6);
                    onChangeSortMode(val);
                  }}
                  className={`h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold ${
                    sortMode === val
                      ? 'bg-roast-900 text-white'
                      : 'border border-canvas-border bg-white text-roast-700'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {/* Recently Viewed Strip (localStorage, max 4) */}
            {!hasSearchQuery && recentCafes.length > 0 && (
              <div className="space-y-2">
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-roast-500">
                  <History className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Baru Dilihat</span>
                </p>
                <div className="flex gap-2 overflow-x-auto no-scrollbar">
                  {recentCafes.map((cafe) => (
                    <button
                      key={cafe.id}
                      type="button"
                      onClick={() => openCafeDetailTracked(cafe)}
                      className="h-9 shrink-0 rounded-full border border-canvas-border bg-white px-3.5 text-xs font-semibold text-roast-800 active:bg-canvas-surface"
                    >
                      {cafe.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isError && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center text-xs text-rose-800 space-y-2">
                <p className="font-semibold">Gagal memuat daftar kafe.</p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="h-10 rounded-full bg-rose-600 px-5 font-semibold text-white"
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
                    className="h-11 w-full rounded-full border border-canvas-border bg-white text-xs font-semibold text-roast-800"
                  >
                    Muat lebih banyak ({cafes.length - visibleLimit} lagi)
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Tersimpan */}
      {activeTab === 'saved' && (
        <div
          style={{
            paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
            paddingBottom: `calc(${NAV_HEIGHT_PX + 24}px + env(safe-area-inset-bottom))`,
          }}
          className="fixed inset-0 z-30 bg-canvas-bg overflow-y-auto overscroll-contain px-5"
        >
          <div className="mx-auto w-full max-w-xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-roast-900">
                  Tersimpan ({savedCafes.length})
                </h1>
                <p className="text-xs text-roast-500">
                  Daftar kafe yang kamu simpan di perangkat ini.
                </p>
              </div>
              {savedCafes.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onCopyBookmarksJson}
                    aria-label="Salin JSON tersimpan"
                    className="inline-flex h-10 items-center gap-1 rounded-full border border-canvas-border bg-white px-3 text-xs font-semibold text-roast-800"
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
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-canvas-border bg-white text-crema-600"
                  >
                    <Download className="h-4 w-4" strokeWidth={1.75} />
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
                  className="mt-1 h-11 rounded-full bg-roast-900 px-5 text-xs font-semibold text-white"
                >
                  Cari Kafe
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">{savedCafes.map(renderCafeListRow)}</div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Lainnya */}
      {activeTab === 'more' && (
        <div
          style={{
            paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
            paddingBottom: `calc(${NAV_HEIGHT_PX + 24}px + env(safe-area-inset-bottom))`,
          }}
          className="fixed inset-0 z-30 bg-canvas-bg overflow-y-auto overscroll-contain px-5"
        >
          <div className="mx-auto w-full max-w-xl space-y-5">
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

            {/* Polite Install PWA Card */}
            {!isStandalone && (
              <div className="rounded-2xl border border-crema-200 bg-crema-50/70 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-roast-900">
                  <Smartphone className="h-4 w-4 text-crema-600" strokeWidth={1.75} />
                  <span>Pasang cafepulse. di Layar Utama</span>
                </div>
                {installPrompt ? (
                  <button
                    type="button"
                    onClick={() => void handleInstallPwa()}
                    className="h-11 w-full rounded-full bg-crema-500 text-xs font-semibold text-white hover:bg-crema-600"
                  >
                    Pasang Sekarang
                  </button>
                ) : (
                  <p className="text-xs leading-relaxed text-roast-600">
                    Di Chrome/Safari, buka menu Bagikan atau titik tiga lalu pilih{' '}
                    <strong>Tambahkan ke Layar Utama</strong> agar bisa dibuka seperti aplikasi.
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <button
                type="button"
                onClick={onOpenSuggest}
                className="flex h-12 w-full items-center justify-between rounded-2xl bg-roast-900 px-4 text-sm font-semibold text-white"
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
                className="flex h-12 w-full items-center justify-between rounded-2xl border border-canvas-border bg-white px-4 text-sm font-semibold text-roast-900"
              >
                <span className="inline-flex items-center gap-2.5">
                  <MessageSquarePlus className="h-4 w-4 text-crema-600" strokeWidth={1.75} />
                  <span>Lapor Ulasan &amp; Tes Wi-Fi</span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-roast-500" strokeWidth={1.75} />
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
                  className="flex h-12 items-center justify-between px-4 active:bg-canvas-surface"
                >
                  <span>{item.label}</span>
                  <ChevronRight className="h-4 w-4 text-roast-500" strokeWidth={1.75} />
                </Link>
              ))}
            </nav>

            <p className="text-center font-mono text-[11px] text-roast-500">
              Surakarta, Jawa Tengah
            </p>
          </div>
        </div>
      )}

      {/* Fixed Bottom Navigation Bar (centered max-w-xl for tablet elegance!) */}
      {!keyboardOpen && (
        <nav
          aria-label="Navigasi utama mobile"
          style={{ height: `calc(${NAV_HEIGHT_PX}px + env(safe-area-inset-bottom))` }}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-canvas-border bg-white/98 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
        >
          <div className="mx-auto grid h-full w-full max-w-xl grid-cols-4">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    hapticTap(6);
                    setActiveTab(item.id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                    isActive ? 'text-crema-600' : 'text-roast-500'
                  }`}
                >
                  <span className="relative inline-flex">
                    <Icon
                      className={`h-5 w-5 ${isActive ? 'text-crema-600' : 'text-roast-500'}`}
                      strokeWidth={1.75}
                    />
                    {typeof item.badge === 'number' && (
                      <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-roast-900 px-1 font-mono text-[10px] font-bold text-white">
                        {item.badge}
                      </span>
                    )}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
