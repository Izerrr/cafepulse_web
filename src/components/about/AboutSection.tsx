'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Compass,
  MapPin,
  MessageSquarePlus,
  PlusCircle,
  Users,
  Wifi,
} from 'lucide-react';
import { api } from '@/lib/api';
import { COMMUNITY_FORM_LINKS } from '@/lib/communityLinks';
import { TEAM_DIVISION_MAP, getInitials } from '@/lib/team';

interface AboutSectionProps {
  totalCafes: number;
  auditedCount: number;
  onOpenSuggestModal: () => void;
}

const HIGHLIGHTS = [
  {
    icon: Wifi,
    title: 'Uji Wi-Fi & colokan nyata',
    desc: 'Catatan fasilitas diisi setelah kunjungan langsung, tanpa angka perkiraan.',
  },
  {
    icon: MapPin,
    title: 'Status tempat yang jujur',
    desc: 'Kafe yang baru terdaftar tetap diberi label belum disafari agar mudah dibedakan.',
  },
  {
    icon: Compass,
    title: 'Dibantu laporan warga Solo',
    desc: 'Jam buka berubah atau suasana sedang ramai bisa langsung dikoreksi pengunjung.',
  },
];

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

  const previewMembers = team.slice(0, 4);

  return (
    <section
      id="tentang"
      className="border-t border-canvas-border bg-canvas-bg py-14 px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="grid grid-cols-1 gap-6 rounded-3xl border border-canvas-border bg-white p-6 sm:p-8 lg:grid-cols-12 lg:items-start">
          {/* Richer CafePulse Story on Main Page */}
          <div className="space-y-4 lg:col-span-7">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-crema-600">
              Tentang CafePulse
            </p>
            <h2 className="text-xl font-bold tracking-tight text-roast-900 sm:text-2xl">
              Catatan lapangan untuk mencari tempat ngopi dan nugas di Surakarta
            </h2>
            <p className="text-sm leading-relaxed text-roast-600">
              Mencari kafe atau warkop yang nyaman untuk buka laptop di Solo sering bergantung
              pada coba-coba. CafePulse dibuat supaya kamu bisa mengecek kecepatan Wi-Fi, letak
              colokan, jam buka, dan suasana ruangan sebelum jalan.
            </p>
            <p className="text-sm leading-relaxed text-roast-600">
              Data dikumpulkan pelan-pelan bersama teman-teman lokal. Tempat yang sudah dikunjungi
              memuat catatan fasilitas lengkap, sementara yang baru masuk daftar awal tetap
              menampilkan alamat dan rute peta tanpa info yang dikarang.
            </p>

            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-canvas-border bg-canvas-surface p-3.5 space-y-1.5"
                  >
                    <Icon className="h-4 w-4 text-crema-600" strokeWidth={1.75} />
                    <h3 className="text-xs font-bold text-roast-900">{item.title}</h3>
                    <p className="text-[11px] leading-relaxed text-roast-600">{item.desc}</p>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {totalCafes > 0 && (
                <div className="inline-flex items-center gap-2 rounded-full border border-canvas-border bg-canvas-bg px-3.5 py-1.5 text-xs">
                  <span className="font-mono font-bold text-roast-900">{auditedCount}</span>
                  <span className="text-roast-500">sudah disafari</span>
                  <span className="text-roast-300">&middot;</span>
                  <span className="font-mono font-bold text-roast-900">{totalCafes}</span>
                  <span className="text-roast-500">terdaftar di Solo</span>
                </div>
              )}

              <Link
                href="/tentang"
                className="inline-flex items-center gap-1.5 rounded-full bg-roast-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-crema-500"
              >
                <span>Baca Selengkapnya</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            </div>
          </div>

          {/* Compact Team Preview Card */}
          <div className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-canvas-border bg-canvas-surface p-5 lg:col-span-5">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-roast-900">
                  <Users className="h-4 w-4 text-crema-600" strokeWidth={1.75} />
                  <span>Orang-orang di balik CafePulse</span>
                </div>
                {team.length > 0 && (
                  <span className="font-mono text-[10px] font-semibold text-roast-500">
                    {team.length} orang
                  </span>
                )}
              </div>

              {previewMembers.length > 0 ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                  {previewMembers.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center gap-2.5 rounded-xl border border-canvas-border bg-white px-3 py-2.5"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-crema-200 bg-crema-50 font-mono text-[10px] font-bold text-crema-700">
                        {getInitials(member.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-roast-900">
                          {member.name}
                        </p>
                        <p className="truncate text-[10px] text-roast-500">
                          {member.role} &middot;{' '}
                          {TEAM_DIVISION_MAP[member.division]?.shortLabel || member.division}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-roast-600">
                  Dikelola dari Surakarta oleh tim lintas peran: Pengarah, Kabar &amp; Kemitraan,
                  Konten &amp; Visual, Produk &amp; Teknis, Kurator Lapangan, dan Kualitas Data.
                </p>
              )}
            </div>

            <div className="space-y-3 border-t border-canvas-border pt-3">
              <Link
                href="/tentang#tim"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-crema-600 hover:text-crema-700 transition-colors"
              >
                <span>Kenali tim lengkap</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>

              <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-roast-500">
                <Link href="/changelog" className="hover:text-roast-900 transition-colors">
                  Catatan Pembaruan
                </Link>
                <span className="text-roast-300">&middot;</span>
                <Link href="/syarat-ketentuan" className="hover:text-roast-900 transition-colors">
                  Syarat &amp; Ketentuan
                </Link>
                <span className="text-roast-300">&middot;</span>
                <Link href="/privasi" className="hover:text-roast-900 transition-colors">
                  Privasi
                </Link>
              </div>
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
