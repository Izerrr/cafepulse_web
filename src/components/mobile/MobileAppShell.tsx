'use client';

import React, { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Bookmark,
  Clock,
  Compass,
  Filter,
  MapPin,
  Menu,
  Moon,
  Navigation,
  Plug,
  Search,
  Star,
  Trees,
  Wifi,
  X,
} from 'lucide-react';
import { Cafe } from '@/types/cafe';
import { getGoogleMapsPlaceUrl, normalizeCrowdDensity } from '@/lib/api';
import { COMMUNITY_FORM_LINKS } from '@/lib/communityLinks';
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

type SheetSnap = 'peek' | 'half' | 'full';

const SNAP_OFFSET_PX: Record<SheetSnap, number> = {
  peek: 228,
  half: 390,
  full: 600,
};

interface MobileAppShellProps {
  cafes: Cafe[];
  totalCafes: number;
  auditedCount: number;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  filters: ExplorerFilterState;
  onChangeFilters: (next: ExplorerFilterState) => void;
  onResetFilters: () => void;
  onOpenFilterSheet: () => void;
  onOpenDetail: (cafe: Cafe) => void;
  onOpenReview?: (cafe: Cafe) => void;
  onOpenSuggest: () => void;
  totalBookmarks: number;
  isBookmarked: (id: number) => boolean;
  onToggleBookmark: (id: number) => void;
}

export default function MobileAppShell({
  cafes,
  totalCafes,
  auditedCount,
  isLoading,
  isError,
  onRetry,
  filters,
  onChangeFilters,
  onResetFilters,
  onOpenFilterSheet,
  onOpenDetail,
  onOpenReview,
  onOpenSuggest,
  totalBookmarks,
  isBookmarked,
  onToggleBookmark,
}: MobileAppShellProps) {
  const [snap, setSnap] = useState<SheetSnap>('peek');
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedPin, setSelectedPin] = useState<Cafe | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(20);
  const touchStartY = useRef<number | null>(null);

  const activeFilterCount = countActiveExplorerFilters(filters);

  const handleSelectPin = (cafe: Cafe) => {
    setSelectedPin(cafe);
    setSnap('half');
  };

  const cycleSnap = () => {
    setSnap((prev) => (prev === 'peek' ? 'half' : prev === 'half' ? 'full' : 'peek'));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const deltaY = touchStartY.current - e.changedTouches[0].clientY;
    touchStartY.current = null;
    if (deltaY > 40) {
      setSnap((prev) => (prev === 'peek' ? 'half' : 'full'));
    } else if (deltaY < -40) {
      setSnap((prev) => (prev === 'full' ? 'half' : 'peek'));
    }
  };

  const sheetHeightClass =
    snap === 'peek'
      ? 'h-[228px]'
      : snap === 'half'
      ? 'h-[54dvh] min-h-[340px]'
      : 'h-[85dvh]';

  const visibleCafes = cafes.slice(0, visibleLimit);

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-canvas-surface text-roast-900">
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
          sheetOffsetPx={SNAP_OFFSET_PX[snap]}
        />
      </div>

      {/* Floating Top Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-3.5 pt-3.5">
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

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onChangeFilters({ ...filters, bookmarksOnly: !filters.bookmarksOnly });
              setSelectedPin(null);
              setSnap('half');
            }}
            aria-label="Filter kafe tersimpan"
            className={`relative flex h-11 w-11 items-center justify-center rounded-full border shadow-md backdrop-blur-md transition-colors ${
              filters.bookmarksOnly
                ? 'border-crema-500 bg-crema-500 text-white'
                : 'border-canvas-border bg-white/95 text-roast-800'
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${filters.bookmarksOnly ? 'fill-white' : ''}`}
              strokeWidth={1.75}
            />
            {totalBookmarks > 0 && !filters.bookmarksOnly && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-roast-900 px-1 font-mono text-[9px] font-bold text-white">
                {totalBookmarks}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Buka menu navigasi"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-canvas-border bg-white/95 text-roast-900 shadow-md backdrop-blur-md active:scale-95 transition-transform"
          >
            <Menu className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </header>

      {/* Bottom Sheet ("Mau ngopi di mana hari ini?") */}
      <section
        aria-label="Pencarian dan daftar kafe"
        className={`fixed inset-x-0 bottom-0 z-30 flex flex-col rounded-t-[28px] border-t border-canvas-border bg-canvas-bg shadow-[0_-14px_36px_rgba(30,23,20,0.12)] transition-[height] duration-300 ease-out pb-[env(safe-area-inset-bottom)] ${sheetHeightClass}`}
      >
        {/* Drag Handle + Greeting */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onClick={cycleSnap}
          className="cursor-pointer px-4 pt-2.5 pb-2 select-none"
        >
          <div className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-roast-200" />
          <div className="flex items-end justify-between gap-2">
            <div>
              <h1 className="text-base font-bold tracking-tight text-roast-900">
                Mau ngopi di mana hari ini?
              </h1>
              <p className="font-mono text-[10px] text-roast-500">
                {isLoading
                  ? 'Memuat daftar Solo...'
                  : `${cafes.length} ditampilkan · ${auditedCount}/${totalCafes} disafari`}
              </p>
            </div>
            {snap === 'peek' && (
              <span className="font-mono text-[10px] font-semibold text-crema-600">
                Geser atas
              </span>
            )}
          </div>
        </div>

        {/* Search + Filter Trigger */}
        <div className="flex items-center gap-2 px-4 pb-2.5">
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-roast-400"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={filters.search}
              onFocus={() => {
                if (snap === 'peek') setSnap('half');
              }}
              onChange={(e) => {
                onChangeFilters({ ...filters, search: e.target.value });
                setSelectedPin(null);
              }}
              placeholder="Cari kafe atau area Solo..."
              aria-label="Cari kafe"
              className="h-11 w-full rounded-full border border-canvas-border bg-white pl-9 pr-8 text-xs text-roast-900 placeholder:text-roast-400 focus:border-crema-500 focus:outline-none"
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
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-canvas-border bg-white px-3.5 text-xs font-semibold text-roast-900 active:scale-95"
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

        {/* Quick 1-Tap Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar px-4 pb-3 shrink-0">
          {[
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
              label: 'Banyak Colokan',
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
          ].map((chip) => {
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

        {/* Scrollable Sheet Body */}
        {snap !== 'peek' && (
          <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-3 border-t border-canvas-border pt-3">
            {isError && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-center text-xs text-rose-800 space-y-2">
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

            {/* Selected Pin Preview Card */}
            {selectedPin && (
              <div className="rounded-2xl border border-crema-200 bg-white p-4 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        selectedPin.amenities
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-canvas-surface text-roast-600'
                      }`}
                    >
                      {selectedPin.amenities ? 'Tersafari' : 'Belum Disafari'}
                    </span>
                    <h2 className="mt-1 text-sm font-bold text-roast-900">
                      {selectedPin.name}
                    </h2>
                    <p className="mt-0.5 flex items-start gap-1 text-[11px] text-roast-600">
                      <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-crema-500" strokeWidth={1.75} />
                      <span>{selectedPin.address}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPin(null)}
                    aria-label="Tutup pratinjau kafe"
                    className="rounded-full bg-canvas-surface p-1.5 text-roast-500"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>

                {selectedPin.amenities ? (
                  <div className="grid grid-cols-3 gap-2 text-center font-mono text-[10px]">
                    <div className="rounded-xl bg-canvas-surface p-2">
                      <span className="block text-roast-400">WI-FI</span>
                      <span className="font-bold text-roast-900">
                        {selectedPin.amenities.has_wifi === false
                          ? 'Tidak ada'
                          : selectedPin.amenities.wifi_speed_mbps
                          ? `${selectedPin.amenities.wifi_speed_mbps} Mbps`
                          : 'Ada'}
                      </span>
                    </div>
                    <div className="rounded-xl bg-canvas-surface p-2">
                      <span className="block text-roast-400">SUASANA</span>
                      <span className="font-bold text-roast-900">
                        {normalizeCrowdDensity(selectedPin.crowd_density) === 'LOW'
                          ? 'Sepi'
                          : normalizeCrowdDensity(selectedPin.crowd_density) === 'MODERATE'
                          ? 'Sedang'
                          : 'Ramai'}
                      </span>
                    </div>
                    <div className="rounded-xl bg-canvas-surface p-2">
                      <span className="block text-roast-400">JAM</span>
                      <span className="font-bold text-roast-900 truncate block">
                        {selectedPin.opening_hours || '-'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-canvas-border bg-canvas-surface px-3 py-2 text-[11px] text-roast-600">
                    Baru tersedia alamat dan titik peta. Bantu lengkapi lewat tombol ulasan ya.
                  </p>
                )}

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
                  <a
                    href={getGoogleMapsPlaceUrl(selectedPin)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Rute Google Maps"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-canvas-border bg-canvas-surface text-roast-900"
                  >
                    <Navigation className="h-4 w-4 text-crema-600" strokeWidth={1.75} />
                  </a>
                </div>
              </div>
            )}

            {/* Filtered List */}
            {!isLoading && !isError && cafes.length === 0 && (
              <div className="rounded-2xl border border-canvas-border bg-white p-6 text-center space-y-2">
                <Compass className="mx-auto h-7 w-7 text-roast-300" strokeWidth={1.75} />
                <p className="text-xs font-bold text-roast-900">
                  Belum ada tempat yang cocok.
                </p>
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="rounded-full border border-canvas-border px-4 py-1.5 text-xs font-semibold text-roast-800"
                >
                  Reset Filter
                </button>
              </div>
            )}

            {visibleCafes.map((cafe) => {
              const saved = isBookmarked(cafe.id);
              const isAudited = Boolean(cafe.amenities);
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
                      <h3 className="truncate text-xs font-bold text-roast-900">
                        {cafe.name}
                      </h3>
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
            })}

            {cafes.length > visibleLimit && (
              <button
                type="button"
                onClick={() => setVisibleLimit((n) => n + 20)}
                className="w-full rounded-full border border-canvas-border bg-white py-2.5 text-xs font-semibold text-roast-800"
              >
                Muat lebih banyak ({cafes.length - visibleLimit} lagi)
              </button>
            )}
          </div>
        )}
      </section>

      {/* Mobile Navigation Drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-roast-950/45 backdrop-blur-xs"
          onClick={() => setMenuOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-72 max-w-[82vw] flex-col justify-between bg-canvas-bg p-5 shadow-2xl"
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-canvas-border pb-3">
                <div className="flex items-center gap-2">
                  <CafePulseLogoMark className="h-5 w-5" />
                  <span className="text-sm font-bold text-roast-900">
                    cafepulse<span className="text-crema-500">.</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Tutup menu"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-canvas-border bg-white text-roast-700"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>

              <nav className="flex flex-col gap-1 text-sm font-semibold text-roast-800">
                <Link
                  href="/tentang"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 hover:bg-canvas-surface"
                >
                  Tentang &amp; Tim
                </Link>
                <Link
                  href="/changelog"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 hover:bg-canvas-surface"
                >
                  Catatan Pembaruan
                </Link>
                <Link
                  href="/syarat-ketentuan"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 hover:bg-canvas-surface"
                >
                  Syarat &amp; Ketentuan
                </Link>
                <Link
                  href="/privasi"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 hover:bg-canvas-surface"
                >
                  Privasi
                </Link>
                <Link
                  href="/developers"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 hover:bg-canvas-surface"
                >
                  API Publik
                </Link>
                <Link
                  href="/admin"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 hover:bg-canvas-surface"
                >
                  Panel Admin
                </Link>
              </nav>

              <div className="space-y-2 border-t border-canvas-border pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenSuggest();
                  }}
                  className="w-full rounded-full bg-roast-900 py-2.5 text-xs font-semibold text-white"
                >
                  Saranin Tempat
                </button>
                <a
                  href={COMMUNITY_FORM_LINKS.reviews}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full rounded-full border border-canvas-border bg-white py-2.5 text-center text-xs font-semibold text-roast-800"
                >
                  Lapor Ulasan
                </a>
              </div>
            </div>

            <p className="font-mono text-[10px] text-roast-400">
              Surakarta, Jawa Tengah
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
