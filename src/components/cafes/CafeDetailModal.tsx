'use client';

import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  api,
  getGoogleMapsPlaceUrl,
  normalizeCrowdDensity,
  normalizeNoiseLevel,
  normalizePlugScore,
  normalizeWifiStability,
} from '@/lib/api';
import { Cafe } from '@/types/cafe';
import CrowdPulseBar from '@/components/cafes/CrowdPulseBar';
import {
  CAPACITY_LABELS,
  CROWD_LABELS,
  PARK_LEVEL_LABELS,
  PARKING_INFO_LABELS,
  PRICE_TIER_LABELS,
  SEATING_TYPE_LABELS,
  SMOKING_AREA_LABELS,
  WIFI_POLICY_LABELS,
  formatEnumLabel,
  formatPriceRange,
} from '@/lib/labels';
import {
  X,
  MapPin,
  Clock,
  Wifi,
  Plug,
  Volume2,
  Share2,
  Check,
  Edit2,
  Star,
  ExternalLink,
  MessageSquarePlus,
  Trash2,
  Wind,
  Trees,
  Sparkles,
  Cigarette,
  Car,
  Armchair,
  Coffee,
  Music,
  Ruler,
} from 'lucide-react';

interface CafeDetailModalProps {
  cafe: Cafe | null;
  onClose: () => void;
  onEdit: (cafe: Cafe) => void;
  onReview?: (cafe: Cafe) => void;
  isCurator?: boolean;
}

export default function CafeDetailModal({
  cafe,
  onClose,
  onEdit,
  onReview,
  isCurator = false,
}: CafeDetailModalProps) {
  const queryClient = useQueryClient();
  const [copiedShare, setCopiedShare] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!cafe) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [cafe, onClose]);

  const { data: detailData } = useQuery({
    queryKey: ['cafe-detail', cafe?.id],
    queryFn: () => (cafe ? api.getCafeById(cafe.id) : null),
    enabled: !!cafe,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => api.deleteCafe(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cafes'] });
      queryClient.invalidateQueries({ queryKey: ['system-status'] });
      onClose();
    },
  });

  if (!cafe) return null;

  const currentCafe = detailData?.data || cafe;
  const amenities = currentCafe.amenities;
  const isSafaried = Boolean(amenities);
  const reviews = currentCafe.reviews || [];

  const avgFromReviews =
    reviews.length > 0
      ? reviews.reduce((acc, r) => acc + (r.rating || 0), 0) / reviews.length
      : null;
  const effectiveRating =
    typeof currentCafe.rating === 'number' && !Number.isNaN(currentCafe.rating)
      ? currentCafe.rating
      : avgFromReviews;
  const displayRating = effectiveRating !== null ? effectiveRating.toFixed(1) : null;

  const wifiStability = normalizeWifiStability(amenities?.wifi_stability);
  const plugScore = normalizePlugScore(amenities?.plug_score);
  const noiseLevel = normalizeNoiseLevel(amenities?.noise_level);
  const crowdNormalized = normalizeCrowdDensity(currentCafe.crowd_density);

  const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/cafe/${encodeURIComponent(
    currentCafe.slug || String(currentCafe.id)
  )}`;

  const handleShare = () => {
    if (navigator.share) {
      navigator
        .share({
          title: currentCafe.name,
          text: `Cek ${currentCafe.name} di cafepulse.`,
          url: shareUrl,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(shareUrl).then(() => {
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2000);
      }).catch(() => {});
    }
  };

  const mapsUrl = getGoogleMapsPlaceUrl(currentCafe);

  const getCrowdBadge = (density: string) => {
    switch (density) {
      case 'LOW':
        return {
          text: 'Sepi (Kondusif)',
          badge: 'border-emerald-200 bg-emerald-50 text-emerald-800',
        };
      case 'MODERATE':
        return {
          text: 'Keramaian Sedang',
          badge: 'border-amber-200 bg-amber-50 text-amber-800',
        };
      case 'FULL':
        return { text: 'Ramai / Penuh', badge: 'border-rose-200 bg-rose-50 text-rose-800' };
      default:
        return { text: 'Normal', badge: 'border-canvas-border bg-canvas-surface text-roast-700' };
    }
  };

  const crowd = isSafaried
    ? getCrowdBadge(crowdNormalized)
    : {
        text: 'Terdaftar · Belum disafari',
        badge: 'border-canvas-border bg-canvas-surface text-roast-600',
      };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div
        className="fixed inset-0 bg-roast-950/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cafe-detail-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-canvas-border bg-white text-roast-900 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-canvas-border bg-canvas-surface px-6 py-4">
          <div className="flex items-center gap-2 text-xs text-roast-500">
            <span className="font-mono font-semibold text-roast-900">Kafe #{currentCafe.id}</span>
            <span>/ Suasana &amp; Fasilitas Lengkap</span>
          </div>

          <div className="flex items-center gap-2">
            {onReview && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReview(currentCafe);
                }}
                className="flex items-center gap-1.5 rounded-full bg-crema-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-crema-600"
              >
                <MessageSquarePlus className="h-3 w-3" />
                <span>Beri Rating</span>
              </button>
            )}

            {isCurator && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(currentCafe);
                }}
                className="flex items-center gap-1.5 rounded-full border border-canvas-border bg-white px-3 py-1.5 text-xs font-semibold text-roast-900 transition-colors hover:border-canvas-border-hover hover:bg-canvas-bg"
              >
                <Edit2 className="h-3 w-3" />
                <span>Edit Data</span>
              </button>
            )}

            {isCurator && (
              <button
                type="button"
                onClick={() => {
                  if (!confirmDelete) {
                    setConfirmDelete(true);
                    setTimeout(() => setConfirmDelete(false), 3000);
                    return;
                  }
                  deleteMutation.mutate(currentCafe.id);
                }}
                title="Hapus kafe (klik 2x untuk konfirmasi)"
                className={`flex items-center justify-center rounded-full border px-2.5 h-7 text-[11px] font-semibold transition-colors ${
                  confirmDelete
                    ? 'border-rose-600 bg-rose-600 text-white'
                    : 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white'
                }`}
              >
                {confirmDelete ? 'Yakin?' : <Trash2 className="h-3.5 w-3.5" />}
              </button>
            )}

            <button
              type="button"
              onClick={handleShare}
              className="flex items-center gap-1.5 rounded-full border border-canvas-border bg-white px-3 py-1.5 text-xs font-semibold text-roast-900 transition-colors hover:border-canvas-border-hover hover:bg-canvas-bg"
            >
              {copiedShare ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" />
                  <span className="hidden sm:inline">Tersalin</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3 w-3" />
                  <span className="hidden sm:inline">Bagikan</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup detail kafe"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-canvas-border bg-white text-roast-400 transition-colors hover:text-roast-900 hover:border-canvas-border-hover"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto overscroll-contain p-6 space-y-6">
          <CrowdPulseBar key={currentCafe.id} cafeId={currentCafe.id} initialPulse={currentCafe.live_pulse} />

          <div className="rounded-xl border border-canvas-border bg-canvas-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-roast-400 uppercase tracking-wider">
                    Sudut Kafe {currentCafe.district ? `• ${currentCafe.district}` : 'Surakarta'}
                  </span>
                  {currentCafe.category && (
                    <span className="rounded-full bg-crema-500/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-crema-600">
                      {currentCafe.category}
                    </span>
                  )}
                </div>
                <h2 id="cafe-detail-title" className="mt-1 text-2xl font-extrabold tracking-tight text-roast-900">
                  {currentCafe.name}
                </h2>
              </div>

              <div
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${crowd.badge}`}
              >
                {crowd.text}
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-2 border-t border-canvas-border pt-3 text-xs text-roast-600 sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-roast-400" />
                <span>{currentCafe.address}</span>
              </div>
              <div className="flex items-center gap-2 sm:justify-end">
                <Clock className="h-3.5 w-3.5 shrink-0 text-roast-400" />
                <span className="font-mono">
                  Buka: {currentCafe.opening_hours || 'Belum dicatat'}
                </span>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-canvas-border pt-3 text-xs">
              <span className="text-roast-400 font-mono">
                Koordinat: {currentCafe.latitude?.toFixed(4)}, {currentCafe.longitude?.toFixed(4)}
              </span>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 font-semibold text-crema-600 hover:underline"
              >
                <span>Buka di Google Maps</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-mono font-semibold text-roast-400 uppercase tracking-wider mb-3">
              Kenyamanan &amp; Fasilitas Tempat
            </h3>

            {isSafaried ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-canvas-border bg-canvas-surface p-4">
                  <div className="flex items-center justify-between text-roast-500 text-xs">
                    <span>Kecepatan Unduh</span>
                    <Wifi className="h-3.5 w-3.5 text-accent-blue" />
                  </div>
                  <div className="mt-2 text-2xl font-bold font-mono text-roast-900">
                    {amenities?.has_wifi === false ? (
                      <span className="text-lg">Tanpa Wi-Fi</span>
                    ) : (
                      <>
                        {amenities?.wifi_speed_mbps ?? '-'}
                        {amenities?.wifi_speed_mbps ? (
                          <span className="ml-1 text-xs font-normal text-roast-400">Mbps</span>
                        ) : null}
                      </>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-roast-500">
                    {amenities?.has_wifi === false ? (
                      <span>Tidak tersedia Wi-Fi</span>
                    ) : (
                      <>
                        {amenities?.wifi_policy
                          ? `${formatEnumLabel(WIFI_POLICY_LABELS, amenities.wifi_policy)} · `
                          : 'Stabilitas: '}
                        <span className="text-accent-blue font-semibold">
                          {wifiStability === 'EXCELLENT'
                            ? 'Sangat Stabil'
                            : wifiStability === 'FAIR'
                            ? 'Cukup Stabil'
                            : 'Kurang Stabil'}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-canvas-border bg-canvas-surface p-4">
                  <div className="flex items-center justify-between text-roast-500 text-xs">
                    <span>Ketersediaan Daya</span>
                    <Plug className="h-3.5 w-3.5 text-crema-500" />
                  </div>
                  <div className="mt-2 text-2xl font-bold text-roast-900">
                    {plugScore === 'PLENTY'
                      ? 'Banyak'
                      : plugScore === 'LIMITED'
                      ? 'Terbatas'
                      : 'Tidak Ada'}
                  </div>
                  <div className="mt-1 text-xs text-roast-500">
                    {plugScore === 'PLENTY'
                      ? 'Colokan di tiap meja'
                      : plugScore === 'LIMITED'
                      ? 'Di dinding tertentu'
                      : 'Tanpa akses stopkontak'}
                  </div>
                </div>

                <div className="rounded-xl border border-canvas-border bg-canvas-surface p-4">
                  <div className="flex items-center justify-between text-roast-500 text-xs">
                    <span>Tingkat Kebisingan</span>
                    <Volume2 className="h-3.5 w-3.5 text-emerald-600" />
                  </div>
                  <div className="mt-2 text-2xl font-bold text-emerald-700">
                    {noiseLevel === 'QUIET'
                      ? 'Tenang'
                      : noiseLevel === 'MODERATE'
                      ? 'Sedang'
                      : 'Ramai'}
                  </div>
                  <div className="mt-1 text-xs text-roast-500">
                    {noiseLevel === 'QUIET'
                      ? 'Kondusif untuk fokus nugas'
                      : 'Suasana musik santai'}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-canvas-border bg-canvas-surface p-5 text-xs text-roast-600 space-y-1.5">
                <p className="font-semibold text-roast-900">Terdaftar · Belum disafari tim</p>
                <p className="leading-relaxed">
                  Data Wi-Fi, colokan, kebisingan, AC, mushola, dan parkir untuk tempat ini belum kami cek langsung di lapangan. Kalau kamu pernah mampir, bantu bagikan lewat tombol <strong>Beri Rating</strong>.
                </p>
              </div>
            )}
          </div>

          {isSafaried && (
          <div>
            <h3 className="text-xs font-mono font-semibold text-roast-400 uppercase tracking-wider mb-3">
              Fasilitas Pendukung
            </h3>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
              <div
                className={`flex items-center gap-2 rounded-xl border p-3 ${
                  amenities?.air_conditioned
                    ? 'border-canvas-border bg-white text-roast-900 font-medium'
                    : 'border-canvas-border/50 bg-canvas-surface text-roast-400'
                }`}
              >
                <Wind className="h-3.5 w-3.5 shrink-0 text-roast-500" strokeWidth={1.75} />
                <span>Ruangan Ber-AC</span>
              </div>

              <div
                className={`flex items-center gap-2 rounded-xl border p-3 ${
                  amenities?.has_outdoor
                    ? 'border-canvas-border bg-white text-roast-900 font-medium'
                    : 'border-canvas-border/50 bg-canvas-surface text-roast-400'
                }`}
              >
                <Trees className="h-3.5 w-3.5 shrink-0 text-roast-500" strokeWidth={1.75} />
                <span>Area Outdoor</span>
              </div>

              <div
                className={`flex items-center gap-2 rounded-xl border p-3 ${
                  amenities?.has_prayer_room
                    ? 'border-canvas-border bg-white text-roast-900 font-medium'
                    : 'border-canvas-border/50 bg-canvas-surface text-roast-400'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-roast-500" strokeWidth={1.75} />
                <span>Mushola Tersedia</span>
              </div>

              {amenities?.smoking_area && (
                <div className="flex items-center gap-2 rounded-xl border border-canvas-border bg-white p-3 text-roast-900 font-medium">
                  <Cigarette className="h-3.5 w-3.5 shrink-0 text-roast-500" strokeWidth={1.75} />
                  <span>{formatEnumLabel(SMOKING_AREA_LABELS, amenities.smoking_area)}</span>
                </div>
              )}

              {amenities?.parking_info && (
                <div className="flex items-center gap-2 rounded-xl border border-canvas-border bg-white p-3 text-roast-900 font-medium">
                  <Car className="h-3.5 w-3.5 shrink-0 text-roast-500" strokeWidth={1.75} />
                  <span>{formatEnumLabel(PARKING_INFO_LABELS, amenities.parking_info)}</span>
                </div>
              )}

              {amenities?.seating_type && (
                <div className="flex items-center gap-2 rounded-xl border border-canvas-border bg-white p-3 text-roast-900 font-medium">
                  <Armchair className="h-3.5 w-3.5 shrink-0 text-roast-500" strokeWidth={1.75} />
                  <span>Duduk: {formatEnumLabel(SEATING_TYPE_LABELS, amenities.seating_type)}</span>
                </div>
              )}

              {amenities?.price_tier && (
                <div className="flex items-center gap-2 rounded-xl border border-canvas-border bg-white p-3 text-roast-900 font-medium">
                  <Coffee className="h-3.5 w-3.5 shrink-0 text-roast-500" strokeWidth={1.75} />
                  <span>{formatEnumLabel(PRICE_TIER_LABELS, amenities.price_tier)}</span>
                </div>
              )}

              {amenities?.has_live_music && (
                <div className="flex items-center gap-2 rounded-xl border border-crema-200 bg-crema-50 p-3 text-crema-800 font-medium sm:col-span-3">
                  <Music className="h-3.5 w-3.5 shrink-0 text-crema-600" strokeWidth={1.75} />
                  <span>
                    Live music
                    {amenities.live_music_schedule ? ` · ${amenities.live_music_schedule}` : ''}
                  </span>
                </div>
              )}
              {amenities?.specs_detail && (
                <>
                  {amenities.specs_detail.price?.drink && (
                    <div className="flex items-center gap-2 rounded-xl border border-canvas-border bg-white p-3 text-roast-900 font-medium">
                      <Coffee className="h-3.5 w-3.5 shrink-0 text-roast-500" strokeWidth={1.75} />
                      <span>Minuman: {formatPriceRange(amenities.specs_detail.price.drink)}</span>
                    </div>
                  )}
                  {amenities.specs_detail.price?.food && (
                    <div className="flex items-center gap-2 rounded-xl border border-canvas-border bg-white p-3 text-roast-900 font-medium">
                      <Coffee className="h-3.5 w-3.5 shrink-0 text-roast-500" strokeWidth={1.75} />
                      <span>Makanan: {formatPriceRange(amenities.specs_detail.price.food)}</span>
                    </div>
                  )}
                  {amenities.specs_detail.price?.pastry && (
                    <div className="flex items-center gap-2 rounded-xl border border-canvas-border bg-white p-3 text-roast-900 font-medium">
                      <Coffee className="h-3.5 w-3.5 shrink-0 text-roast-500" strokeWidth={1.75} />
                      <span>Pastry: {formatPriceRange(amenities.specs_detail.price.pastry)}</span>
                    </div>
                  )}
                  {amenities.specs_detail.capacity_tier && (
                    <div className="flex items-center gap-2 rounded-xl border border-canvas-border bg-white p-3 text-roast-900 font-medium">
                      <Ruler className="h-3.5 w-3.5 shrink-0 text-roast-500" strokeWidth={1.75} />
                      <span>
                        {formatEnumLabel(CAPACITY_LABELS, amenities.specs_detail.capacity_tier)}
                        {amenities.specs_detail.zone_notes ? ` · ${amenities.specs_detail.zone_notes}` : ''}
                      </span>
                    </div>
                  )}
                  {(amenities.specs_detail.parking?.motor || amenities.specs_detail.parking?.car) && (
                    <div className="flex items-center gap-2 rounded-xl border border-canvas-border bg-white p-3 text-roast-900 font-medium sm:col-span-2">
                      <Car className="h-3.5 w-3.5 shrink-0 text-roast-500" strokeWidth={1.75} />
                      <span>
                        {[
                          amenities.specs_detail.parking?.motor
                            ? `Motor: ${formatEnumLabel(PARK_LEVEL_LABELS, amenities.specs_detail.parking.motor)}`
                            : '',
                          amenities.specs_detail.parking?.car
                            ? `Mobil: ${formatEnumLabel(PARK_LEVEL_LABELS, amenities.specs_detail.parking.car)}`
                            : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </div>
                  )}
                  {amenities.specs_detail.seating_zones && amenities.specs_detail.seating_zones.length > 0 && (
                    <div className="rounded-xl border border-canvas-border bg-white p-3 text-roast-900 sm:col-span-3">
                      <span className="font-semibold text-roast-500 mr-1.5">Area duduk:</span>
                      <span>{amenities.specs_detail.seating_zones.join(', ')}</span>
                    </div>
                  )}
                  {amenities.specs_detail.plug_details && amenities.specs_detail.plug_details.length > 0 && (
                    <div className="rounded-xl border border-canvas-border bg-white p-3 text-roast-900 sm:col-span-3">
                      <span className="font-semibold text-roast-500 mr-1.5">Colokan:</span>
                      <span>{amenities.specs_detail.plug_details.join(', ')}</span>
                    </div>
                  )}
                  {amenities.specs_detail.smoking_areas && amenities.specs_detail.smoking_areas.length > 0 && (
                    <div className="rounded-xl border border-canvas-border bg-white p-3 text-roast-900 sm:col-span-3">
                      <span className="font-semibold text-roast-500 mr-1.5">Merokok / Vape:</span>
                      <span>{amenities.specs_detail.smoking_areas.join(', ')}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
          )}

          <div className="border-t border-canvas-border pt-5">
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="text-xs font-mono font-semibold text-roast-400 uppercase tracking-wider">
                Ulasan &amp; Cerita Pengunjung ({reviews.length})
              </h3>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 text-xs text-roast-900">
                  <Star
                    className={`h-3.5 w-3.5 ${
                      displayRating ? 'fill-amber-500 text-amber-500' : 'text-roast-300'
                    }`}
                  />
                  <span className="font-mono font-bold">
                    {displayRating ? `${displayRating} / 5.0` : 'Belum ada rating'}
                  </span>
                </div>
                {onReview && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onReview(currentCafe);
                    }}
                    className="rounded-full bg-roast-900 hover:bg-crema-500 text-white px-3 py-1 text-[11px] font-mono font-bold transition-colors"
                  >
                    + Tulis Ulasan
                  </button>
                )}
              </div>
            </div>

            {reviews.length === 0 ? (
              <div className="rounded-xl border border-canvas-border bg-canvas-surface p-5 text-center text-xs text-roast-400 space-y-2">
                <p>Belum ada ulasan tertulis untuk kafe ini.</p>
                {onReview && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onReview(currentCafe);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-crema-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-crema-600 transition-colors"
                  >
                    <Star className="h-3 w-3 fill-current" />
                    <span>Jadi yang Pertama Mengulas!</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-canvas-border bg-canvas-surface p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-canvas-border pb-2.5 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-roast-900">
                          {rev.reviewer_name || `Kontributor #${rev.user_id || rev.id}`}
                        </span>
                        <div className="flex text-amber-500">
                          {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                            <Star key={i} className="h-2.5 w-2.5 fill-amber-500" />
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-roast-500">
                        {rev.verified_wifi_speed && (
                          <span className="rounded-full bg-accent-blue/10 px-2 py-0.5 text-accent-blue font-mono font-medium">
                            {rev.verified_wifi_speed} Mbps
                          </span>
                        )}
                        {rev.verified_crowd && (
                          <span>Keramaian: {formatEnumLabel(CROWD_LABELS, rev.verified_crowd)}</span>
                        )}
                      </div>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-roast-700">
                      &ldquo;{rev.comment}&rdquo;
                    </p>

                    <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-roast-400">
                      <span>{rev.created_at ? rev.created_at.slice(0, 10) : '-'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
