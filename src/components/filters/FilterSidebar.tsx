'use client';

import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Car,
  ChevronDown,
  ChevronUp,
  Clock,
  Filter,
  Moon,
  Music,
  Plug,
  Sparkles,
  Trees,
  Wifi,
  WifiOff,
  Wind,
  X,
} from 'lucide-react';
import { CafeCluster } from '@/types/cafe';
import { CLUSTER_OPTIONS } from '@/lib/labels';

export interface ExplorerFilterState {
  search: string;
  openNow: boolean;
  lateNight: boolean;
  districts: string[];
  clusters: CafeCluster[];
  maxDrinkPriceK: number; // 60 = no limit (0..60k+)
  noiseLevel: 'ALL' | 'QUIET' | 'MODERATE' | 'NOISY';
  wifiMode: 'ALL' | 'FAST_50' | 'NO_WIFI';
  plugPlenty: boolean;
  acOnly: boolean;
  outdoorOnly: boolean;
  prayerRoomOnly: boolean;
  liveMusicOnly: boolean;
  carParkOnly: boolean;
  bookmarksOnly: boolean;
}

export const INITIAL_EXPLORER_FILTERS: ExplorerFilterState = {
  search: '',
  openNow: false,
  lateNight: false,
  districts: [],
  clusters: [],
  maxDrinkPriceK: 60,
  noiseLevel: 'ALL',
  wifiMode: 'ALL',
  plugPlenty: false,
  acOnly: false,
  outdoorOnly: false,
  prayerRoomOnly: false,
  liveMusicOnly: false,
  carParkOnly: false,
  bookmarksOnly: false,
};

export function countActiveExplorerFilters(f: ExplorerFilterState): number {
  let n = f.districts.length + f.clusters.length;
  if (f.openNow) n += 1;
  if (f.lateNight) n += 1;
  if (f.maxDrinkPriceK < 60) n += 1;
  if (f.noiseLevel !== 'ALL') n += 1;
  if (f.wifiMode !== 'ALL') n += 1;
  if (f.plugPlenty) n += 1;
  if (f.acOnly) n += 1;
  if (f.outdoorOnly) n += 1;
  if (f.prayerRoomOnly) n += 1;
  if (f.liveMusicOnly) n += 1;
  if (f.carParkOnly) n += 1;
  if (f.bookmarksOnly) n += 1;
  return n;
}

interface FilterControlsProps {
  filters: ExplorerFilterState;
  onChange: (next: ExplorerFilterState) => void;
  onReset: () => void;
  districtCounts: Array<{ name: string; count: number }>;
  totalBookmarks: number;
}

function PillToggle({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
        active
          ? 'border-roast-900 bg-roast-900 text-white'
          : 'border-canvas-border-hover bg-white text-roast-700 hover:border-roast-900'
      }`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
      <span>{label}</span>
    </button>
  );
}

export function FilterControls({
  filters,
  onChange,
  onReset,
  districtCounts,
  totalBookmarks,
}: FilterControlsProps) {
  const [showAllDistricts, setShowAllDistricts] = useState(false);

  const visibleDistricts = showAllDistricts ? districtCounts : districtCounts.slice(0, 5);

  const toggleDistrict = (name: string) => {
    const exists = filters.districts.includes(name);
    onChange({
      ...filters,
      districts: exists
        ? filters.districts.filter((d) => d !== name)
        : [...filters.districts, name],
    });
  };

  const toggleCluster = (cluster: CafeCluster) => {
    const exists = filters.clusters.includes(cluster);
    onChange({
      ...filters,
      clusters: exists
        ? filters.clusters.filter((c) => c !== cluster)
        : [...filters.clusters, cluster],
    });
  };

  const activeCount = countActiveExplorerFilters(filters);

  return (
    <div className="space-y-5 text-xs">
      {/* Jam Operasional */}
      <section className="space-y-2.5 border-b border-canvas-border pb-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-roast-900">Jam Operasional</h3>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="text-[11px] font-semibold text-crema-600 hover:underline lg:hidden"
            >
              Reset
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <PillToggle
            active={filters.openNow}
            onClick={() => onChange({ ...filters, openNow: !filters.openNow })}
            icon={Clock}
            label="Buka Sekarang"
          />
          <PillToggle
            active={filters.lateNight}
            onClick={() => onChange({ ...filters, lateNight: !filters.lateNight })}
            icon={Moon}
            label="24 Jam / Malam"
          />
          {totalBookmarks > 0 && (
            <PillToggle
              active={filters.bookmarksOnly}
              onClick={() => onChange({ ...filters, bookmarksOnly: !filters.bookmarksOnly })}
              icon={Bookmark}
              label={`Tersimpan (${totalBookmarks})`}
            />
          )}
        </div>
      </section>

      {/* Kecamatan */}
      {districtCounts.length > 0 && (
        <section className="space-y-2.5 border-b border-canvas-border pb-4">
          <h3 className="font-bold text-roast-900">Kecamatan / Area</h3>
          <div className="space-y-2">
            {visibleDistricts.map((d) => {
              const checked = filters.districts.includes(d.name);
              return (
                <label
                  key={d.name}
                  className="flex cursor-pointer items-center justify-between gap-2 text-xs text-roast-700 hover:text-roast-900"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDistrict(d.name)}
                      className="h-3.5 w-3.5 rounded accent-roast-900"
                    />
                    <span className="truncate">{d.name}</span>
                  </span>
                  <span className="font-mono text-[10px] text-roast-400 shrink-0">{d.count}</span>
                </label>
              );
            })}
          </div>
          {districtCounts.length > 5 && (
            <button
              type="button"
              onClick={() => setShowAllDistricts((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-roast-500 hover:text-roast-900"
            >
              <span>{showAllDistricts ? 'Sembunyikan' : `Lainnya (${districtCounts.length - 5})`}</span>
              {showAllDistricts ? (
                <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </button>
          )}
        </section>
      )}

      {/* Jenis Tempat */}
      <section className="space-y-2.5 border-b border-canvas-border pb-4">
        <h3 className="font-bold text-roast-900">Jenis Tempat</h3>
        <div className="space-y-2">
          {CLUSTER_OPTIONS.map((opt) => {
            const val = opt.value as CafeCluster;
            const checked = filters.clusters.includes(val);
            return (
              <label
                key={val}
                className="flex cursor-pointer items-center gap-2 text-xs text-roast-700 hover:text-roast-900"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleCluster(val)}
                  className="h-3.5 w-3.5 rounded accent-roast-900"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>
      </section>

      {/* Harga Minuman */}
      <section className="space-y-2.5 border-b border-canvas-border pb-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-roast-900">Maks. Harga Minuman</h3>
          <span className="font-mono text-[10px] font-semibold text-roast-500">
            {filters.maxDrinkPriceK >= 60 ? 'Semua' : `<= Rp ${filters.maxDrinkPriceK}k`}
          </span>
        </div>
        <input
          type="range"
          min={15}
          max={60}
          step={5}
          value={filters.maxDrinkPriceK}
          aria-label="Maksimum harga minuman"
          onChange={(e) => onChange({ ...filters, maxDrinkPriceK: Number(e.target.value) })}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-canvas-elevated accent-roast-900"
        />
        <div className="flex justify-between font-mono text-[10px] text-roast-400">
          <span>Rp 15k</span>
          <span>Rp 60k+</span>
        </div>
      </section>

      {/* Suasana Akustik */}
      <section className="space-y-2.5 border-b border-canvas-border pb-4">
        <h3 className="font-bold text-roast-900">Suasana (Akustik)</h3>
        <div className="grid grid-cols-3 gap-1 rounded-full border border-canvas-border bg-canvas-surface p-1">
          {(
            [
              ['ALL', 'Semua'],
              ['QUIET', 'Tenang'],
              ['MODERATE', 'Sedang'],
            ] as const
          ).map(([val, lbl]) => (
            <button
              key={val}
              type="button"
              onClick={() => onChange({ ...filters, noiseLevel: val })}
              className={`rounded-full py-1.5 text-[11px] font-semibold transition-all ${
                filters.noiseLevel === val
                  ? 'bg-white text-roast-900 shadow-xs'
                  : 'text-roast-600 hover:text-roast-900'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </section>

      {/* Fasilitas Utama */}
      <section className="space-y-2.5">
        <h3 className="font-bold text-roast-900">Fasilitas</h3>
        <div className="flex flex-wrap gap-1.5">
          <PillToggle
            active={filters.wifiMode === 'FAST_50'}
            onClick={() =>
              onChange({
                ...filters,
                wifiMode: filters.wifiMode === 'FAST_50' ? 'ALL' : 'FAST_50',
              })
            }
            icon={Wifi}
            label="Wi-Fi 50+"
          />
          <PillToggle
            active={filters.wifiMode === 'NO_WIFI'}
            onClick={() =>
              onChange({
                ...filters,
                wifiMode: filters.wifiMode === 'NO_WIFI' ? 'ALL' : 'NO_WIFI',
              })
            }
            icon={WifiOff}
            label="Tanpa Wi-Fi"
          />
          <PillToggle
            active={filters.plugPlenty}
            onClick={() => onChange({ ...filters, plugPlenty: !filters.plugPlenty })}
            icon={Plug}
            label="Colokan Banyak"
          />
          <PillToggle
            active={filters.acOnly}
            onClick={() => onChange({ ...filters, acOnly: !filters.acOnly })}
            icon={Wind}
            label="AC"
          />
          <PillToggle
            active={filters.outdoorOnly}
            onClick={() => onChange({ ...filters, outdoorOnly: !filters.outdoorOnly })}
            icon={Trees}
            label="Outdoor"
          />
          <PillToggle
            active={filters.prayerRoomOnly}
            onClick={() => onChange({ ...filters, prayerRoomOnly: !filters.prayerRoomOnly })}
            icon={Sparkles}
            label="Mushola"
          />
          <PillToggle
            active={filters.liveMusicOnly}
            onClick={() => onChange({ ...filters, liveMusicOnly: !filters.liveMusicOnly })}
            icon={Music}
            label="Live Music"
          />
          <PillToggle
            active={filters.carParkOnly}
            onClick={() => onChange({ ...filters, carParkOnly: !filters.carParkOnly })}
            icon={Car}
            label="Parkir Mobil"
          />
        </div>
      </section>
    </div>
  );
}

interface FilterSidebarProps extends FilterControlsProps {
  totalResults: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function FilterSidebar({
  filters,
  onChange,
  onReset,
  districtCounts,
  totalBookmarks,
  totalResults,
  mobileOpen,
  onCloseMobile,
}: FilterSidebarProps) {
  const activeCount = countActiveExplorerFilters(filters);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      {/* Desktop Sticky Left Sidebar */}
      <aside className="hidden lg:block sticky top-[72px] max-h-[calc(100vh-92px)] overflow-y-auto rounded-2xl border border-canvas-border bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between border-b border-canvas-border pb-3">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-roast-900">
            <Filter className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Filter</span>
            {activeCount > 0 && (
              <span className="rounded-full bg-roast-900 px-1.5 py-0.5 text-[10px] text-white">
                {activeCount}
              </span>
            )}
          </div>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="text-[11px] font-semibold text-crema-600 hover:underline"
            >
              Reset
            </button>
          )}
        </div>

        <FilterControls
          filters={filters}
          onChange={onChange}
          onReset={onReset}
          districtCounts={districtCounts}
          totalBookmarks={totalBookmarks}
        />
      </aside>

      {/* Mobile Full Slide-Up Filter Sheet */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end">
          <div
            className="fixed inset-0 bg-roast-950/50 backdrop-blur-sm overflow-hidden overscroll-contain"
            onClick={onCloseMobile}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter pencarian kafe"
            className="relative z-10 mx-auto flex max-h-[88dvh] w-full max-w-xl flex-col rounded-t-3xl bg-white shadow-2xl overscroll-contain"
          >
            <div className="flex items-center justify-between border-b border-canvas-border px-5 py-3.5">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-roast-900">Filter</h2>
                {activeCount > 0 && (
                  <span className="rounded-full bg-roast-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                    {activeCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Tutup filter"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-canvas-border text-roast-700 hover:text-roast-900"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
              <FilterControls
                filters={filters}
                onChange={onChange}
                onReset={onReset}
                districtCounts={districtCounts}
                totalBookmarks={totalBookmarks}
              />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-canvas-border bg-white px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={onReset}
                className="text-xs font-semibold text-crema-600 hover:underline"
              >
                Reset filter
              </button>
              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-full bg-roast-900 px-6 py-2.5 text-xs font-semibold text-white hover:bg-crema-500 transition-colors"
              >
                Tampilkan {totalResults} tempat
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
