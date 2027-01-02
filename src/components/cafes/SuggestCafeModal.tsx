'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Send,
  CheckCircle2,
  AlertCircle,
  MapPin,
  ClipboardPaste,
  Link2,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { api, extractGoogleMapsUrlFromInput } from '@/lib/api';
import { COMMUNITY_FORM_LINKS } from '@/lib/communityLinks';

interface SuggestCafeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const QUICK_TAGS = [
  'Wi-Fi kencang',
  'Banyak colokan',
  'Suasana tenang',
  'Buka sampai malam',
  'Ada mushola',
  'Harga ramah kantong',
];

export default function SuggestCafeModal({ isOpen, onClose }: SuggestCafeModalProps) {
  const [mapsUrl, setMapsUrl] = useState('');
  const [submitterName, setSubmitterName] = useState('');
  const [note, setNote] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [website, setWebsite] = useState(''); // honeypot
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedSuccess, setSubmittedSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const detectedUrl = mapsUrl.trim() ? extractGoogleMapsUrlFromInput(mapsUrl) : null;
  const hasInvalidUrl = Boolean(mapsUrl.trim()) && !detectedUrl;

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setMapsUrl(text.trim());
        setErrorMsg(null);
      }
    } catch {
      setErrorMsg('Clipboard tidak dapat diakses browser. Tempel manual dengan Ctrl+V.');
    }
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleReset = () => {
    setSubmittedSuccess(null);
    setMapsUrl('');
    setNote('');
    setSelectedTags([]);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detectedUrl) {
      setErrorMsg('Yuk tempel link Google Maps-nya dulu (maps.app.goo.gl atau google.com/maps).');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    const combinedNote = [
      selectedTags.length > 0 ? selectedTags.join(', ') : '',
      note.trim(),
    ]
      .filter(Boolean)
      .join(' — ');

    try {
      const res = await api.submitSuggestion({
        maps_url: detectedUrl,
        submitter_name: submitterName.trim() || undefined,
        note: combinedNote || undefined,
        website,
      });
      setSubmittedSuccess(
        res.message || 'Terima kasih! Saranmu sudah masuk dan bakal segera dicek tim CafePulse.'
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengirim saran.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="fixed inset-0 bg-roast-950/55 backdrop-blur-sm" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="suggest-cafe-title"
        className="relative z-10 w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-canvas-border bg-white shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-canvas-border bg-canvas-surface px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-crema-500/15 text-crema-600 border border-crema-500/25">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h2 id="suggest-cafe-title" className="text-base font-bold text-roast-900">
                Saranin Tempat di Solo
              </h2>
              <p className="text-[11px] text-roast-500">
                Kirim link Google Maps, nanti kami cek &amp; masukkan ke peta.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-canvas-border bg-white text-roast-400 hover:text-roast-900 hover:border-canvas-border-hover transition-colors shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        {submittedSuccess ? (
          <div className="p-6 sm:p-8 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-roast-900">Terima kasih!</h3>
              <p className="text-xs text-roast-600 max-w-sm mx-auto leading-relaxed">
                {submittedSuccess}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={handleReset}
                className="rounded-full border border-canvas-border px-4 py-2 text-xs font-semibold text-roast-800 hover:border-crema-500 transition-colors"
              >
                Kirim Tempat Lain
              </button>
              <button
                type="button"
                onClick={() => {
                  handleReset();
                  onClose();
                }}
                className="rounded-full bg-roast-900 px-5 py-2 text-xs font-semibold text-white hover:bg-crema-500 transition-colors"
              >
                Selesai
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="overflow-y-auto p-5 sm:p-6 space-y-5">
            {/* Step indicator */}
            <div className="flex items-center gap-2 text-[11px] font-mono text-roast-500">
              <span className="inline-flex items-center gap-1 rounded-full bg-roast-900 text-white px-2.5 py-0.5 font-semibold">
                1. Link Maps
              </span>
              <span className="text-roast-300">→</span>
              <span className="inline-flex items-center gap-1 rounded-full border border-canvas-border px-2.5 py-0.5">
                2. Catatan
              </span>
              <span className="text-roast-300">→</span>
              <span className="inline-flex items-center gap-1 rounded-full border border-canvas-border px-2.5 py-0.5">
                3. Kurasi Admin
              </span>
            </div>

            {/* Hidden honeypot */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="suggest-website">Website</label>
              <input
                id="suggest-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            {/* Google Maps URL Input + Paste Button */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="suggest-url" className="text-xs font-bold text-roast-900">
                  Tautan Google Maps <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={handlePasteClipboard}
                  className="inline-flex items-center gap-1 rounded-full border border-crema-500/30 bg-crema-50 px-2.5 py-1 text-[11px] font-semibold text-crema-700 hover:bg-crema-100 transition-colors"
                >
                  <ClipboardPaste className="h-3 w-3" />
                  <span>Tempel</span>
                </button>
              </div>

              <div className="relative">
                <Link2 className="h-4 w-4 text-roast-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="suggest-url"
                  type="text"
                  value={mapsUrl}
                  onChange={(e) => {
                    setMapsUrl(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="https://maps.app.goo.gl/..."
                  className={`w-full rounded-xl border bg-canvas-surface pl-10 pr-3.5 py-3 text-xs text-roast-900 placeholder:text-roast-400 focus:outline-none transition-colors ${
                    detectedUrl
                      ? 'border-emerald-500 bg-emerald-50/40'
                      : hasInvalidUrl
                      ? 'border-amber-400 bg-amber-50/40'
                      : 'border-canvas-border focus:border-crema-500'
                  }`}
                />
              </div>

              {detectedUrl && (
                <p className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Link Google Maps valid terdeteksi.</span>
                </p>
              )}
              {hasInvalidUrl && (
                <p className="flex items-center gap-1.5 text-[11px] text-amber-700">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>Pastikan link berasal dari maps.app.goo.gl atau google.com/maps.</span>
                </p>
              )}
            </div>

            {/* Quick Vibe Tags */}
            <div className="space-y-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-roast-900">
                <Sparkles className="h-3.5 w-3.5 text-crema-500" />
                <span>Yang kamu suka dari tempat ini</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TAGS.map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-roast-900 bg-roast-900 text-white'
                          : 'border-canvas-border bg-white text-roast-700 hover:border-crema-500'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Note & Optional Name */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="suggest-note" className="text-xs font-semibold text-roast-800 block">
                  Catatan tambahan <span className="text-roast-400 font-normal">(opsional)</span>
                </label>
                <textarea
                  id="suggest-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Mis. Lantai 2 lebih tenang, Wi-Fi voucher per struk."
                  className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3.5 py-2.5 text-xs text-roast-900 placeholder:text-roast-400 focus:border-crema-500 focus:outline-none resize-none"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="suggest-name" className="text-xs font-semibold text-roast-800 block">
                  Nama kamu <span className="text-roast-400 font-normal">(opsional)</span>
                </label>
                <input
                  id="suggest-name"
                  type="text"
                  value={submitterName}
                  onChange={(e) => setSubmitterName(e.target.value)}
                  placeholder="Mis. Raka"
                  className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3.5 py-2.5 text-xs text-roast-900 placeholder:text-roast-400 focus:border-crema-500 focus:outline-none"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] border-t border-canvas-border">
              <a
                href={COMMUNITY_FORM_LINKS.catalog}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-roast-500 hover:text-crema-600 transition-colors"
              >
                <span>Isi data lengkap lewat Form</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full border border-canvas-border px-4 py-2.5 text-xs font-semibold text-roast-700 hover:bg-canvas-surface transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !detectedUrl}
                  className="inline-flex items-center gap-1.5 rounded-full bg-roast-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-crema-500 disabled:opacity-50 transition-colors"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{isSubmitting ? 'Mengirim...' : 'Kirim Saran'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
