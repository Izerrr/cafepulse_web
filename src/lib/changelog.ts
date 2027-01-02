export type ChangelogCategory =
  | 'Fitur Baru'
  | 'Perbaikan'
  | 'Pembaruan'
  | 'Catatan Kota';

export interface ChangelogEntry {
  id: string;
  title: string;
  date_label: string;
  category: ChangelogCategory;
  summary: string;
  items: string[];
  is_published: boolean;
}

export const CHANGELOG_CATEGORIES: ChangelogCategory[] = [
  'Fitur Baru',
  'Perbaikan',
  'Pembaruan',
  'Catatan Kota',
];

export const DEFAULT_UPDATE_NOTES: ChangelogEntry[] = [
  {
    id: 'note-tim-dan-info',
    title: 'Kenalan lebih dekat dengan tim CafePulse',
    date_label: 'Terbaru',
    category: 'Fitur Baru',
    summary:
      'Halaman Tentang & Tim sekarang bisa diakses terpisah agar halaman utama tetap ringan saat dipakai mencari tempat.',
    items: [
      'Bagian Tentang dan daftar tim tampil rapi sesuai divisi.',
      'Peta publik kini lebih bersih tanpa popup yang menutupi pin kafe.',
      'Tersedia halaman Catatan Pembaruan, Syarat & Ketentuan, serta Privasi.',
    ],
    is_published: true,
  },
  {
    id: 'note-filter-nyaman',
    title: 'Saringan tempat lebih gampang dijangkau',
    date_label: 'Pembaruan Sebelumnya',
    category: 'Pembaruan',
    summary:
      'Panel filter dipindahkan ke sisi kiri di layar desktop dan bisa dibuka lewat tombol Filter di ponsel.',
    items: [
      'Pilih area, jam buka, suasana, dan kebutuhan Wi-Fi tanpa memenuhi bagian atas layar.',
      'Seluruh ikon antarmuka diseragamkan agar lebih enak dibaca.',
    ],
    is_published: true,
  },
  {
    id: 'note-catatan-jujur',
    title: 'Info kafe yang belum disafari ditandai apa adanya',
    date_label: 'Pembaruan Awal',
    category: 'Catatan Kota',
    summary:
      'Kami merapikan daftar kafe di Surakarta supaya kamu tahu mana tempat yang sudah dicek langsung tim dan mana yang baru tercatat alamatnya.',
    items: [
      'Ratusan kafe di Solo sudah masuk peta lengkap dengan tautan arah.',
      'Catatan Wi-Fi, colokan, area duduk, dan parkiran dilengkapi bertahap seiring kunjungan tim.',
    ],
    is_published: true,
  },
];
