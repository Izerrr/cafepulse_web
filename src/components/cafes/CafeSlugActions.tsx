'use client';

import React, { useState } from 'react';
import { Bookmark, Check, Share2 } from 'lucide-react';
import { Cafe } from '@/types/cafe';
import { useBookmarks } from '@/hooks/useBookmarks';
import CrowdPulseBar from '@/components/cafes/CrowdPulseBar';

interface CafeSlugActionsProps {
  cafe: Cafe;
}

export default function CafeSlugActions({ cafe }: CafeSlugActionsProps) {
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const [copied, setCopied] = useState(false);

  const saved = isBookmarked(cafe.id);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/cafe/${encodeURIComponent(
      cafe.slug || String(cafe.id)
    )}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: cafe.name,
          text: `Cek ${cafe.name} di cafepulse.`,
          url: shareUrl,
        });
        return;
      } catch {
        // fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => toggleBookmark(cafe.id)}
          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
            saved
              ? 'border-crema-500 bg-crema-50 text-crema-600'
              : 'border-canvas-border bg-white text-roast-800 hover:border-crema-500'
          }`}
        >
          <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-crema-500' : ''}`} />
          <span>{saved ? 'Tersimpan' : 'Simpan'}</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-canvas-border bg-white px-4 py-2 text-xs font-semibold text-roast-800 hover:border-crema-500 transition-colors"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              <span>Tautan tersalin</span>
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5 text-crema-500" />
              <span>Bagikan</span>
            </>
          )}
        </button>
      </div>

      <CrowdPulseBar cafeId={cafe.id} initialPulse={cafe.live_pulse} />
    </div>
  );
}
