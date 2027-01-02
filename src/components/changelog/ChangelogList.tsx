'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { DEFAULT_UPDATE_NOTES } from '@/lib/changelog';

const CATEGORY_STYLE: Record<string, string> = {
  'Fitur Baru': 'border-crema-200 bg-crema-50 text-crema-700',
  Perbaikan: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  Pembaruan: 'border-canvas-border bg-canvas-surface text-roast-700',
  'Catatan Kota': 'border-amber-200 bg-amber-50 text-amber-800',
};

export default function ChangelogList() {
  const { data: settings, isLoading } = useQuery({
    queryKey: ['public-settings'],
    queryFn: () => api.getPublicSettings(),
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-32 rounded-2xl border border-canvas-border bg-white animate-pulse"
          />
        ))}
      </div>
    );
  }

  const remoteEntries = Array.isArray(settings?.changelog_entries)
    ? settings.changelog_entries.filter((e) => e.is_published)
    : [];
  const entries = remoteEntries.length > 0 ? remoteEntries : DEFAULT_UPDATE_NOTES;

  return (
    <div className="space-y-5">
      {entries.map((entry) => (
        <article
          key={entry.id}
          className="rounded-2xl border border-canvas-border bg-white p-6 space-y-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                CATEGORY_STYLE[entry.category] || CATEGORY_STYLE.Pembaruan
              }`}
            >
              {entry.category}
            </span>
            {entry.date_label && (
              <span className="font-mono text-[11px] text-roast-400">
                {entry.date_label}
              </span>
            )}
          </div>

          <h2 className="text-base font-bold text-roast-900 sm:text-lg">
            {entry.title}
          </h2>

          {entry.summary && (
            <p className="text-xs leading-relaxed text-roast-600 sm:text-sm">
              {entry.summary}
            </p>
          )}

          {entry.items && entry.items.length > 0 && (
            <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-roast-600 sm:text-sm">
              {entry.items.map((item, idx) => (
                <li key={`${entry.id}-${idx}`}>{item}</li>
              ))}
            </ul>
          )}
        </article>
      ))}
    </div>
  );
}
