'use client';

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Loader2,
  Newspaper,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  CHANGELOG_CATEGORIES,
  ChangelogCategory,
  ChangelogEntry,
  DEFAULT_UPDATE_NOTES,
} from '@/lib/changelog';

interface AdminChangelogSectionProps {
  entries: ChangelogEntry[];
  onSave: (nextEntries: ChangelogEntry[]) => Promise<void>;
}

interface DraftState {
  title: string;
  date_label: string;
  category: ChangelogCategory;
  summary: string;
  itemsText: string;
  is_published: boolean;
}

const EMPTY_DRAFT: DraftState = {
  title: '',
  date_label: '',
  category: 'Fitur Baru',
  summary: '',
  itemsText: '',
  is_published: true,
};

export default function AdminChangelogSection({
  entries,
  onSave,
}: AdminChangelogSectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState<DraftState>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteIdx, setConfirmDeleteIdx] = useState<number | null>(null);

  const openCreate = () => {
    setEditingIndex(null);
    setDraft(EMPTY_DRAFT);
    setShowForm(true);
  };

  const openEdit = (entry: ChangelogEntry, idx: number) => {
    setEditingIndex(idx);
    setDraft({
      title: entry.title,
      date_label: entry.date_label,
      category: entry.category,
      summary: entry.summary,
      itemsText: (entry.items || []).join('\n'),
      is_published: entry.is_published,
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingIndex(null);
    setDraft(EMPTY_DRAFT);
  };

  const persist = async (next: ChangelogEntry[]) => {
    setSaving(true);
    try {
      await onSave(next);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const items = draft.itemsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const built: ChangelogEntry = {
      id:
        editingIndex !== null
          ? entries[editingIndex].id
          : `note-${Date.now().toString(36)}`,
      title: draft.title.trim(),
      date_label: draft.date_label.trim(),
      category: draft.category,
      summary: draft.summary.trim(),
      items,
      is_published: draft.is_published,
    };
    const next =
      editingIndex !== null
        ? entries.map((item, i) => (i === editingIndex ? built : item))
        : [built, ...entries];
    await persist(next);
    closeForm();
  };

  const handleMove = async (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= entries.length) return;
    const next = [...entries];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    await persist(next);
  };

  const handleTogglePublish = async (idx: number) => {
    const next = entries.map((item, i) =>
      i === idx ? { ...item, is_published: !item.is_published } : item
    );
    await persist(next);
  };

  const handleDelete = async (idx: number) => {
    const next = entries.filter((_, i) => i !== idx);
    await persist(next);
    setConfirmDeleteIdx(null);
  };

  return (
    <section className="rounded-2xl border border-canvas-border bg-white p-5 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Newspaper className="h-4 w-4 text-crema-600" strokeWidth={1.75} />
            <h2 className="text-sm font-bold text-roast-900">
              Catatan Pembaruan (/changelog)
            </h2>
          </div>
          <p className="text-xs text-roast-500">
            Tulis kabar pembaruan dengan bahasa santai untuk pengunjung. Jika daftar ini kosong,
            halaman publik memakai catatan bawaan sementara.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {entries.length === 0 && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void persist(DEFAULT_UPDATE_NOTES)}
              className="rounded-full border border-canvas-border px-3.5 py-2 text-xs font-semibold text-roast-700 hover:border-crema-500 disabled:opacity-50"
            >
              Isi Contoh Awal
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-full bg-roast-900 px-4 py-2 text-xs font-semibold text-white hover:bg-crema-500 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Tambah Catatan</span>
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-crema-200 bg-canvas-surface/60 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-roast-900">
              {editingIndex !== null ? 'Edit Catatan Pembaruan' : 'Catatan Pembaruan Baru'}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="rounded-full p-1 text-roast-500 hover:text-roast-900"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1 sm:col-span-2">
              <label className="block text-xs font-semibold text-roast-800">Judul *</label>
              <input
                type="text"
                required
                maxLength={140}
                value={draft.title}
                onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                placeholder="Mis. Saringan tempat sekarang makin mudah"
                className="w-full rounded-xl border border-canvas-border bg-white px-3 py-2 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-roast-800">Kategori</label>
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, category: e.target.value as ChangelogCategory }))
                }
                className="w-full rounded-xl border border-canvas-border bg-white px-3 py-2 text-xs"
              >
                {CHANGELOG_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-roast-800">
                Label Waktu (bebas)
              </label>
              <input
                type="text"
                maxLength={40}
                value={draft.date_label}
                onChange={(e) => setDraft((d) => ({ ...d, date_label: e.target.value }))}
                placeholder="Mis. Januari 2027"
                className="w-full rounded-xl border border-canvas-border bg-white px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="block text-xs font-semibold text-roast-800">
                Ringkasan singkat
              </label>
              <input
                type="text"
                maxLength={280}
                value={draft.summary}
                onChange={(e) => setDraft((d) => ({ ...d, summary: e.target.value }))}
                placeholder="Satu kalimat hangat tanpa istilah teknis."
                className="w-full rounded-xl border border-canvas-border bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-roast-800">
              Poin perubahan (1 baris per poin)
            </label>
            <textarea
              rows={3}
              value={draft.itemsText}
              onChange={(e) => setDraft((d) => ({ ...d, itemsText: e.target.value }))}
              placeholder={'Peta lebih rapi saat diklik.\nHalaman Tentang & Tim dipisahkan agar halaman depan ringan.'}
              className="w-full rounded-xl border border-canvas-border bg-white px-3 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-roast-800 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.is_published}
                onChange={(e) => setDraft((d) => ({ ...d, is_published: e.target.checked }))}
                className="h-4 w-4 accent-crema-500"
              />
              <span>Tayangkan di halaman publik</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={closeForm}
                className="rounded-full border border-canvas-border bg-white px-4 py-1.5 text-xs font-semibold text-roast-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-full bg-crema-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-crema-600 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{editingIndex !== null ? 'Simpan Perubahan' : 'Simpan Catatan'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {entries.length === 0 ? (
        <p className="rounded-xl border border-dashed border-canvas-border bg-canvas-surface/60 px-4 py-6 text-center text-xs text-roast-500">
          Belum ada catatan khusus tersimpan. Klik <strong>Isi Contoh Awal</strong> atau{' '}
          <strong>Tambah Catatan</strong> untuk mulai mengelola halaman <strong>/changelog</strong>.
        </p>
      ) : (
        <div className="space-y-2.5">
          {entries.map((entry, idx) => (
            <div
              key={entry.id}
              className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-start sm:justify-between ${
                entry.is_published
                  ? 'border-canvas-border bg-canvas-bg/60'
                  : 'border-dashed border-canvas-border bg-canvas-surface/60 opacity-75'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-crema-200 bg-crema-50 px-2 py-0.5 text-[10px] font-semibold text-crema-700">
                    {entry.category}
                  </span>
                  {entry.date_label && (
                    <span className="font-mono text-[10px] text-roast-400">
                      {entry.date_label}
                    </span>
                  )}
                  {!entry.is_published && (
                    <span className="rounded-full bg-roast-200 px-2 py-0.5 font-mono text-[10px] font-semibold text-roast-700">
                      Draft
                    </span>
                  )}
                </div>
                <p className="text-xs font-bold text-roast-900">{entry.title}</p>
                {entry.summary && (
                  <p className="text-[11px] leading-relaxed text-roast-600">{entry.summary}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={saving || idx === 0}
                  onClick={() => void handleMove(idx, -1)}
                  aria-label="Naikkan urutan"
                  className="rounded-lg border border-canvas-border bg-white p-1.5 text-roast-600 hover:border-roast-900 disabled:opacity-40"
                >
                  <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  disabled={saving || idx === entries.length - 1}
                  onClick={() => void handleMove(idx, 1)}
                  aria-label="Turunkan urutan"
                  className="rounded-lg border border-canvas-border bg-white p-1.5 text-roast-600 hover:border-roast-900 disabled:opacity-40"
                >
                  <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleTogglePublish(idx)}
                  className="inline-flex items-center gap-1 rounded-lg border border-canvas-border bg-white px-2 py-1.5 text-[11px] font-semibold text-roast-700 hover:border-crema-500 disabled:opacity-40"
                >
                  {entry.is_published ? (
                    <EyeOff className="h-3 w-3" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-3 w-3" strokeWidth={1.75} />
                  )}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => openEdit(entry, idx)}
                  className="inline-flex items-center gap-1 rounded-lg border border-canvas-border bg-white px-2.5 py-1.5 text-[11px] font-semibold text-roast-800 hover:border-crema-500 disabled:opacity-40"
                >
                  <Pencil className="h-3 w-3" strokeWidth={1.75} />
                  <span>Edit</span>
                </button>
                {confirmDeleteIdx === idx ? (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleDelete(idx)}
                      className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-semibold text-white"
                    >
                      Hapus
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteIdx(null)}
                      className="rounded-lg border border-canvas-border bg-white px-2 py-1.5 text-[11px] text-roast-600"
                    >
                      Batal
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setConfirmDeleteIdx(idx)}
                    aria-label="Hapus catatan"
                    className="rounded-lg border border-canvas-border bg-white p-1.5 text-rose-600 hover:border-rose-300 hover:bg-rose-50 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
