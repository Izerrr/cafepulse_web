import {
  Cafe,
  CafeDetailResponse,
  CafeListResponse,
  CafeReview,
  CreateCafeInput,
  CreateReviewInput,
  CrowdDensity,
  MapsPlaceCandidate,
  NoiseLevel,
  PlaceCategory,
  PlugScore,
  PublicSettings,
  SiteEventInput,
  SuggestionInput,
  SystemStatus,
  UpdateCafeInput,
  WifiStability,
} from '@/types/cafe';
import { getStoredWritePin } from '@/hooks/useUserRole';

const PRIMARY_API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://api.cafepulse.izerworks.my.id';
const FALLBACK_API_URL = 'https://cafepulse-api.vercel.app';

const LOCAL_REVIEWS_KEY = 'cafepulse_community_reviews_v1';
const ADMIN_TOKEN_KEY = 'cafepulse_admin_jwt';

export function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } catch {
    // ignore storage errors
  }
}

export function clearAdminToken() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function isCafeOpenNow(openingHours?: string | null): boolean | null {
  if (!openingHours) return null;
  const raw = openingHours.trim().toLowerCase();
  if (raw.includes('24 jam') || raw.includes('24/7') || raw.includes('24h')) {
    return true;
  }
  const match = raw.match(/(\d{1,2})[.:](\d{2})\s*[-–—]\s*(\d{1,2})[.:](\d{2})/);
  if (!match) return null;

  const startMins = Number(match[1]) * 60 + Number(match[2]);
  const endMins = Number(match[3]) * 60 + Number(match[4]);

  // Compute current time in WIB (UTC+7)
  const now = new Date();
  const wibHours = (now.getUTCHours() + 7) % 24;
  const nowMins = wibHours * 60 + now.getUTCMinutes();

  if (endMins > startMins) {
    return nowMins >= startMins && nowMins <= endMins;
  }
  // Overnight schedule (e.g. 17:00 - 02:00)
  return nowMins >= startMins || nowMins <= endMins;
}

export function formatLastAudited(isoDate?: string | null): string | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  const diffDays = Math.floor((Date.now() - parsed.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Dicek hari ini';
  if (diffDays === 1) return 'Dicek kemarin';
  if (diffDays < 30) return `Dicek ${diffDays} hari lalu`;
  const months = Math.floor(diffDays / 30);
  return months <= 3 ? `Dicek ${months} bln lalu` : 'Perlu dicek ulang';
}

export function normalizeCrowdDensity(value?: string | null): CrowdDensity {
  const upper = (value || 'MODERATE').toUpperCase();
  if (upper === 'LOW') return 'LOW';
  if (upper === 'FULL' || upper === 'HIGH') return 'FULL';
  return 'MODERATE';
}

export function normalizeWifiStability(value?: string | null): WifiStability {
  const upper = (value || 'FAIR').toUpperCase();
  if (upper === 'EXCELLENT' || upper === 'GOOD') return 'EXCELLENT';
  if (upper === 'POOR') return 'POOR';
  return 'FAIR';
}

export function normalizePlugScore(value?: string | null): PlugScore {
  const upper = (value || 'LIMITED').toUpperCase();
  if (upper === 'PLENTY') return 'PLENTY';
  if (upper === 'NONE') return 'NONE';
  return 'LIMITED';
}

export function normalizeNoiseLevel(value?: string | null): NoiseLevel {
  const upper = (value || 'MODERATE').toUpperCase();
  if (upper === 'QUIET') return 'QUIET';
  if (upper === 'NOISY') return 'NOISY';
  return 'MODERATE';
}

export function extractGoogleMapsUrlFromInput(input: string): string | null {
  const match = input.trim().match(/https?:\/\/[^\s<>"']+/i);
  if (!match) return null;
  try {
    const parsed = new URL(match[0].replace(/[.,);]+$/, ''));
    const host = parsed.hostname.toLowerCase();
    const isGmapsHost =
      host === 'maps.app.goo.gl' ||
      (host === 'goo.gl' && parsed.pathname.startsWith('/maps')) ||
      ((host === 'google.com' ||
        host === 'www.google.com' ||
        host === 'google.co.id' ||
        host === 'www.google.co.id') &&
        (parsed.pathname.startsWith('/maps') || parsed.pathname.startsWith('/url'))) ||
      host === 'maps.google.com' ||
      host === 'maps.google.co.id';
    return isGmapsHost ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function inferPlaceCategory(
  name: string,
  amenity?: string,
  cuisine?: string
): PlaceCategory {
  const lower = `${name} ${amenity || ''} ${cuisine || ''}`.toLowerCase();
  if (
    lower.includes('warkop') ||
    lower.includes('warmindo') ||
    lower.includes('wedangan') ||
    lower.includes('angkringan') ||
    lower.includes('kedai kopi')
  ) {
    return 'warkop';
  }
  if (
    lower.includes('kopi') ||
    lower.includes('coffee') ||
    lower.includes('cafe') ||
    lower.includes('kafe') ||
    lower.includes('roastery') ||
    lower.includes('espresso') ||
    amenity === 'cafe'
  ) {
    return 'cafe';
  }
  return 'resto';
}

export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isPlaceAlreadySynced(
  candidate: MapsPlaceCandidate,
  existingCafes: Cafe[]
): boolean {
  const candNorm = candidate.name.toLowerCase().trim();
  const candPlaceId = candidate.place_id?.trim();

  for (const cafe of existingCafes) {
    if (candPlaceId && cafe.google_place_id && cafe.google_place_id === candPlaceId) {
      return true;
    }

    const existingNorm = cafe.name.toLowerCase().trim();
    const hasCoords =
      typeof cafe.latitude === 'number' &&
      typeof cafe.longitude === 'number' &&
      !Number.isNaN(cafe.latitude) &&
      !Number.isNaN(cafe.longitude);

    const dist = hasCoords
      ? calculateDistanceMeters(
          candidate.latitude,
          candidate.longitude,
          cafe.latitude,
          cafe.longitude
        )
      : null;

    if (existingNorm === candNorm && (dist === null || dist < 250)) {
      return true;
    }

    if (dist !== null) {
      if (dist < 15) return true;
      const shorterLen = Math.min(existingNorm.length, candNorm.length);
      if (
        dist < 60 &&
        shorterLen >= 5 &&
        (existingNorm.includes(candNorm) || candNorm.includes(existingNorm))
      ) {
        return true;
      }
    }
  }
  return false;
}

export const CURATED_SOLO_PLACES: MapsPlaceCandidate[] = [
  {
    id: 'gmap-tanaku',
    name: 'Tanaku Kopi Manahan',
    address: 'Jl. Menteri Supeno No. 17, Manahan, Banjarsari, Surakarta',
    district: 'Banjarsari',
    latitude: -7.5542,
    longitude: 110.8055,
    google_maps_url: 'https://maps.google.com/?q=Tanaku+Kopi+Manahan+Surakarta',
    category: 'cafe',
    source: 'google_maps_curated',
  },
  {
    id: 'gmap-coldnbrew-sr',
    name: "Cold 'N Brew Slamet Riyadi",
    address: 'Jl. Brigjen Slamet Riyadi No. 300, Sriwedari, Laweyan, Surakarta',
    district: 'Laweyan',
    latitude: -7.5678,
    longitude: 110.8112,
    google_maps_url: 'https://maps.google.com/?q=Cold+N+Brew+Slamet+Riyadi+Surakarta',
    category: 'cafe',
    source: 'google_maps_curated',
  },
  {
    id: 'gmap-natahati',
    name: 'Natahati Coffee & Eatery',
    address: 'Jl. Punggawan No. 6, Punggawan, Banjarsari, Surakarta',
    district: 'Banjarsari',
    latitude: -7.5588,
    longitude: 110.8174,
    google_maps_url: 'https://maps.google.com/?q=Natahati+Coffee+Surakarta',
    category: 'cafe',
    source: 'google_maps_curated',
  },
  {
    id: 'gmap-kopinako',
    name: 'Kopi Nako Solo',
    address: 'Jl. M.T. Haryono No. 10, Manahan, Banjarsari, Surakarta',
    district: 'Banjarsari',
    latitude: -7.5521,
    longitude: 110.8091,
    google_maps_url: 'https://maps.google.com/?q=Kopi+Nako+Manahan+Surakarta',
    category: 'cafe',
    source: 'google_maps_curated',
  },
  {
    id: 'gmap-kolektif',
    name: 'Kolektif Coffee & Space',
    address: 'Jl. Teuku Umar No. 48, Keprabon, Banjarsari, Surakarta',
    district: 'Banjarsari',
    latitude: -7.5691,
    longitude: 110.8224,
    google_maps_url: 'https://maps.google.com/?q=Kolektif+Coffee+Keprabon+Surakarta',
    category: 'cafe',
    source: 'google_maps_curated',
  },
  {
    id: 'gmap-loske',
    name: 'Loske Coffee Service',
    address: 'Jl. Teuku Umar No. 50, Keprabon, Banjarsari, Surakarta',
    district: 'Banjarsari',
    latitude: -7.56948,
    longitude: 110.82292,
    google_maps_url: 'https://maps.google.com/?q=Loske+Coffee+Service+Surakarta',
    category: 'cafe',
    source: 'google_maps_curated',
  },
  {
    id: 'gmap-sototriwindu',
    name: 'Soto Triwindu Keprabon',
    address: 'Jl. Teuku Umar No. 43, Keprabon, Banjarsari, Surakarta',
    district: 'Banjarsari',
    latitude: -7.56962,
    longitude: 110.82235,
    google_maps_url: 'https://maps.google.com/?q=Soto+Triwindu+Surakarta',
    category: 'resto',
    source: 'google_maps_curated',
  },
  {
    id: 'gmap-reddog',
    name: 'REDDog Keprabon Korean',
    address: 'Jl. Ronggowarsito No. 65, Keprabon, Banjarsari, Surakarta',
    district: 'Banjarsari',
    latitude: -7.56898,
    longitude: 110.82218,
    google_maps_url: 'https://maps.google.com/?q=RedDog+Keprabon+Surakarta',
    category: 'resto',
    source: 'google_maps_curated',
  },
  {
    id: 'gmap-bentokopi',
    name: 'Bento Kopi Solo UNS',
    address: 'Jl. Antariksa II, Kentingan, Jebres, Surakarta',
    district: 'Jebres',
    latitude: -7.5562,
    longitude: 110.8548,
    google_maps_url: 'https://maps.google.com/?q=Bento+Kopi+Solo+UNS',
    category: 'warkop',
    source: 'google_maps_curated',
  },
  {
    id: 'gmap-wedanganpendopo',
    name: 'Wedangan Pendopo Mangkunegaran',
    address: 'Jl. Sugiyopranoto No. 20, Keprabon, Banjarsari, Surakarta',
    district: 'Banjarsari',
    latitude: -7.5679,
    longitude: 110.8252,
    google_maps_url: 'https://maps.google.com/?q=Wedangan+Pendopo+Surakarta',
    category: 'warkop',
    source: 'google_maps_curated',
  },
  {
    id: 'gmap-warmindouns',
    name: 'Warkop & Warmindo Surya Kentingan',
    address: 'Jl. Surya Utama, Jebres, Belakang Kampus UNS, Surakarta',
    district: 'Jebres',
    latitude: -7.5575,
    longitude: 110.8581,
    google_maps_url: 'https://maps.google.com/?q=Warmindo+Kentingan+UNS+Surakarta',
    category: 'warkop',
    source: 'google_maps_curated',
  },
  {
    id: 'gmap-sekutu',
    name: 'Sekutu Kopi Laweyan',
    address: 'Jl. Dr. Rajiman No. 450, Bumi, Laweyan, Surakarta',
    district: 'Laweyan',
    latitude: -7.5715,
    longitude: 110.7955,
    google_maps_url: 'https://maps.google.com/?q=Sekutu+Kopi+Laweyan+Surakarta',
    category: 'cafe',
    source: 'google_maps_curated',
  },
  {
    id: 'gmap-bhumi',
    name: 'Bhumi Kopi Kotabarat',
    address: 'Jl. Dr. Moewardi No. 42, Mangkubumen, Banjarsari, Surakarta',
    district: 'Banjarsari',
    latitude: -7.5618,
    longitude: 110.8068,
    google_maps_url: 'https://maps.google.com/?q=Bhumi+Kopi+Kotabarat+Surakarta',
    category: 'cafe',
    source: 'google_maps_curated',
  },
  {
    id: 'gmap-arahkopi',
    name: 'Arah Kopi Kentingan UNS',
    address: 'Jl. Ki Hajar Dewantara No. 35, Jebres, Surakarta',
    district: 'Jebres',
    latitude: -7.5584,
    longitude: 110.8562,
    google_maps_url: 'https://maps.google.com/?q=Arah+Kopi+Kentingan+UNS+Surakarta',
    category: 'cafe',
    source: 'google_maps_curated',
  },
  {
    id: 'gmap-selaras',
    name: 'Selaras Coffee & Space Solo',
    address: 'Jl. Kenanga No. 22, Purwosari, Laweyan, Surakarta',
    district: 'Laweyan',
    latitude: -7.5645,
    longitude: 110.8012,
    google_maps_url: 'https://maps.google.com/?q=Selaras+Coffee+Purwosari+Surakarta',
    category: 'cafe',
    source: 'google_maps_curated',
  },
  {
    id: 'gmap-halojae',
    name: 'Halo Jae Coffee & Space',
    address: 'Jl. Kahuripan No. 12, Sumber, Banjarsari, Surakarta',
    district: 'Banjarsari',
    latitude: -7.5458,
    longitude: 110.8123,
    google_maps_url: 'https://maps.google.com/?q=Halo+Jae+Coffee+Sumber+Surakarta',
    category: 'cafe',
    source: 'google_maps_curated',
  },
];

export function getLocalReviews(cafeId: number): CafeReview[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_REVIEWS_KEY);
    if (!raw) return [];
    const parsed: Record<number, CafeReview[]> = JSON.parse(raw);
    return parsed[cafeId] || [];
  } catch {
    return [];
  }
}

function saveLocalReview(cafeId: number, review: CafeReview) {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(LOCAL_REVIEWS_KEY);
    const parsed: Record<number, CafeReview[]> = raw ? JSON.parse(raw) : {};
    const existing = parsed[cafeId] || [];
    parsed[cafeId] = [review, ...existing];
    localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage errors
  }
}

export function deleteLocalReview(cafeId: number, reviewId: number) {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(LOCAL_REVIEWS_KEY);
    if (!raw) return;
    const parsed: Record<number, CafeReview[]> = JSON.parse(raw);
    if (!parsed[cafeId]) return;
    parsed[cafeId] = parsed[cafeId].filter((r) => r.id !== reviewId);
    localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage errors
  }
}

class ApiClientError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function buildRequestHeaders(options?: RequestInit): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options?.headers as Record<string, string>) || {}),
  };
  const adminToken = getAdminToken();
  if (adminToken && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${adminToken}`;
  }
  const method = (options?.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    const pin = getStoredWritePin();
    if (pin && !headers['X-CafePulse-Pin']) {
      headers['X-CafePulse-Pin'] = pin;
    }
  }
  return headers;
}

async function fetchWithFallback<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const headers = buildRequestHeaders(options);
  const urlPrimary = `${PRIMARY_API_URL}${endpoint}`;

  try {
    const res = await fetch(urlPrimary, { ...options, headers });
    if (!res.ok) {
      const errorBody = await res.json().catch(() => null);
      const err = new ApiClientError(
        errorBody?.message || `HTTP error ${res.status}: ${res.statusText}`,
        res.status
      );
      // Do not retry client validation / auth / duplicate errors on fallback host
      if (res.status >= 400 && res.status < 500 && res.status !== 404) {
        throw err;
      }
      throw err;
    }
    return await res.json();
  } catch (primaryErr) {
    if (
      primaryErr instanceof ApiClientError &&
      primaryErr.status >= 400 &&
      primaryErr.status < 500 &&
      primaryErr.status !== 404
    ) {
      throw primaryErr;
    }

    console.warn(`Primary API ${urlPrimary} failed, attempting fallback...`, primaryErr);

    const urlFallback = `${FALLBACK_API_URL}${endpoint}`;
    const fallbackRes = await fetch(urlFallback, { ...options, headers });
    if (!fallbackRes.ok) {
      const errorBody = await fallbackRes.json().catch(() => null);
      throw new ApiClientError(
        errorBody?.message || `Fallback API failed with HTTP ${fallbackRes.status}`,
        fallbackRes.status
      );
    }
    return await fallbackRes.json();
  }
}

export const api = {
  // Check Supabase connection and status
  async getSystemStatus(): Promise<SystemStatus> {
    return fetchWithFallback<SystemStatus>('/db-check');
  },

  // Fetch cafes with search query and crowd filter
  async getCafes(params?: {
    q?: string;
    crowd_density?: string;
    category?: string;
  }): Promise<CafeListResponse> {
    const query = new URLSearchParams();
    if (params?.q) query.append('q', params.q);
    if (params?.crowd_density && params.crowd_density !== 'ALL') {
      query.append('crowd_density', normalizeCrowdDensity(params.crowd_density));
    }
    if (params?.category && params.category !== 'ALL') {
      query.append('category', params.category.toUpperCase());
    }

    const qs = query.toString();
    const endpoint = `/api/cafes${qs ? `?${qs}` : ''}`;
    return fetchWithFallback<CafeListResponse>(endpoint);
  },

  // Fetch public runtime web settings from /api/public/settings
  async getPublicSettings(): Promise<PublicSettings> {
    try {
      const res = await fetchWithFallback<{ status: string; data: PublicSettings }>(
        '/api/public/settings'
      );
      if (res?.data) return res.data;
    } catch {
      // fall through to safe defaults
    }
    return {
      public_reviews_enabled: true,
      public_map_scan_enabled: true,
      maintenance_banner: '',
      default_map_engine: 'leaflet',
      hero_announcement: '',
    };
  },

  // Submit public "Saranin Tempat" Google Maps link into admin pending queue
  async submitSuggestion(
    payload: SuggestionInput
  ): Promise<{ status: string; message: string }> {
    return fetchWithFallback<{ status: string; message: string }>('/api/suggestions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Non-blocking lightweight analytics event tracker (no PII)
  recordEvent(event: SiteEventInput): void {
    if (typeof window === 'undefined') return;
    fetchWithFallback('/api/events', {
      method: 'POST',
      body: JSON.stringify(event),
    }).catch(() => {});
  },

  // Fetch single cafe details by numeric ID or URL slug
  async getCafeByIdOrSlug(idOrSlug: number | string): Promise<CafeDetailResponse> {
    const response = await fetchWithFallback<CafeDetailResponse>(
      `/api/cafes/${encodeURIComponent(String(idOrSlug))}`
    );
    if (response?.data) {
      const localRevs = getLocalReviews(response.data.id);
      const apiRevs = response.data.reviews || [];
      if (localRevs.length > 0) {
        const dedupedLocal = localRevs.filter(
          (lr) => !apiRevs.some((ar) => ar.comment === lr.comment && ar.rating === lr.rating)
        );
        response.data.reviews = [...dedupedLocal, ...apiRevs];
        response.data.total_reviews = response.data.reviews.length;
      }
    }
    return response;
  },

  // Fetch single cafe details including reviews (merged with offline local reviews if any)
  async getCafeById(id: number): Promise<CafeDetailResponse> {
    return api.getCafeByIdOrSlug(id);
  },

  // Register a new cafe workspace
  async createCafe(payload: CreateCafeInput): Promise<{ data: Cafe; status: string }> {
    const normalizedPayload: CreateCafeInput = {
      ...payload,
      crowd_density: normalizeCrowdDensity(payload.crowd_density),
      amenities: {
        ...payload.amenities,
        wifi_stability: normalizeWifiStability(payload.amenities.wifi_stability),
        plug_score: normalizePlugScore(payload.amenities.plug_score),
        noise_level: normalizeNoiseLevel(payload.amenities.noise_level),
      },
    };
    return fetchWithFallback<{ data: Cafe; status: string }>('/api/cafes', {
      method: 'POST',
      body: JSON.stringify(normalizedPayload),
    });
  },

  // Update existing cafe amenities or specs
  async updateCafe(
    id: number,
    payload: UpdateCafeInput
  ): Promise<{ data: Cafe; status: string }> {
    const normalized: UpdateCafeInput = { ...payload };
    if (normalized.crowd_density) {
      normalized.crowd_density = normalizeCrowdDensity(normalized.crowd_density);
    }
    if (normalized.amenities) {
      normalized.amenities = { ...normalized.amenities };
      if (normalized.amenities.wifi_stability) {
        normalized.amenities.wifi_stability = normalizeWifiStability(
          normalized.amenities.wifi_stability
        );
      }
      if (normalized.amenities.plug_score) {
        normalized.amenities.plug_score = normalizePlugScore(normalized.amenities.plug_score);
      }
      if (normalized.amenities.noise_level) {
        normalized.amenities.noise_level = normalizeNoiseLevel(normalized.amenities.noise_level);
      }
    }
    return fetchWithFallback<{ data: Cafe; status: string }>(`/api/cafes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(normalized),
    });
  },

  // Delete cafe
  async deleteCafe(id: number): Promise<{ message: string; status: string }> {
    return fetchWithFallback<{ message: string; status: string }>(`/api/cafes/${id}`, {
      method: 'DELETE',
    });
  },

  // Submit community review & sync live Wi-Fi / crowd telemetry to API
  async submitReview(
    cafeId: number,
    payload: CreateReviewInput
  ): Promise<{ status: string; review: CafeReview; persistedRemote: boolean }> {
    const normalizedPayload: CreateReviewInput = {
      ...payload,
      verified_crowd: payload.verified_crowd
        ? normalizeCrowdDensity(payload.verified_crowd)
        : undefined,
    };

    try {
      const res = await fetchWithFallback<{ status: string; review: CafeReview }>(
        `/api/cafes/${cafeId}/reviews`,
        {
          method: 'POST',
          body: JSON.stringify(normalizedPayload),
        }
      );
      if (res?.review) {
        return { status: 'success', review: res.review, persistedRemote: true };
      }
    } catch {
      // Fall back to local archive + telemetry update when remote /reviews isn't available yet
    }

    const localReview: CafeReview = {
      id: Date.now(),
      cafe_id: cafeId,
      reviewer_name: normalizedPayload.reviewer_name,
      rating: normalizedPayload.rating,
      comment: normalizedPayload.comment,
      verified_wifi_speed: normalizedPayload.verified_wifi_speed,
      verified_crowd: normalizedPayload.verified_crowd,
      created_at: new Date().toISOString(),
    };
    saveLocalReview(cafeId, localReview);

    const updatePayload: UpdateCafeInput = {};
    if (normalizedPayload.verified_crowd) {
      updatePayload.crowd_density = normalizedPayload.verified_crowd;
    }
    if (normalizedPayload.verified_wifi_speed && normalizedPayload.verified_wifi_speed > 0) {
      updatePayload.amenities = {
        wifi_speed_mbps: normalizedPayload.verified_wifi_speed,
      };
    }
    if (Object.keys(updatePayload).length > 0) {
      await api.updateCafe(cafeId, updatePayload).catch(() => null);
    }

    return { status: 'success', review: localReview, persistedRemote: false };
  },

  // Reverse geocode & snap to nearby POI (Cafe, Warkop, Resto) in Surakarta
  async reverseGeocode(
    lat: number,
    lng: number
  ): Promise<{ name: string; address: string; category: PlaceCategory; opening_hours?: string }> {
    for (const curated of CURATED_SOLO_PLACES) {
      if (calculateDistanceMeters(lat, lng, curated.latitude, curated.longitude) < 55) {
        return {
          name: curated.name,
          address: curated.address,
          category: curated.category || inferPlaceCategory(curated.name),
          opening_hours: curated.opening_hours,
        };
      }
    }

    try {
      const overpassQuery = `[out:json][timeout:4];(node(around:45,${lat},${lng})["name"];way(around:45,${lat},${lng})["name"];);out center 5;`;
      const ovRes = await fetch(
        `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(overpassQuery)}`
      );
      if (ovRes.ok) {
        const ovData = await ovRes.json();
        const elements: Array<{
          tags?: Record<string, string>;
        }> = ovData.elements || [];
        const poi = elements.find(
          (el) =>
            el.tags?.name &&
            (el.tags?.amenity || el.tags?.shop || el.tags?.cuisine || el.tags?.tourism)
        );
        if (poi && poi.tags?.name) {
          const street = poi.tags['addr:street'] || 'Surakarta';
          const houseNo = poi.tags['addr:housenumber'] ? ` No. ${poi.tags['addr:housenumber']}` : '';
          return {
            name: poi.tags.name,
            address: `${street}${houseNo}, Surakarta`,
            category: inferPlaceCategory(poi.tags.name, poi.tags.amenity, poi.tags.cuisine),
            opening_hours: poi.tags.opening_hours || undefined,
          };
        }
      }
    } catch {
      // continue to Nominatim fallback
    }

    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&namedetails=1`,
        { headers: { 'Accept-Language': 'id' } }
      );
      if (res.ok) {
        const data = await res.json();
        const road =
          data.address?.road ||
          data.address?.neighbourhood ||
          data.address?.suburb ||
          'Surakarta';
        const rawName =
          data.name ||
          data.namedetails?.name ||
          data.address?.cafe ||
          data.address?.restaurant ||
          data.address?.fast_food ||
          data.address?.amenity ||
          `Kafe di ${road}`;
        const address = data.display_name || `${road}, Surakarta`;
        return {
          name: rawName,
          address,
          category: inferPlaceCategory(rawName, data.type),
        };
      }
    } catch {
      // fallback
    }
    return {
      name: `Titik Kafe (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      address: `Surakarta, Jawa Tengah (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      category: 'cafe',
    };
  },

  // Scan visible map bounding box in Surakarta for real Cafes, Warkops & Restos via Overpass POI API
  async scanSoloAreaPOIs(bounds?: {
    south: number;
    west: number;
    north: number;
    east: number;
  }): Promise<MapsPlaceCandidate[]> {
    const bbox = bounds || {
      south: -7.585,
      west: 110.785,
      north: -7.54,
      east: 110.865,
    };

    try {
      const query = `[out:json][timeout:8];(node["amenity"~"cafe|restaurant|fast_food"](${bbox.south},${bbox.west},${bbox.north},${bbox.east});way["amenity"~"cafe|restaurant|fast_food"](${bbox.south},${bbox.west},${bbox.north},${bbox.east});node["shop"="coffee"](${bbox.south},${bbox.west},${bbox.north},${bbox.east}););out center 55;`;
      const res = await fetch(
        `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`
      );

      if (!res.ok) return CURATED_SOLO_PLACES;

      const data = await res.json();
      const elements: Array<{
        id: number;
        lat?: number;
        lon?: number;
        center?: { lat: number; lon: number };
        tags?: Record<string, string>;
      }> = data.elements || [];

      const discovered: MapsPlaceCandidate[] = [...CURATED_SOLO_PLACES];

      for (const el of elements) {
        const name = el.tags?.name?.trim();
        if (!name) continue;

        const lat = el.lat ?? el.center?.lat;
        const lon = el.lon ?? el.center?.lon;
        if (typeof lat !== 'number' || typeof lon !== 'number') continue;

        const isDup = discovered.some(
          (d) =>
            d.name.toLowerCase() === name.toLowerCase() ||
            calculateDistanceMeters(lat, lon, d.latitude, d.longitude) < 30
        );
        if (isDup) continue;

        const street =
          el.tags?.['addr:street'] ||
          el.tags?.['addr:full'] ||
          el.tags?.['addr:subdistrict'] ||
          'Surakarta';
        const houseNumber = el.tags?.['addr:housenumber']
          ? ` No. ${el.tags['addr:housenumber']}`
          : '';
        const city = el.tags?.['addr:city'] || 'Surakarta';
        const category = inferPlaceCategory(name, el.tags?.amenity, el.tags?.cuisine);

        discovered.push({
          id: `poi-${el.id}`,
          name,
          address: `${street}${houseNumber}, ${city}`,
          latitude: lat,
          longitude: lon,
          opening_hours: el.tags?.opening_hours || undefined,
          google_maps_url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${name} Surakarta`
          )}`,
          category,
          source: 'overpass_poi',
        });
      }

      return discovered;
    } catch {
      return CURATED_SOLO_PLACES;
    }
  },

  // Parse a Google Maps URL (or mobile share snippet) strictly via Flask backend (primary -> failover)
  async parseGoogleMapsUrl(input: string): Promise<MapsPlaceCandidate | null> {
    const trimmed = input.trim();
    const extracted = extractGoogleMapsUrlFromInput(trimmed);
    if (!extracted) {
      return null;
    }

    const data = await fetchWithFallback<{
      candidate?: MapsPlaceCandidate;
      already_synced?: boolean;
    }>('/api/gmaps/parse', {
      method: 'POST',
      body: JSON.stringify({ url: trimmed }),
    });

    if (data?.candidate) {
      return {
        ...data.candidate,
        already_synced: Boolean(data.already_synced),
      };
    }
    return null;
  },

  // Search cafes in Surakarta from Google Maps Curated Directory + Links + OpenStreetMap Nominatim
  async searchSoloPlacesFromMaps(query: string): Promise<MapsPlaceCandidate[]> {
    const q = query.trim().toLowerCase();

    if (extractGoogleMapsUrlFromInput(query)) {
      const parsed = await api.parseGoogleMapsUrl(query);
      if (parsed) return [parsed];
    }

    const matchedCurated = CURATED_SOLO_PLACES.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q)
    );

    if (!q) return CURATED_SOLO_PLACES;

    try {
      const osmUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        `${query} Surakarta`
      )}&limit=8&addressdetails=1`;
      const res = await fetch(osmUrl, {
        headers: { 'Accept-Language': 'id' },
      });
      if (!res.ok) return matchedCurated;

      const data: Array<{
        place_id: number;
        display_name: string;
        name?: string;
        type?: string;
        lat: string;
        lon: string;
      }> = await res.json();

      const osmResults: MapsPlaceCandidate[] = data.map((item) => {
        const parts = item.display_name.split(',');
        const title = item.name || parts[0]?.trim() || 'Kafe Surakarta';
        const addr = parts.slice(1, 4).join(',').trim() || item.display_name;
        return {
          id: `osm-${item.place_id}`,
          name: title,
          address: addr,
          latitude: parseFloat(item.lat),
          longitude: parseFloat(item.lon),
          category: inferPlaceCategory(title, item.type),
          source: 'osm',
        };
      });

      const combined = [...matchedCurated];
      for (const item of osmResults) {
        if (!combined.some((c) => c.name.toLowerCase() === item.name.toLowerCase())) {
          combined.push(item);
        }
      }
      return combined;
    } catch {
      return matchedCurated;
    }
  },
};
