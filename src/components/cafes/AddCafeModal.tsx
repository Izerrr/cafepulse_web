'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  api,
  CURATED_SOLO_PLACES,
  extractGoogleMapsUrlFromInput,
} from '@/lib/api';
import {
  CreateCafeInput,
  CrowdDensity,
  MapsPlaceCandidate,
  NoiseLevel,
  PlugScore,
  WifiStability,
} from '@/types/cafe';
import { X, Plus, AlertCircle, Loader2, Search, MapPin, Sparkles, Check, AlertTriangle } from 'lucide-react';

interface AddCafeModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCandidate?: MapsPlaceCandidate | null;
}

function toBackendCategory(cat?: string): 'CAFE' | 'WARKOP' | 'RESTO' {
  const upper = (cat || 'CAFE').toUpperCase();
  if (upper === 'WARKOP') return 'WARKOP';
  if (upper === 'RESTO') return 'RESTO';
  return 'CAFE';
}

function AddCafeModalContent({
  onClose,
  initialCandidate,
}: {
  onClose: () => void;
  initialCandidate?: MapsPlaceCandidate | null;
}) {
  const queryClient = useQueryClient();

  const [mapsQuery, setMapsQuery] = useState('');
  const [mapsResults, setMapsResults] = useState<MapsPlaceCandidate[]>(
    CURATED_SOLO_PLACES.slice(0, 4)
  );
  const [isSearchingMaps, setIsSearchingMaps] = useState(false);
  const [isConvertingLink, setIsConvertingLink] = useState(false);
  const [conversionSuccessMsg, setConversionSuccessMsg] = useState<string | null>(null);
  const [isCoordEstimated, setIsCoordEstimated] = useState<boolean>(
    Boolean(initialCandidate?.coordinate_estimated)
  );
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(
    initialCandidate?.id || null
  );

  const [formData, setFormData] = useState<CreateCafeInput>({
    name: initialCandidate?.name || '',
    address: initialCandidate?.address || '',
    opening_hours: initialCandidate?.opening_hours || '08:00 - 23:00',
    crowd_density: 'LOW',
    category: toBackendCategory(initialCandidate?.category),
    district: initialCandidate?.district || undefined,
    google_place_id: initialCandidate?.place_id || undefined,
    google_maps_url: initialCandidate?.google_maps_url || undefined,
    latitude: initialCandidate?.latitude ?? -7.565,
    longitude: initialCandidate?.longitude ?? 110.828,
    amenities: {
      wifi_speed_mbps: 85,
      wifi_stability: 'EXCELLENT',
      plug_score: 'PLENTY',
      noise_level: 'QUIET',
      air_conditioned: true,
      has_outdoor: true,
      has_prayer_room: true,
    },
  });

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const handleSelectPlace = useCallback((place: MapsPlaceCandidate) => {
    setSelectedPlaceId(place.id);
    setIsCoordEstimated(Boolean(place.coordinate_estimated));
    setFormData((prev) => ({
      ...prev,
      name: place.name,
      address: place.address,
      latitude: place.latitude,
      longitude: place.longitude,
      opening_hours: place.opening_hours || prev.opening_hours,
      category: toBackendCategory(place.category),
      district: place.district || undefined,
      google_place_id: place.place_id || undefined,
      google_maps_url: place.google_maps_url || undefined,
    }));
  }, []);

  const handleConvertGmapsLink = useCallback(
    async (customUrl?: string) => {
      const raw = (customUrl ?? mapsQuery).trim();
      if (!raw) return;

      setIsConvertingLink(true);
      setErrorMessage(null);
      setConversionSuccessMsg(null);

      try {
        const candidate = await api.parseGoogleMapsUrl(raw);
        if (candidate) {
          handleSelectPlace(candidate);
          setConversionSuccessMsg(
            `Tautan Google Maps berhasil dikonversi ke titik "${candidate.name}" (${candidate.latitude.toFixed(4)}, ${candidate.longitude.toFixed(4)})!`
          );
          setMapsResults([candidate]);
        } else {
          setErrorMessage(
            'Tautan tidak dapat diurai. Pastikan tautan berasal dari Google Maps (misal: https://maps.app.goo.gl/... atau google.com/maps/place/...).'
          );
        }
      } catch (err: unknown) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Gagal memproses tautan Google Maps.'
        );
      } finally {
        setIsConvertingLink(false);
      }
    },
    [mapsQuery, handleSelectPlace]
  );

  useEffect(() => {
    let active = true;
    const query = mapsQuery.trim();

    if (extractGoogleMapsUrlFromInput(query)) {
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingMaps(true);
      try {
        const res = await api.searchSoloPlacesFromMaps(query);
        if (active) {
          setMapsResults(res.slice(0, 5));
        }
      } finally {
        if (active) setIsSearchingMaps(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [mapsQuery]);

  const mutation = useMutation({
    mutationFn: (newCafe: CreateCafeInput) => api.createCafe(newCafe),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cafes'] });
      queryClient.invalidateQueries({ queryKey: ['system-status'] });
      setErrorMessage(null);
      onClose();
    },
    onError: (err: unknown) => {
      const msg =
        err instanceof Error ? err.message : 'Gagal menambahkan data kafe. Silakan coba lagi.';
      setErrorMessage(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.address.trim()) {
      setErrorMessage('Mohon lengkapi nama kafe dan alamat jalan.');
      return;
    }
    mutation.mutate(formData);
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
        aria-labelledby="add-cafe-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col rounded-2xl border border-canvas-border bg-white text-roast-900 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-canvas-border bg-canvas-surface px-6 py-4">
          <div className="flex items-center gap-2">
            <h1 id="add-cafe-title" className="text-sm font-bold text-roast-900">
              {initialCandidate
                ? `Audit & Tambah ke Database: ${initialCandidate.name}`
                : 'Tambah & Sinkronkan Kafe Baru'}
            </h1>
            <span className="text-xs font-mono text-roast-400">/ Surakarta</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-canvas-border text-roast-400 hover:text-roast-900 hover:border-canvas-border-hover transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto overscroll-contain p-6 space-y-4">
          {initialCandidate && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-roast-800 flex items-start gap-2.5">
              <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-roast-900">
                  Titik Peta Terdeteksi ({initialCandidate.latitude.toFixed(4)}, {initialCandidate.longitude.toFixed(4)})
                </p>
                <p className="text-[11px] text-roast-600 mt-0.5">
                  Nama, alamat, dan koordinat dari Google Maps sudah terisi otomatis. Silakan audit spesifikasi Wi-Fi, colokan, dan suasana di bawah sebelum menyimpan ke database.
                </p>
              </div>
            </div>
          )}

          {isCoordEstimated && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Koordinat masih estimasi area Solo. Mohon periksa atau sesuaikan angka Latitude &amp; Longitude sebelum menyimpan.
              </span>
            </div>
          )}

          {/* Maps Auto-Import & Link Converter Section */}
          <div className="rounded-2xl border border-rose-500/30 bg-canvas-surface p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-rose-600 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-rose-500" /> Konversi Link Google Maps / Cari Kafe Solo
              </span>
              <span className="font-mono text-[10px] text-roast-500">Auto-Extract Koordinat Asli</span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-roast-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={mapsQuery}
                onChange={(e) => setMapsQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    if (extractGoogleMapsUrlFromInput(mapsQuery)) {
                      handleConvertGmapsLink();
                    }
                  }
                }}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData('text');
                  if (extractGoogleMapsUrlFromInput(pasted)) {
                    setMapsQuery(pasted);
                    handleConvertGmapsLink(pasted);
                  }
                }}
                placeholder="Tempel tautan Google Maps (maps.app.goo.gl/...) atau ketik nama kafe..."
                className="w-full rounded-xl border border-canvas-border bg-white pl-9 pr-24 py-2.5 text-xs text-roast-900 placeholder-roast-400 outline-none focus:border-rose-500"
              />
              <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {isConvertingLink || isSearchingMaps ? (
                  <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 font-mono text-[10px] font-bold">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>Memproses...</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleConvertGmapsLink()}
                    disabled={!mapsQuery.trim()}
                    className="px-2.5 py-1 rounded-lg bg-roast-900 hover:bg-rose-600 disabled:opacity-40 text-white font-mono text-[10px] font-bold transition-colors"
                  >
                    Konversi Link
                  </button>
                )}
              </div>
            </div>

            {conversionSuccessMsg && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-800 flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-medium">{conversionSuccessMsg}</span>
              </div>
            )}

            {mapsResults.length > 0 && (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {mapsResults.map((place) => {
                  const isSelected = selectedPlaceId === place.id;
                  return (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => handleSelectPlace(place)}
                      className={`w-full text-left p-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-rose-50 border-rose-500 text-roast-900'
                          : 'bg-white border-canvas-border hover:border-rose-300 text-roast-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate flex items-center gap-1.5">
                          <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                          <span>{place.name}</span>
                        </div>
                        <p className="text-[10px] text-roast-500 truncate pl-4">{place.address}</p>
                      </div>
                      <span className="shrink-0 px-2.5 py-1 rounded-full bg-canvas-surface border border-canvas-border font-mono text-[10px] font-bold text-rose-600 flex items-center gap-1">
                        {isSelected ? (
                          <>
                            <Check className="w-3 h-3" /> Terisi
                          </>
                        ) : (
                          'Pakai Data'
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {errorMessage && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="add-cafe-name" className="block text-xs font-semibold text-roast-850 mb-1.5">
                Nama Kafe *
              </label>
              <input
                id="add-cafe-name"
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Contoh: Tanaku Kopi & Coworking"
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3.5 py-2.5 text-xs text-roast-900 placeholder-roast-400 outline-none transition-all focus:border-crema-500 focus:ring-2 focus:ring-crema-500/15"
              />
            </div>

            <div>
              <label htmlFor="add-cafe-category" className="block text-xs font-semibold text-roast-850 mb-1.5">
                Kategori
              </label>
              <select
                id="add-cafe-category"
                value={formData.category || 'CAFE'}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    category: e.target.value as 'CAFE' | 'WARKOP' | 'RESTO',
                  })
                }
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2.5 text-xs text-roast-900 outline-none transition-all focus:border-crema-500 focus:ring-2 focus:ring-crema-500/15"
              >
                <option value="CAFE">Kafe &amp; Coffee</option>
                <option value="WARKOP">Warkop &amp; Wedangan</option>
                <option value="RESTO">Resto &amp; Eatery</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="add-cafe-address" className="block text-xs font-semibold text-roast-850 mb-1.5">
              Alamat Lengkap *
            </label>
            <input
              id="add-cafe-address"
              type="text"
              required
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Contoh: Jl. Adi Sucipto No. 45, Manahan, Surakarta"
              className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3.5 py-2.5 text-xs text-roast-900 placeholder-roast-400 outline-none transition-all focus:border-crema-500 focus:ring-2 focus:ring-crema-500/15"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="add-cafe-lat" className="block text-[11px] font-mono text-roast-500 mb-1">
                Latitude (Peta)
              </label>
              <input
                id="add-cafe-lat"
                type="number"
                step="any"
                value={formData.latitude}
                onChange={(e) => {
                  setIsCoordEstimated(false);
                  setFormData({ ...formData, latitude: Number(e.target.value) });
                }}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 text-xs font-mono text-roast-800 outline-none focus:border-crema-500"
              />
            </div>
            <div>
              <label htmlFor="add-cafe-lng" className="block text-[11px] font-mono text-roast-500 mb-1">
                Longitude (Peta)
              </label>
              <input
                id="add-cafe-lng"
                type="number"
                step="any"
                value={formData.longitude}
                onChange={(e) => {
                  setIsCoordEstimated(false);
                  setFormData({ ...formData, longitude: Number(e.target.value) });
                }}
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3 py-2 text-xs font-mono text-roast-800 outline-none focus:border-crema-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="add-cafe-hours" className="block text-xs font-semibold text-roast-850 mb-1.5">
                Jam Operasional
              </label>
              <input
                id="add-cafe-hours"
                type="text"
                value={formData.opening_hours}
                onChange={(e) => setFormData({ ...formData, opening_hours: e.target.value })}
                placeholder="08:00 - 23:00"
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3.5 py-2.5 text-xs text-roast-900 outline-none transition-all focus:border-crema-500 focus:ring-2 focus:ring-crema-500/15"
              />
            </div>

            <div>
              <label htmlFor="add-cafe-crowd" className="block text-xs font-semibold text-roast-850 mb-1.5">
                Rata-rata Keramaian
              </label>
              <select
                id="add-cafe-crowd"
                value={formData.crowd_density}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    crowd_density: e.target.value as CrowdDensity,
                  })
                }
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3.5 py-2.5 text-xs text-roast-900 outline-none transition-all focus:border-crema-500 focus:ring-2 focus:ring-crema-500/15"
              >
                <option value="LOW">Sepi (Kondusif untuk fokus)</option>
                <option value="MODERATE">Sedang (Santai)</option>
                <option value="FULL">Ramai (Sosial / Penuh)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-canvas-border pt-3">
            <div>
              <label htmlFor="add-cafe-wifi" className="block text-xs font-semibold text-roast-850 mb-1.5">
                Kecepatan Wi-Fi (Mbps)
              </label>
              <input
                id="add-cafe-wifi"
                type="number"
                min="0"
                max="10000"
                value={formData.amenities.wifi_speed_mbps}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    amenities: {
                      ...formData.amenities,
                      wifi_speed_mbps: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3.5 py-2.5 text-xs text-roast-900 outline-none transition-all focus:border-crema-500 focus:ring-2 focus:ring-crema-500/15"
              />
            </div>

            <div>
              <label htmlFor="add-cafe-stability" className="block text-xs font-semibold text-roast-850 mb-1.5">
                Stabilitas Koneksi
              </label>
              <select
                id="add-cafe-stability"
                value={formData.amenities.wifi_stability}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    amenities: {
                      ...formData.amenities,
                      wifi_stability: e.target.value as WifiStability,
                    },
                  })
                }
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3.5 py-2.5 text-xs text-roast-900 outline-none transition-all focus:border-crema-500 focus:ring-2 focus:ring-crema-500/15"
              >
                <option value="EXCELLENT">Sangat Stabil (Lancar rapat video)</option>
                <option value="FAIR">Cukup Stabil</option>
                <option value="POOR">Kurang Stabil</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="add-cafe-plug" className="block text-xs font-semibold text-roast-850 mb-1.5">
                Colokan Listrik
              </label>
              <select
                id="add-cafe-plug"
                value={formData.amenities.plug_score}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    amenities: {
                      ...formData.amenities,
                      plug_score: e.target.value as PlugScore,
                    },
                  })
                }
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3.5 py-2.5 text-xs text-roast-900 outline-none transition-all focus:border-crema-500 focus:ring-2 focus:ring-crema-500/15"
              >
                <option value="PLENTY">Banyak (Tersedia di tiap meja)</option>
                <option value="LIMITED">Terbatas (Area tertentu)</option>
                <option value="NONE">Tidak Ada</option>
              </select>
            </div>

            <div>
              <label htmlFor="add-cafe-noise" className="block text-xs font-semibold text-roast-850 mb-1.5">
                Kebisingan Suasana
              </label>
              <select
                id="add-cafe-noise"
                value={formData.amenities.noise_level}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    amenities: {
                      ...formData.amenities,
                      noise_level: e.target.value as NoiseLevel,
                    },
                  })
                }
                className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3.5 py-2.5 text-xs text-roast-900 outline-none transition-all focus:border-crema-500 focus:ring-2 focus:ring-crema-500/15"
              >
                <option value="QUIET">Tenang (Fokus kerja &amp; skripsi)</option>
                <option value="MODERATE">Sedang (Musik santai)</option>
                <option value="NOISY">Ramai</option>
              </select>
            </div>
          </div>

          <div className="pt-2">
            <span className="block text-xs font-semibold text-roast-850 mb-2">
              Kelengkapan Fasilitas
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
              <label className="flex items-center gap-2 rounded-xl border border-canvas-border bg-canvas-surface p-3 cursor-pointer hover:bg-canvas-surface-warm transition-colors">
                <input
                  type="checkbox"
                  checked={formData.amenities.air_conditioned}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      amenities: {
                        ...formData.amenities,
                        air_conditioned: e.target.checked,
                      },
                    })
                  }
                  className="rounded text-crema-500 focus:ring-crema-500"
                />
                <span className="font-medium text-roast-900">Ruang AC</span>
              </label>

              <label className="flex items-center gap-2 rounded-xl border border-canvas-border bg-canvas-surface p-3 cursor-pointer hover:bg-canvas-surface-warm transition-colors">
                <input
                  type="checkbox"
                  checked={formData.amenities.has_outdoor}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      amenities: {
                        ...formData.amenities,
                        has_outdoor: e.target.checked,
                      },
                    })
                  }
                  className="rounded text-crema-500 focus:ring-crema-500"
                />
                <span className="font-medium text-roast-900">Area Terbuka</span>
              </label>

              <label className="flex items-center gap-2 rounded-xl border border-canvas-border bg-canvas-surface p-3 cursor-pointer hover:bg-canvas-surface-warm transition-colors">
                <input
                  type="checkbox"
                  checked={formData.amenities.has_prayer_room}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      amenities: {
                        ...formData.amenities,
                        has_prayer_room: e.target.checked,
                      },
                    })
                  }
                  className="rounded text-crema-500 focus:ring-crema-500"
                />
                <span className="font-medium text-roast-900">Mushola</span>
              </label>
            </div>
          </div>

          <div className="border-t border-canvas-border pt-5">
            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-roast-900 py-3 text-xs font-semibold text-white transition-all hover:bg-crema-500 active:scale-98 shadow-md disabled:opacity-50"
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Menyinkronkan ke API CafePulse...</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>Simpan &amp; Sinkronkan ke Direktori</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AddCafeModal({
  isOpen,
  onClose,
  initialCandidate,
}: AddCafeModalProps) {
  if (!isOpen) return null;

  return (
    <AddCafeModalContent
      key={initialCandidate?.id || 'manual-new-cafe'}
      onClose={onClose}
      initialCandidate={initialCandidate}
    />
  );
}
