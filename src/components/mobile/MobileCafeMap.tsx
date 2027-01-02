'use client';

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Loader2 } from 'lucide-react';
import { Cafe } from '@/types/cafe';
import { normalizeCrowdDensity } from '@/lib/api';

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
  sheetOffsetPx?: number;
}

export default function MobileCafeMap({
  cafes,
  selectedCafeId,
  onSelectPin,
  onTapMap,
  sheetOffsetPx = 220,
}: MobileCafeMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.CircleMarker | null>(null);
  const [mapZoom, setMapZoom] = useState(13);
  const [locating, setLocating] = useState(false);

  const onSelectPinRef = useRef(onSelectPin);
  const onTapMapRef = useRef(onTapMap);
  const sheetOffsetRef = useRef(sheetOffsetPx);

  useEffect(() => {
    onSelectPinRef.current = onSelectPin;
    onTapMapRef.current = onTapMap;
    sheetOffsetRef.current = sheetOffsetPx;
  }, [onSelectPin, onTapMap, sheetOffsetPx]);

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
    map.on('zoomend', () => setMapZoom(map.getZoom()));
    map.on('click', () => onTapMapRef.current?.());

    mapRef.current = map;
    layerRef.current = layer;

    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 200);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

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
          [point.x, point.y + Math.round(sheetOffsetRef.current * 0.38)],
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

  const handleLocateMe = () => {
    if (!navigator.geolocation || !mapRef.current) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const map = mapRef.current;
        if (map) {
          const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
          map.flyTo(coords, 15, { duration: 0.55 });
          if (userMarkerRef.current) userMarkerRef.current.remove();
          userMarkerRef.current = L.circleMarker(coords, {
            radius: 7,
            fillColor: '#0284C7',
            fillOpacity: 1,
            color: '#FFFFFF',
            weight: 2.5,
          }).addTo(map);
        }
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full z-0" />
      <button
        type="button"
        onClick={handleLocateMe}
        disabled={locating}
        aria-label="Pusatkan ke lokasiku"
        style={{ bottom: `calc(${sheetOffsetPx + 14}px + env(safe-area-inset-bottom))` }}
        className="fixed right-3.5 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-canvas-border bg-white/95 text-roast-900 shadow-md backdrop-blur-md active:scale-95 transition-[bottom,transform] duration-300"
      >
        {locating ? (
          <Loader2 className="h-4 w-4 animate-spin text-crema-500" strokeWidth={1.75} />
        ) : (
          <Crosshair className="h-4 w-4 text-crema-600" strokeWidth={1.75} />
        )}
      </button>
    </div>
  );
}
