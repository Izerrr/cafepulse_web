'use client';

import React from 'react';
import {
  ArrowUpRight,
  Coffee,
  Compass,
  MapPin,
  MessageSquarePlus,
  PlusCircle,
  Users,
  Wifi,
} from 'lucide-react';
import { COMMUNITY_FORM_LINKS } from '@/lib/communityLinks';

interface AboutSectionProps {
  totalCafes: number;
  auditedCount: number;
  onOpenSuggestModal: () => void;
}

const PRINCIPLES = [
  {
    icon: MapPin,
    title: 'Dicek langsung di lokasi',
    description:
      'Tim kami mampir langsung ke kafe atau warkop untuk mencatat kecepatan Wi-Fi, letak colokan, area duduk, dan akses parkir.',
  },
  {
    icon: Wifi,
    title: 'Status data apa adanya',
    description:
      'Tempat yang baru terdaftar dan belum sempat disafari diberi tanda khusus. Tidak ada angka kecepatan atau rating karangan.',
  },
  {
    icon: Users,
    title: 'Terbuka untuk koreksi',
    description:
      'Jam buka berubah atau jaringan sedang kurang stabil? Pengunjung bisa mengirim laporan supaya catatan tetap sesuai kondisi lapangan.',
  },
];

const TEAM_ROLES = [
  {
    icon: Coffee,
    role: 'Produk & Kurasi',
    label: 'Pengelola',
    description:
      'Merapikan direktori, peta interaktif, dan standar pencatatan agar informasi mudah dibaca dari ponsel maupun laptop.',
  },
  {
    icon: Compass,
    role: 'Safari Lapangan',
    label: 'Surakarta',
    description:
      'Berkeliling dari Banjarsari sampai Laweyan untuk memverifikasi titik peta, fasilitas kerja, dan suasana harian tiap tempat.',
  },
  {
    icon: Users,
    role: 'Kontributor Warga',
    label: 'Terbuka',
    description:
      'Siapa pun yang sering nongkrong atau nugas di Solo bisa ikut menambah ulasan tes Wi-Fi dan menyarankan tempat baru.',
  },
];

export default function AboutSection({
  totalCafes,
  auditedCount,
  onOpenSuggestModal,
}: AboutSectionProps) {
  return (
    <section
      id="tentang"
      className="border-t border-canvas-border bg-canvas-surface py-16 px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-7xl space-y-16">
        {/* 1. Tentang CafePulse + 3 Prinsip Lapangan */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="space-y-5 lg:col-span-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-crema-600">
              Tentang CafePulse
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-roast-900 sm:text-3xl">
              Catatan tempat ngopi dan nugas di Solo
            </h2>
            <p className="text-sm leading-relaxed text-roast-600">
              Mencari meja dengan Wi-Fi stabil dan colokan di Surakarta sering memakan waktu.
              CafePulse hadir supaya kamu bisa mengecek kondisi tempat sebelum berangkat, baik
              untuk kerja sendiri, diskusi kelompok, maupun sekadar mampir minum kopi.
            </p>
            <p className="text-sm leading-relaxed text-roast-600">
              Data dikumpulkan bertahap. Tempat yang baru masuk dari daftar awal tetap kami
              tampilkan alamat dan tautan petanya, lalu dilengkapi begitu tim selesai melakukan
              safari lapangan.
            </p>

            {totalCafes > 0 && (
              <div className="flex flex-wrap gap-3 pt-2">
                <div className="rounded-2xl border border-canvas-border bg-canvas-bg px-4 py-3">
                  <p className="font-mono text-xl font-bold text-roast-900">{auditedCount}</p>
                  <p className="text-[11px] text-roast-500">Sudah disafari tim</p>
                </div>
                <div className="rounded-2xl border border-canvas-border bg-canvas-bg px-4 py-3">
                  <p className="font-mono text-xl font-bold text-roast-900">{totalCafes}</p>
                  <p className="text-[11px] text-roast-500">Tempat terdaftar di peta</p>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:col-span-7">
            {PRINCIPLES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-4 rounded-2xl border border-canvas-border bg-canvas-bg p-5"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-crema-200 bg-crema-50 text-crema-600">
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-roast-900">{item.title}</h3>
                    <p className="text-xs leading-relaxed text-roast-600">{item.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. Tim di Balik CafePulse (Our Team — jujur tanpa nama fiktif) */}
        <div className="space-y-6 border-t border-canvas-border pt-12">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5 max-w-xl">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-crema-600">
                Tim Kami
              </p>
              <h2 className="text-xl font-bold tracking-tight text-roast-900 sm:text-2xl">
                Tim di balik CafePulse
              </h2>
              <p className="text-xs leading-relaxed text-roast-600 sm:text-sm">
                Dikelola dari Surakarta bersama teman-teman yang terbiasa bekerja dari kafe. Nama
                kontributor dan anggota safari akan kami cantumkan bertahap seiring data bertambah.
              </p>
            </div>
            <a
              href={COMMUNITY_FORM_LINKS.reviews}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 self-start rounded-full border border-canvas-border bg-canvas-bg px-4 py-2 text-xs font-semibold text-roast-900 transition-colors hover:border-crema-500 hover:text-crema-600 sm:self-auto"
            >
              <span>Ikut berkontribusi</span>
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </a>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {TEAM_ROLES.map((member) => {
              const Icon = member.icon;
              return (
                <div
                  key={member.role}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-canvas-border bg-canvas-bg p-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-canvas-border bg-white text-crema-600 shadow-xs">
                        <Icon className="h-5 w-5" strokeWidth={1.75} />
                      </div>
                      <span className="rounded-full border border-canvas-border bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold text-roast-500">
                        {member.label}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-roast-900">{member.role}</h3>
                      <p className="text-xs leading-relaxed text-roast-600">
                        {member.description}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Dark Roast CTA Strip */}
        <div className="flex flex-col gap-6 rounded-3xl bg-roast-900 p-6 text-canvas-bg sm:p-8 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl space-y-2">
            <h3 className="text-lg font-bold tracking-tight text-white sm:text-xl">
              Punya rekomendasi kafe nyaman di Solo?
            </h3>
            <p className="text-xs leading-relaxed text-roast-200 sm:text-sm">
              Kirim nama tempat yang belum ada di peta atau bagikan hasil tes Wi-Fi terbarumu agar
              pengunjung lain ikut terbantu.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={COMMUNITY_FORM_LINKS.reviews}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              <MessageSquarePlus className="h-4 w-4 text-crema-300" strokeWidth={1.75} />
              <span>Lapor Ulasan</span>
            </a>
            <button
              type="button"
              onClick={onOpenSuggestModal}
              className="inline-flex items-center gap-2 rounded-full bg-crema-500 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-crema-600"
            >
              <PlusCircle className="h-4 w-4" strokeWidth={1.75} />
              <span>Saranin Tempat</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
