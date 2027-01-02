import React from 'react';
import Link from 'next/link';
import { Compass, MapPin, MessageSquarePlus, ShieldCheck, Users, Wifi } from 'lucide-react';
import PageShell from '@/components/layout/PageShell';
import AboutTeamList from '@/components/about/AboutTeamList';
import { COMMUNITY_FORM_LINKS } from '@/lib/communityLinks';

export const metadata = {
  title: 'Tentang & Tim — CafePulse Solo',
  description:
    'Cerita lengkap di balik CafePulse Solo, cara tim mencatat tempat di lapangan, dan orang-orang yang ikut mengelolanya.',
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

const SAFARI_STEPS = [
  {
    icon: Compass,
    step: '01',
    title: 'Kumpulkan daftar tempat',
    desc: 'Kafe, warkop, dan ruang kerja di sekitar Surakarta dikumpulkan bersama rekomendasi pengunjung lewat peta atau formulir.',
  },
  {
    icon: Wifi,
    step: '02',
    title: 'Mampir & catat kondisi asli',
    desc: 'Kurator lapangan mengecek Wi-Fi, colokan, area merokok, kapasitas duduk, kisaran harga, hingga parkiran motor dan mobil.',
  },
  {
    icon: ShieldCheck,
    step: '03',
    title: 'Tayangkan & perbarui berkala',
    desc: 'Hasil catatan dibuka untuk publik. Bila ada perubahan suasana atau jam buka, laporan pengunjung membantu menjaga data tetap segar.',
  },
];

export default function TentangPage() {
  return (
    <PageShell
      activePath="/tentang"
      eyebrow="Tentang CafePulse"
      title="Panduan tempat ngopi dan bekerja yang disusun dari lapangan"
      subtitle="Cerita lengkap bagaimana CafePulse dimulai di Surakarta, cara kami memverifikasi data setiap kafe, dan orang-orang yang terlibat di belakang layar."
    >
      <div className="space-y-14">
        {/* Cerita Lengkap */}
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="text-xl font-bold text-roast-900">Kenapa CafePulse dibuat?</h2>
            <p className="text-sm leading-relaxed text-roast-600">
              Di Surakarta ada ratusan kafe, coffee shop, dan warkop dengan suasana yang beragam.
              Sayangnya, informasi yang sering dibutuhkan mahasiswa maupun pekerja jarak jauh —
              seperti apakah Wi-Fi benar-benar kencang, di mana letak colokan, atau apakah masih
              buka sampai tengah malam — jarang tertulis rapi di satu tempat.
            </p>
            <p className="text-sm leading-relaxed text-roast-600">
              CafePulse berawal dari catatan pribadi yang kemudian dikembangkan menjadi peta
              interaktif. Alih-alih menampilkan semua tempat seolah sudah lengkap, kami memilih
              cara yang jujur: tempat yang belum sempat dikunjungi tetap bisa ditemukan lewat peta,
              sementara yang sudah disafari memuat catatan fasilitas lapangan.
            </p>
          </div>

          <div className="space-y-3 rounded-2xl border border-canvas-border bg-white p-6 lg:col-span-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-crema-600">
              Fokus Saat Ini
            </p>
            <h3 className="text-base font-bold text-roast-900">Surakarta &amp; sekitarnya</h3>
            <p className="text-xs leading-relaxed text-roast-600">
              Tahap awal difokuskan di wilayah Banjarsari, Laweyan, Jebres, Pasar Kliwon,
              Serengan, dan sekitarnya. Setelah cakupan data makin matang, informasi akan terus
              diperluas mengikuti kebutuhan pengunjung.
            </p>
            <div className="flex flex-wrap gap-2 pt-2 text-[11px] font-semibold">
              <Link
                href="/changelog"
                className="rounded-full border border-canvas-border bg-canvas-surface px-3 py-1 text-roast-700 hover:border-crema-500"
              >
                Catatan Pembaruan
              </Link>
              <Link
                href="/syarat-ketentuan"
                className="rounded-full border border-canvas-border bg-canvas-surface px-3 py-1 text-roast-700 hover:border-crema-500"
              >
                Syarat &amp; Ketentuan
              </Link>
              <Link
                href="/privasi"
                className="rounded-full border border-canvas-border bg-canvas-surface px-3 py-1 text-roast-700 hover:border-crema-500"
              >
                Privasi
              </Link>
            </div>
          </div>
        </section>

        {/* Prinsip Lapangan */}
        <section className="space-y-5 border-t border-canvas-border pt-10">
          <div className="max-w-2xl space-y-1.5">
            <h2 className="text-lg font-bold text-roast-900">Prinsip pencatatan kami</h2>
            <p className="text-sm leading-relaxed text-roast-600">
              Tiga pegangan sederhana supaya informasi yang kamu lihat selalu mudah dipercaya.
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

        {/* Alur Safari */}
        <section className="space-y-5 border-t border-canvas-border pt-10">
          <div className="max-w-2xl space-y-1.5">
            <h2 className="text-lg font-bold text-roast-900">Bagaimana satu kafe masuk peta?</h2>
            <p className="text-sm leading-relaxed text-roast-600">
              Ringkasan langkah kerja tim dari rekomendasi awal sampai tayang dengan status
              tersafari.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {SAFARI_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl border border-canvas-border bg-canvas-surface p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-crema-600">
                      {item.step}
                    </span>
                    <Icon className="h-4 w-4 text-roast-500" strokeWidth={1.75} />
                  </div>
                  <h3 className="text-sm font-bold text-roast-900">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-roast-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Direktori Tim */}
        <section id="tim" className="space-y-6 border-t border-canvas-border pt-10">
          <div className="space-y-1.5 max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-crema-600">
              Tim Kami
            </p>
            <h2 className="text-xl font-bold text-roast-900">
              Orang-orang di balik CafePulse
            </h2>
            <p className="text-sm leading-relaxed text-roast-600">
              Kenali orang-orang yang ikut merawat peta, berkeliling melakukan safari lapangan, dan
              menjaga kualitas catatan tempat di Surakarta.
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
