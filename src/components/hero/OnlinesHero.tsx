'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { ArrowDown, Coffee, Sparkles, Heart, Compass, BookOpen, Map, Trees } from 'lucide-react';
import { Cafe } from '@/types/cafe';
import { api } from '@/lib/api';
import GrillaCeldas from './GrillaCeldas';
import AnimatedCursors from './AnimatedCursors';
import TypingCodeBlock from './TypingCodeBlock';

interface OnlinesHeroProps {
  onScrollToExplore: () => void;
  onOpenMapView?: () => void;
  totalCafes?: number;
  cafes?: Cafe[];
  onToggleFocusMode?: (isFocus: boolean) => void;
}

export default function OnlinesHero({
  onScrollToExplore,
  onOpenMapView,
  totalCafes = 0,
  cafes = [],
  onToggleFocusMode,
}: OnlinesHeroProps) {
  const heroRef = useRef<HTMLDivElement>(null);
  const [isFocusMode, setIsFocusMode] = useState(false);

  const { data: recentReviews = [] } = useQuery({
    queryKey: ['recent-reviews-hero'],
    queryFn: () => api.getRecentReviews(2),
    staleTime: 60_000,
  });
  const firstReview = recentReviews[0];
  const secondReview = recentReviews[1];

  const toggleFocus = () => {
    const next = !isFocusMode;
    setIsFocusMode(next);
    onToggleFocusMode?.(next);
  };

  return (
    <section
      ref={heroRef}
      className="relative w-full overflow-hidden bg-canvas-bg select-none pt-10 pb-14 sm:pt-14 sm:pb-16 md:min-h-[calc(100svh-57px)] flex flex-col justify-center"
    >
      {/* 0. Subtle Surakarta Map Blueprint Overlay (Cartographic Radar Background) */}
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-12 bg-center bg-cover bg-no-repeat"
        style={{
          backgroundImage: 'url("/onlines/solo-map-bg.svg")',
        }}
        aria-hidden="true"
      />

      {/* 1. Dotted Coordinate Grid with warm golden amber hover trail */}
      <GrillaCeldas cellSize={55} highlightCount={14} />

      {/* 2. Collaborative Cursors Cycling Through Surakarta Cafes */}
      <AnimatedCursors cafes={cafes} />

      {/* 3. Center Canvas & Floating Welcoming Artifacts */}
      <div className="relative mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8 flex flex-col justify-center items-center py-8 sm:py-12">
        
        {/* =======================================================================
            FLOATING WELCOMING CAFE ARTIFACTS
           ======================================================================= */}

        {/* Top Left: Welcoming Coffee & Book Card */}
        <motion.div
          drag
          dragConstraints={heroRef}
          dragElastic={0.15}
          whileHover={{ scale: 1.03, cursor: 'grab' }}
          whileDrag={{ scale: 1.06, cursor: 'grabbing', zIndex: 40 }}
          animate={{
            y: [0, -6, 0],
            rotate: [2.5, 3.2, 2.5],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="hidden lg:flex absolute top-8 left-4 xl:left-10 z-10 flex-col gap-2 p-3.5 rounded-2xl border border-canvas-border bg-white/95 shadow-md backdrop-blur-md max-w-[205px]"
        >
          <div className="flex items-center gap-2 text-crema-600">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-crema-100">
              <Coffee className="h-3.5 w-3.5" />
            </div>
            <span className="text-xs font-bold text-roast-900">Ruang &amp; Kopi</span>
          </div>
          <p className="text-[11px] leading-relaxed text-roast-700">
            Data lapangan dari kafe &amp; warkop di Solo. Cek Wi-Fi dan colokan sebelum berangkat.
          </p>
          <div className="flex items-center gap-1 text-[10px] font-mono text-roast-400 border-t border-canvas-border pt-1.5">
            <Heart className="h-3 w-3 fill-rose-500 text-rose-500" />
            <span>{totalCafes} tempat terdata</span>
          </div>
        </motion.div>

        {/* Bottom Right: Live Recommendation Typewriter Widget */}
        <motion.div
          drag
          dragConstraints={heroRef}
          dragElastic={0.15}
          whileHover={{ scale: 1.03, cursor: 'grab' }}
          whileDrag={{ scale: 1.06, cursor: 'grabbing', zIndex: 40 }}
          animate={{
            y: [0, 6, 0],
            rotate: [-2.5, -1.8, -2.5],
          }}
          transition={{
            duration: 7,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="hidden xl:flex absolute bottom-16 right-6 xl:right-10 z-10"
        >
          <TypingCodeBlock cafes={cafes} />
        </motion.div>

        {/* Figma Comment Bubble 1 (Top Right: Real Latest Review from Backend) */}
        {firstReview && (
          <motion.div
            drag
            dragConstraints={heroRef}
            dragElastic={0.15}
            whileHover={{ scale: 1.03, cursor: 'grab' }}
            whileDrag={{ scale: 1.06, cursor: 'grabbing', zIndex: 40 }}
            animate={{
              y: [0, -6, 0],
            }}
            transition={{
              duration: 5.5,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="hidden lg:flex absolute top-8 right-4 xl:right-10 z-10 comentario-figma__burbuja"
          >
            <div className="relative w-8 h-8 shrink-0 rounded-full overflow-hidden border border-crema-300 shadow-xs">
              <Image
                src="/onlines/avatar-dian.svg"
                alt={firstReview.reviewer_name || 'Pengunjung'}
                fill
                className="object-cover"
              />
            </div>
            <div className="flex flex-col gap-0.5 text-xs">
              <div className="flex items-center gap-1.5 font-sans text-[11px] text-roast-900">
                <strong className="font-semibold text-crema-600">
                  {firstReview.reviewer_name || 'Pengunjung'}
                </strong>
                <span className="text-roast-400 truncate max-w-[110px]">
                  {firstReview.cafe_name || 'ulasan'}
                </span>
              </div>
              <p className="font-sans text-[11px] leading-relaxed text-roast-700 line-clamp-2">
                {firstReview.comment}
              </p>
            </div>
          </motion.div>
        )}

        {/* Figma Comment Bubble 2 (Bottom Left: Real Latest Review from Backend) */}
        {secondReview && (
          <motion.div
            drag
            dragConstraints={heroRef}
            dragElastic={0.15}
            whileHover={{ scale: 1.03, cursor: 'grab' }}
            whileDrag={{ scale: 1.06, cursor: 'grabbing', zIndex: 40 }}
            animate={{
              y: [0, 6, 0],
            }}
            transition={{
              duration: 6.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="hidden lg:flex absolute bottom-16 left-4 xl:left-10 z-10 comentario-figma__burbuja"
          >
            <div className="relative w-8 h-8 shrink-0 rounded-full overflow-hidden border border-crema-300 shadow-xs">
              <Image
                src="/onlines/avatar-reza.svg"
                alt={secondReview.reviewer_name || 'Pengunjung'}
                fill
                className="object-cover"
              />
            </div>
            <div className="flex flex-col gap-0.5 text-xs">
              <div className="flex items-center gap-1.5 font-sans text-[11px] text-roast-900">
                <strong className="font-semibold text-crema-600">
                  {secondReview.reviewer_name || 'Pengunjung'}
                </strong>
                <span className="text-roast-400 truncate max-w-[110px]">
                  {secondReview.cafe_name || 'ulasan'}
                </span>
              </div>
              <p className="font-sans text-[11px] leading-relaxed text-roast-700 line-clamp-2">
                {secondReview.comment}
              </p>
            </div>
          </motion.div>
        )}

        {/* Welcoming Mood Switch Pill (Above Center Title) */}
        <motion.div
          animate={{
            y: [0, -4, 0],
          }}
          transition={{
            duration: 4.8,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="mb-6 z-10"
        >
          <button
            type="button"
            role="switch"
            aria-checked={isFocusMode}
            onClick={toggleFocus}
            className="onlines-switch-pill cursor-pointer hover:shadow-md transition-all active:scale-95"
            title="Pilih antara suasana tenang untuk fokus atau semua kafe"
          >
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-roast-900">
                {isFocusMode ? (
                  <Trees className="h-3.5 w-3.5 text-crema-500" strokeWidth={1.75} />
                ) : (
                  <Coffee className="h-3.5 w-3.5 text-crema-500" strokeWidth={1.75} />
                )}
                <span>{isFocusMode ? 'Suasana: Tenang & Teduh' : 'Radar Peta: Semua Pilihan Kafe'}</span>
              </span>
            </div>
            <div
              className={`w-10 h-6 rounded-full p-0.5 flex items-center transition-colors ${
                isFocusMode ? 'bg-crema-500 justify-end' : 'bg-roast-200 justify-start'
              }`}
            >
              <motion.div
                layout
                transition={{ type: 'spring', stiffness: 700, damping: 30 }}
                className="w-5 h-5 rounded-full bg-white shadow-sm"
              />
            </div>
          </button>
        </motion.div>

        {/* =======================================================================
            CENTER PIECE: DRAGGABLE TITLE & FIGMA SELECTION BOX
           ======================================================================= */}
        <motion.div
          drag
          dragConstraints={heroRef}
          dragElastic={0.12}
          whileHover={{ cursor: 'move' }}
          className="relative inline-flex items-center justify-center px-6 py-5 sm:px-10 sm:py-7 select-none z-10 text-center"
        >
          {/* Dashed Selection Bounding Box with Warm Handles */}
          <div className="home-hero__seleccion absolute inset-0">
            <span className="home-hero__handle home-hero__handle--tl" />
            <span className="home-hero__handle home-hero__handle--tc" />
            <span className="home-hero__handle home-hero__handle--tr" />
            <span className="home-hero__handle home-hero__handle--bl" />
            <span className="home-hero__handle home-hero__handle--bc" />
            <span className="home-hero__handle home-hero__handle--br" />
          </div>

          {/* Massive Display Title with Warm Amber Dot */}
          <h1
            className="onlines-display-title leading-none text-center"
            style={{ fontSize: 'clamp(3rem, 12vw, 7rem)' }}
          >
            cafepulse<span className="text-crema-500 cafepulse-dot-pulse">.</span>
          </h1>
        </motion.div>

        {/* Floating Welcoming Badges — pinned cleanly to outer lanes (never overlap center column) */}
        <div className="hidden xl:block pointer-events-none" aria-hidden="true">
          <motion.div
            animate={{ y: [0, -5, 0], rotate: [-2, 1, -2] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-[46%] left-6 xl:left-12 rounded-full bg-white/95 border border-canvas-border px-3.5 py-1.5 shadow-md backdrop-blur-md flex items-center gap-1.5 pointer-events-auto cursor-grab text-xs font-semibold text-roast-850"
          >
            <Coffee className="w-3.5 h-3.5 text-crema-500" strokeWidth={1.75} />
            <span>Kopi Pilihan</span>
          </motion.div>

          <motion.div
            animate={{ y: [0, 6, 0], rotate: [2, -1, 2] }}
            transition={{ duration: 5.8, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-[36%] right-6 xl:right-12 rounded-full bg-white/95 border border-canvas-border px-3.5 py-1.5 shadow-md backdrop-blur-md flex items-center gap-1.5 pointer-events-auto cursor-grab text-xs font-semibold text-roast-850"
          >
            <Trees className="w-3.5 h-3.5 text-emerald-600" strokeWidth={1.75} />
            <span>Sudut Asri</span>
          </motion.div>

          <motion.div
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute bottom-24 left-6 xl:left-10 rounded-full bg-white/95 border border-canvas-border px-3.5 py-1.5 shadow-md backdrop-blur-md flex items-center gap-1.5 pointer-events-auto cursor-grab text-xs font-semibold text-roast-850"
          >
            <BookOpen className="w-3.5 h-3.5 text-crema-500" />
            <span>Nyaman Nugas</span>
          </motion.div>
        </div>

        {/* Direct, natural copywriting */}
        <div className="mt-8 max-w-lg text-center z-10 px-2">
          <p className="text-sm sm:text-base font-normal leading-relaxed text-roast-700">
            Cari kafe, warkop, dan ruang kerja di Solo. Cek Wi-Fi, colokan, dan jam buka sebelum jalan.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={onScrollToExplore}
              className="inline-flex items-center gap-2 rounded-full bg-roast-900 px-6 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-crema-500 active:scale-95"
            >
              <Compass className="h-3.5 w-3.5 text-crema-300" />
              <span>Lihat Peta &amp; Daftar</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </button>

            {onOpenMapView && (
              <button
                onClick={onOpenMapView}
                className="inline-flex items-center gap-2 rounded-full border border-crema-500/40 bg-crema-50 px-5 py-2.5 text-xs font-semibold text-crema-600 transition-all hover:bg-crema-100 active:scale-95"
              >
                <Map className="h-3.5 w-3.5 text-crema-500" />
                <span>Peta Solo</span>
              </button>
            )}
          </div>

          <div className="mt-4 flex items-center justify-center gap-2 text-[11px] font-mono text-roast-400">
            <Sparkles className="h-3 w-3 text-crema-500" />
            <span>Surakarta</span>
            <span>&middot;</span>
            <span>{totalCafes} tempat tercatat</span>
          </div>
        </div>

      </div>

      {/* Smooth bottom fade into canvas-bg so Opsi 3 rounded workspace sheet overlaps cleanly */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-32 bg-gradient-to-b from-transparent via-canvas-bg/75 to-canvas-bg"
        aria-hidden="true"
      />
    </section>
  );
}
