'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Coffee, Compass, Users } from 'lucide-react';
import { api } from '@/lib/api';
import {
  TEAM_DIVISIONS,
  TEAM_DIVISION_MAP,
  isSafeHttpUrl,
} from '@/lib/team';
import TeamAvatar from '@/components/team/TeamAvatar';

const EMPTY_ROLE_CARDS = [
  {
    icon: Coffee,
    title: 'Pengarah & Produk',
    desc: 'Menjaga arah peta, kualitas kurasi, dan fitur harian agar nyaman dipakai dari ponsel.',
  },
  {
    icon: Compass,
    title: 'Kurator Lapangan',
    desc: 'Mendatangi kafe dan warkop di Surakarta untuk mencatat Wi-Fi, colokan, dan fasilitas.',
  },
  {
    icon: Users,
    title: 'Kabar & Komunitas',
    desc: 'Terbuka untuk kontributor yang ingin ikut mengirim ulasan dan rekomendasi tempat baru.',
  },
];

export default function AboutTeamList() {
  const { data: members = [], isLoading } = useQuery({
    queryKey: ['public-team'],
    queryFn: () => api.getPublicTeam(),
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-28 rounded-2xl border border-canvas-border bg-white animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (members.length === 0) {
    return (
      <div className="space-y-4">
        <p className="text-xs text-roast-500">
          Daftar nama anggota sedang disusun dari panel kurasi. Berikut struktur peran yang
          berjalan di CafePulse saat ini:
        </p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {EMPTY_ROLE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="rounded-2xl border border-canvas-border bg-white p-5 space-y-2.5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-crema-200 bg-crema-50 text-crema-600">
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <h3 className="text-sm font-bold text-roast-900">{card.title}</h3>
                <p className="text-xs leading-relaxed text-roast-600">{card.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const grouped = TEAM_DIVISIONS.map((div) => ({
    ...div,
    members: members.filter((m) => m.division === div.id),
  })).filter((g) => g.members.length > 0);

  return (
    <div className="space-y-10">
      {grouped.map((group) => (
        <div key={group.id} className="space-y-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-roast-900">{group.label}</h3>
            <p className="text-xs text-roast-500">{group.description}</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {group.members.map((member) => {
              const hasLink = isSafeHttpUrl(member.profile_url);
              const secondaryInfo =
                member.secondary_division &&
                member.secondary_division !== member.division
                  ? TEAM_DIVISION_MAP[member.secondary_division]
                  : null;
              return (
                <div
                  key={member.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-canvas-border bg-white p-5"
                >
                  <div className="flex items-start gap-3">
                    <TeamAvatar
                      name={member.name}
                      division={member.division}
                      avatarUrl={member.avatar_url}
                      size="md"
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <h4 className="truncate text-sm font-bold text-roast-900">
                        {member.name}
                      </h4>
                      <p className="text-xs font-medium text-crema-600">
                        {member.role}
                      </p>
                      {secondaryInfo && (
                        <span className="mt-1 inline-flex items-center rounded-full border border-canvas-border bg-canvas-surface px-2 py-0.5 font-mono text-[10px] font-medium text-roast-600">
                          + {secondaryInfo.shortLabel}
                        </span>
                      )}
                      {member.bio && (
                        <p className="pt-1.5 text-xs leading-relaxed text-roast-600">
                          {member.bio}
                        </p>
                      )}
                    </div>
                  </div>

                  {hasLink && (
                    <a
                      href={member.profile_url!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 self-start text-[11px] font-semibold text-roast-600 hover:text-crema-600 transition-colors"
                    >
                      <span>Profil</span>
                      <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
