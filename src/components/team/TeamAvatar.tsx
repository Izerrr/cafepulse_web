'use client';

import React, { useState } from 'react';
import {
  Briefcase,
  Camera,
  Code2,
  Compass,
  Megaphone,
  ShieldCheck,
} from 'lucide-react';
import { TeamDivision, isSafeHttpUrl } from '@/lib/team';

const DIVISION_ICON_MAP: Record<
  TeamDivision,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  lead: Briefcase,
  community: Megaphone,
  editorial: Camera,
  tech: Code2,
  field: Compass,
  data_qa: ShieldCheck,
};

interface TeamAvatarProps {
  name: string;
  division: TeamDivision;
  avatarUrl?: string | null;
  size?: 'sm' | 'md';
}

export default function TeamAvatar({
  name,
  division,
  avatarUrl,
  size = 'md',
}: TeamAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const validUrl =
    isSafeHttpUrl(avatarUrl) && avatarUrl && failedUrl !== avatarUrl;

  const boxClass =
    size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-11 w-11 rounded-2xl';
  const iconClass = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  if (validUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name}
        onError={() => setFailedUrl(avatarUrl)}
        className={`${boxClass} shrink-0 border border-canvas-border bg-canvas-surface object-cover`}
      />
    );
  }

  const Icon = DIVISION_ICON_MAP[division] || Compass;

  return (
    <div
      aria-hidden="true"
      className={`${boxClass} flex shrink-0 items-center justify-center border border-crema-200 bg-crema-50 text-crema-600`}
    >
      <Icon className={iconClass} strokeWidth={1.75} />
    </div>
  );
}
