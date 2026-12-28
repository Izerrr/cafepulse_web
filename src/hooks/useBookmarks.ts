'use client';

import { useSyncExternalStore } from 'react';
import { Cafe } from '@/types/cafe';

const STORAGE_KEY = 'cafepulse_favorite_ids';

function subscribe(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback);
  window.addEventListener('cafepulse_bookmarks_changed', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('cafepulse_bookmarks_changed', callback);
  };
}

function getSnapshot(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) || '[]';
  } catch {
    return '[]';
  }
}

function getServerSnapshot(): string {
  return '[]';
}

export function useBookmarks() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  let bookmarkedIds: number[] = [];
  try {
    const parsed = JSON.parse(raw);
    bookmarkedIds = Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === 'number') : [];
  } catch {
    bookmarkedIds = [];
  }

  const toggleBookmark = (id: number) => {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      const current: number[] = Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === 'number') : [];
      const updated = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event('cafepulse_bookmarks_changed'));
    } catch {
      // Ignore
    }
  };

  const isBookmarked = (id: number) => bookmarkedIds.includes(id);

  const buildBookmarksJson = (cafes?: Cafe[]) => {
    const matched = cafes
      ? cafes
          .filter((cafe) => bookmarkedIds.includes(cafe.id))
          .map((cafe) => ({
            id: cafe.id,
            name: cafe.name,
            address: cafe.address,
            category: cafe.category || null,
            latitude: cafe.latitude,
            longitude: cafe.longitude,
            google_maps_url: cafe.google_maps_url || null,
          }))
      : [];

    return JSON.stringify(
      {
        app: 'cafepulse',
        exported_at: new Date().toISOString(),
        total: bookmarkedIds.length,
        ids: bookmarkedIds,
        ...(cafes ? { cafes: matched } : {}),
      },
      null,
      2
    );
  };

  return {
    bookmarkedIds,
    toggleBookmark,
    isBookmarked,
    buildBookmarksJson,
    totalBookmarks: bookmarkedIds.length,
  };
}

