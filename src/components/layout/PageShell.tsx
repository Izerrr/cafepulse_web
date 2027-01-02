import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import CafePulseLogoMark from '@/components/brand/CafePulseLogo';
import Footer from '@/components/footer/Footer';

interface PageShellProps {
  activePath: '/tentang' | '/changelog' | '/syarat-ketentuan' | '/privasi';
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

const SUBNAV_ITEMS: Array<{ href: PageShellProps['activePath']; label: string }> = [
  { href: '/tentang', label: 'Tentang & Tim' },
  { href: '/changelog', label: 'Changelog' },
  { href: '/syarat-ketentuan', label: 'Syarat & Ketentuan' },
  { href: '/privasi', label: 'Privasi' },
];

export default function PageShell({
  activePath,
  eyebrow,
  title,
  subtitle,
  children,
}: PageShellProps) {
  return (
    <div className="min-h-screen bg-canvas-bg text-roast-900 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-canvas-border bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-canvas-border bg-white shadow-xs">
              <CafePulseLogoMark className="h-5 w-5" />
            </span>
            <span className="text-sm font-bold tracking-tight text-roast-900">
              cafepulse<span className="cafepulse-dot-pulse text-crema-500">.</span>
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-canvas-border bg-white px-3.5 py-1.5 text-xs font-semibold text-roast-700 hover:border-crema-500 hover:text-roast-900 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Kembali ke Peta</span>
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <section className="border-b border-canvas-border bg-canvas-surface">
          <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 space-y-5">
            <nav
              aria-label="Halaman informasi"
              className="flex flex-wrap items-center gap-2"
            >
              {SUBNAV_ITEMS.map((item) => {
                const active = item.href === activePath;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-roast-900 text-white'
                        : 'border border-canvas-border bg-white text-roast-700 hover:border-crema-500'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="space-y-2 max-w-2xl">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-crema-600">
                {eyebrow}
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-roast-900 sm:text-3xl">
                {title}
              </h1>
              <p className="text-sm leading-relaxed text-roast-600">{subtitle}</p>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          {children}
        </div>
      </main>

      <Footer />
    </div>
  );
}
