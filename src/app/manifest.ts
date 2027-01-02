import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'cafepulse. — Direktori Kafe Solo',
    short_name: 'cafepulse.',
    description:
      'Cari kafe, warkop, dan ruang kerja di Surakarta. Cek Wi-Fi, colokan, dan jam buka sebelum jalan.',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#FBF9F5',
    theme_color: '#FBF9F5',
    lang: 'id',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
  };
}
