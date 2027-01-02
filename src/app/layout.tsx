import type { Metadata, Viewport } from 'next';
import './globals.css';
import QueryProvider from '@/components/providers/QueryProvider';

const isNonProduction = Boolean(
  process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production'
);

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FBF9F5',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://cafepulse.izerworks.my.id'),
  title: 'cafepulse. — Direktori Ruang Kerja & Kafe Ramah Laptop di Surakarta',
  robots: isNonProduction ? { index: false, follow: false } : undefined,
  appleWebApp: {
    capable: true,
    title: 'cafepulse.',
    statusBarStyle: 'default',
  },
  description:
    'Direktori independen kafe ramah kerja di Surakarta. Dilengkapi data uji kecepatan Wi-Fi, ketersediaan colokan per meja, dan tingkat kebisingan lapangan.',
  keywords: [
    'cafepulse',
    'cafe nugas solo',
    'work friendly cafe surakarta',
    'wifi cepat cafe solo',
    'coworking space solo',
    'tempat kerja remote surakarta',
  ],
  authors: [{ name: 'CafePulse Team' }],
  openGraph: {
    title: 'cafepulse. — Direktori Ruang Kerja & Kafe Ramah Laptop',
    description:
      'Data kurasi kafe ramah kerja di Surakarta. Uji nyata Wi-Fi, colokan, dan tingkat keramaian.',
    url: 'https://cafepulse.izerworks.my.id',
    siteName: 'cafepulse.',
    locale: 'id_ID',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'cafepulse. — Direktori Kafe & Warkop Solo',
    description:
      'Cek kecepatan Wi-Fi, colokan, jam buka, dan keramaian kafe di Surakarta sebelum berangkat.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-canvas-bg text-roast-900 antialiased selection:bg-crema-500 selection:text-white">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
