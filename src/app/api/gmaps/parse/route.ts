import { NextRequest, NextResponse } from 'next/server';
import dns from 'node:dns/promises';
import net from 'node:net';
import { PlaceCategory } from '@/types/cafe';

const SOLO_CENTER_LAT = -7.562;
const SOLO_CENTER_LNG = 110.818;

const ALLOWED_GMAPS_HOSTS = new Set([
  'maps.app.goo.gl',
  'goo.gl',
  'google.com',
  'www.google.com',
  'maps.google.com',
  'google.co.id',
  'www.google.co.id',
  'maps.google.co.id',
]);

const SOLO_DISTRICTS = [
  'Banjarsari',
  'Jebres',
  'Laweyan',
  'Pasar Kliwon',
  'Serengan',
  'Kartasura',
  'Colomadu',
  'Grogol',
  'Solo Baru',
];

function inferCategoryFromName(name: string, extra = ''): PlaceCategory {
  const lower = `${name} ${extra}`.toLowerCase();
  if (
    lower.includes('warkop') ||
    lower.includes('wedang') ||
    lower.includes('hik') ||
    lower.includes('angkr') ||
    lower.includes('warmindo') ||
    lower.includes('kopi tarik')
  ) {
    return 'warkop';
  }
  if (
    (lower.includes('resto') ||
      lower.includes('restoran') ||
      lower.includes('rumah makan') ||
      lower.includes('soto') ||
      lower.includes('bakso') ||
      lower.includes('bistik') ||
      lower.includes('selat') ||
      lower.includes('kitchen') ||
      lower.includes('diner') ||
      lower.includes('eatery')) &&
    !lower.includes('kopi') &&
    !lower.includes('coffee') &&
    !lower.includes('cafe') &&
    !lower.includes('kafe')
  ) {
    return 'resto';
  }
  return 'cafe';
}

function extractDistrict(address: string): string | null {
  const lower = address.toLowerCase();
  for (const district of SOLO_DISTRICTS) {
    if (lower.includes(district.toLowerCase())) {
      return district;
    }
  }
  return null;
}

function extractFirstUrl(rawText: string): string | null {
  const match = rawText.trim().match(/https?:\/\/[^\s<>"']+/i);
  return match ? match[0].replace(/[.,);]+$/, '') : null;
}

function isAllowedGoogleMapsUrl(rawUrl: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_GMAPS_HOSTS.has(host)) return false;
  if (host === 'goo.gl') return parsed.pathname.startsWith('/maps');
  if (
    host === 'google.com' ||
    host === 'www.google.com' ||
    host === 'google.co.id' ||
    host === 'www.google.co.id'
  ) {
    return parsed.pathname.startsWith('/maps') || parsed.pathname.startsWith('/url');
  }
  return true;
}

function isPrivateOrBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const norm = ip.toLowerCase();
    if (
      norm === '::1' ||
      norm === '::' ||
      norm.startsWith('fe80:') ||
      norm.startsWith('fc') ||
      norm.startsWith('fd')
    ) {
      return true;
    }
    if (norm.startsWith('::ffff:')) {
      return isPrivateOrBlockedIp(norm.replace('::ffff:', ''));
    }
  }
  return false;
}

async function assertPublicHost(hostname: string): Promise<void> {
  if (net.isIP(hostname)) {
    if (isPrivateOrBlockedIp(hostname)) {
      throw new Error('Alamat IP lokal/privat tidak diizinkan.');
    }
    return;
  }
  const records = await dns.lookup(hostname, { all: true });
  if (!records || records.length === 0) {
    throw new Error('Hostname Google Maps tidak dapat di-resolve.');
  }
  for (const rec of records) {
    if (isPrivateOrBlockedIp(rec.address)) {
      throw new Error('Tujuan redirect mengarah ke jaringan privat yang dilarang.');
    }
  }
}

async function fetchGmapsWithSafeRedirects(startUrl: string, maxHops = 6): Promise<{ finalUrl: string; html: string }> {
  let currentUrl = startUrl;
  for (let hop = 0; hop < maxHops; hop++) {
    if (!isAllowedGoogleMapsUrl(currentUrl)) {
      throw new Error('Domain tujuan bukan Google Maps resmi.');
    }
    const parsed = new URL(currentUrl);
    await assertPublicHost(parsed.hostname);

    const res = await fetch(currentUrl, {
      method: 'GET',
      redirect: 'manual',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8',
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) break;
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }

    const html = res.ok ? (await res.text()).slice(0, 350000) : '';
    return { finalUrl: currentUrl, html };
  }
  return { finalUrl: currentUrl, html: '' };
}

function extractMetaContent(html: string, attrName: string, attrValue: string): string | null {
  const escaped = attrValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const p1 = new RegExp(`<meta[^>]*${attrName}=["']${escaped}["'][^>]*content=["']([^"']+)["']`, 'i');
  const p2 = new RegExp(`<meta[^>]*content=["']([^"']+)["'][^>]*${attrName}=["']${escaped}["']`, 'i');
  const raw = html.match(p1)?.[1] || html.match(p2)?.[1];
  return raw ? raw.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim() : null;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawInput = (body.url || '').trim();
    if (!rawInput) {
      return NextResponse.json(
        { error: 'Tautan Google Maps harus diisi.' },
        { status: 400 }
      );
    }

    const extractedUrl = extractFirstUrl(rawInput);
    if (!extractedUrl) {
      return NextResponse.json(
        { error: 'Tidak ditemukan URL valid dalam input. Tempel link Google Maps yang diawali https://.' },
        { status: 400 }
      );
    }

    if (!isAllowedGoogleMapsUrl(extractedUrl)) {
      return NextResponse.json(
        { error: 'Hanya tautan resmi Google Maps (maps.app.goo.gl, goo.gl/maps, google.com/maps) yang diizinkan.' },
        { status: 400 }
      );
    }

    let targetUrl = extractedUrl;
    let html = '';
    try {
      const fetched = await fetchGmapsWithSafeRedirects(extractedUrl);
      targetUrl = fetched.finalUrl;
      html = fetched.html;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('dilarang') || msg.includes('bukan Google Maps')) {
        return NextResponse.json({ error: msg }, { status: 400 });
      }
      console.warn('Google Maps redirect resolution failed, falling back to raw url:', msg);
    }

    const parsedUrl = new URL(targetUrl);
    const params = parsedUrl.searchParams;

    let lat: number | null = null;
    let lng: number | null = null;
    let coordinateEstimated = false;
    let placeId: string | undefined;

    // 1. Place / Feature ID extraction
    const qPlaceId = params.get('place_id');
    const ftidInData = targetUrl.match(/!1s(0x[0-9a-fA-F]+:0x[0-9a-fA-F]+)/);
    const qFtid = params.get('ftid');
    const qCid = params.get('cid');
    if (qPlaceId) {
      placeId = qPlaceId;
    } else if (ftidInData) {
      placeId = ftidInData[1];
    } else if (qFtid) {
      placeId = qFtid;
    } else if (qCid) {
      placeId = `cid:${qCid}`;
    }

    // 2. Coordinate extraction (exact pin -> viewport -> query params -> zoomed staticmap)
    const exactMatch = targetUrl.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    if (exactMatch) {
      lat = parseFloat(exactMatch[1]);
      lng = parseFloat(exactMatch[2]);
    }

    if (lat === null) {
      const atMatch = targetUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
      if (atMatch) {
        lat = parseFloat(atMatch[1]);
        lng = parseFloat(atMatch[2]);
      }
    }

    if (lat === null) {
      for (const key of ['q', 'll', 'query', 'center']) {
        const val = params.get(key);
        const match = val?.match(/^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/);
        if (match) {
          lat = parseFloat(match[1]);
          lng = parseFloat(match[2]);
          break;
        }
      }
    }

    if (lat === null && html) {
      const ogImage =
        extractMetaContent(html, 'property', 'og:image') ||
        extractMetaContent(html, 'itemprop', 'image');
      if (ogImage && ogImage.includes('staticmap')) {
        try {
          const smUrl = new URL(ogImage);
          const centerVal = smUrl.searchParams.get('center') || '';
          const zoomVal = parseInt(smUrl.searchParams.get('zoom') || '0', 10);
          const cMatch = centerVal.match(/^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/);
          if (cMatch && zoomVal >= 13) {
            lat = parseFloat(cMatch[1]);
            lng = parseFloat(cMatch[2]);
          }
        } catch {
          // ignore invalid staticmap url
        }
      }
    }

    // 3. Place Name extraction
    let placeName = '';
    const placeMatch = parsedUrl.pathname.match(/\/place\/([^/@?]+)/);
    if (placeMatch) {
      placeName = decodeURIComponent(placeMatch[1].replace(/\+/g, ' '));
    }

    if (!placeName) {
      const searchMatch = parsedUrl.pathname.match(/\/search\/([^/@?]+)/);
      if (searchMatch) {
        placeName = decodeURIComponent(searchMatch[1].replace(/\+/g, ' '));
      }
    }

    if (!placeName) {
      for (const key of ['q', 'query']) {
        const val = params.get(key)?.trim();
        if (
          val &&
          !/^-?\d+\.\d+\s*,\s*-?\d+\.\d+$/.test(val) &&
          !val.startsWith('place_id:')
        ) {
          placeName = decodeURIComponent(val.replace(/\+/g, ' '));
          break;
        }
      }
    }

    if (!placeName && html) {
      const ogTitle =
        extractMetaContent(html, 'property', 'og:title') ||
        extractMetaContent(html, 'itemprop', 'name');
      if (ogTitle && ogTitle.toLowerCase() !== 'google maps') {
        placeName = ogTitle.replace(/\s*-\s*Google Maps$/i, '').trim();
      }
    }

    placeName = placeName.replace(/[+\s]+/g, ' ').trim();

    if (!placeName && lat === null) {
      return NextResponse.json(
        {
          error:
            'Tautan tidak memuat nama tempat atau koordinat yang bisa dibaca (mis. tautan ?cid= tanpa nama tempat). Buka tempatnya di Google Maps lalu salin tautan lengkap (/maps/place/...).',
        },
        { status: 422 }
      );
    }

    // 4. Geocode enrichment
    let resolvedAddress = 'Surakarta, Jawa Tengah';
    let openingHours: string | undefined;
    let extraCategoryHint = '';

    if (lat !== null && lng !== null && !placeName) {
      try {
        const ovQuery = `[out:json][timeout:4];(node(around:45,${lat},${lng})["name"];way(around:45,${lat},${lng})["name"];);out center 5;`;
        const ovRes = await fetch(
          `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(ovQuery)}`
        );
        if (ovRes.ok) {
          const ovData = await ovRes.json();
          const poi = (ovData.elements || []).find(
            (el: { tags?: Record<string, string> }) =>
              el.tags?.name &&
              (el.tags?.amenity || el.tags?.shop || el.tags?.cuisine || el.tags?.tourism)
          );
          if (poi?.tags?.name) {
            placeName = poi.tags.name;
            const street = poi.tags['addr:street'] || 'Surakarta';
            const houseNo = poi.tags['addr:housenumber'] ? ` No. ${poi.tags['addr:housenumber']}` : '';
            resolvedAddress = `${street}${houseNo}, Surakarta`;
            openingHours = poi.tags.opening_hours || undefined;
            extraCategoryHint = `${poi.tags.amenity || ''} ${poi.tags.cuisine || ''}`;
          }
        }
      } catch {
        // continue to Nominatim
      }

      if (!placeName) {
        try {
          const revRes = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&namedetails=1`,
            {
              headers: {
                'User-Agent': 'CafePulse-Solo/1.0 (https://cafepulse.izerworks.my.id)',
                'Accept-Language': 'id',
              },
            }
          );
          if (revRes.ok) {
            const revData = await revRes.json();
            placeName =
              revData.name ||
              revData.namedetails?.name ||
              revData.address?.cafe ||
              revData.address?.restaurant ||
              revData.address?.fast_food ||
              revData.address?.amenity ||
              `Titik Kafe di ${revData.address?.road || revData.address?.neighbourhood || 'Surakarta'}`;
            resolvedAddress = revData.display_name || `${placeName}, Surakarta`;
          }
        } catch (err) {
          console.warn('Reverse geocode failed:', err);
        }
      }
    } else if (lat === null && placeName) {
      try {
        const searchRes = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            `${placeName} Surakarta`
          )}&limit=1&addressdetails=1`,
          {
            headers: {
              'User-Agent': 'CafePulse-Solo/1.0 (https://cafepulse.izerworks.my.id)',
              'Accept-Language': 'id',
            },
          }
        );
        if (searchRes.ok) {
          const searchData = await searchRes.json();
          if (Array.isArray(searchData) && searchData.length > 0) {
            lat = parseFloat(searchData[0].lat);
            lng = parseFloat(searchData[0].lon);
            resolvedAddress = searchData[0].display_name;
          }
        }
      } catch (err) {
        console.warn('Forward geocode failed:', err);
      }
      if (lat === null) {
        coordinateEstimated = true;
        resolvedAddress = `${placeName}, Surakarta (periksa posisi pin)`;
      }
    } else if (lat !== null && lng !== null && placeName) {
      try {
        const revRes = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
          {
            headers: {
              'User-Agent': 'CafePulse-Solo/1.0 (https://cafepulse.izerworks.my.id)',
              'Accept-Language': 'id',
            },
          }
        );
        if (revRes.ok) {
          const revData = await revRes.json();
          const road =
            revData.address?.road ||
            revData.address?.suburb ||
            revData.address?.neighbourhood ||
            'Surakarta';
          const houseNo = revData.address?.house_number ? ` No. ${revData.address.house_number}` : '';
          const suburb = revData.address?.suburb || revData.address?.village || '';
          const city = revData.address?.city || revData.address?.county || 'Surakarta';
          resolvedAddress = Array.from(new Set([`${road}${houseNo}`, suburb, city].filter(Boolean))).join(', ');
        }
      } catch {
        resolvedAddress = `${placeName}, Surakarta, Jawa Tengah`;
      }
    }

    const finalLat = lat ?? SOLO_CENTER_LAT;
    const finalLng = lng ?? SOLO_CENTER_LNG;
    const finalName = placeName || `Titik Google Maps (${finalLat.toFixed(4)}, ${finalLng.toFixed(4)})`;

    return NextResponse.json({
      success: true,
      status: 'success',
      candidate: {
        id: `gmap-parsed-${placeId || Date.now()}`,
        name: finalName,
        address: resolvedAddress,
        district: extractDistrict(resolvedAddress),
        latitude: finalLat,
        longitude: finalLng,
        opening_hours: openingHours,
        place_id: placeId,
        google_maps_url: extractedUrl,
        resolved_url: targetUrl,
        category: inferCategoryFromName(finalName, extraCategoryHint),
        coordinate_estimated: coordinateEstimated,
        source: 'google_maps_link',
      },
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: errorMsg || 'Gagal memproses tautan Google Maps.' },
      { status: 500 }
    );
  }
}
