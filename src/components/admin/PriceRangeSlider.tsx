'use client';

import React from 'react';
import { PriceRange } from '@/types/cafe';

export interface PricePreset {
  label: string;
  min: number;
  max: number;
}

interface PriceRangeSliderProps {
  label: string;
  value: PriceRange | null;
  available: boolean;
  toggleable?: boolean;
  maxBound: number;
  step: number;
  presets: PricePreset[];
  onToggleAvailable?: (available: boolean) => void;
  onChange: (next: PriceRange | null) => void;
}

export default function PriceRangeSlider({
  label,
  value,
  available,
  toggleable = false,
  maxBound,
  step,
  presets,
  onToggleAvailable,
  onChange,
}: PriceRangeSliderProps) {
  const minVal = value?.min ?? 0;
  const maxVal = value?.max ?? Math.round(maxBound * 0.4);
  const leftPct = Math.max(0, Math.min(100, (minVal / maxBound) * 100));
  const rightPct = Math.max(0, Math.min(100, (maxVal / maxBound) * 100));

  const formatShort = (rp: number) => `${Math.round(rp / 1000)}k`;

  const updateMin = (raw: number) => {
    const clamped = Math.max(0, Math.min(raw, maxVal - step));
    onChange({ min: clamped, max: Math.max(clamped, maxVal) });
  };

  const updateMax = (raw: number) => {
    const clamped = Math.min(maxBound, Math.max(raw, minVal + step));
    onChange({ min: Math.min(minVal, clamped), max: clamped });
  };

  return (
    <div
      className={`rounded-2xl border border-canvas-border bg-white p-3.5 space-y-3 transition-opacity ${
        available ? '' : 'opacity-60'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-roast-900">{label}</span>
          {toggleable && onToggleAvailable && (
            <label className="inline-flex items-center gap-1.5 rounded-full border border-canvas-border bg-canvas-surface px-2.5 py-0.5 text-[10px] font-semibold text-roast-700 cursor-pointer">
              <input
                type="checkbox"
                checked={!available}
                onChange={(e) => onToggleAvailable(!e.target.checked)}
                className="accent-crema-500"
              />
              <span>Tidak ada</span>
            </label>
          )}
        </div>
        {available && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-[11px] font-semibold text-crema-600 hover:underline"
          >
            Reset
          </button>
        )}
      </div>

      {available && (
        <>
          <div className="flex flex-wrap gap-1.5">
            {presets.map((p) => {
              const active = value?.min === p.min && value?.max === p.max;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => onChange({ min: p.min, max: p.max })}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    active
                      ? 'bg-roast-900 text-white'
                      : 'border border-canvas-border bg-canvas-surface text-roast-700 hover:border-crema-500'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="relative block rounded-xl border border-canvas-border-hover bg-white px-3 pt-2.5 pb-1.5 focus-within:border-crema-500 focus-within:ring-2 focus-within:ring-crema-500/15">
              <span className="absolute -top-2 left-2.5 bg-white px-1 text-[10px] font-bold text-roast-400">
                Min.
              </span>
              <div className="flex items-center gap-1 font-mono text-xs text-roast-500">
                <span>Rp</span>
                <input
                  type="number"
                  min={0}
                  max={maxBound}
                  step={step}
                  value={value ? minVal : ''}
                  placeholder="0"
                  onChange={(e) => {
                    const v = Number(e.target.value || 0);
                    onChange({ min: Math.max(0, Math.min(v, maxBound)), max: Math.max(v, value ? maxVal : v) });
                  }}
                  className="w-full bg-transparent font-mono text-xs font-bold text-roast-900 focus:outline-none"
                />
              </div>
            </label>

            <label className="relative block rounded-xl border border-canvas-border-hover bg-white px-3 pt-2.5 pb-1.5 focus-within:border-crema-500 focus-within:ring-2 focus-within:ring-crema-500/15">
              <span className="absolute -top-2 left-2.5 bg-white px-1 text-[10px] font-bold text-roast-400">
                Max.
              </span>
              <div className="flex items-center gap-1 font-mono text-xs text-roast-500">
                <span>Rp</span>
                <input
                  type="number"
                  min={0}
                  max={maxBound}
                  step={step}
                  value={value ? maxVal : ''}
                  placeholder={String(maxBound)}
                  onChange={(e) => {
                    const v = Number(e.target.value || 0);
                    onChange({ min: Math.min(value ? minVal : 0, v), max: Math.max(0, Math.min(v, maxBound)) });
                  }}
                  className="w-full bg-transparent font-mono text-xs font-bold text-roast-900 focus:outline-none"
                />
              </div>
            </label>
          </div>

          <div className="relative h-8 pt-2">
            <div className="absolute left-0 right-0 top-5 h-1.5 rounded-full bg-canvas-elevated" />
            <div
              className="absolute top-5 h-1.5 rounded-full bg-crema-500"
              style={{
                left: `${leftPct}%`,
                width: `${Math.max(0, rightPct - leftPct)}%`,
              }}
            />
            {value && (
              <>
                <span
                  className="pointer-events-none absolute top-0 -translate-x-1/2 font-mono text-[10px] font-bold text-crema-600 whitespace-nowrap"
                  style={{ left: `${leftPct}%` }}
                >
                  {formatShort(minVal)}
                </span>
                <span
                  className="pointer-events-none absolute top-0 -translate-x-1/2 font-mono text-[10px] font-bold text-crema-600 whitespace-nowrap"
                  style={{ left: `${rightPct}%` }}
                >
                  {formatShort(maxVal)}
                </span>
              </>
            )}
            <input
              type="range"
              min={0}
              max={maxBound}
              step={step}
              value={minVal}
              aria-label={`${label} minimum`}
              onChange={(e) => updateMin(Number(e.target.value))}
              className="pointer-events-none absolute left-0 top-3.5 h-4 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-crema-500 [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-crema-500"
            />
            <input
              type="range"
              min={0}
              max={maxBound}
              step={step}
              value={maxVal}
              aria-label={`${label} maksimum`}
              onChange={(e) => updateMax(Number(e.target.value))}
              className="pointer-events-none absolute left-0 top-3.5 h-4 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-crema-500 [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-crema-500"
            />
          </div>
        </>
      )}
    </div>
  );
}
