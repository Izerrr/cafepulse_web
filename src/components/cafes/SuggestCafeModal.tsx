'use client';

import React, { useState, useEffect } from 'react';
import { X, Send, CheckCircle2, AlertCircle, MapPin } from 'lucide-react';
import { api } from '@/lib/api';

interface SuggestCafeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SuggestCafeModal({ isOpen, onClose }: SuggestCafeModalProps) {
  const [mapsUrl, setMapsUrl] = useState('');
  const [submitterName, setSubmitterName] = useState('');
  const [note, setNote] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapsUrl.trim()) {
      setErrorMsg('Tempel tautan Google Maps tempat yang ingin disarankan.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await api.submitSuggestion({
        maps_url: mapsUrl.trim(),
        submitter_name: submitterName.trim() || undefined,
        note: note.trim() || undefined,
        website,
      });
      setSuccessMsg(res.message || 'Saran sudah masuk antrean kurasi.');
      setMapsUrl('');
      setNote('');
      setSubmitterName('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengirim saran.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-roast-950/50 backdrop-blur-sm" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="suggest-cafe-title"
        className="relative z-10 w-full max-w-md rounded-2xl border border-canvas-border bg-white shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-canvas-border bg-canvas-surface px-5 py-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-crema-500" />
            <h2 id="suggest-cafe-title" className="text-sm font-bold text-roast-900">
              Saranin Tempat di Solo
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-canvas-border text-roast-400 hover:text-roast-900 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs leading-relaxed text-roast-600">
            Punya langganan kafe, warkop, atau ruang kerja yang enak di Solo? Kirim tautan Google Maps-nya. Kami cek fasilitasnya dulu sebelum tampil di peta.
          </p>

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

          <div className="space-y-1.5">
            <label htmlFor="suggest-url" className="text-xs font-semibold text-roast-800 block">
              Tautan Google Maps <span className="text-rose-500">*</span>
            </label>
            <input
              id="suggest-url"
              type="text"
              value={mapsUrl}
              onChange={(e) => setMapsUrl(e.target.value)}
              placeholder="https://maps.app.goo.gl/..."
              className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3.5 py-2.5 text-xs text-roast-900 placeholder:text-roast-400 focus:border-crema-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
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

          <div className="space-y-1.5">
            <label htmlFor="suggest-note" className="text-xs font-semibold text-roast-800 block">
              Catatan singkat <span className="text-roast-400 font-normal">(Wi-Fi, colokan, jam ramai)</span>
            </label>
            <textarea
              id="suggest-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Mis. Colokan banyak di lantai 2, cocok buat kerja sore."
              className="w-full rounded-xl border border-canvas-border bg-canvas-surface px-3.5 py-2.5 text-xs text-roast-900 placeholder:text-roast-400 focus:border-crema-500 focus:outline-none resize-none"
            />
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-canvas-border px-4 py-2 text-xs font-semibold text-roast-700 hover:bg-canvas-surface transition-colors"
            >
              Tutup
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-full bg-roast-900 px-4 py-2 text-xs font-semibold text-white hover:bg-crema-500 disabled:opacity-60 transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{isSubmitting ? 'Mengirim...' : 'Kirim Saran'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
