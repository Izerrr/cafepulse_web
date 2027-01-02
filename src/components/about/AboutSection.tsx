'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  MessageSquarePlus,
  PlusCircle,
  Users,
} from 'lucide-react';
import { api } from '@/lib/api';
import { COMMUNITY_FORM_LINKS } from '@/lib/communityLinks';
import { TEAM_DIVISION_MAP, getInitials } from '@/lib/team';

interface AboutSectionProps {
  totalCafes: number;
  auditedCount: number;
  onOpenSuggestModal: () => void;
}

export default function AboutSection({
  totalCafes,
  auditedCount,
  onOpenSuggestModal,
}: AboutSectionProps) {
  const { data: team = [] } = useQuery({
    queryKey: ['public-team'],
    queryFn: () => api.getPublicTeam(),
    staleTime: 60_000,
  });

  const previewMembers = team.slice(0, 6);

  return (
    <section
      id="tentang"
      className="border-t border-canvas-border bg-canvas-bg py-12 px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="grid grid-cols-1 gap-6 rounded-3xl border border-canvas-border bg-white p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
          {/* Compact About + Team Copy */}
          <div className="space-y-4 lg:col-span-6">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-crema-600">
              Tentang &amp; Tim
            </p>
            <h2 className="text-xl font-bold tracking-tight text-roast-900 sm:text-2xl">
              Dikelola langsung dari Solo untuk pencari meja nyaman
            </h2>
            <p className="text-xs leading-relaxed text-roast-600 sm:text-sm">
              CafePulse merangkum Wi-Fi, colokan, jam buka, dan suasana kafe atau warkop di
              Surakarta. Tempat yang belum sempat disafari diberi tanda khusus agar data tetap jujur.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {totalCafes > 0 && (
                <div className="inline-flex items-center gap-2 rounded-full border border-canvas-border bg-canvas-surface px-3.5 py-1.5 text-xs">
                  <span className="font-mono font-bold text-roast-900">{auditedCount}</span>
                  <span className="text-roast-500">disafari</span>
                  <span className="text-roast-300">&middot;</span>
                  <span className="font-mono font-bold text-roast-900">{totalCafes}</span>
                  <span className="text-roast-500">terdaftar</span>
                </div>
              )}

              <Link
                href="/tentang"
                className="inline-flex items-center gap-1.5 rounded-full bg-roast-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-crema-500"
              >
                <span>Tentang &amp; Tim Lengkap</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            </div>
          </div>

          {/* Compact Team Preview Strip */}
          <div className="rounded-2xl border border-canvas-border bg-canvas-surface p-5 lg:col-span-6 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-roast-900">
                <Users className="h-4 w-4 text-crema-600" strokeWidth={1.75} />
                <span>Tim di balik CafePulse</span>
              </div>
              {team.length > 0 && (
                <span className="font-mono text-[10px] font-semibold text-roast-500">
                  {team.length} orang
                </span>
              )}
            </div>

            {previewMembers.length > 0 ? (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {previewMembers.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center gap-2.5 rounded-xl border border-canvas-border bg-white px-3 py-2"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-crema-50 border border-crema-200 font-mono text-[10px] font-bold text-crema-700">
                      {getInitials(member.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-roast-900">
                        {member.name}
                      </p>
                      <p className="truncate text-[10px] text-roast-500">
                        {TEAM_DIVISION_MAP[member.division]?.shortLabel || member.role}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-roast-600">
                Dikerjakan lintas peran: Pengarah, Kabar &amp; Kemitraan, Konten &amp; Visual,
                Produk &amp; Teknis, Kurator Lapangan, dan Kualitas Data. Daftar anggota dikelola
                melalui panel admin.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-semibold text-roast-600">
              <Link href="/changelog" className="hover:text-crema-600 transition-colors">
                Changelog
              </Link>
              <span className="text-roast-300">&middot;</span>
              <Link href="/syarat-ketentuan" className="hover:text-crema-600 transition-colors">
                Syarat &amp; Ketentuan
              </Link>
              <span className="text-roast-300">&middot;</span>
              <Link href="/privasi" className="hover:text-crema-600 transition-colors">
                Privasi
              </Link>
            </div>
          </div>
        </div>

        {/* Compact Dark Roast CTA */}
        <div className="flex flex-col gap-4 rounded-3xl bg-roast-900 px-6 py-5 text-white sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h3 className="text-sm font-bold sm:text-base">
              Tahu tempat nyaman yang belum masuk peta Solo?
            </h3>
            <p className="text-xs text-roast-200">
              Kirim saran tempat baru atau bagikan hasil tes Wi-Fi terbarumu.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={COMMUNITY_FORM_LINKS.reviews}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
            >
              <MessageSquarePlus className="h-3.5 w-3.5 text-crema-300" strokeWidth={1.75} />
              <span>Lapor Ulasan</span>
            </a>
            <button
              type="button"
              onClick={onOpenSuggestModal}
              className="inline-flex items-center gap-1.5 rounded-full bg-crema-500 px-4 py-2 text-xs font-semibold text-white hover:bg-crema-600 transition-colors"
            >
              <PlusCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Saranin Tempat</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
