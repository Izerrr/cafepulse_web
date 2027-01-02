'use client';

import React from 'react';
import Link from 'next/link';
import { Coffee, ArrowUpRight } from 'lucide-react';
import { COMMUNITY_FORM_LINKS } from '@/lib/communityLinks';

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-canvas-border bg-canvas-surface text-roast-500 text-xs">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2 max-w-md">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-canvas-border bg-white text-crema-500 shadow-xs">
                <Coffee className="h-3.5 w-3.5" />
              </div>
              <span className="text-base font-bold tracking-tight text-roast-900">
                cafepulse<span className="text-crema-500">.</span>
              </span>
            </div>
            <p className="text-xs leading-relaxed text-roast-600">
              Panduan tempat kerja, kafe, dan warkop di Surakarta dengan informasi Wi-Fi, colokan, dan jam buka yang dicek bersama pengunjung.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <Link
              href="/tentang"
              className="text-roast-600 hover:text-crema-600 transition-colors font-medium"
            >
              Tentang &amp; Tim
            </Link>
            <Link
              href="/changelog"
              className="text-roast-600 hover:text-crema-600 transition-colors font-medium"
            >
              Changelog
            </Link>
            <Link
              href="/syarat-ketentuan"
              className="text-roast-600 hover:text-crema-600 transition-colors font-medium"
            >
              Syarat &amp; Ketentuan
            </Link>
            <Link
              href="/privasi"
              className="text-roast-600 hover:text-crema-600 transition-colors font-medium"
            >
              Privasi
            </Link>
            <a
              href={COMMUNITY_FORM_LINKS.reviews}
              target="_blank"
              rel="noopener noreferrer"
              className="text-roast-600 hover:text-crema-600 transition-colors font-medium"
            >
              Lapor Ulasan
            </a>
            <Link
              href="/developers"
              className="text-roast-600 hover:text-crema-600 transition-colors font-medium"
            >
              API Publik
            </Link>
            <Link
              href="/admin"
              className="text-roast-600 hover:text-crema-600 transition-colors font-medium"
            >
              Admin
            </Link>
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1 rounded-full border border-canvas-border bg-white px-3.5 py-1.5 text-xs font-semibold text-roast-900 hover:border-canvas-border-hover transition-colors"
            >
              <span>Ke Atas</span>
              <ArrowUpRight className="h-3.5 w-3.5 -rotate-45" />
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-canvas-border bg-canvas-bg py-3.5">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 text-[11px] font-mono text-roast-400">
          <span>&copy; 2026 cafepulse.</span>
          <span>Surakarta, Jawa Tengah</span>
        </div>
      </div>
    </footer>
  );
}
