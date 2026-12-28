'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CrowdDensity, LivePulse } from '@/types/cafe';
import { api, formatRelativeTime } from '@/lib/api';

interface CrowdPulseBarProps {
  cafeId: number;
  initialPulse?: LivePulse | null;
  compact?: boolean;
}

const PULSE_OPTIONS: Array<{ value: CrowdDensity; label: string; dot: string }> = [
  { value: 'LOW', label: 'Sepi', dot: 'bg-emerald-500' },
  { value: 'MODERATE', label: 'Sedang', dot: 'bg-amber-500' },
  { value: 'FULL', label: 'Ramai', dot: 'bg-rose-500' },
];

const STATUS_LABEL: Record<CrowdDensity, string> = {
  LOW: 'Sepi',
  MODERATE: 'Sedang',
  FULL: 'Ramai',
};

export default function CrowdPulseBar({
  cafeId,
  initialPulse = null,
  compact = false,
}: CrowdPulseBarProps) {
  const queryClient = useQueryClient();
  const [localPulse, setLocalPulse] = useState<LivePulse | null>(null);
  const pulse =
    localPulse && (!initialPulse || localPulse.last_reported_at >= initialPulse.last_reported_at)
      ? localPulse
      : initialPulse;
  const [submitting, setSubmitting] = useState<CrowdDensity | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const handleReport = async (status: CrowdDensity) => {
    setSubmitting(status);
    setFeedback(null);
    setIsError(false);
    try {
      const res = await api.submitCrowdPulse(cafeId, status);
      if (res.live_pulse) setLocalPulse(res.live_pulse);
      setFeedback(`Dilaporkan: ${STATUS_LABEL[status]}`);
      queryClient.invalidateQueries({ queryKey: ['cafes'] });
      queryClient.invalidateQueries({ queryKey: ['cafe-detail', cafeId] });
    } catch (err: unknown) {
      setIsError(true);
      setFeedback(err instanceof Error ? err.message : 'Gagal mengirim laporan.');
    } finally {
      setSubmitting(null);
    }
  };

  const lastRel = pulse ? formatRelativeTime(pulse.last_reported_at) : null;

  return (
    <div
      className={`rounded-xl border border-canvas-border bg-canvas-surface ${
        compact ? 'p-2.5 space-y-2' : 'p-3.5 space-y-2.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
        <span className="font-semibold text-roast-800">Rame beneran sekarang?</span>
        {pulse && pulse.total_reports > 0 ? (
          <span className="font-mono text-[10px] text-roast-600">
            Mayoritas: <strong>{STATUS_LABEL[pulse.consensus]}</strong> · {pulse.total_reports} laporan
            {lastRel ? ` (${lastRel})` : ''}
          </span>
        ) : (
          <span className="font-mono text-[10px] text-roast-400">
            Belum ada laporan 3 jam terakhir
          </span>
        )}
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {PULSE_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            disabled={submitting !== null}
            onClick={() => handleReport(opt.value)}
            className="flex min-h-[36px] items-center justify-center gap-1.5 rounded-full border border-canvas-border bg-white px-2.5 py-1.5 text-[11px] font-semibold text-roast-800 transition-colors hover:border-crema-500 active:scale-95 disabled:opacity-60"
          >
            <span className={`h-2 w-2 rounded-full ${opt.dot}`} />
            <span>{submitting === opt.value ? '...' : opt.label}</span>
          </button>
        ))}
      </div>

      {feedback && (
        <p
          className={`text-[10px] font-medium ${
            isError ? 'text-rose-600' : 'text-emerald-700'
          }`}
        >
          {feedback}
        </p>
      )}
    </div>
  );
}
