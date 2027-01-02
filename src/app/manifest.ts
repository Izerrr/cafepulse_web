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
        src: '/pwa-icon/192',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-icon/512',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-icon/512',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
