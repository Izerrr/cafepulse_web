import React from 'react';
import Link from 'next/link';
import PageShell from '@/components/layout/PageShell';

export const metadata = {
  title: 'Syarat & Ketentuan — CafePulse Solo',
  description: 'Ketentuan penggunaan direktori kafe dan fitur komunitas CafePulse Solo.',
};

const SECTIONS = [
  {
    title: '1. Informasi Direktori',
    body: 'CafePulse menampilkan catatan lokasi, jam buka, kecepatan Wi-Fi, colokan, dan fasilitas pendukung tempat ngopi atau ruang kerja di Surakarta. Data dapat berubah sewaktu-waktu mengikuti kebijakan masing-masing tempat. Pastikan mengecek jam operasional terbaru sebelum berkunjung.',
  },
  {
    title: '2. Pengiriman Ulasan dan Saran Tempat',
    body: 'Dengan mengirim ulasan, laporan kecepatan Wi-Fi, check-in keramaian, atau saran tautan peta, kamu menyetujui bahwa informasi tersebut bersifat faktual, tidak mengandung fitnah, promosi terselubung, atau data pribadi orang lain tanpa izin. Tim admin berhak menyunting atau menghapus kiriman yang tidak relevan atau melanggar ketentuan ini.',
  },
  {
    title: '3. Hak Pengelola dan Moderasi',
    body: 'CafePulse berhak menambah, memverifikasi, menandai status "belum disafari", atau menonaktifkan entri tempat apabila ditemukan duplikasi, penutupan permanen, atau koreksi dari pemilik maupun pengunjung.',
  },
  {
    title: '4. Tautan dan Layanan Pihak Ketiga',
    body: 'Beberapa tombol di aplikasi mengarahkan pengguna ke layanan eksternal seperti Google Maps dan Google Forms. Penggunaan layanan tersebut tunduk pada syarat dan kebijakan privasi penyedia terkait.',
  },
  {
    title: '5. Akses API Publik',
    body: 'Data publik yang dapat diakses melalui endpoint terbuka ditujukan untuk riset, proyek pembelajaran, atau integrasi wajar tanpa membebani server. Penyalahgunaan lalu lintas otomatis yang mengganggu layanan dapat dibatasi.',
  },
  {
    title: '6. Perubahan Ketentuan',
    body: 'Ketentuan ini dapat diperbarui seiring berkembangnya fitur CafePulse (termasuk saat fitur akun pengguna atau kemitraan resmi dibuka). Versi terbaru akan selalu ditampilkan di halaman ini.',
  },
];

export default function SyaratKetentuanPage() {
  return (
    <PageShell
      activePath="/syarat-ketentuan"
      eyebrow="Ketentuan Layanan"
      title="Syarat & Ketentuan"
      subtitle="Aturan dasar penggunaan situs CafePulse Solo, pengiriman ulasan komunitas, dan pemanfaatan data direktori."
    >
      <div className="space-y-4">
        {SECTIONS.map((sec) => (
          <section
            key={sec.title}
            className="rounded-2xl border border-canvas-border bg-white p-6 space-y-2"
          >
            <h2 className="text-sm font-bold text-roast-900 sm:text-base">{sec.title}</h2>
            <p className="text-xs leading-relaxed text-roast-600 sm:text-sm">{sec.body}</p>
          </section>
        ))}

        <p className="pt-2 text-xs text-roast-500">
          Lihat juga{' '}
          <Link href="/privasi" className="font-semibold text-crema-600 hover:underline">
            Pemberitahuan Privasi
          </Link>{' '}
          untuk penjelasan data apa saja yang disimpan saat kamu memakai situs ini.
        </p>
      </div>
    </PageShell>
  );
}
