'use client';

import React, { useState, useEffect } from 'react';
import { Coffee, MapPin, Wifi } from 'lucide-react';
import { Cafe } from '@/types/cafe';
import { normalizePlugScore } from '@/lib/api';

interface TypingCodeBlockProps {
  cafes?: Cafe[];
}

export default function TypingCodeBlock({ cafes = [] }: TypingCodeBlockProps) {
  const [index, setIndex] = useState(0);
  const [displayText, setDisplayText] = useState('');

  const safeIdx = cafes.length > 0 ? index % cafes.length : 0;
  const current = cafes[safeIdx];
  const currentNote = current
    ? `${
        current.amenities?.has_wifi === false
          ? 'Tanpa Wi-Fi'
          : `Wi-Fi ${current.amenities?.wifi_speed_mbps ?? '-'} Mbps`
      } · Colokan ${
        normalizePlugScore(current.amenities?.plug_score) === 'PLENTY'
          ? 'banyak'
          : normalizePlugScore(current.amenities?.plug_score) === 'LIMITED'
          ? 'terbatas'
          : 'tidak ada'
      } · ${current.opening_hours || 'Cek jam buka'}`
    : '';

  useEffect(() => {
    if (!currentNote) return;
    let charIndex = 0;
    let isDeleting = false;
    let timer: NodeJS.Timeout;

    const tick = () => {
      if (!isDeleting) {
        charIndex++;
        setDisplayText(currentNote.slice(0, charIndex));

        if (charIndex >= currentNote.length) {
          isDeleting = true;
          timer = setTimeout(tick, 3500);
          return;
        }
        timer = setTimeout(tick, 28);
      } else {
        charIndex--;
        setDisplayText(currentNote.slice(0, charIndex));

        if (charIndex <= 0) {
          isDeleting = false;
          setIndex((prev) => prev + 1);
          timer = setTimeout(tick, 450);
          return;
        }
        timer = setTimeout(tick, 14);
      }
    };

    timer = setTimeout(tick, 400);
    return () => clearTimeout(timer);
  }, [currentNote]);

  if (!current) return null;

  return (
    <div className="relative w-64 select-none rounded-2xl overflow-hidden shadow-xl border border-canvas-border bg-white p-4">
      <div className="flex items-center justify-between border-b border-canvas-border pb-2.5 gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-crema-100 text-crema-600">
            <Coffee className="h-3 w-3" />
          </div>
          <span className="text-[11px] font-bold text-roast-900 tracking-tight truncate">
            {current.name}
          </span>
        </div>
        <span className="rounded-full bg-crema-50 border border-crema-200 px-2 py-0.5 text-[9px] font-mono font-semibold text-crema-600 shrink-0">
          {safeIdx + 1}/{cafes.length}
        </span>
      </div>

      <div className="mt-2 flex items-center gap-1 text-[10px] font-medium text-roast-500">
        <MapPin className="h-2.5 w-2.5 shrink-0 text-crema-500" />
        <span className="truncate">{current.address}</span>
      </div>

      <div className="mt-2 min-h-11 text-[11px] font-mono leading-relaxed text-roast-800">
        {displayText}
        <span className="inline-block w-[1.5px] h-2.75 bg-crema-500 ml-0.5 align-middle animate-pulse" />
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-canvas-border pt-2 text-[9px] font-mono text-roast-400">
        <span className="inline-flex items-center gap-1">
          <Wifi className="h-2.5 w-2.5 text-crema-500" />
          Data database
        </span>
        <span>{current.district || 'Surakarta'}</span>
      </div>
    </div>
  );
}
