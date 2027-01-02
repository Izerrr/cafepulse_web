import type { Metadata } from 'next';
import { cache, Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  MapPin,
  Plug,
  Star,
  Volume2,
  Wifi,
} from 'lucide-react';
import { Cafe } from '@/types/cafe';
import {
  formatLastAudited,
  getGoogleMapsPlaceUrl,
  isCafeOpenNow,
  normalizeCrowdDensity,
  normalizeNoiseLevel,
  normalizePlugScore,
  normalizeWifiStability,
} from '@/lib/api';
import {
  PARKING_INFO_LABELS,
  PRICE_TIER_LABELS,
  SEATING_TYPE_LABELS,
  SMOKING_AREA_LABELS,
  WIFI_POLICY_LABELS,
  formatEnumLabel,
} from '@/lib/labels';
import CafeSlugActions from '@/components/cafes/CafeSlugActions';

const PRIMARY_API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://api.cafepulse.izerworks.my.id';
const FALLBACK_API_URL = 'https://cafepulse-api.vercel.app';

const fetchCafe = cache(async (slug: string): Promise<Cafe | null> => {
  const encoded = encodeURIComponent(slug);
  for (const base of [PRIMARY_API_URL, FALLBACK_API_URL]) {
    try {
      const res = await fetch(`${base}/api/cafes/${encoded}`, {
        cache: 'no-store',
      });
      if (!res.ok) continue;
      const body = await res.json();
      if (body?.data) return body.data as Cafe;
    } catch {
      // try fallback
    }
  }
  return null;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cafe = await fetchCafe(slug);
  if (!cafe) {
    return { title: 'Kafe tidak ditemukan — CafePulse Solo' };
  }
  const wifiPart = !cafe.amenities
    ? 'Belum disafari tim'
    : cafe.amenities.has_wifi === false
    ? 'Tanpa Wi-Fi'
    : cafe.amenities.wifi_speed_mbps
    ? `Wi-Fi ${cafe.amenities.wifi_speed_mbps} Mbps`
    : 'Info Wi-Fi';
  const hoursPart = cafe.opening_hours ? ` · Jam buka ${cafe.opening_hours}` : '';
  const description = `${cafe.address} · ${wifiPart}${hoursPart}. Cek detail tempat kerja dan ulasan pengunjung di CafePulse Solo.`;
  const canonicalUrl = `https://cafepulse.izerworks.my.id/cafe/${encodeURIComponent(slug)}`;
  return {
    title: `${cafe.name} — CafePulse Solo`,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: `${cafe.name} — Info Wi-Fi & Colokan di Solo`,
      description,
      url: canonicalUrl,
      type: 'article',
    },
  };
}

async function CafeDetailContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cafe = await fetchCafe(slug);
  if (!cafe) notFound();

  const amenities = cafe.amenities;
  const isSafaried = Boolean(amenities);
  const wifiStability = normalizeWifiStability(amenities?.wifi_stability);
  const plugScore = normalizePlugScore(amenities?.plug_score);
  const noiseLevel = normalizeNoiseLevel(amenities?.noise_level);
  const crowd = normalizeCrowdDensity(cafe.crowd_density);
  const openNow = isCafeOpenNow(cafe.opening_hours);
  const auditedLabel = formatLastAudited(cafe.last_audited_at);
  const mapsUrl = getGoogleMapsPlaceUrl(cafe);
  const reviews = cafe.reviews || [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-canvas-border bg-white px-4 py-2 text-xs font-semibold text-roast-800 hover:border-crema-500 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Peta Solo</span>
        </Link>

        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-roast-900 px-4 py-2 text-xs font-semibold text-white hover:bg-crema-500 transition-colors"
        >
          <span>Buka Rute Google Maps</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <article className="rounded-3xl border border-canvas-border bg-white p-6 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-3 border-b border-canvas-border pb-6">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            {isSafaried ? (
              <span
                className={`rounded-full border px-3 py-0.5 ${
                  crowd === 'LOW'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : crowd === 'MODERATE'
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                {crowd === 'LOW' ? 'Sepi' : crowd === 'MODERATE' ? 'Sedang' : 'Ramai'}
              </span>
            ) : (
              <span className="rounded-full border border-canvas-border bg-canvas-surface px-3 py-0.5 text-roast-600">
                Terdaftar · Belum disafari
              </span>
            )}

            {openNow !== null && (
              <span
                className={`rounded-full border px-3 py-0.5 ${
                  openNow
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-canvas-border bg-canvas-surface text-roast-600'
                }`}
              >
                {openNow ? 'Buka sekarang' : 'Tutup'}
              </span>
            )}

            {auditedLabel && (
              <span className="rounded-full border border-canvas-border bg-canvas-surface px-3 py-0.5 font-mono font-normal text-roast-500">
                {auditedLabel}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-roast-900">
                {cafe.name}
              </h1>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-roast-600">
                <MapPin className="h-4 w-4 shrink-0 text-crema-500" />
                <span>{cafe.address}</span>
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-mono text-roast-500">
                <Clock className="h-3.5 w-3.5 shrink-0 text-roast-400" />
                <span>{cafe.opening_hours || 'Jam buka belum dicatat'}</span>
              </p>
            </div>

            <div className="flex items-center gap-1.5 rounded-2xl border border-canvas-border bg-canvas-surface px-4 py-2 text-sm font-mono font-bold text-roast-900">
              <Star
                className={`h-4 w-4 ${
                  cafe.rating ? 'fill-amber-500 text-amber-500' : 'text-roast-300'
                }`}
              />
              <span>{cafe.rating ? cafe.rating.toFixed(1) : 'Baru'}</span>
              <span className="text-[11px] font-normal text-roast-500">
                ({cafe.total_reviews})
              </span>
            </div>
          </div>
        </div>

        {isSafaried ? (
          <>
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-canvas-border bg-canvas-surface p-4">
                <div className="flex items-center gap-1.5 text-xs text-roast-500">
                  <Wifi className="h-4 w-4 text-accent-blue" />
                  <span>Wi-Fi</span>
                </div>
                <p className="mt-1.5 text-xl font-bold font-mono text-roast-900">
                  {amenities?.has_wifi === false
                    ? 'Tanpa Wi-Fi'
                    : amenities?.wifi_speed_mbps
                    ? `${amenities.wifi_speed_mbps} Mbps`
                    : 'Belum diuji'}
                </p>
                <p className="text-xs text-roast-500">
                  {amenities?.has_wifi === false
                    ? 'Fokus ngobrol'
                    : wifiStability === 'EXCELLENT'
                    ? 'Stabil'
                    : wifiStability === 'FAIR'
                    ? 'Cukup stabil'
                    : 'Kurang stabil'}
                  {amenities?.has_wifi !== false && amenities?.wifi_policy
                    ? ` · ${formatEnumLabel(WIFI_POLICY_LABELS, amenities.wifi_policy)}`
                    : ''}
                </p>
              </div>

              <div className="rounded-2xl border border-canvas-border bg-canvas-surface p-4">
                <div className="flex items-center gap-1.5 text-xs text-roast-500">
                  <Plug className="h-4 w-4 text-crema-500" />
                  <span>Colokan</span>
                </div>
                <p className="mt-1.5 text-xl font-bold text-roast-900">
                  {plugScore === 'PLENTY' ? 'Banyak' : plugScore === 'LIMITED' ? 'Terbatas' : 'Tidak ada'}
                </p>
                <p className="text-xs text-roast-500">
                  {amenities?.seating_type
                    ? `Kursi: ${formatEnumLabel(SEATING_TYPE_LABELS, amenities.seating_type)}`
                    : 'Cek posisi meja'}
                </p>
              </div>

              <div className="rounded-2xl border border-canvas-border bg-canvas-surface p-4">
                <div className="flex items-center gap-1.5 text-xs text-roast-500">
                  <Volume2 className="h-4 w-4 text-accent-emerald" />
                  <span>Kebisingan</span>
                </div>
                <p className="mt-1.5 text-xl font-bold text-roast-900">
                  {noiseLevel === 'QUIET' ? 'Tenang' : noiseLevel === 'MODERATE' ? 'Sedang' : 'Ramai'}
                </p>
                <p className="text-xs text-roast-500">
                  {amenities?.price_tier
                    ? formatEnumLabel(PRICE_TIER_LABELS, amenities.price_tier)
                    : 'Info harga belum ada'}
                </p>
              </div>
            </section>

            <section className="flex flex-wrap gap-2 text-xs">
              {amenities?.air_conditioned && (
                <span className="rounded-full border border-canvas-border bg-canvas-surface px-3 py-1">
                  Ruang AC
                </span>
              )}
              {amenities?.has_outdoor && (
                <span className="rounded-full border border-canvas-border bg-canvas-surface px-3 py-1">
                  Area outdoor
                </span>
              )}
              {amenities?.has_prayer_room && (
                <span className="rounded-full border border-canvas-border bg-canvas-surface px-3 py-1">
                  Mushola
                </span>
              )}
              {amenities?.has_live_music && (
                <span className="rounded-full border border-crema-200 bg-crema-50 text-crema-700 px-3 py-1">
                  Live music{amenities.live_music_schedule ? ` · ${amenities.live_music_schedule}` : ''}
                </span>
              )}
              {amenities?.smoking_area && (
                <span className="rounded-full border border-canvas-border bg-canvas-surface px-3 py-1">
                  {formatEnumLabel(SMOKING_AREA_LABELS, amenities.smoking_area)}
                </span>
              )}
              {amenities?.parking_info && (
                <span className="rounded-full border border-canvas-border bg-canvas-surface px-3 py-1">
                  {formatEnumLabel(PARKING_INFO_LABELS, amenities.parking_info)}
                </span>
              )}
            </section>
          </>
        ) : (
          <section className="rounded-2xl border border-dashed border-canvas-border bg-canvas-surface p-5 text-sm text-roast-600 space-y-1">
            <p className="font-semibold text-roast-900">Spesifikasi WFC belum disafari tim</p>
            <p className="text-xs leading-relaxed">
              Tempat ini baru tercatat dengan nama, alamat, dan titik Google Maps. Tim kami akan melengkapi info Wi-Fi, colokan, kebisingan, dan fasilitas setelah kunjungan lapangan.
            </p>
          </section>
        )}

        <CafeSlugActions cafe={cafe} />

        <section className="space-y-3 border-t border-canvas-border pt-6">
          <h2 className="text-sm font-bold text-roast-900">
            Ulasan Pengunjung ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <p className="text-xs text-roast-500">
              Belum ada ulasan untuk tempat ini. Buka dari halaman utama untuk menambahkan ulasan atau laporan kecepatan Wi-Fi.
            </p>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-canvas-border bg-canvas-surface p-4 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-roast-900">
                      {rev.reviewer_name || 'Pengunjung'}
                    </span>
                    <span className="font-mono text-amber-700">★ {rev.rating}/5</span>
                  </div>
                  <p className="mt-1.5 text-roast-700 leading-relaxed">{rev.comment}</p>
                  {rev.verified_wifi_speed ? (
                    <p className="mt-1.5 font-mono text-[11px] text-roast-500">
                      Speedtest dilaporkan: {rev.verified_wifi_speed} Mbps
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>
      </article>
    </div>
  );
}

export default function CafeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="min-h-screen bg-canvas-bg text-roast-900">
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="h-72 rounded-3xl border border-canvas-border bg-white animate-pulse" />
          </div>
        }
      >
        <CafeDetailContent params={params} />
      </Suspense>
    </main>
  );
}
