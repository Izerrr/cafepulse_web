"use client";

import React from "react";
import { Coffee, Heart, BookOpen, Bookmark } from "lucide-react";

export type MoodMode = "ALL" | "DEEP_WORK" | "MEETING" | "BOOKMARKS";

interface MoodSwitcherProps {
  currentMood: MoodMode;
  onSelectMood: (mood: MoodMode) => void;
  totalBookmarks: number;
}

export default function MoodSwitcher({ currentMood, onSelectMood, totalBookmarks }: MoodSwitcherProps) {
  const moods = [
    {
      id: "ALL" as MoodMode,
      icon: Coffee,
      label: "Semua Kafe",
      desc: "Jelajahi seluruh sudut Solo",
    },
    {
      id: "MEETING" as MoodMode,
      icon: Heart,
      label: "Santai & Singgah",
      desc: "Ngobrol akrab & suasana hangat",
    },
    {
      id: "DEEP_WORK" as MoodMode,
      icon: BookOpen,
      label: "Fokus & Nugas",
      desc: "Tenang, Wi-Fi kencang, colokan siap",
    },
    {
      id: "BOOKMARKS" as MoodMode,
      icon: Bookmark,
      label: `Tersimpan (${totalBookmarks})`,
      desc: "Koleksi kafe favoritmu",
    },
  ];

  return (
    <div className="border-b border-canvas-border bg-canvas-bg py-3 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        <span className="text-[11px] font-mono text-roast-400 uppercase tracking-wider mr-1 hidden sm:inline shrink-0">
          Suasana:
        </span>

        {moods.map((m) => {
          const Icon = m.icon;
          const isActive = currentMood === m.id;
          return (
            <button
              key={m.id}
              onClick={() => onSelectMood(m.id)}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all shrink-0 whitespace-nowrap ${
                isActive ? "bg-roast-900 text-white shadow-xs" : "border border-canvas-border bg-white text-roast-700 hover:border-canvas-border-hover hover:bg-canvas-surface hover:text-roast-900"
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${isActive ? "text-crema-400" : "text-roast-400"}`} />
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
