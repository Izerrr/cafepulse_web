'use client';

import React, { useEffect, useState } from 'react';
import CafePulseLogoMark from '@/components/brand/CafePulseLogo';

const SPLASH_KEY = 'cp_mobile_splash_seen';

export default function MobileSplashScreen() {
  const [phase, setPhase] = useState<'visible' | 'fading' | 'gone'>('visible');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const alreadySeen = sessionStorage.getItem(SPLASH_KEY) === '1';

    if (reduced || alreadySeen) {
      sessionStorage.setItem(SPLASH_KEY, '1');
      const raf = window.requestAnimationFrame(() => setPhase('gone'));
      return () => window.cancelAnimationFrame(raf);
    }

    sessionStorage.setItem(SPLASH_KEY, '1');
    const fadeTimer = window.setTimeout(() => setPhase('fading'), 850);
    const hideTimer = window.setTimeout(() => setPhase('gone'), 1200);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (phase === 'gone') return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-center bg-canvas-bg transition-opacity duration-300 ${
        phase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-3">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-canvas-border bg-white shadow-sm">
          <CafePulseLogoMark className="h-10 w-10" />
        </div>
        <div className="text-3xl font-extrabold tracking-tight text-roast-900">
          cafepulse<span className="cafepulse-dot-pulse text-crema-500">.</span>
        </div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-roast-400">
          Surakarta
        </p>
      </div>
    </div>
  );
}
