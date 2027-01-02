'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUp, MessageSquarePlus, PlusCircle } from 'lucide-react';
import { COMMUNITY_FORM_LINKS } from '@/lib/communityLinks';

interface FooterProps {
  onOpenSuggestModal?: () => void;
}

export default function Footer({ onOpenSuggestModal }: FooterProps) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative overflow-hidden bg-roast-900 text-roast-200">
      <div className="relative z-10 mx-auto max-w-7xl px-4 pt-14 pb-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 sm:gap-10 lg:grid-cols-12">
          {/* Brand CTA Block */}
          <div className="col-span-2 space-y-4 lg:col-span-5">
            <h2 className="max-w-sm text-xl font-bold leading-snug tracking-tight text-white sm:text-2xl">
              Temukan meja nyaman berikutnya di Surakarta.
            </h2>
            <p className="max-w-xs text-xs leading-relaxed text-roast-200 sm:text-sm">
              Ikut lengkapi catatan lapangan dengan saran kafe baru atau laporan tes Wi-Fi terbaru.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {onOpenSuggestModal ? (
                <button
                  type="button"
                  onClick={onOpenSuggestModal}
                  className="inline-flex items-center gap-1.5 rounded-full bg-crema-500 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-crema-600"
                >
                  <PlusCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Saranin Tempat</span>
                </button>
              ) : (
                <a
                  href={COMMUNITY_FORM_LINKS.catalog}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-crema-500 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-crema-600"
                >
                  <PlusCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Daftarkan Kafe</span>
                </a>
              )}
              <a
                href={COMMUNITY_FORM_LINKS.reviews}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/15"
              >
                <MessageSquarePlus className="h-3.5 w-3.5 text-crema-300" strokeWidth={1.75} />
                <span>Lapor Ulasan</span>
              </a>
            </div>
          </div>

          {/* Nav Columns */}
          <div className="space-y-3 lg:col-span-2 lg:col-start-7">
            <h3 className="font-mono text-[10px] font-semibold uppercase tracking-widest text-roast-300">
              Direktori
            </h3>
            <ul className="space-y-2.5 text-xs font-medium text-roast-100 sm:text-[13px]">
              <li>
                <Link href="/" className="transition-colors hover:text-crema-300">
                  Peta Solo
                </Link>
              </li>
              <li>
                <Link href="/tentang" className="transition-colors hover:text-crema-300">
                  Tentang &amp; Tim
                </Link>
              </li>
              <li>
                <Link href="/changelog" className="transition-colors hover:text-crema-300">
                  Catatan Pembaruan
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-2">
            <h3 className="font-mono text-[10px] font-semibold uppercase tracking-widest text-roast-300">
              Legal &amp; Data
            </h3>
            <ul className="space-y-2.5 text-xs font-medium text-roast-100 sm:text-[13px]">
              <li>
                <Link href="/syarat-ketentuan" className="transition-colors hover:text-crema-300">
                  Syarat &amp; Ketentuan
                </Link>
              </li>
              <li>
                <Link href="/privasi" className="transition-colors hover:text-crema-300">
                  Privasi
                </Link>
              </li>
              <li>
                <Link href="/developers" className="transition-colors hover:text-crema-300">
                  API Publik
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-span-2 space-y-3 sm:col-span-1 lg:col-span-2">
            <h3 className="font-mono text-[10px] font-semibold uppercase tracking-widest text-roast-300">
              Pengelola
            </h3>
            <ul className="space-y-2.5 text-xs font-medium text-roast-100 sm:text-[13px]">
              <li>
                <Link href="/admin" className="transition-colors hover:text-crema-300">
                  Panel Admin
                </Link>
              </li>
              <li>
                <a
                  href={COMMUNITY_FORM_LINKS.catalog}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-crema-300"
                >
                  Formulir Katalog
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={scrollToTop}
                  className="inline-flex items-center gap-1 transition-colors hover:text-crema-300"
                >
                  <span>Ke Atas</span>
                  <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Oversized Signature Wordmark */}
      <div
        aria-hidden="true"
        className="mx-auto max-w-7xl select-none px-4 pt-2 sm:px-6 lg:px-8"
      >
        <p
          className="font-extrabold leading-[0.86] tracking-[-0.05em] text-white/[0.07]"
          style={{ fontSize: 'clamp(3.6rem, 13vw, 9.5rem)' }}
        >
          cafepulse<span className="cafepulse-dot-pulse text-crema-500">.</span>
        </p>
      </div>

      {/* Bottom Legal Strip */}
      <div className="relative z-10 border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 font-mono text-[11px] text-roast-300 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>&copy; 2026 cafepulse. &mdash; Surakarta, Jawa Tengah</span>
          <span>Dikelola bersama warga kopi Solo</span>
        </div>
      </div>
    </footer>
  );
}
