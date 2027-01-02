'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Loader2, LocateFixed, RotateCcw } from 'lucide-react';
import { Cafe } from '@/types/cafe';
import { normalizeCrowdDensity } from '@/lib/api';
import { GeoCoords, haversineKm } from '@/lib/geo';

const SOLO_CENTER: [number, number] = [-7.562, 110.818];

const COFFEE_SVG =
  '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/></svg>';

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

interface MobileCafeMapProps {
  cafes: Cafe[];
  selectedCafeId: number | null;
  onSelectPin: (cafe: Cafe) => void;
  onTapMap?: () => void;
  onUserLocation?: (coords: GeoCoords) => void;
  activeFilterCount?: number;
  onResetFilters?: () => void;
  sheetOffsetPx?: number;
  controlsHidden?: boolean;
}

export default function MobileCafeMap({
  cafes,
  selectedCafeId,
  onSelectPin,
  onTapMap,
  onUserLocation,
  activeFilterCount = 0,
  onResetFilters,
  sheetOffsetPx = 220,
  controlsHidden = false,
}: MobileCafeMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const userAccuracyRef = useRef<L.Circle | null>(null);
  const hasAutoCenteredRef = useRef(false);
  const [mapZoom, setMapZoom] = useState(13);
  const [locating, setLocating] = useState(false);
  const [awayFromSolo, setAwayFromSolo] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const onSelectPinRef = useRef(onSelectPin);
  const onTapMapRef = useRef(onTapMap);
  const onUserLocationRef = useRef(onUserLocation);
  const sheetOffsetRef = useRef(sheetOffsetPx);

  useEffect(() => {
    onSelectPinRef.current = onSelectPin;
    onTapMapRef.current = onTapMap;
    onUserLocationRef.current = onUserLocation;
    sheetOffsetRef.current = sheetOffsetPx;
  }, [onSelectPin, onTapMap, onUserLocation, sheetOffsetPx]);

  const applyUserPosition = useCallback(
    (map: L.Map, pos: GeolocationPosition, forceFly: boolean) => {
      const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
      const accuracy = Math.min(Math.max(pos.coords.accuracy || 0, 15), 400);

      onUserLocationRef.current?.({ lat: coords[0], lng: coords[1] });

      if (!userAccuracyRef.current) {
        userAccuracyRef.current = L.circle(coords, {
          radius: accuracy,
          color: '#0284C7',
          weight: 1,
          opacity: 0.25,
          fillColor: '#0284C7',
          fillOpacity: 0.08,
          interactive: false,
        }).addTo(map);
      } else {
        userAccuracyRef.current.setLatLng(coords);
        userAccuracyRef.current.setRadius(accuracy);
      }

      if (!userMarkerRef.current) {
        const dotIcon = L.divIcon({
          className: 'cafepulse-user-dot-icon',
          html: '<div class="cp-user-location"><div class="cp-user-pulse"></div><div class="cp-user-dot"></div></div>',
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });
        userMarkerRef.current = L.marker(coords, {
          icon: dotIcon,
          interactive: false,
          zIndexOffset: 1000,
        }).addTo(map);
      } else {
        userMarkerRef.current.setLatLng(coords);
      }

      if (forceFly) {
        map.flyTo(coords, 15, { duration: 0.55 });
      } else if (!hasAutoCenteredRef.current) {
        hasAutoCenteredRef.current = true;
        const dist = haversineKm(
          { lat: coords[0], lng: coords[1] },
          { lat: SOLO_CENTER[0], lng: SOLO_CENTER[1] }
        );
        if (dist <= 25) {
          map.flyTo(coords, 14, { duration: 0.6 });
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: SOLO_CENTER,
      zoom: 13,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    map.attributionControl?.setPosition('topright');

    const layer = L.layerGroup().addTo(map);
    const updateSoloDist = () => {
      const c = map.getCenter();
      const d = haversineKm(
        { lat: c.lat, lng: c.lng },
        { lat: SOLO_CENTER[0], lng: SOLO_CENTER[1] }
      );
      setAwayFromSolo(d > 8);
    };

    map.on('zoomend', () => setMapZoom(map.getZoom()));
    map.on('moveend', updateSoloDist);
    map.on('click', () => onTapMapRef.current?.());

    mapRef.current = map;
    layerRef.current = layer;

    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 200);

    let watchId: number | null = null;
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => applyUserPosition(map, pos, false),
        () => {
          // Silently keep Solo center if denied or unavailable on initial load
        },
        { enableHighAccuracy: true, maximumAge: 30000, timeout: 10000 }
      );
    }

    return () => {
      window.clearTimeout(resizeTimer);
      if (watchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
      userMarkerRef.current = null;
      userAccuracyRef.current = null;
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, [applyUserPosition]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const shouldCluster = cafes.length > 30 && mapZoom < 15;
    const cellDeg =
      mapZoom <= 11 ? 0.04 : mapZoom === 12 ? 0.02 : mapZoom === 13 ? 0.01 : 0.005;

    const renderPin = (cafe: Cafe) => {
      const lat = cafe.latitude ?? SOLO_CENTER[0];
      const lng = cafe.longitude ?? SOLO_CENTER[1];
      const isSelected = selectedCafeId === cafe.id;
      const isSafaried = Boolean(cafe.amenities);
      const density = normalizeCrowdDensity(cafe.crowd_density);
      const dotColor = !isSafaried
        ? '#A89B92'
        : density === 'LOW'
        ? '#2A7B52'
        : density === 'MODERATE'
        ? '#D07D2B'
        : '#C43B3B';

      const bg = isSelected ? '#C86237' : isSafaried ? '#1E1714' : '#FFFDF9';
      const fg = isSelected || isSafaried ? '#FFFDF9' : '#3E2F28';
      const border = isSelected
        ? '#FFFFFF'
        : isSafaried
        ? '#FFFFFF'
        : 'rgba(45,30,20,0.28)';

      const label =
        cafe.name.length > 18 ? `${cafe.name.slice(0, 17)}…` : cafe.name;

      const icon = L.divIcon({
        className: 'cafepulse-mobile-pin',
        html: `
          <div style="
            display:inline-flex;align-items:center;gap:5px;
            padding:5px 9px;border-radius:999px;
            background:${bg};color:${fg};border:2px solid ${border};
            box-shadow:${isSelected ? '0 8px 20px rgba(200,98,55,0.4)' : '0 4px 12px rgba(30,23,20,0.22)'};
            font-family:Inter,sans-serif;font-size:11px;font-weight:700;
            white-space:nowrap;transform:translate(-50%,-50%) scale(${isSelected ? '1.12' : '1'});
          ">
            <span style="width:7px;height:7px;border-radius:999px;background:${dotColor};flex-shrink:0;"></span>
            ${isSafaried ? COFFEE_SVG : ''}
            <span>${escapeHtml(label)}</span>
          </div>
        `,
        iconSize: [120, 30],
        iconAnchor: [60, 15],
      });

      const marker = L.marker([lat, lng], { icon, zIndexOffset: isSelected ? 500 : 0 });
      marker.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        onSelectPinRef.current(cafe);
        const point = map.project([lat, lng], map.getZoom());
        const target = map.unproject(
          [point.x, point.y + Math.round(sheetOffsetRef.current * 0.34)],
          map.getZoom()
        );
        map.panTo(target, { animate: true, duration: 0.35 });
      });
      marker.addTo(layer);
    };

    if (!shouldCluster) {
      cafes.forEach(renderPin);
      return;
    }

    const buckets = new Map<string, Cafe[]>();
    cafes.forEach((cafe) => {
      const lat = cafe.latitude ?? SOLO_CENTER[0];
      const lng = cafe.longitude ?? SOLO_CENTER[1];
      const key = `${Math.floor(lat / cellDeg)}:${Math.floor(lng / cellDeg)}`;
      const list = buckets.get(key);
      if (list) list.push(cafe);
      else buckets.set(key, [cafe]);
    });

    buckets.forEach((items) => {
      if (items.length === 1) {
        renderPin(items[0]);
        return;
      }
      let sumLat = 0;
      let sumLng = 0;
      let hasAudited = false;
      for (const c of items) {
        sumLat += c.latitude ?? SOLO_CENTER[0];
        sumLng += c.longitude ?? SOLO_CENTER[1];
        if (c.amenities) hasAudited = true;
      }
      const avgLat = sumLat / items.length;
      const avgLng = sumLng / items.length;
      const size = items.length >= 25 ? 42 : items.length >= 10 ? 36 : 32;
      const bg = hasAudited ? '#1E1714' : '#68554B';
      const ring = hasAudited ? '#C86237' : '#FFFFFF';
      const clusterIcon = L.divIcon({
        className: 'cafepulse-mobile-cluster',
        html: `<div style="width:${size}px;height:${size}px;border-radius:999px;background:${bg};color:#fff;border:2.5px solid ${ring};box-shadow:0 6px 16px rgba(30,23,20,0.28);display:flex;align-items:center;justify-content:center;font-family:monospace;font-size:11px;font-weight:700;">${items.length}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });
      const cm = L.marker([avgLat, avgLng], { icon: clusterIcon });
      cm.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        map.flyTo([avgLat, avgLng], Math.min(16, map.getZoom() + 2), { duration: 0.45 });
      });
      cm.addTo(layer);
    });
  }, [cafes, selectedCafeId, mapZoom]);

  // Smoothly pan map to keep the selected cafe (from pin tap OR recommendation card) visible above the sheet
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedCafeId) return;
    const targetCafe = cafes.find((c) => c.id === selectedCafeId);
    if (!targetCafe || targetCafe.latitude == null || targetCafe.longitude == null) return;
    const zoom = Math.max(map.getZoom(), 14);
    const point = map.project([targetCafe.latitude, targetCafe.longitude], zoom);
    const offsetPoint = L.point(
      point.x,
      point.y + Math.round(sheetOffsetRef.current * 0.36)
    );
    const targetLatLng = map.unproject(offsetPoint, zoom);
    map.flyTo(targetLatLng, zoom, { duration: 0.45 });
  }, [selectedCafeId, cafes]);

  const handleLocateMe = () => {
    if (!navigator.geolocation || !mapRef.current) {
      setLocationNotice('Lokasi tidak didukung di perangkat ini.');
      window.setTimeout(() => setLocationNotice(null), 3000);
      return;
    }
    setLocating(true);
    setLocationNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (mapRef.current) applyUserPosition(mapRef.current, pos, true);
        setLocating(false);
      },
      () => {
        setLocating(false);
        setLocationNotice('Izin lokasi ditolak — aktifkan di pengaturan browser.');
        window.setTimeout(() => setLocationNotice(null), 3200);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleResetToSolo = () => {
    mapRef.current?.flyTo(SOLO_CENTER, 13, { duration: 0.55 });
  };

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full z-0" />

      {/* Empty Filter Feedback Pill on Map */}
      {!controlsHidden && cafes.length === 0 && (
        <div
          style={{ top: 'max(5.2rem, calc(env(safe-area-inset-top) + 4.5rem))' }}
          className="pointer-events-auto fixed left-1/2 z-20 -translate-x-1/2 flex items-center gap-2 rounded-full border border-canvas-border bg-white/95 px-4 py-2 text-xs font-semibold text-roast-900 shadow-lg backdrop-blur-md whitespace-nowrap"
        >
          <span>0 tempat cocok</span>
          {activeFilterCount > 0 && onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 rounded-full bg-roast-900 px-2.5 py-0.5 text-[11px] font-semibold text-white"
            >
              <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
              <span>Reset</span>
            </button>
          )}
        </div>
      )}

      {locationNotice && !controlsHidden && (
        <div
          role="status"
          style={{ bottom: `calc(${sheetOffsetPx + 66}px + env(safe-area-inset-bottom))` }}
          className="fixed left-3.5 right-3.5 z-20 rounded-full border border-roast-200 bg-roast-900/92 px-3.5 py-2 text-center text-[11px] font-medium text-white shadow-md backdrop-blur-md"
        >
          {locationNotice}
        </div>
      )}

      {!controlsHidden && (
        <div
          style={{ bottom: `calc(${sheetOffsetPx + 14}px + env(safe-area-inset-bottom))` }}
          className="fixed right-3.5 z-20 flex flex-col gap-2 transition-[bottom] duration-300"
        >
          {awayFromSolo && (
            <button
              type="button"
              onClick={handleResetToSolo}
              aria-label="Kembali ke pusat Solo"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-canvas-border bg-white/95 text-roast-800 shadow-md backdrop-blur-md active:scale-95"
            >
              <LocateFixed className="h-4 w-4 text-roast-700" strokeWidth={1.75} />
            </button>
          )}

          <button
            type="button"
            onClick={handleLocateMe}
            disabled={locating}
            aria-label="Pusatkan ke lokasiku"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-canvas-border bg-white/95 text-roast-900 shadow-md backdrop-blur-md active:scale-95"
          >
            {locating ? (
              <Loader2 className="h-4 w-4 animate-spin text-crema-500" strokeWidth={1.75} />
            ) : (
              <Crosshair className="h-4 w-4 text-crema-600" strokeWidth={1.75} />
            )}
          </button>
        </div>
      )}
    </div>
  );
}
