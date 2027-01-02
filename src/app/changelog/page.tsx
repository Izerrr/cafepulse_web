import React from 'react';
import PageShell from '@/components/layout/PageShell';

export const metadata = {
  title: 'Changelog — CafePulse Solo',
  description: 'Catatan pembaruan fitur dan perbaikan pada direktori CafePulse Solo.',
};

const RELEASES = [
  {
    version: 'Tahap 1.4',
    tag: 'Terbaru · Staging',
    title: 'Direktori Tim dari Admin & Halaman Informasi',
    items: [
      'Menambahkan tabel cafepulse.team_members di database dengan relasi opsional ke akun pengguna untuk persiapan login tim.',
      'Menambahkan tab baru "Tim" di panel admin untuk menambah, mengubah, mengurutkan, menyembunyikan, dan menghapus anggota tim per divisi.',
      'Merapikan section Tentang & Tim di halaman utama agar lebih ringkas dan menambahkan halaman /tentang, /changelog, /syarat-ketentuan, dan /privasi.',
      'Menyempurnakan transisi hero satu layar penuh di desktop, posisi cursor animasi, dan pembersihan popup duplikat serta kontrol admin pada peta publik.',
    ],
  },
  {
    version: 'Tahap 1.3',
    tag: 'Staging',
    title: 'Filter Sidebar & Ikon Outline Seragam',
    items: [
      'Menghadirkan sidebar filter tetap di desktop dan filter sheet dari bawah untuk layar ponsel dengan penghitung hasil langsung.',
      'Mengganti ikon emoji antarmuka di kartu kafe, modal detail, hero, dan peta menjadi ikon outline lucide-react agar tampilan lebih konsisten.',
    ],
  },
  {
    version: 'Tahap 1.2',
    tag: 'Staging',
    title: 'Form Safari v2 & Panel Admin 5 Tab',
    items: [
      'Memperbarui dashboard admin menjadi lima tab kerja utama (Analytics, Live, Safari, Intake & Ulasan, Kontrol) ditambah dukungan navigasi cepat antar antrean.',
      'Merancang ulang Form Safari v2: isi koordinat dari tautan Google Maps atau GPS perangkat, rentang harga minuman/makanan/pastry, detail colokan, area merokok terpisah, dan pemisahan parkir motor serta mobil.',
      'Memisahkan kebisingan ruangan dari status keramaian langsung (CrowdPulse) dan menambahkan kolom slot foto opsional.',
    ],
  },
  {
    version: 'Tahap 1.1',
    tag: 'Fondasi',
    title: 'Infrastruktur Singapura & Mode Safari Jujur',
    items: [
      'Memigrasikan database utama dari Mumbai ke region Singapura (ap-southeast-1) untuk memangkas waktu muat API dari Indonesia.',
      'Menghapus pengisian angka default fiktif pada impor massal sehingga kafe yang belum disafari ditandai apa adanya.',
      'Menambahkan pengelompokan pin berbasis zoom di peta, filter kecamatan, paginasi daftar, dan pipeline CI dasar.',
    ],
  },
];

export default function ChangelogPage() {
  return (
    <PageShell
      activePath="/changelog"
      eyebrow="Catatan Rilis"
      title="Changelog CafePulse"
      subtitle="Ringkasan perubahan fitur, perbaikan antarmuka, dan pembaruan infrastruktur yang benar-benar sudah kami kerjakan."
    >
      <div className="space-y-6">
        {RELEASES.map((release) => (
          <article
            key={release.version}
            className="rounded-2xl border border-canvas-border bg-white p-6 space-y-3"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs font-bold text-roast-900">
                {release.version}
              </span>
              <span className="rounded-full border border-crema-200 bg-crema-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-crema-700">
                {release.tag}
              </span>
            </div>
            <h2 className="text-base font-bold text-roast-900">{release.title}</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-roast-600 sm:text-sm">
              {release.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </PageShell>
  );
}
