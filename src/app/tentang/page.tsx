import React from 'react';
import Link from 'next/link';
import { MapPin, MessageSquarePlus, Users, Wifi } from 'lucide-react';
import PageShell from '@/components/layout/PageShell';
import AboutTeamList from '@/components/about/AboutTeamList';
import { COMMUNITY_FORM_LINKS } from '@/lib/communityLinks';

export const metadata = {
  title: 'Tentang & Tim — CafePulse Solo',
  description:
    'Cerita di balik CafePulse Solo, prinsip pencatatan lapangan, dan orang-orang yang ikut mengelolanya.',
};

const PRINCIPLES = [
  {
    icon: MapPin,
    title: 'Dicek langsung di lokasi',
    description:
      'Tim mencatat kecepatan Wi-Fi, letak colokan, area duduk, kondisi parkiran, dan jam buka berdasarkan kunjungan langsung ke kafe atau warkop di Surakarta.',
  },
  {
    icon: Wifi,
    title: 'Status data yang jujur',
    description:
      'Tempat yang baru masuk daftar awal dan belum sempat disafari diberi tanda khusus. Kami tidak mengisi kecepatan Wi-Fi atau rating dengan angka perkiraan.',
  },
  {
    icon: Users,
    title: 'Terbuka untuk koreksi warga',
    description:
      'Perubahan jam buka, jaringan yang melambat, atau tempat yang sudah tutup bisa langsung dilaporkan oleh pengunjung agar direktori tetap relevan.',
  },
];

export default function TentangPage() {
  return (
    <PageShell
      activePath="/tentang"
      eyebrow="Tentang CafePulse"
      title="Catatan tempat ngopi dan nugas di Surakarta"
      subtitle="CafePulse dibuat agar kamu bisa mengecek kesiapan tempat kerja atau nongkrong sebelum berangkat, mulai dari Wi-Fi, colokan, sampai suasana ruangan."
    >
      <div className="space-y-12">
        {/* Prinsip Lapangan */}
        <section className="space-y-5">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-lg font-bold text-roast-900">Cara kami mencatat tempat</h2>
            <p className="text-sm leading-relaxed text-roast-600">
              Direktori ini berkembang bertahap. Kami mengutamakan kejelasan status data dibanding
              menampilkan angka lengkap yang belum benar-benar diuji di lapangan.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {PRINCIPLES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-canvas-border bg-white p-5 space-y-2.5"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-crema-200 bg-crema-50 text-crema-600">
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <h3 className="text-sm font-bold text-roast-900">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-roast-600">{item.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Direktori Tim */}
        <section id="tim" className="space-y-5 border-t border-canvas-border pt-10">
          <div className="space-y-1.5 max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-crema-600">
              Tim Kami
            </p>
            <h2 className="text-xl font-bold text-roast-900">
              Orang-orang di balik CafePulse
            </h2>
            <p className="text-sm leading-relaxed text-roast-600">
              Daftar ini dikelompokkan berdasarkan divisi dan dikelola langsung melalui panel
              admin CafePulse.
            </p>
          </div>

          <AboutTeamList />
        </section>

        {/* Ajakan Kontribusi */}
        <section className="flex flex-col gap-4 rounded-3xl bg-roast-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="space-y-1 max-w-xl">
            <h2 className="text-base font-bold sm:text-lg">
              Mau ikut berkontribusi untuk Solo?
            </h2>
            <p className="text-xs leading-relaxed text-roast-200 sm:text-sm">
              Mulai dari mengirim laporan tes Wi-Fi atau mendaftarkan kafe favorit yang belum
              tercatat di peta.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={COMMUNITY_FORM_LINKS.reviews}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-crema-500 px-4 py-2 text-xs font-semibold text-white hover:bg-crema-600 transition-colors"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Kirim Ulasan</span>
            </a>
            <Link
              href="/"
              className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
            >
              Buka Peta Solo
            </Link>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
