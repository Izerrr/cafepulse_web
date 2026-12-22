'use client';

import React, { useRef } from 'react';
import { ArrowDown, Map, PlusCircle } from 'lucide-react';
import GrillaCeldas from './GrillaCeldas';

interface OnlinesHeroProps {
  onScrollToExplore: () => void;
  onOpenSuggestModal?: () => void;
  totalCafes?: number;
  heroAnnouncement?: string;
}

export default function OnlinesHero({
  onScrollToExplore,
  onOpenSuggestModal,
  totalCafes = 0,
  heroAnnouncement = '',
}: OnlinesHeroProps) {
  const heroRef = useRef<HTMLDivElement>(null);

  return (
    <section
      ref={heroRef}
      className="relative w-full overflow-hidden bg-canvas-bg border-b border-canvas-border"
    >
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-10 bg-center bg-cover bg-no-repeat"
        style={{
          backgroundImage: 'url("/onlines/solo-map-bg.svg")',
        }}
        aria-hidden="true"
      />

      <GrillaCeldas cellSize={55} highlightCount={10} />

      <div className="relative z-10 mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20 text-center">
        {heroAnnouncement.trim() && (
          <div className="mb-5 inline-flex items-center rounded-full border border-crema-500/30 bg-crema-50 px-3.5 py-1 text-xs font-medium text-crema-700">
            {heroAnnouncement}
          </div>
        )}

        <h1 className="onlines-display-title mx-auto">
          cafepulse<span className="text-crema-500">.</span>
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-sm sm:text-base leading-relaxed text-roast-700">
          Cari kafe, warkop, dan ruang kerja di Solo lengkap dengan info Wi-Fi, colokan, dan jam buka.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onScrollToExplore}
            className="inline-flex items-center gap-2 rounded-full bg-roast-900 px-6 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-crema-500 active:scale-95"
          >
            <Map className="h-3.5 w-3.5 text-crema-300" />
            <span>Lihat Peta Solo</span>
            <ArrowDown className="h-3.5 w-3.5" />
          </button>

          {onOpenSuggestModal && (
            <button
              type="button"
              onClick={onOpenSuggestModal}
              className="inline-flex items-center gap-1.5 rounded-full border border-canvas-border bg-white px-5 py-2.5 text-xs font-semibold text-roast-800 transition-all hover:border-crema-500 hover:text-crema-600 active:scale-95"
            >
              <PlusCircle className="h-3.5 w-3.5 text-crema-500" />
              <span>Saranin Tempat</span>
            </button>
          )}
        </div>

        <p className="mt-4 text-[11px] font-mono text-roast-400">
          {totalCafes > 0
            ? `${totalCafes} tempat tercatat di Surakarta`
            : 'Panduan tempat kerja dan ngopi di Surakarta'}
        </p>
      </div>
    </section>
  );
}
