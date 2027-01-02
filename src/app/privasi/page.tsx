import React from 'react';
import Link from 'next/link';
import PageShell from '@/components/layout/PageShell';

export const metadata = {
  title: 'Pemberitahuan Privasi — CafePulse Solo',
  description:
    'Penjelasan singkat tentang data yang diproses CafePulse Solo saat kamu menjelajahi peta atau mengirim laporan.',
};

const SECTIONS = [
  {
    title: '1. Data yang Tidak Kami Minta untuk Menjelajah',
    body: 'Pengunjung umum bisa mencari kafe, memfilter fasilitas, dan membuka rute peta tanpa membuat akun atau mengisi nomor telepon dan alamat email.',
  },
  {
    title: '2. Penyimpanan Lokal di Perangkatmu',
    body: 'Daftar kafe yang kamu simpan (bookmark) disimpan langsung di penyimpanan browser perangkatmu (localStorage) agar cepat diakses kembali tanpa dikirim ke akun server. Kamu bisa menghapusnya kapan saja lewat pengaturan browser.',
  },
  {
    title: '3. Ulasan, Saran Tempat, dan Check-in Keramaian',
    body: 'Saat kamu mengirim ulasan, saran tautan Google Maps, atau laporan keramaian, kami menyimpan isi laporan dan nama panggilan opsional yang kamu tuliskan. Untuk mencegah spam, server hanya menyimpan hash satu arah dari alamat IP (bukan alamat IP mentah) untuk pembatasan laju permintaan sementara.',
  },
  {
    title: '4. Analitik Interaksi Dasar',
    body: 'Kami mencatat jumlah kejadian interaksi anonim seperti membuka detail kafe atau klik rute peta guna membantu tim mengetahui fitur mana yang paling terpakai. Catatan ini tidak digunakan untuk iklan tertarget.',
  },
  {
    title: '5. Akses Panel Admin',
    body: 'Login admin menggunakan token sesi terenkripsi (JWT) yang hanya ditujukan bagi pengelola CafePulse untuk mengaudit data tempat, moderasi ulasan, dan mengelola direktori tim.',
  },
  {
    title: '6. Permintaan Koreksi atau Penghapusan',
    body: 'Jika nama panggilanmu, profil tim, atau tautan yang tercantum di CafePulse ingin diperbarui atau dihapus, silakan hubungi tim pengelola melalui formulir komunitas atau kanal resmi CafePulse.',
  },
];

export default function PrivasiPage() {
  return (
    <PageShell
      activePath="/privasi"
      eyebrow="Privasi"
      title="Pemberitahuan Privasi"
      subtitle="Penjelasan jujur mengenai data yang diproses dan tidak diproses oleh CafePulse Solo."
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
          <Link href="/syarat-ketentuan" className="font-semibold text-crema-600 hover:underline">
            Syarat &amp; Ketentuan
          </Link>{' '}
          atau kenali pengelola di halaman{' '}
          <Link href="/tentang" className="font-semibold text-crema-600 hover:underline">
            Tentang &amp; Tim
          </Link>
          .
        </p>
      </div>
    </PageShell>
  );
}
