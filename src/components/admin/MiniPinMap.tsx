'use client';

import React, { useEffect, useRef } from 'react';
import { ExternalLink, MapPin } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import type * as LeafletTypes from 'leaflet';

interface MiniPinMapProps {
  latitude: number;
  longitude: number;
  onChange?: (lat: number, lng: number) => void;
  heightClass?: string;
}

export default function MiniPinMap({
  latitude,
  longitude,
  onChange,
  heightClass = 'h-48',
}: MiniPinMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletTypes.Map | null>(null);
  const markerRef = useRef<LeafletTypes.Marker | null>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const validCoords =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180 &&
    !(latitude === 0 && longitude === 0);

  const safeLat = validCoords ? latitude : -7.5694;
  const safeLng = validCoords ? longitude : 110.8251;

  useEffect(() => {
    let disposed = false;
    const container = containerRef.current;
    if (!container) return;

    const init = async () => {
      const L = (await import('leaflet')).default;
      if (disposed || !containerRef.current) return;

      if (!mapRef.current) {
        const map = L.map(containerRef.current, {
          center: [safeLat, safeLng],
          zoom: 16,
          zoomControl: true,
          attributionControl: false,
          scrollWheelZoom: false,
        });

        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
        }).addTo(map);

        const pinIcon = L.divIcon({
          className: '',
          html: `<div style="width:22px;height:22px;border-radius:9999px;background:#c26d3a;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.32);"></div>`,
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        });

        const marker = L.marker([safeLat, safeLng], {
          icon: pinIcon,
          draggable: Boolean(onChangeRef.current),
        }).addTo(map);

        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          onChangeRef.current?.(
            Number(pos.lat.toFixed(6)),
            Number(pos.lng.toFixed(6))
          );
        });

        map.on('click', (ev: LeafletTypes.LeafletMouseEvent) => {
          if (!onChangeRef.current) return;
          marker.setLatLng(ev.latlng);
          onChangeRef.current(
            Number(ev.latlng.lat.toFixed(6)),
            Number(ev.latlng.lng.toFixed(6))
          );
        });

        mapRef.current = map;
        markerRef.current = marker;

        setTimeout(() => {
          if (!disposed) map.invalidateSize();
        }, 120);
      } else {
        mapRef.current.setView([safeLat, safeLng], mapRef.current.getZoom(), {
          animate: false,
        });
        markerRef.current?.setLatLng([safeLat, safeLng]);
      }
    };

    void init();

    return () => {
      disposed = true;
    };
  }, [safeLat, safeLng]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
  }, []);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1 font-medium text-roast-600">
          <MapPin className="h-3 w-3 text-crema-500" />
          {onChange ? 'Geser pin atau klik peta untuk koreksi koordinat' : 'Preview lokasi pin'}
        </span>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${safeLat},${safeLng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-mono text-crema-600 hover:underline shrink-0"
        >
          <span>Cek Maps</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
      <div
        ref={containerRef}
        className={`relative z-0 isolate w-full overflow-hidden rounded-xl border border-canvas-border bg-canvas-bg ${heightClass}`}
      />
      <p className="font-mono text-[10px] text-roast-400">
        Koordinat: {safeLat.toFixed(6)}, {safeLng.toFixed(6)}
        {!validCoords && ' (koordinat default Surakarta — silakan klik/geser pin)'}
      </p>
    </div>
  );
}
