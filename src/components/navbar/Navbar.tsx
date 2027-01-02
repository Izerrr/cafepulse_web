'use client';

import React from 'react';
import Link from 'next/link';
import { Bookmark, Map, PlusCircle } from 'lucide-react';
import CafePulseLogoMark from '@/components/brand/CafePulseLogo';

interface NavbarProps {
  totalBookmarks?: number;
  isBookmarkActive?: boolean;
  onFilterBookmarks?: () => void;
  onOpenMapView?: () => void;
  onOpenSuggestModal?: () => void;
}

export default function Navbar({
  totalBookmarks = 0,
  isBookmarkActive = false,
  onFilterBookmarks,
  onOpenMapView,
  onOpenSuggestModal,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-canvas-border bg-canvas-bg/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-canvas-border bg-white shadow-xs">
            <CafePulseLogoMark className="h-5 w-5" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-base font-bold tracking-tight text-roast-900">
              cafepulse<span className="cafepulse-dot-pulse text-crema-500">.</span>
            </span>
            <span className="text-xs font-mono text-roast-400 hidden sm:inline">
              / Solo
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          {onOpenMapView && (
            <button
              type="button"
              onClick={onOpenMapView}
              className="hidden sm:flex items-center gap-1.5 rounded-full border border-canvas-border bg-white px-3 py-1.5 text-xs font-medium text-roast-700 transition-colors hover:border-crema-500 hover:text-crema-600"
            >
              <Map className="h-3.5 w-3.5 text-crema-500" />
              <span>Peta Solo</span>
            </button>
          )}

          {onFilterBookmarks && (
            <button
              type="button"
              onClick={onFilterBookmarks}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                isBookmarkActive
                  ? 'border-crema-500 bg-crema-50 text-crema-600 font-semibold'
                  : 'border-canvas-border bg-white text-roast-600 hover:border-canvas-border-hover hover:text-roast-900'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isBookmarkActive ? 'fill-crema-500' : ''}`} />
              <span className="hidden md:inline">Tersimpan</span>
              {totalBookmarks > 0 && (
                <span className="rounded-full bg-roast-900/8 px-1.5 text-[10px] font-mono font-medium text-roast-700">
                  {totalBookmarks}
                </span>
              )}
            </button>
          )}

          {onOpenSuggestModal && (
            <button
              type="button"
              onClick={onOpenSuggestModal}
              className="flex items-center gap-1.5 rounded-full bg-roast-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-crema-500"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Saranin Tempat</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
