import { TeamMember } from '@/lib/team';
import {
  Cafe,
  CafeDetailResponse,
  CafeListResponse,
  CafeReview,
  CreateCafeInput,
  CreateReviewInput,
  CrowdDensity,
  LivePulse,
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

export function isCafeLateNightOr24h(openingHours?: string | null): boolean {
  if (!openingHours) return false;
  const raw = openingHours.trim().toLowerCase();
  if (
    raw.includes('24 jam') ||
    raw.includes('24jam') ||
    raw.includes('24/7') ||
    raw.includes('24h') ||
    raw.includes('open 24 hours') ||
    raw.includes('dini hari') ||
    raw.includes('24:00')
  ) {
    return true;
  }
  const match = raw.match(/(\d{1,2})[.:](\d{2})\s*(?:-|–|—|s\/d|sd|to)\s*(\d{1,2})[.:](\d{2})/);
  if (!match) return false;
  const startH = Number(match[1]);
  const endH = Number(match[3]);
  // Overnight (e.g. 17:00 - 02:30) or closes at midnight/early morning
  return endH < startH || endH === 0 || (endH >= 1 && endH <= 4);
}

export function isCafeOpenNow(openingHours?: string | null): boolean | null {
  if (!openingHours) return null;
  const raw = openingHours.trim().toLowerCase();
  if (
    raw.includes('24 jam') ||
    raw.includes('24jam') ||
    raw.includes('24/7') ||
    raw.includes('24h') ||
    raw.includes('open 24 hours')
  ) {
    return true;
  }
  if (raw.includes('tutup')) return null;

  const match = raw.match(/(\d{1,2})[.:](\d{2})\s*(?:-|–|—|s\/d|sd|to)\s*(\d{1,2})[.:](\d{2})/);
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
  // Overnight schedule (e.g. 17:00 - 02:30)
  return nowMins >= startMins || nowMins <= endMins;
}

export function getGoogleMapsPlaceUrl(cafe: {
  google_maps_url?: string | null;
  google_place_id?: string | null;
  latitude: number;
  longitude: number;
}): string {
  const rawUrl = (cafe.google_maps_url || '').trim();
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
    } catch {
      // fall through to safe generated URL
    }
  }
  const pid = (cafe.google_place_id || '').trim();
  if (pid.startsWith('ChIJ')) {
    return `https://www.google.com/maps/search/?api=1&query=${cafe.latitude},${cafe.longitude}&query_place_id=${encodeURIComponent(pid)}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${cafe.latitude},${cafe.longitude}`;
}

export function formatRelativeTime(isoDate?: string | null): string | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  const diffMins = Math.floor((Date.now() - parsed.getTime()) / 60000);
  if (diffMins <= 1) return 'baru saja';
  if (diffMins < 60) return `${diffMins} mnt lalu`;
  const diffHours = Math.floor(diffMins / 60);
  return `${diffHours} jam lalu`;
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

export const CURATED_SOLO_PLACES: MapsPlaceCandidate[] = [];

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

async function fetchWithTimeout(
  url: string,
  options?: RequestInit,
  timeoutMs = 8000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchWithFallback<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const headers = buildRequestHeaders(options);
  const urlPrimary = `${PRIMARY_API_URL}${endpoint}`;
  const method = (options?.method || 'GET').toUpperCase();
  const canUseFallback =
    method === 'GET' &&
    PRIMARY_API_URL === 'https://api.cafepulse.izerworks.my.id';

  try {
    const res = await fetchWithTimeout(urlPrimary, { ...options, headers });
    if (!res.ok) {
      const errorBody = await res.json().catch(() => null);
      const err = new ApiClientError(
        errorBody?.message || `HTTP error ${res.status}: ${res.statusText}`,
        res.status
      );
      if (res.status >= 400 && res.status < 500 && res.status !== 404) {
        throw err;
      }
      throw err;
    }
    return await res.json();
  } catch (primaryErr) {
    if (
      !canUseFallback ||
      (primaryErr instanceof ApiClientError &&
        primaryErr.status >= 400 &&
        primaryErr.status < 500 &&
        primaryErr.status !== 404)
    ) {
      throw primaryErr;
    }

    console.warn(`Primary API ${urlPrimary} failed, attempting fallback...`, primaryErr);

    const urlFallback = `${FALLBACK_API_URL}${endpoint}`;
    const fallbackRes = await fetchWithTimeout(urlFallback, { ...options, headers });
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

  // Fetch latest public community reviews (used in Hero bubbles)
  async getRecentReviews(limit = 2): Promise<Array<CafeReview & { cafe_name?: string }>> {
    try {
      const res = await fetchWithFallback<{
        status: string;
        data: Array<CafeReview & { cafe_name?: string }>;
      }>(`/api/reviews/recent?limit=${limit}`);
      return res?.data || [];
    } catch {
      return [];
    }
  },

  // Fetch public team members from /api/public/team
  async getPublicTeam(): Promise<TeamMember[]> {
    try {
      const res = await fetchWithFallback<{ status: string; data: TeamMember[] }>(
        '/api/public/team'
      );
      return Array.isArray(res?.data) ? res.data : [];
    } catch {
      return [];
    }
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

  // 1-tap crowd pulse check-in ("Rame Beneran Gak?")
  async submitCrowdPulse(
    cafeId: number,
    status: CrowdDensity
  ): Promise<{ status: string; message: string; live_pulse: LivePulse | null }> {
    return fetchWithFallback<{ status: string; message: string; live_pulse: LivePulse | null }>(
      `/api/cafes/${cafeId}/pulse`,
      {
        method: 'POST',
        body: JSON.stringify({ status }),
      }
    );
  },

  // Fetch single cafe details by numeric ID or URL slug (strictly from backend)
  async getCafeByIdOrSlug(idOrSlug: number | string): Promise<CafeDetailResponse> {
    return fetchWithFallback<CafeDetailResponse>(
      `/api/cafes/${encodeURIComponent(String(idOrSlug))}`
    );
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

  // Submit community review & sync live Wi-Fi / crowd telemetry directly to backend (honest error on failure)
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

    const res = await fetchWithFallback<{ status: string; review: CafeReview }>(
      `/api/cafes/${cafeId}/reviews`,
      {
        method: 'POST',
        body: JSON.stringify(normalizedPayload),
      }
    );

    if (!res?.review) {
      throw new Error('Ulasan gagal disimpan ke server. Silakan coba lagi.');
    }
    return { status: 'success', review: res.review, persistedRemote: true };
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
