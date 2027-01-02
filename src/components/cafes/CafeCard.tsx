'use client';

import React from 'react';
import Link from 'next/link';
import {
  Wifi,
  Plug,
  Volume2,
  MapPin,
  Clock,
  Star,
  ArrowRight,
  Edit2,
  Bookmark,
  MessageSquarePlus,
  Music,
  Cigarette,
  Bike,
  Car,
  Wind,
  Trees,
  Sparkles,
} from 'lucide-react';
import { PARKING_INFO_LABELS, SMOKING_AREA_LABELS, formatEnumLabel } from '@/lib/labels';
import { Cafe } from '@/types/cafe';
import {
  formatLastAudited,
  isCafeOpenNow,
  normalizeCrowdDensity,
  normalizeNoiseLevel,
  normalizePlugScore,
  normalizeWifiStability,
} from '@/lib/api';
import CrowdPulseBar from '@/components/cafes/CrowdPulseBar';

interface CafeCardProps {
  cafe: Cafe;
  onExplore: (cafe: Cafe) => void;
  onEdit: (cafe: Cafe) => void;
  onReview?: (cafe: Cafe) => void;
  isBookmarked?: boolean;
  onToggleBookmark?: (cafeId: number) => void;
  isCurator?: boolean;
}

export default function CafeCard({
  cafe,
  onExplore,
  onEdit,
  onReview,
  isBookmarked = false,
  onToggleBookmark,
  isCurator = false,
}: CafeCardProps) {
  const { amenities } = cafe;
  const isSafaried = Boolean(amenities);

  const hasWifi = amenities?.has_wifi !== false;
  const wifiSpeed = hasWifi ? amenities?.wifi_speed_mbps || 0 : 0;
  const hasLiveMusic = Boolean(amenities?.has_live_music);
  const wifiStability = normalizeWifiStability(amenities?.wifi_stability);
  const plugScore = normalizePlugScore(amenities?.plug_score);
  const noiseLevel = normalizeNoiseLevel(amenities?.noise_level);
  const normalizedCrowd = normalizeCrowdDensity(cafe.crowd_density);
  const hasRealRating = typeof cafe.rating === 'number' && !Number.isNaN(cafe.rating);
  const displayRating = hasRealRating ? cafe.rating!.toFixed(1) : null;
  const openNow = isCafeOpenNow(cafe.opening_hours);
  const auditedLabel = formatLastAudited(cafe.last_audited_at);
  const detailHref = `/cafe/${encodeURIComponent(cafe.slug || String(cafe.id))}`;

  const getCrowdLabel = (density: string) => {
    switch (density) {
      case 'LOW':
        return {
          text: 'Tenang & Teduh',
          dot: 'bg-emerald-500',
          badge: 'border-emerald-200 bg-emerald-50 text-emerald-800',
        };
      case 'MODERATE':
        return {
          text: 'Nyaman & Santai',
          dot: 'bg-amber-500',
          badge: 'border-amber-200 bg-amber-50 text-amber-800',
        };
      case 'FULL':
        return {
          text: 'Ramai & Akrab',
          dot: 'bg-rose-500',
          badge: 'border-rose-200 bg-rose-50 text-rose-800',
        };
      default:
        return {
          text: 'Normal',
          dot: 'bg-roast-300',
          badge: 'border-canvas-border bg-canvas-surface text-roast-700',
        };
    }
  };

  const crowd = isSafaried
    ? getCrowdLabel(normalizedCrowd)
    : {
        text: 'Terdaftar · Belum disafari',
        dot: 'bg-roast-300',
        badge: 'border-canvas-border bg-canvas-surface text-roast-600',
      };

  return (
    <article className="group relative flex flex-col justify-between rounded-2xl border border-canvas-border bg-white p-6 shadow-xs transition-all duration-300 hover:border-canvas-border-hover hover:shadow-xl hover:-translate-y-1">
      {/* Top Header */}
      <div>
        <div className="flex items-center justify-between gap-2 border-b border-canvas-border pb-3.5">
          <div
            className={`flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-semibold ${crowd.badge}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${crowd.dot}`} />
            <span>{crowd.text}</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-roast-400 font-mono">
              <Clock className="h-3.5 w-3.5 text-roast-300" />
              <span>{cafe.opening_hours || 'Jam belum dicatat'}</span>
            </div>

            {onToggleBookmark && (
              <button
                type="button"
                aria-label={isBookmarked ? 'Hapus dari favorit' : 'Simpan ke favorit'}
                onClick={() => onToggleBookmark(cafe.id)}
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                  isBookmarked
                    ? 'border-crema-500 bg-crema-50 text-crema-500'
                    : 'border-canvas-border bg-white text-roast-300 hover:border-canvas-border-hover hover:text-roast-900'
                }`}
                title={isBookmarked ? 'Hapus dari favorit' : 'Simpan ke favorit'}
              >
                <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-crema-500' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {/* Nama kafe & alamat */}
        <div className="mt-4">
          <div className="flex items-start justify-between gap-2">
            <Link href={detailHref} className="min-w-0">
              <h2 className="text-xl font-bold tracking-tight text-roast-900 group-hover:text-crema-500 transition-colors">
                {cafe.name}
              </h2>
            </Link>
            <button
              type="button"
              onClick={() => (onReview ? onReview(cafe) : onExplore(cafe))}
              title={
                displayRating
                  ? 'Klik untuk memberi rating kafe ini'
                  : 'Belum ada ulasan — klik untuk jadi yang pertama menilai'
              }
              className="flex items-center gap-1 rounded-full border border-canvas-border bg-canvas-surface hover:border-crema-500 px-2.5 py-0.5 text-xs text-roast-700 transition-colors shrink-0"
            >
              <Star
                className={`h-3 w-3 ${
                  displayRating
                    ? 'fill-amber-500 text-amber-500'
                    : 'text-roast-300'
                }`}
              />
              <span className="font-mono font-semibold">
                {displayRating ?? 'Baru'}
              </span>
            </button>
          </div>

          <div className="mt-2 flex items-center gap-1.5 text-xs text-roast-500">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-roast-300" />
            <span className="truncate">{cafe.address}</span>
          </div>
        </div>

        {/* Spesifikasi teknis (Wi-Fi, Colokan, Kebisingan) */}
        {isSafaried ? (
          <>
            <div className="mt-5 grid grid-cols-3 gap-2.5 border-y border-canvas-border py-3.5 text-xs">
              {/* Wi-Fi */}
              <div className="rounded-xl border border-canvas-border bg-canvas-surface p-2.5 text-center">
                <div className="flex items-center justify-center gap-1 text-[11px] text-roast-400">
                  <Wifi className="h-3 w-3 text-accent-blue" />
                  <span>Wi-Fi</span>
                </div>
                <div className="mt-1 text-base font-bold text-roast-900 font-mono">
                  {hasWifi ? (
                    <>
                      {wifiSpeed} <span className="text-[10px] font-normal text-roast-400">Mbps</span>
                    </>
                  ) : (
                    <span className="text-xs font-sans text-roast-500">Tanpa Wi-Fi</span>
                  )}
                </div>
                <div className="text-[10px] text-accent-blue font-medium">
                  {!hasWifi
                    ? 'Fokus ngobrol'
                    : wifiStability === 'EXCELLENT'
                    ? 'Sangat Stabil'
                    : wifiStability === 'FAIR'
                    ? 'Cukup Stabil'
                    : 'Kurang Stabil'}
                </div>
              </div>

              {/* Colokan */}
              <div className="rounded-xl border border-canvas-border bg-canvas-surface p-2.5 text-center">
                <div className="flex items-center justify-center gap-1 text-[11px] text-roast-400">
                  <Plug className="h-3 w-3 text-crema-500" />
                  <span>Colokan</span>
                </div>
                <div className="mt-1 text-base font-bold text-roast-900">
                  {plugScore === 'PLENTY' ? 'Banyak' : plugScore === 'LIMITED' ? 'Terbatas' : 'Tidak Ada'}
                </div>
                <div className="text-[10px] text-roast-400">
                  {plugScore === 'PLENTY'
                    ? 'Di tiap meja'
                    : plugScore === 'LIMITED'
                    ? 'Area tertentu'
                    : 'Tanpa colokan'}
                </div>
              </div>

              {/* Suasana */}
              <div className="rounded-xl border border-canvas-border bg-canvas-surface p-2.5 text-center">
                <div className="flex items-center justify-center gap-1 text-[11px] text-roast-400">
                  <Volume2 className="h-3 w-3 text-accent-emerald" />
                  <span>Suasana</span>
                </div>
                <div className="mt-1 text-base font-bold text-roast-900">
                  {noiseLevel === 'QUIET' ? 'Tenang' : noiseLevel === 'MODERATE' ? 'Sedang' : 'Ramai'}
                </div>
                <div className="text-[10px] text-roast-400">
                  {noiseLevel === 'QUIET' ? 'Fokus nugas' : 'Musik kafe'}
                </div>
              </div>
            </div>

            {/* Fasilitas */}
            <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs text-roast-600">
              {amenities?.air_conditioned && (
                <span className="inline-flex items-center gap-1 rounded-full border border-canvas-border bg-canvas-surface px-2.5 py-0.5 text-[11px] font-medium text-roast-700">
                  <Wind className="h-3 w-3 text-roast-400" strokeWidth={1.75} />
                  <span>Ruang AC</span>
                </span>
              )}
              {amenities?.has_outdoor && (
                <span className="inline-flex items-center gap-1 rounded-full border border-canvas-border bg-canvas-surface px-2.5 py-0.5 text-[11px] font-medium text-roast-700">
                  <Trees className="h-3 w-3 text-roast-400" strokeWidth={1.75} />
                  <span>Area Terbuka</span>
                </span>
              )}
              {amenities?.has_prayer_room && (
                <span className="inline-flex items-center gap-1 rounded-full border border-canvas-border bg-canvas-surface px-2.5 py-0.5 text-[11px] font-medium text-roast-700">
                  <Sparkles className="h-3 w-3 text-roast-400" strokeWidth={1.75} />
                  <span>Mushola</span>
                </span>
              )}
              {hasLiveMusic && (
                <span className="inline-flex items-center gap-1 rounded-full border border-crema-200 bg-crema-50 px-2.5 py-0.5 text-[11px] font-medium text-crema-700">
                  <Music className="h-3 w-3" />
                  <span>Live music</span>
                </span>
              )}
              {amenities?.smoking_area && (
                <span className="inline-flex items-center gap-1 rounded-full border border-canvas-border bg-canvas-surface px-2.5 py-0.5 text-[11px] font-medium text-roast-700">
                  <Cigarette className="h-3 w-3 text-roast-400" />
                  <span>{formatEnumLabel(SMOKING_AREA_LABELS, amenities.smoking_area)}</span>
                </span>
              )}
              {amenities?.parking_info && (
                <span className="inline-flex items-center gap-1 rounded-full border border-canvas-border bg-canvas-surface px-2.5 py-0.5 text-[11px] font-medium text-roast-700">
                  {amenities.parking_info === 'MOTOR_ONLY' ? (
                    <Bike className="h-3 w-3 text-roast-400" />
                  ) : (
                    <Car className="h-3 w-3 text-roast-400" />
                  )}
                  <span>{formatEnumLabel(PARKING_INFO_LABELS, amenities.parking_info)}</span>
                </span>
              )}
              <span className="text-roast-400 text-[11px] font-mono ml-auto">
                {openNow === true ? 'Buka · ' : openNow === false ? 'Tutup · ' : ''}
                {auditedLabel ? `${auditedLabel} · ` : ''}
                {cafe.total_reviews} ulasan
              </span>
            </div>
          </>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-canvas-border bg-canvas-surface/80 p-3.5 text-xs text-roast-600">
            <p className="font-semibold text-roast-800">Spesifikasi WFC belum disafari tim</p>
            <p className="mt-1 text-[11px] leading-relaxed text-roast-500">
              Baru tersedia nama, alamat, dan titik Google Maps. Kamu bisa bantu ulas Wi-Fi &amp; colokan setelah mampir.
            </p>
            <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-roast-400">
              <span>{cafe.district || 'Surakarta'}</span>
              <span>{cafe.total_reviews} ulasan</span>
            </div>
          </div>
        )}

        <div className="mt-4">
          <CrowdPulseBar key={cafe.id} cafeId={cafe.id} initialPulse={cafe.live_pulse} compact />
        </div>
      </div>

      {/* Action Footer */}
      <div className="mt-6 flex items-center gap-2 border-t border-canvas-border pt-4">
        <button
          type="button"
          onClick={() => onExplore(cafe)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-roast-900 py-2.5 px-3 text-xs font-semibold text-white transition-all hover:bg-crema-500 active:scale-98 shadow-xs"
        >
          <span>Lihat Detail</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>

        {onReview && (
          <button
            type="button"
            onClick={() => onReview(cafe)}
            title="Beri rating & lapor Wi-Fi"
            className="flex items-center gap-1 rounded-full border border-crema-500/40 bg-crema-500/10 px-3 py-2 text-xs font-semibold text-crema-600 transition-colors hover:bg-crema-500 hover:text-white"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            <span>Ulas</span>
          </button>
        )}

        {isCurator && (
          <button
            type="button"
            onClick={() => onEdit(cafe)}
            title="Edit data fasilitas (Admin)"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-canvas-border text-roast-400 transition-colors hover:border-canvas-border-hover hover:text-roast-900 shrink-0"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </article>
  );
}
